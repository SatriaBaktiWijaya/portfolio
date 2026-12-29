import { useEffect, useRef, useState, type RefObject } from 'react';

export interface SkyPalette {
  bgPage: string;
  pale: string;
  mid: string;
  deep: string;
}

export interface CloudPuff {
  cx: number; // relative to WORLD_W / 2
  baseY: number;
  rx: number;
  ry: number;
}

export interface ParallaxLayerRef {
  ref: RefObject<HTMLDivElement | null>;
  speed: number;
}

// 4x4 Ordered Bayer threshold matrix (matches Hero SkyCanvas & VisitorPass dithering)
export const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

// Native pixel units aligned as exact divisors of Hero SkyCanvas (cell = 18px)
export const UNIT = 6;
export const DITHER = 3;
export const WORLD_W = 1920;
export const BLEED_Y = 96;

export function readSkyPalette(): SkyPalette {
  const styles = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => {
    const v = styles.getPropertyValue(name).trim();
    return v.length > 0 ? v : fallback;
  };
  return {
    bgPage: read('--bg-page', '#ffffff'),
    pale: read('--sky-pale', '#bce6ff'),
    mid: read('--sky-mid', '#57c1ff'),
    deep: read('--sky-deep', '#0099ff'),
  };
}

export function snap(v: number, step = UNIT): number {
  return Math.round(v / step) * step;
}

export function getHorizonWorldScale(vw: number): number {
  if (vw < 640) return 0.5;
  if (vw < 1024) return 0.75;
  return 1;
}

const bayerPatternCache = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasPattern | null>>();

function getBayerPattern(
  ctx: CanvasRenderingContext2D,
  colorA: string | null,
  colorB: string | null,
  ratio: number,
  px: number,
): CanvasPattern | null {
  let map = bayerPatternCache.get(ctx);
  if (!map) {
    map = new Map();
    bayerPatternCache.set(ctx, map);
  }
  const threshold = Math.round(ratio * 16);
  const key = `${colorA ?? ''}|${colorB ?? ''}|${threshold}|${px}`;
  if (map.has(key)) return map.get(key) ?? null;

  const tile = document.createElement('canvas');
  const size = px * 4;
  tile.width = size;
  tile.height = size;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  for (let by = 0; by < 4; by++) {
    for (let bx = 0; bx < 4; bx++) {
      const bVal = BAYER_4X4[by * 4 + bx];
      if (bVal < threshold) {
        if (colorB) {
          tctx.fillStyle = colorB;
          tctx.fillRect(bx * px, by * px, px, px);
        }
      } else if (colorA) {
        tctx.fillStyle = colorA;
        tctx.fillRect(bx * px, by * px, px, px);
      }
    }
  }

  const pat = ctx.createPattern(tile, 'repeat');
  if (map.size >= 64) map.clear();
  map.set(key, pat);
  return pat;
}

/**
 * Fills a rectangle using crisp ordered 4x4 Bayer pixel dithering between colorA and colorB.
 * Uses cached CanvasPattern tiles (zero per-call Path2D allocations) aligned to the canvas grid.
 * Pass null for either color to leave those pixels transparent.
 */
