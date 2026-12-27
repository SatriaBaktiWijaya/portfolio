import { useEffect, useRef, useState, type RefObject } from 'react';

export interface SkyClearBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface SkyCanvasProps {
  seed?: number;
  cell?: number;
  drift?: number;
  fps?: number;
  revealMs?: number;
  paused?: boolean;
  clearTargetRef?: RefObject<HTMLElement | null>;
  dissolveProgressRef?: RefObject<number>;
  edgeOnly?: boolean;
  className?: string;
}

interface CloudCell {
  x: number;
  y: number;
  w: number;
  h: number;
  tone: number;
  order: number;
}

interface CloudDot {
  x: number;
  y: number;
  size: number;
  order: number;
}

const patternCache = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasPattern | null>>();
const THRESHOLDS = [0.36, 0.43, 0.5, 0.57, 0.64];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2d(x: number, y: number, seed: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const n00 = hash2d(xi, yi, seed);
  const n10 = hash2d(xi + 1, yi, seed);
  const n01 = hash2d(xi, yi + 1, seed);
  const n11 = hash2d(xi + 1, yi + 1, seed);
  return n00 + (n10 - n00) * u + (n01 + (n11 - n01) * u - (n00 + (n10 - n00) * u)) * v;
}

function fbm(x: number, y: number, seed: number): number {
  return (
    0.6 * valueNoise(x, y, seed) +
    0.3 * valueNoise(x * 2, y * 2, seed + 1) +
    0.1 * valueNoise(x * 4, y * 4, seed + 2)
  );
}

function getCheckerPattern(
  ctx: CanvasRenderingContext2D,
  colorA: string,
  colorB: string,
  size: number,
): CanvasPattern | string {
  let map = patternCache.get(ctx);
  if (!map) {
    map = new Map();
    patternCache.set(ctx, map);
  }
  const key = `${colorA}|${colorB}|${size}`;
  const existing = map.get(key);
  if (existing) return existing;

  const tile = document.createElement('canvas');
  tile.width = size * 2;
  tile.height = size * 2;
  const tctx = tile.getContext('2d');
  if (!tctx) return colorA;

  tctx.fillStyle = colorA;
  tctx.fillRect(0, 0, size * 2, size * 2);
  tctx.fillStyle = colorB;
  tctx.fillRect(0, 0, size, size);
  tctx.fillRect(size, size, size, size);

  const pat = ctx.createPattern(tile, 'repeat');
  if (map.size >= 32) map.clear();
  map.set(key, pat);
  return pat ?? colorA;
}

