import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  DITHER,
  fillBayerRect,
  readSkyPalette,
  snap,
  UNIT,
  useContainerSize,
  useDescendingParallax,
  useInkRevision,
  type SkyPalette,
} from './pixelSkyEngine';

export interface FloatingIslandCanvasProps {
  stageRef: RefObject<HTMLDivElement | null>;
  plateauRef: RefObject<HTMLDivElement | null>;
}

export interface StageGeometry {
  w: number;
  h: number;
  platLeft: number;
  platTop: number;
  platW: number;
  platH: number;
}

export interface IslandFrame {
  isWide: boolean;
  cx: number;
  topY: number;
  frontBaseY: number;
  plateauH: number;
  halfWBack: number;
  halfWFront: number;
  islandLeft: number;
  islandRight: number;
  islandW: number;
  cliffTopY: number;
  maxCliffDrop: number;
  rimPad: number;
  rowEdges: (y: number) => { lx: number; rx: number; v: number };
}

/**
 * Single source of truth for the floating island's sleek, organically bevelled
 * pixel frame geometry — shared by FloatingIslandCanvas & IslandFloraOverlay.
 */
export function computeIslandFrame(geom: StageGeometry): IslandFrame {
  const { w, h, platLeft, platTop, platW, platH } = geom;
  const isWide = w >= 760;
  const isCompact = w < 640;
  const cx = snap(platLeft + platW / 2, UNIT);
  const topY = snap(Math.max(UNIT * 2, platTop - UNIT), UNIT);
  const frontBaseY = snap(platTop + platH + (isCompact ? 6 : 8), UNIT);
  const plateauH = Math.max(UNIT * 10, frontBaseY - topY);

  // Tight, buoyant silhouette hug around the heatmap (avoids heavy boxy overhang)
  const halfWBack = isCompact ? platW * 0.485 : platW * 0.475;
  const halfWFront = platW * 0.515 + (isWide ? 10 : 4);
  const islandLeft = snap(Math.max(UNIT * 2, cx - halfWFront), UNIT);
  const islandRight = snap(Math.min(w - UNIT * 2, cx + halfWFront), UNIT);
  const islandW = Math.max(UNIT * 16, islandRight - islandLeft);

  const cliffTopY = frontBaseY + UNIT * 2;
  const maxCliffDrop = Math.max(
    UNIT * 10,
    snap(h - cliffTopY - (isCompact ? UNIT * 4 : UNIT * 6), UNIT),
  );
  const rimPad = isWide ? UNIT * 3 : UNIT * 2;

  const rowEdges = (y: number) => {
    const v = Math.max(0, Math.min(1, (y - topY) / plateauH));
    const perspHalf = halfWBack + (halfWFront - halfWBack) * v;

    // Multi-step organic corner rounding at top & bottom of deck so it never reads as a sharp box
    let bevel = 0;
    if (v < 0.14) {
      const k = 1 - v / 0.14;
      bevel = snap(k * k * UNIT * (isWide ? 5 : 3), UNIT);
    } else if (v > 0.88) {
      const k = (v - 0.88) / 0.12;
      bevel = snap(k * k * UNIT * (isWide ? 3 : 2), UNIT);
    }

    const lx = snap(Math.max(islandLeft, cx - perspHalf + bevel), UNIT);
    const rx = snap(Math.min(islandRight, cx + perspHalf - bevel), UNIT);
    return { lx, rx, v };
  };

  return {
    isWide,
    cx,
    topY,
    frontBaseY,
    plateauH,
    halfWBack,
    halfWFront,
    islandLeft,
    islandRight,
    islandW,
    cliffTopY,
    maxCliffDrop,
    rimPad,
    rowEdges,
  };
}