export function fillBayerRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colorA: string | null,
  colorB: string | null,
  ratio: number,
  px = DITHER,
): void {
  const x0 = Math.floor(x / px) * px;
  const y0 = Math.floor(y / px) * px;
  const x1 = Math.ceil((x + w) / px) * px;
  const y1 = Math.ceil((y + h) / px) * px;

  if (x1 <= x0 || y1 <= y0) return;

  if (ratio <= 0) {
    if (colorA) {
      ctx.fillStyle = colorA;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    return;
  }
  if (ratio >= 1) {
    if (colorB) {
      ctx.fillStyle = colorB;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    return;
  }

  const pat = getBayerPattern(ctx, colorA, colorB, ratio, px);
  if (!pat) return;
  ctx.fillStyle = pat;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
}

/**
 * Seamless stair-stepped white (#ffffff) -> Bayer ordered --sky-pale sky opening at top of a horizon band.
 */
export function drawTopSkyOpening(
  ctx: CanvasRenderingContext2D,
  vw: number,
  bleedH: number,
  ox: number,
  oyBleed: number,
  pal: SkyPalette,
  midHazeOffset = 220,
): void {
  ctx.clearRect(0, 0, vw, bleedH);
  ctx.fillStyle = pal.bgPage;
  ctx.fillRect(0, 0, vw, bleedH);

  const skyStartY = Math.max(BLEED_Y, oyBleed + 20);
  fillBayerRect(ctx, 0, skyStartY, vw, UNIT * 4, pal.bgPage, pal.pale, 0.25, DITHER);
  fillBayerRect(ctx, 0, skyStartY + UNIT * 4, vw, UNIT * 5, pal.bgPage, pal.pale, 0.5, DITHER);
  fillBayerRect(ctx, 0, skyStartY + UNIT * 9, vw, UNIT * 4, pal.bgPage, pal.pale, 0.75, DITHER);

  const solidSkyY = skyStartY + UNIT * 13;
  ctx.fillStyle = pal.pale;
  ctx.fillRect(0, solidSkyY, vw, bleedH - solidSkyY);

  const midHazeY = oyBleed + midHazeOffset;
  if (midHazeY < bleedH) {
    fillBayerRect(ctx, 0, midHazeY, vw, bleedH - midHazeY, pal.pale, pal.mid, 0.25, DITHER);
  }

  // Organic stair-stepped white upper-cloud scallops breaking up any horizontal line
  for (let wx = -960; wx <= 960; wx += 180) {
    const cx = snap(ox + WORLD_W / 2 + wx + ((Math.abs(wx) / 180) % 2 === 0 ? 0 : 42), UNIT);
    const bumpW = snap(96 + ((Math.abs(wx) * 7) % 48), UNIT);
    const bumpH = snap(18 + ((Math.abs(wx) * 5) % 18), UNIT);
    ctx.fillStyle = pal.bgPage;
    ctx.fillRect(cx - bumpW / 2, 0, bumpW, skyStartY + bumpH);
    fillBayerRect(
      ctx,
      cx - bumpW / 2 - UNIT * 2,
      skyStartY + bumpH,
      bumpW + UNIT * 4,
      UNIT * 2,
      null,
      pal.bgPage,
      0.5,
      DITHER,
    );
  }
}

/**
 * Draws an organic blocky stair-step cloud bank with ordered 4x4 Bayer dither rims
 * and a solid white floor merging seamlessly into the section below.
 */
export function drawDitheredCloudBank(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  canvasW: number,
  canvasH: number,
  puffs: readonly CloudPuff[],
  coreColor: string,
  rimColor: string,
  solidFloorY: number,
): void {
  const worldCenter = ox + WORLD_W / 2;

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const cx = snap(worldCenter + p.cx, UNIT);
    const by = snap(oy + p.baseY, UNIT);
    const rx = snap(p.rx, UNIT);
    const ry = snap(p.ry, UNIT);

    for (let row = 0; row <= ry + UNIT * 2; row += UNIT) {
      const ny = row / (ry + UNIT * 2);
      if (ny > 1) continue;
      const halfW = snap(Math.sqrt(Math.max(0, 1 - ny * ny)) * (rx + UNIT * 2), UNIT);
      if (halfW < UNIT) continue;
      fillBayerRect(ctx, cx - halfW, by - row, halfW * 2, UNIT, null, rimColor, 0.5, DITHER);
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const cx = snap(worldCenter + p.cx, UNIT);
    const by = snap(oy + p.baseY, UNIT);
    const rx = snap(p.rx, UNIT);
    const ry = snap(p.ry, UNIT);

    for (let row = 0; row <= ry + UNIT; row += UNIT) {
      const ny = row / (ry + UNIT);
      if (ny > 1) continue;
      const halfW = snap(Math.sqrt(Math.max(0, 1 - ny * ny)) * (rx + UNIT), UNIT);
      if (halfW < UNIT) continue;
      fillBayerRect(ctx, cx - halfW, by - row, halfW * 2, UNIT, rimColor, coreColor, 0.5, DITHER);
    }
  }

  const corePath = new Path2D();
  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const cx = snap(worldCenter + p.cx, UNIT);
    const by = snap(oy + p.baseY, UNIT);
    const rx = snap(p.rx, UNIT);
    const ry = snap(p.ry, UNIT);

    for (let row = 0; row <= ry; row += UNIT) {
      const ny = row / Math.max(UNIT, ry);
      if (ny > 1) continue;
      const halfW = snap(Math.sqrt(Math.max(0, 1 - ny * ny)) * rx, UNIT);
      if (halfW < UNIT) continue;
      corePath.rect(cx - halfW, by - row, halfW * 2, UNIT);
    }
  }

  const floorY = snap(oy + solidFloorY, UNIT);
  if (floorY < canvasH) {
    corePath.rect(0, floorY, canvasW, canvasH - floorY);
  }

  ctx.fillStyle = coreColor;
  ctx.fill(corePath);
}

/** Watches html[data-ink] so all Sky-Blue pixel canvases repaint immediately on theme switch */
export function useInkRevision(): number {
  const [inkRevision, setInkRevision] = useState(0);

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

  return inkRevision;
}

/** Measures an element's clientWidth & clientHeight via ResizeObserver + post-transition settle */
export function useContainerSize(ref: RefObject<HTMLElement | null>): { w: number; h: number } {
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let rafA = 0;
    let rafB = 0;

    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w <= 0 || h <= 0) return;
      setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };

    const schedulePostSettle = () => {
      measure();
      cancelAnimationFrame(rafA);
      cancelAnimationFrame(rafB);
      rafA = requestAnimationFrame(() => {
        measure();
        rafB = requestAnimationFrame(measure);
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure, { passive: true });
    window.addEventListener('app:page-mounted', schedulePostSettle);
    window.addEventListener('app:preloader-done', schedulePostSettle);
    return () => {
      cancelAnimationFrame(rafA);
      cancelAnimationFrame(rafB);
      ro.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('app:page-mounted', schedulePostSettle);
      window.removeEventListener('app:preloader-done', schedulePostSettle);
    };
  }, [ref]);

  return size;
}