function buildSkyGeometry(
  width: number,
  height: number,
  cell: number,
  seed: number,
  shift: number,
  clearBox: SkyClearBox | null,
  edgeOnly: boolean,
  clearScale = 1,
): { cells: CloudCell[]; dots: CloudDot[] } {
  const rand = mulberry32(seed);
  const cells: CloudCell[] = [];
  const dots: CloudDot[] = [];
  const freq = 2.4 / Math.max(width, 320);

  // Compute organic clear zone around centered hero content (shrinks inward during dissolve).
  // Narrow mobile viewports wrap the headline & subtitle tall, so use a softer superellipse
  // with extra corner clearance so zero dither pixels intrude on multi-line mobile copy.
  const isCompact = width < 640;
  const cx = clearBox ? clearBox.x + clearBox.w / 2 : width / 2;
  const cy = clearBox ? clearBox.y + clearBox.h / 2 : height / 2;
  const baseRx = clearBox
    ? isCompact
      ? Math.max(clearBox.w / 2 + cell * 2.0, width * 0.48)
      : Math.max(clearBox.w / 2 + cell * 1.4, width * 0.24)
    : width * 0.25;
  const baseRy = clearBox
    ? isCompact
      ? Math.max(clearBox.h / 2 + cell * 3.4, height * 0.28)
      : Math.max(clearBox.h / 2 + cell * 2.5, height * 0.24)
    : height * 0.2;
  const rx = Math.max(cell * 1.2, baseRx * clearScale);
  const ry = Math.max(cell * 1.2, baseRy * clearScale);
  const clearNorm = (xPos: number, yPos: number) => {
    const dx = Math.abs((xPos - cx) / rx);
    const dy = Math.abs((yPos - cy) / ry);
    return isCompact ? (dx ** 3.4 + dy ** 3.4) ** (1 / 3.4) : Math.hypot(dx, dy);
  };

  for (let y = 0; y < height; y += cell) {
    for (let x = 0; x < width; x += cell) {
      const w = Math.min(cell, width - x);
      const h = Math.min(cell, height - y);
      const px = x + w / 2;
      const py = y + h / 2;

      // Normalized distance from hero copy center, perturbed by noise for pixel-organic clearing
      const jitterAmp = isCompact ? 0.2 : 0.26;
      const jitter = (hash2d(Math.round(px / cell), Math.round(py / cell), seed + 19) - 0.5) * jitterAmp;
      const ellipseDist = clearNorm(px, py) + jitter;

      if (clearBox && ellipseDist < 1.0) {
        continue;
      }

      if (edgeOnly) {
        const edgeX = Math.min(px, width - px) / Math.max(width * 0.22, 120);
        const edgeY = Math.min(py, height - py) / Math.max(height * 0.25, 90);
        if (Math.min(edgeX, edgeY) + jitter > 0.95) continue;
      }

      const sx = px + shift;
      const sy = py;
      const coarse = valueNoise(sx * freq * 1.3, sy * freq * 1.3, seed + 7) > 0.6;
      const block = cell * 3;
      const qx = coarse ? Math.floor(sx / block) * block + block / 2 : sx;
      const qy = coarse ? Math.floor(sy / block) * block + block / 2 : sy;
      const edgeProximity = Math.min(1, Math.max(0, (ellipseDist - 0.9) * 0.45));
      const val = fbm(qx * freq, qy * freq * 2.1, seed) + edgeProximity * 0.18;
      const tone = THRESHOLDS.filter((t) => val >= t).length;

      if (tone > 0) {
        const nx = (px - width / 2) / (width / 2);
        const ny = (py - height / 2) / (height / 2);
        const order = Math.min(
          1,
          (Math.hypot(nx, ny) / Math.SQRT2) * 0.8 + hash2d(x, y, seed + 3) * 0.2,
        );
        cells.push({ x, y, w, h, tone, order });
      }
    }
  }

  // Scattered high-sky crisp pixel cloud puffs near edges
  const dotSize = Math.max(2, Math.round(cell * 0.28));
  const dotStep = Math.max(dotSize + 1, Math.round(cell * 0.48));
  const cloudCount = Math.max(4, Math.min(10, Math.round((width * height) / (cell * cell * 280))));

  for (let i = 0; i < cloudCount; i++) {
    const len = 12 + Math.floor(rand() * 16);
    const amp = 2 + Math.floor(rand() * 4);
    const baseX = rand() * width;
    const baseY = rand() < 0.5 ? height * (0.04 + rand() * 0.16) : height * (0.76 + rand() * 0.2);

    for (let col = 0; col < len; col++) {
      const t = (col + 0.5) / len;
      const arch = 1 - Math.abs(2 * t - 1) ** 1.4;
      const colH = Math.max(1, Math.round(amp * arch));
      for (let row = 0; row < colH; row++) {
        if (rand() < 0.12) continue;
        // Anchor small cloud puffs calmly in place so they don't strobe or teleport against the dither grid
        const xPos = Math.round(baseX + col * dotStep);
        const yPos = Math.round(baseY - row * dotStep);
        if (xPos < 0 || xPos > width - dotSize || yPos < 0 || yPos > height - dotSize) continue;
        if (clearBox && clearNorm(xPos, yPos) < 1.05) {
          continue;
        }
        dots.push({ x: xPos, y: yPos, size: dotSize, order: 0.72 + rand() * 0.28 });
      }
    }
  }

  return { cells, dots };
}