interface PuffSpec {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

/**
 * Draws a whisper-light stair-stepped pixel cloud cluster with Hero-matched 4x4 Bayer rims.
 */
function drawCloudCluster(
  ctx: CanvasRenderingContext2D,
  puffs: readonly PuffSpec[],
  pal: SkyPalette,
  mode: 'pale' | 'ghost' = 'ghost',
): void {
  const rimRatio = mode === 'ghost' ? 0.25 : 0.5;
  for (const p of puffs) {
    const cx = snap(p.cx, UNIT);
    const cy = snap(p.cy, UNIT);
    const rx = snap(p.rx + UNIT * 2, UNIT);
    const ry = snap(p.ry + UNIT, UNIT);
    for (let dy = -ry; dy <= ry; dy += UNIT) {
      const ny = dy / Math.max(UNIT, ry);
      if (Math.abs(ny) > 1) continue;
      const hw = snap(Math.sqrt(Math.max(0, 1 - ny * ny)) * rx, UNIT);
      if (hw < UNIT) continue;
      fillBayerRect(ctx, cx - hw, cy + dy, hw * 2, UNIT, null, pal.pale, rimRatio, DITHER);
    }
  }

  for (const p of puffs) {
    const cx = snap(p.cx, UNIT);
    const cy = snap(p.cy, UNIT);
    const rx = snap(p.rx, UNIT);
    const ry = snap(p.ry, UNIT);
    for (let dy = -ry; dy <= ry; dy += UNIT) {
      const ny = dy / Math.max(UNIT, ry);
      if (Math.abs(ny) > 1) continue;
      const hw = snap(Math.sqrt(Math.max(0, 1 - ny * ny)) * rx, UNIT);
      if (hw < UNIT) continue;
      if (mode === 'ghost') {
        fillBayerRect(ctx, cx - hw, cy + dy, hw * 2, UNIT, null, pal.pale, 0.5, DITHER);
      } else {
        ctx.fillStyle = pal.pale;
        ctx.fillRect(cx - hw, cy + dy, hw * 2, UNIT);
      }
    }
  }
}

/**
 * Sleek, organically tapered floating island keel profile (Laputa-inspired).
 * Edges taper smoothly inward from 0 at the flanks into one primary asymmetrical rock spire
 * and a gentle secondary shelf — eliminating bulky rectangular slab edges.
 */
const CLIFF_PROFILE_KEYS: ReadonlyArray<readonly [u: number, depth: number]> = [
  [0.0, 0.0],
  [0.04, 0.0],
  [0.09, 0.14],
  [0.15, 0.28],
  [0.22, 0.42],
  [0.29, 0.58],
  [0.36, 0.78],
  [0.42, 0.96],
  [0.46, 1.0],
  [0.51, 0.84],
  [0.57, 0.62],
  [0.64, 0.50],
  [0.71, 0.58],
  [0.77, 0.48],
  [0.84, 0.30],
  [0.91, 0.14],
  [0.96, 0.0],
  [1.0, 0.0],
];

export function sampleCliffDepthNorm(u: number): number {
  const clamped = Math.max(0, Math.min(1, u));
  const q = Math.round(clamped * 36) / 36;
  for (let i = 0; i < CLIFF_PROFILE_KEYS.length - 1; i++) {
    const [u0, d0] = CLIFF_PROFILE_KEYS[i];
    const [u1, d1] = CLIFF_PROFILE_KEYS[i + 1];
    if (q >= u0 && q <= u1) {
      const t = (q - u0) / Math.max(0.0001, u1 - u0);
      return d0 + (d1 - d0) * t;
    }
  }
  return 0;
}

/**
 * Draws a crisp, small detached floating rock pebble with sunlit pale ledge
 * and ordered Bayer shaded underside.
 */
function drawDetachedRockChunk(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  w: number,
  h: number,
  pal: SkyPalette,
): void {
  const sw = Math.max(UNIT * 3, snap(w, UNIT));
  const sh = Math.max(UNIT * 2, snap(h, UNIT));
  const y0 = snap(topY, UNIT);
  const rows = Math.max(2, Math.round(sh / UNIT));

  for (let r = 0; r < rows; r++) {
    const t = r / rows;
    const rowW = Math.max(UNIT, snap(sw * (1 - t * 0.72), UNIT));
    const shift = r >= Math.floor(rows / 2) ? -UNIT : 0;
    const rx = snap(cx - rowW / 2 + shift, UNIT);
    const ry = y0 + r * UNIT;

    if (r === 0) {
      ctx.fillStyle = pal.pale;
      ctx.fillRect(rx, ry, rowW, UNIT);
      continue;
    }

    ctx.fillStyle = r === rows - 1 ? pal.deep : pal.mid;
    ctx.fillRect(rx, ry, rowW, UNIT);

    if (r < rows - 1 && rowW >= UNIT * 2) {
      const shW = Math.max(UNIT, snap(rowW * (0.4 + t * 0.22), UNIT));
      fillBayerRect(ctx, rx + rowW - shW, ry, shW, UNIT, null, pal.deep, 0.5, DITHER);
      ctx.fillStyle = pal.pale;
      ctx.fillRect(rx, ry, DITHER, UNIT);
    }
  }
}

/**
 * Clean, airy 3-Plane Parallax Floating Sky Island Canvas:
 * - Plane 1 (farWrapRef, speed +56): Minimalist Hero-style wispy pixel clouds drifting calmly behind the keel
 * - Plane 2 (mainCanvasRef, speed 0): Bevelled 3D plateau + sleek asymmetrically tapered cliff keel
 * - Plane 3 (satWrapRef, speed -26): 2 buoyant floating pebbles with lively foreground parallax & bob
 */
export function FloatingIslandCanvas({ stageRef, plateauRef }: FloatingIslandCanvasProps) {
  const skyBackdropRef = useRef<HTMLDivElement | null>(null);
  const skyWrapRef = useRef<HTMLDivElement | null>(null);
  const farWrapRef = useRef<HTMLDivElement | null>(null);
  const satWrapRef = useRef<HTMLDivElement | null>(null);

  const skyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const farCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const satCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const backdropSize = useContainerSize(skyBackdropRef);
  const [geom, setGeom] = useState<StageGeometry>({
    w: 0,
    h: 0,
    platLeft: 0,
    platTop: 0,
    platW: 0,
    platH: 0,
  });
  const [inView, setInView] = useState(true);

  const inkRevision = useInkRevision();

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const io = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((e) => e.isIntersecting));
      },
      { rootMargin: '180px 0px' },
    );
    io.observe(stageEl);
    return () => io.disconnect();
  }, [stageRef]);

  useEffect(() => {
    const stageEl = stageRef.current;
    const platEl = plateauRef.current;
    if (!stageEl || !platEl) return;

    let rafA = 0;
    let rafB = 0;

    const measure = () => {
      const w = Math.round(stageEl.clientWidth);
      const h = Math.round(stageEl.clientHeight);
      if (w <= 0 || h <= 0) return;

      const stageRect = stageEl.getBoundingClientRect();
      const platRect = platEl.getBoundingClientRect();
      const rawScaleX = stageRect.width / w;
      const rawScaleY = stageRect.height / h;
      const scaleX = rawScaleX > 0.01 ? rawScaleX : 1;
      const scaleY = rawScaleY > 0.01 ? rawScaleY : 1;

      const next: StageGeometry = {
        w,
        h,
        platLeft: Math.round((platRect.left - stageRect.left) / scaleX),
        platTop: Math.round((platRect.top - stageRect.top) / scaleY),
        platW: Math.round(platRect.width / scaleX),
        platH: Math.round(platRect.height / scaleY),
      };
      setGeom((prev) =>
        prev.w === next.w &&
        prev.h === next.h &&
        prev.platLeft === next.platLeft &&
        prev.platTop === next.platTop &&
        prev.platW === next.platW &&
        prev.platH === next.platH
          ? prev
          : next,
      );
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
    ro.observe(stageEl);
    ro.observe(platEl);
    window.addEventListener('resize', measure, { passive: true });
    window.addEventListener('app:page-mounted', schedulePostSettle);
    window.addEventListener('app:preloader-done', schedulePostSettle);

    let fontsCancelled = false;
    document.fonts?.ready.then(() => {
      if (!fontsCancelled) measure();
    });

    return () => {
      fontsCancelled = true;
      cancelAnimationFrame(rafA);
      cancelAnimationFrame(rafB);
      ro.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('app:page-mounted', schedulePostSettle);
      window.removeEventListener('app:preloader-done', schedulePostSettle);
    };
  }, [stageRef, plateauRef]);

  // Pronounced, clean 3-plane parallax (slow wispy sky -> anchored island -> buoyant foreground pebbles)
  useDescendingParallax(stageRef, [
    { ref: skyWrapRef, speed: 62 },
    { ref: farWrapRef, speed: 34 },
    { ref: satWrapRef, speed: -26 },
  ]);

  // Calm minimalist high-sky wisps (zero noisy distant island clutter!)
  useEffect(() => {
    const skyCanvas = skyCanvasRef.current;
    if (!skyCanvas || backdropSize.w === 0 || backdropSize.h === 0) return;
    const skyCtx = skyCanvas.getContext('2d');
    if (!skyCtx) return;

    const pal = readSkyPalette();
    const bw = backdropSize.w;
    const bh = backdropSize.h;
    skyCanvas.width = bw;
    skyCanvas.height = bh;
    skyCtx.imageSmoothingEnabled = false;
    skyCtx.clearRect(0, 0, bw, bh);

    if (bw >= 920) {
      drawCloudCluster(
        skyCtx,
        [
          { cx: bw * 0.09, cy: bh * 0.72, rx: 42, ry: 12 },
          { cx: bw * 0.14, cy: bh * 0.70, rx: 30, ry: 12 },
        ],
        pal,
        'ghost',
      );
      drawCloudCluster(
        skyCtx,
        [
          { cx: bw * 0.88, cy: bh * 0.76, rx: 48, ry: 12 },
          { cx: bw * 0.93, cy: bh * 0.74, rx: 30, ry: 12 },
        ],
        pal,
        'ghost',
      );
    }
  }, [backdropSize, inkRevision]);

  // Main sleek floating island canvases
  useEffect(() => {
    const farCanvas = farCanvasRef.current;
    const mainCanvas = mainCanvasRef.current;
    const satCanvas = satCanvasRef.current;
    if (
      !farCanvas ||
      !mainCanvas ||
      !satCanvas ||
      geom.w === 0 ||
      geom.h === 0 ||
      geom.platW === 0
    ) {
      return;
    }

    const farCtx = farCanvas.getContext('2d');
    const mainCtx = mainCanvas.getContext('2d');
    const satCtx = satCanvas.getContext('2d');
    if (!farCtx || !mainCtx || !satCtx) return;

    const pal = readSkyPalette();
    const { w, h, platLeft, platW } = geom;
    const isCompact = w < 640;
    const frame = computeIslandFrame(geom);
    const {
      topY,
      frontBaseY,
      islandLeft,
      islandW,
      cliffTopY,
      maxCliffDrop,
      rimPad,
      rowEdges,
    } = frame;

    farCanvas.width = w;
    farCanvas.height = h;
    mainCanvas.width = w;
    mainCanvas.height = h;
    satCanvas.width = w;
    satCanvas.height = h;

    farCtx.imageSmoothingEnabled = false;
    mainCtx.imageSmoothingEnabled = false;
    satCtx.imageSmoothingEnabled = false;

    farCtx.clearRect(0, 0, w, h);
    mainCtx.clearRect(0, 0, w, h);
    satCtx.clearRect(0, 0, w, h);

    // Subtle single mist tuft tucked cleanly beneath the tapered keel
    const cloudY = cliffTopY + Math.round(maxCliffDrop * 0.62);
    drawCloudCluster(
      farCtx,
      [
        { cx: islandLeft + islandW * 0.24, cy: cloudY, rx: isCompact ? 30 : 42, ry: isCompact ? 6 : 12 },
        { cx: islandLeft + islandW * 0.74, cy: cloudY + UNIT, rx: isCompact ? 34 : 48, ry: isCompact ? 6 : 12 },
      ],
      pal,
      'ghost',
    );

    // ------------------------------------------------------------------------
    // LAYER 2A: Slender, Bevelled 3D Top Deck + Crisp Clean Zone
    // ------------------------------------------------------------------------
    const innerTopY = topY + UNIT * 2;

    for (let y = topY; y < frontBaseY; y += UNIT) {
      const { lx, rx } = rowEdges(y);
      const rowW = rx - lx;
      if (rowW < UNIT * 6) continue;

      if (y === topY) {
        mainCtx.fillStyle = pal.mid;
        mainCtx.fillRect(lx, y, rowW, UNIT);
        continue;
      }

      mainCtx.fillStyle = pal.pale;
      mainCtx.fillRect(lx, y, rowW, UNIT);

      mainCtx.fillStyle = pal.mid;
      mainCtx.fillRect(lx, y, DITHER, UNIT);
      mainCtx.fillRect(rx - DITHER, y, DITHER, UNIT);

      if (y >= innerTopY && y < frontBaseY - UNIT) {
        const innerL = lx + rimPad;
        const innerR = rx - rimPad;
        const innerW = innerR - innerL;
        if (innerW >= UNIT * 4) {
          mainCtx.fillStyle = pal.bgPage;
          mainCtx.fillRect(innerL, y, innerW, UNIT);
        }
      }
    }

    // Tapered front lip (bevelled cleanly inward on both flanks)
    const lipInset = isCompact ? UNIT * 2 : UNIT * 3;
    const lipX = islandLeft + lipInset;
    const lipW = Math.max(UNIT * 10, islandW - lipInset * 2);

    mainCtx.fillStyle = pal.pale;
    mainCtx.fillRect(lipX, frontBaseY, lipW, UNIT);
    mainCtx.fillStyle = pal.mid;
    mainCtx.fillRect(lipX + UNIT, frontBaseY + UNIT, Math.max(UNIT * 8, lipW - UNIT * 2), UNIT);
    mainCtx.fillStyle = pal.bgPage;
    mainCtx.fillRect(
      snap(platLeft + UNIT * 2, UNIT),
      frontBaseY,
      Math.max(UNIT * 4, snap(platW - UNIT * 4, UNIT)),
      DITHER,
    );

    // ------------------------------------------------------------------------
    // LAYER 2B — Sleek, Tapered Asymmetrical Floating Cliff Underside
    // ------------------------------------------------------------------------
    const colCount = Math.max(8, Math.floor(islandW / UNIT));
    const colDepths: number[] = new Array(colCount);

    for (let i = 0; i < colCount; i++) {
      const u = i / Math.max(1, colCount - 1);
      const raw = sampleCliffDepthNorm(u);
      colDepths[i] = raw <= 0.02 ? 0 : Math.max(UNIT * 2, snap(raw * maxCliffDrop, UNIT));
    }

    for (let i = 0; i < colCount; i++) {
      const colH = colDepths[i];
      if (colH <= 0) continue;

      const x = islandLeft + i * UNIT;
      const prevH = i > 0 ? colDepths[i - 1] : 0;
      const nextH = i < colCount - 1 ? colDepths[i + 1] : 0;
      const u = i / Math.max(1, colCount - 1);

      const band1H = Math.min(colH, snap(colH * 0.3, UNIT));
      const band2H = Math.min(colH, snap(colH * 0.65, UNIT));

      mainCtx.fillStyle = pal.mid;
      mainCtx.fillRect(x, cliffTopY, UNIT, colH);

      if (band2H > band1H) {
        fillBayerRect(
          mainCtx,
          x,
          cliffTopY + band1H,
          UNIT,
          band2H - band1H,
          pal.mid,
          pal.deep,
          u > 0.54 ? 0.5 : 0.25,
          DITHER,
        );
      }

      if (colH > band2H) {
        const lowerY = cliffTopY + band2H;
        const lowerH = colH - band2H;
        if (u < 0.48 && lowerH > UNIT * 2) {
          fillBayerRect(mainCtx, x, lowerY, UNIT, UNIT * 2, pal.mid, pal.deep, 0.5, DITHER);
          mainCtx.fillStyle = pal.deep;
          mainCtx.fillRect(x, lowerY + UNIT * 2, UNIT, lowerH - UNIT * 2);
        } else {
          mainCtx.fillStyle = pal.deep;
          mainCtx.fillRect(x, lowerY, UNIT, lowerH);
        }
      }

      if (colH > nextH) {
        const shadowStart = cliffTopY + Math.max(UNIT, nextH - UNIT);
        const shadowH = cliffTopY + colH - shadowStart;
        if (shadowH > 0) {
          fillBayerRect(mainCtx, x, shadowStart, UNIT, shadowH, null, pal.deep, 0.75, DITHER);
        }
      }

      if (colH > prevH) {
        const litStart = cliffTopY + Math.max(0, prevH);
        const litH = Math.min(colH - Math.max(0, prevH), Math.max(UNIT, snap(colH * 0.5, UNIT)));
        if (litH > 0) {
          mainCtx.fillStyle = pal.pale;
          mainCtx.fillRect(x, litStart, DITHER, litH);
        }
      }
    }

    // ------------------------------------------------------------------------
    // LAYER 3: 2 Crisp Buoyant Detached Floating Pebbles
    // ------------------------------------------------------------------------
    const pebbleGap = isCompact ? UNIT * 3 : UNIT * 4;
    const frag1X = islandLeft + islandW * 0.26;
    const frag1Y = cliffTopY + snap(sampleCliffDepthNorm(0.26) * maxCliffDrop, UNIT) + pebbleGap;
    drawDetachedRockChunk(satCtx, frag1X, frag1Y, isCompact ? 18 : 24, isCompact ? 12 : 18, pal);

    const frag2X = islandLeft + islandW * 0.66;
    const frag2Y = cliffTopY + snap(sampleCliffDepthNorm(0.66) * maxCliffDrop, UNIT) + pebbleGap;
    drawDetachedRockChunk(satCtx, frag2X, frag2Y, isCompact ? 18 : 24, 12, pal);
  }, [geom, inkRevision]);

  const playState = inView ? 'running' : 'paused';

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
      {/* Calm distant sky wisps (zero background clutter) */}
      <div
        ref={skyBackdropRef}
        className="pointer-events-none absolute left-1/2 top-0 -bottom-10 w-screen max-w-[1920px] -translate-x-1/2"
      >
        <div ref={skyWrapRef} className="pointer-events-none absolute inset-0">
          <div
            className="island-far-drift pointer-events-none h-full w-full"
            style={{ animationPlayState: playState }}
          >
            <canvas
              ref={skyCanvasRef}
              className="block h-full w-full"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
        </div>
      </div>

      {/* Subtle under-keel cloud wisps */}
      <div ref={farWrapRef} className="pointer-events-none absolute inset-0">
        <div
          className="island-cloud-drift pointer-events-none h-full w-full"
          style={{ animationPlayState: playState }}
        >
          <canvas
            ref={farCanvasRef}
            className="block h-full w-full"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>
      </div>

      {/* Main bevelled plateau & sleek tapered cliff keel */}
      <div className="pointer-events-none absolute inset-0">
        <canvas
          ref={mainCanvasRef}
          className="block h-full w-full"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>

      {/* 2 Buoyant floating pebbles */}
      <div ref={satWrapRef} className="pointer-events-none absolute inset-0">
        <div
          className="island-fragment-bob pointer-events-none h-full w-full"
          style={{ animationPlayState: playState }}
        >
          <canvas
            ref={satCanvasRef}
            className="block h-full w-full"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>
      </div>
    </div>
  );
}

export { FloatingIslandCanvas as FloatingIslandUnderside };