/**
 * Lightweight IntersectionObserver-gated GPU translate3d scroll parallax.
 * Pauses offscreen, re-syncs cleanly after route transitions/preloader,
 * and disables under prefers-reduced-motion: reduce.
 */
export function useDescendingParallax(
  rootRef: RefObject<HTMLElement | null>,
  layers: ParallaxLayerRef[],
): void {
  const layersRef = useRef(layers);
  layersRef.current = layers;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mq.matches;
    let inView = false;
    let rafId = 0;

    const reset = () => {
      for (const layer of layersRef.current) {
        if (layer.ref.current) {
          layer.ref.current.style.transform = 'translate3d(0, 0, 0)';
        }
      }
    };

    const apply = () => {
      rafId = 0;
      if (reduced || !inView) return;
      const rect = root.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const centerOffset = (vh * 0.5 - (rect.top + rect.height * 0.5)) / vh;
      const norm = Math.max(-1, Math.min(1, centerOffset));

      for (const layer of layersRef.current) {
        const el = layer.ref.current;
        if (!el) continue;
        el.style.transform = `translate3d(0, ${(norm * layer.speed).toFixed(1)}px, 0)`;
      }
    };

    const schedule = () => {
      if (reduced || !inView || rafId) return;
      rafId = requestAnimationFrame(apply);
    };

    const onPostSettle = () => {
      if (reduced) return;
      const rect = root.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      inView = rect.bottom >= -220 && rect.top <= vh + 220;
      if (inView) {
        schedule();
      }
    };

    const onReducedChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
      if (reduced) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        reset();
      } else if (inView) {
        schedule();
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
        if (inView && !reduced) {
          schedule();
        }
      },
      { rootMargin: '220px 0px' },
    );
    io.observe(root);

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('app:page-mounted', onPostSettle);
    window.addEventListener('app:preloader-done', onPostSettle);
    mq.addEventListener('change', onReducedChange);

    if (reduced) {
      reset();
    } else {
      schedule();
    }

    return () => {
      io.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('app:page-mounted', onPostSettle);
      window.removeEventListener('app:preloader-done', onPostSettle);
      mq.removeEventListener('change', onReducedChange);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [rootRef]);
}