export function SkyCanvas({
  seed = 42,
  cell = 18,
  drift = 90,
  fps = 10,
  revealMs = 520,
  paused = false,
  clearTargetRef,
  dissolveProgressRef,
  edgeOnly = false,
  className = '',
}: SkyCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const puffsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mountTimeRef = useRef<number | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [clearBox, setClearBox] = useState<SkyClearBox | null>(null);
  const [inkRevision, setInkRevision] = useState(0);

  if (mountTimeRef.current === null && typeof performance !== 'undefined') {
    mountTimeRef.current = performance.now();
  }

  // Watch data-ink attribute changes on <html> for instant theme repaint
  useEffect(() => {
    const observer = new MutationObserver(() => {
      setInkRevision((n) => n + 1);
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-ink'],
    });
    return () => observer.disconnect();
  }, []);

  // Measure canvas & optional clear target box in unscaled CSS layout coordinates.
  // Dividing by (scaleX, scaleY) keeps the white clear-zone dead-center even when
  // HomePage mounts inside a scaled (0.8x) page-transition card, and re-measuring on
  // `app:page-mounted` guarantees exact coordinates once scale returns to 1.0.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let rafId = 0;
    let settleTimer = 0;

    const measure = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) return;

      setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));

      if (clearTargetRef?.current) {
        const cRect = canvas.getBoundingClientRect();
        const tRect = clearTargetRef.current.getBoundingClientRect();
        const scaleX = cRect.width > 0 ? cRect.width / w : 1;
        const scaleY = cRect.height > 0 ? cRect.height / h : 1;
        const nextBox: SkyClearBox = {
          x: (tRect.left - cRect.left) / scaleX,
          y: (tRect.top - cRect.top) / scaleY,
          w: tRect.width / scaleX,
          h: tRect.height / scaleY,
        };

        setClearBox((prev) =>
          prev &&
          Math.abs(prev.x - nextBox.x) < 0.5 &&
          Math.abs(prev.y - nextBox.y) < 0.5 &&
          Math.abs(prev.w - nextBox.w) < 0.5 &&
          Math.abs(prev.h - nextBox.h) < 0.5
            ? prev
            : nextBox,
        );
      }
    };

    const schedulePostSettleMeasure = () => {
      measure();
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        measure();
      });
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(measure, 60);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(canvas);
    if (clearTargetRef?.current) ro.observe(clearTargetRef.current);
    window.addEventListener('resize', measure, { passive: true });
    window.addEventListener('app:page-mounted', schedulePostSettleMeasure);

    let fontsCancelled = false;
    document.fonts?.ready.then(() => {
      if (!fontsCancelled) measure();
    });

    return () => {
      fontsCancelled = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      ro.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('app:page-mounted', schedulePostSettleMeasure);
    };
  }, [clearTargetRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || size.w === 0 || size.h === 0) return;

    const dpr = 1;
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);

    const styles = getComputedStyle(canvas);
    const palette = {
      deep: styles.getPropertyValue('--sky-deep').trim() || '#0099ff',
      mid: styles.getPropertyValue('--sky-mid').trim() || '#57c1ff',
      pale: styles.getPropertyValue('--sky-pale').trim() || '#bce6ff',
    };

    const pSize = Math.max(1, Math.round((cell * dpr) / 10));
    const toneStyles: Array<string | CanvasPattern> = [
      'transparent',
      palette.pale,
      getCheckerPattern(ctx, palette.pale, palette.mid, pSize),
      palette.mid,
      getCheckerPattern(ctx, palette.mid, palette.deep, pSize),
      palette.deep,
    ];

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const shouldAnimate = drift > 0 && !paused && !reducedMotion;

    const drawFrame = (
      geom: { cells: CloudCell[]; dots: CloudDot[] },
      revealCutoff: number,
      dissolveCutoff: number,
    ) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (dissolveCutoff <= 0) return;

      const paths = [
        new Path2D(),
        new Path2D(),
        new Path2D(),
        new Path2D(),
        new Path2D(),
        new Path2D(),
      ];

      for (const c of geom.cells) {
        if (c.order > revealCutoff || c.order > dissolveCutoff) continue;
        paths[c.tone]?.rect(
          Math.round(c.x * dpr),
          Math.round(c.y * dpr),
          Math.ceil(c.w * dpr),
          Math.ceil(c.h * dpr),
        );
      }

      for (let t = 1; t < paths.length; t++) {
        ctx.fillStyle = toneStyles[t];
        ctx.fill(paths[t]);
      }
      // Small pixel cloud puffs render on their own seamless GPU-drifting layer (zero flicker!)
    };

    const getSteppedDissolve = () => {
      const raw = dissolveProgressRef ? dissolveProgressRef.current : 0;
      const clamped = Math.min(1, Math.max(0, raw));
      return clamped >= 1 ? 1 : Math.floor(clamped * 12) / 12;
    };

    const drawStatic = () => {
      const dStep = getSteppedDissolve();
      if (dStep >= 1) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (puffsCanvasRef.current) puffsCanvasRef.current.style.opacity = '0';
        return;
      }

      if (puffsCanvasRef.current) {
        puffsCanvasRef.current.style.opacity =
          dStep > 0.7 ? '0' : String(Math.max(0, 1 - dStep * 1.4).toFixed(2));
      }
      const clearScale = Math.max(0.22, 1 - dStep * 0.85);
      const geom = buildSkyGeometry(size.w, size.h, cell, seed, 0, clearBox, edgeOnly, clearScale);
      drawFrame(geom, 1, 1 - dStep);
    };

    if (!shouldAnimate) {
      drawStatic();
      if (!dissolveProgressRef || reducedMotion) return;
      let lastStep = getSteppedDissolve();
      const onScroll = () => {
        const nextStep = getSteppedDissolve();
        if (nextStep !== lastStep) {
          lastStep = nextStep;
          drawStatic();
        }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => window.removeEventListener('scroll', onScroll);
    }

    const startTime = mountTimeRef.current ?? performance.now();
    const frameInterval = 1000 / Math.max(1, fps); // Retro stepped pixel cloud cadence
    const speedPxPerSec = size.w / Math.max(drift, 1);

    const renderAt = (now: number) => {
      const dStep = getSteppedDissolve();
      if (dStep >= 1) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (puffsCanvasRef.current) puffsCanvasRef.current.style.opacity = '0';
        return dStep;
      }

      if (puffsCanvasRef.current) {
        puffsCanvasRef.current.style.opacity =
          dStep > 0.7 ? '0' : String(Math.max(0, 1 - dStep * 1.4).toFixed(2));
      }

      const elapsed = Math.max(0, now - startTime);
      const rawProgress = revealMs > 0 ? Math.min(1, elapsed / revealMs) : 1;
      const steppedProgress = rawProgress >= 1 ? 1 : Math.ceil(rawProgress * 6) / 6;
      const shift = (elapsed / 1000) * speedPxPerSec;
      const clearScale = Math.max(0.22, 1 - dStep * 0.85);

      const geom = buildSkyGeometry(size.w, size.h, cell, seed, shift, clearBox, edgeOnly, clearScale);
      drawFrame(geom, steppedProgress, 1 - dStep);
      return dStep;
    };

    // Paint initial frame synchronously so Hero clouds are already crisp when rising in a transition
    let lastDraw = performance.now();
    let lastDissolve = renderAt(lastDraw);
    let isVisible = true;
    let rafId = 0;

    const tick = (now: number) => {
      rafId = 0;
      if (!isVisible) return;
      rafId = requestAnimationFrame(tick);

      const dStep = getSteppedDissolve();
      const dissolveChanged = dStep !== lastDissolve;

      if (!dissolveChanged && now - lastDraw < frameInterval) return;
      lastDraw = now;
      lastDissolve = renderAt(now);
    };

    const io = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible && !rafId) {
        lastDraw = -Infinity;
        rafId = requestAnimationFrame(tick);
      }
    });
    io.observe(canvas);

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
    };
  }, [size, clearBox, cell, seed, drift, fps, revealMs, paused, edgeOnly, inkRevision, dissolveProgressRef]);

  // Paint small pixel cloud puffs once onto a seamless 2x-wide GPU layer so they drift smoothly with zero strobing
  useEffect(() => {
    const pCanvas = puffsCanvasRef.current;
    const pCtx = pCanvas?.getContext('2d');
    if (!pCanvas || !pCtx || size.w === 0 || size.h === 0) return;

    const styles = getComputedStyle(pCanvas);
    const pale = styles.getPropertyValue('--sky-pale').trim() || '#bce6ff';

    pCanvas.width = size.w * 2;
    pCanvas.height = size.h;
    pCtx.imageSmoothingEnabled = false;
    pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);

    const geom = buildSkyGeometry(size.w, size.h, cell, seed, 0, clearBox, edgeOnly, 1);
    if (geom.dots.length === 0) return;

    const dotPath = new Path2D();
    for (const d of geom.dots) {
      const sz = Math.max(1, Math.round(d.size));
      dotPath.rect(Math.round(d.x), Math.round(d.y), sz, sz);
      // Duplicate at +size.w for seamless infinite horizontal wrap
      dotPath.rect(Math.round(d.x + size.w), Math.round(d.y), sz, sz);
    }
    pCtx.fillStyle = pale;
    pCtx.fill(dotPath);
  }, [size, clearBox, cell, seed, edgeOnly, inkRevision]);

  const reducedMotionGlobal =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const glidePuffs = drift > 0 && !paused && !reducedMotionGlobal;

  return (
    <div
      className={`relative h-full w-full overflow-hidden pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full pointer-events-none"
        style={{ imageRendering: 'pixelated' }}
      />
      <canvas
        ref={puffsCanvasRef}
        className={`pointer-events-none absolute top-0 left-0 h-full w-[200%] max-w-none transition-opacity duration-200 ${
          glidePuffs ? 'sky-puffs-glide' : ''
        }`}
        style={{
          imageRendering: 'pixelated',
          ...(glidePuffs ? { animationDuration: `${Math.max(42, Math.round(drift * 1.4))}s` } : {}),
        }}
      />
    </div>
  );
}
