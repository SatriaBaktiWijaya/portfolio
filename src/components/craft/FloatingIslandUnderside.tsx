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
 * Single source of truth for the floating island's pixel-snapped frame geometry,
 * shared by both FloatingIslandCanvas and IslandFloraOverlay so plants sit flush on the rim.
 */
export function computeIslandFrame(geom: StageGeometry): IslandFrame {
  const { w, h, platLeft, platTop, platW, platH } = geom;
  const isWide = w >= 760;
  const cx = snap(platLeft + platW / 2, UNIT);
  const topY = snap(Math.max(UNIT * 2, platTop - UNIT * 2), UNIT);
  const frontBaseY = snap(platTop + platH + 14, UNIT);
  const plateauH = Math.max(UNIT * 12, frontBaseY - topY);

  const halfWBack = platW * 0.48;
  const halfWFront = platW * 0.54 + (isWide ? 24 : 12);
  const islandLeft = snap(Math.max(UNIT * 2, cx - halfWFront - (isWide ? UNIT * 2 : 0)), UNIT);
  const islandRight = snap(Math.min(w - UNIT * 2, cx + halfWFront + (isWide ? UNIT : 0)), UNIT);
  const islandW = Math.max(UNIT * 16, islandRight - islandLeft);

  const cliffTopY = frontBaseY + UNIT * 2;
  const maxCliffDrop = Math.max(UNIT * 12, snap(h - cliffTopY - UNIT * 9, UNIT));
  const rimPad = isWide ? UNIT * 4 : UNIT * 2;

  const rowEdges = (y: number) => {
    const v = Math.max(0, Math.min(1, (y - topY) / plateauH));
    const perspHalf = halfWBack + (halfWFront - halfWBack) * v;
    const leftTerrace = v > 0.45 ? (isWide ? UNIT * 2 : UNIT) : 0;
    const rightTerrace = v > 0.62 ? (isWide ? UNIT : 0) : 0;
    const chamfer = v < 0.08 ? (v < 0.04 ? UNIT * 2 : UNIT) : 0;

    const lx = snap(Math.max(islandLeft, cx - perspHalf - leftTerrace + chamfer), UNIT);
    const rx = snap(Math.min(islandRight, cx + perspHalf + rightTerrace - chamfer), UNIT);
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
 * Draws an organic stair-stepped pixel cloud cluster with Hero-matched 4x4 Bayer rims.
 */
function drawCloudCluster(
  ctx: CanvasRenderingContext2D,
  puffs: readonly PuffSpec[],
  pal: SkyPalette,
  mode: 'white' | 'pale' | 'ghost' = 'white',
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
        ctx.fillStyle = mode === 'pale' ? pal.pale : pal.bgPage;
        ctx.fillRect(cx - hw, cy + dy, hw * 2, UNIT);
      }
    }
  }
}

/**
 * Draws a ghostly, atmospheric distant floating island shadow/silhouette
 * using pure Sky-Blue Bayer dithering so it creates rich depth without stealing focus.
 */
function drawDistantIslandSilhouette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  w: number,
  depth: number,
  pal: SkyPalette,
  tier: 'far' | 'mid',
  hasSpire = false,
): void {
  const sw = Math.max(UNIT * 6, snap(w, UNIT));
  const x0 = snap(cx - sw / 2, UNIT);
  const y0 = snap(topY, UNIT);
  const rows = Math.max(3, Math.round(depth / UNIT));

  // Optional tiny distant keep/tower silhouette hinting at other floating islands in the sky kingdom
  if (hasSpire) {
    const spireX = snap(cx - sw * 0.14, UNIT);
    const spireW = UNIT * 2;
    const spireH = UNIT * 3;
    fillBayerRect(ctx, spireX, y0 - spireH, spireW, spireH, null, pal.pale, tier === 'mid' ? 0.75 : 0.5, DITHER);
    fillBayerRect(ctx, spireX + DITHER, y0 - spireH - UNIT, UNIT, UNIT, null, pal.pale, 0.5, DITHER);
    // Tiny secondary battlement beside spire
    fillBayerRect(ctx, spireX + UNIT * 2, y0 - UNIT * 2, UNIT * 2, UNIT * 2, null, pal.pale, 0.5, DITHER);
  }

  // Flat distant plateau top edge
  if (tier === 'mid') {
    ctx.fillStyle = pal.pale;
    ctx.fillRect(x0, y0, sw, UNIT);
    fillBayerRect(ctx, x0 + UNIT, y0 + UNIT, Math.max(UNIT * 2, sw - UNIT * 2), UNIT, pal.pale, pal.mid, 0.25, DITHER);
  } else {
    fillBayerRect(ctx, x0, y0, sw, UNIT, null, pal.pale, 0.5, DITHER);
  }

  // Asymmetrical tapered rock shadow underneath
  for (let r = tier === 'mid' ? 2 : 1; r < rows; r++) {
    const t = r / rows;
    const crag = r % 2 === 1 ? -UNIT : 0;
    const rowW = Math.max(UNIT, snap(sw * (1 - t * 0.84) + crag, UNIT));
    const driftX = Math.round((t * 0.18 - 0.06) * sw / UNIT) * UNIT;
    const rx = snap(cx - rowW / 2 + driftX, UNIT);
    const ry = y0 + r * UNIT;

    if (tier === 'mid') {
      const ratio = t > 0.6 ? 0.5 : 0.25;
      fillBayerRect(ctx, rx, ry, rowW, UNIT, pal.pale, pal.mid, ratio, DITHER);
    } else {
      const ratio = t > 0.65 ? 0.25 : 0.5;
      fillBayerRect(ctx, rx, ry, rowW, UNIT, null, pal.pale, ratio, DITHER);
    }
  }
}

/**
 * Hand-sculpted, asymmetrical floating cliff underside profile (normalized 0..1 across island width).
 * Quantized into chunky horizontal rock strata steps — no repetitive inverted triangles.
 */
const CLIFF_PROFILE_KEYS: ReadonlyArray<readonly [u: number, depth: number]> = [
  [0.0, 0.14],
  [0.04, 0.30],
  [0.09, 0.44],
  [0.14, 0.54],
  [0.19, 0.54],
  [0.23, 0.42],
  [0.26, 0.48],
  [0.30, 0.72],
  [0.34, 0.90],
  [0.37, 1.0],
  [0.42, 1.0],
  [0.46, 0.86],
  [0.50, 0.70],
  [0.54, 0.56],
  [0.60, 0.52],
  [0.65, 0.58],
  [0.70, 0.70],
  [0.75, 0.74],
  [0.80, 0.66],
  [0.85, 0.46],
  [0.91, 0.32],
  [0.96, 0.22],
  [1.0, 0.12],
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
  return 0.14;
}

/**
 * Draws a chunky, asymmetrical detached floating rock fragment with sunlit top ledge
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
      if (rowW >= UNIT * 3) {
        ctx.fillStyle = pal.mid;
        ctx.fillRect(rx + rowW - UNIT, ry, UNIT, UNIT);
      }
      continue;
    }

    ctx.fillStyle = r === rows - 1 ? pal.deep : pal.mid;
    ctx.fillRect(rx, ry, rowW, UNIT);

    if (r < rows - 1 && rowW >= UNIT * 2) {
      const shW = Math.max(UNIT, snap(rowW * (0.4 + t * 0.25), UNIT));
      fillBayerRect(ctx, rx + rowW - shW, ry, shW, UNIT, null, pal.deep, 0.5, DITHER);
      ctx.fillStyle = pal.pale;
      ctx.fillRect(rx, ry, DITHER, UNIT);
    }
  }
}

/**
 * Multi-depth 5-Plane Parallax Floating Sky Island Canvas:
 * - Plane 1 (skyWrapRef, speed +44): Full-bleed far distant floating island shadows & wispy clouds
 * - Plane 2 (midSkyWrapRef, speed +28): Full-bleed mid-far floating island silhouettes & airy clouds
 * - Plane 3 (farWrapRef, speed +18): Under-cliff Hero-style pixel cloud wisps drifting behind the cliff
 * - Plane 4 (mainCanvasRef, speed 0): 3D-perspective top plateau + contour Clean Zone + organic cliff
 * - Plane 5 (satWrapRef, speed -12): 3 buoyant detached floating rock fragments with gentle bobbing
 */
export function FloatingIslandCanvas({ stageRef, plateauRef }: FloatingIslandCanvasProps) {
  const skyBackdropRef = useRef<HTMLDivElement | null>(null);
  const skyWrapRef = useRef<HTMLDivElement | null>(null);
  const midSkyWrapRef = useRef<HTMLDivElement | null>(null);
  const farWrapRef = useRef<HTMLDivElement | null>(null);
  const satWrapRef = useRef<HTMLDivElement | null>(null);

  const skyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const midSkyCanvasRef = useRef<HTMLCanvasElement | null>(null);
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

  // Pause CSS ambient drift & bobbing animations when scrolled away from the floating island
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

    const measure = () => {
      const stageRect = stageEl.getBoundingClientRect();
      const platRect = platEl.getBoundingClientRect();
      const next: StageGeometry = {
        w: Math.round(stageEl.clientWidth),
        h: Math.round(stageEl.clientHeight),
        platLeft: Math.round(platRect.left - stageRect.left),
        platTop: Math.round(platRect.top - stageRect.top),
        platW: Math.round(platRect.width),
        platH: Math.round(platRect.height),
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

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stageEl);
    ro.observe(platEl);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [stageRef, plateauRef]);

  // Real 5-plane aerial depth parallax (positive = slower/farther, negative = closer/buoyant)
  useDescendingParallax(stageRef, [
    { ref: skyWrapRef, speed: 44 },
    { ref: midSkyWrapRef, speed: 28 },
    { ref: farWrapRef, speed: 18 },
    { ref: satWrapRef, speed: -12 },
  ]);

  // Full-bleed distant floating island shadows & clouds backdrop
  useEffect(() => {
    const skyCanvas = skyCanvasRef.current;
    const midSkyCanvas = midSkyCanvasRef.current;
    if (!skyCanvas || !midSkyCanvas || backdropSize.w === 0 || backdropSize.h === 0) return;

    const skyCtx = skyCanvas.getContext('2d');
    const midCtx = midSkyCanvas.getContext('2d');
    if (!skyCtx || !midCtx) return;

    const pal = readSkyPalette();
    const bw = backdropSize.w;
    const bh = backdropSize.h;
    const isDesktop = bw >= 920;

    skyCanvas.width = bw;
    skyCanvas.height = bh;
    midSkyCanvas.width = bw;
    midSkyCanvas.height = bh;

    skyCtx.imageSmoothingEnabled = false;
    midCtx.imageSmoothingEnabled = false;

    skyCtx.clearRect(0, 0, bw, bh);
    midCtx.clearRect(0, 0, bw, bh);

    if (isDesktop) {
      // Plane 1 (Farthest & slowest): ghostly distant sky islands + wispy clouds on outer flanks
      drawCloudCluster(
        skyCtx,
        [
          { cx: bw * 0.08, cy: bh * 0.14, rx: 54, ry: 18 },
          { cx: bw * 0.13, cy: bh * 0.12, rx: 42, ry: 18 },
          { cx: bw * 0.18, cy: bh * 0.16, rx: 30, ry: 12 },
        ],
        pal,
        'ghost',
      );
      drawCloudCluster(
        skyCtx,
        [
          { cx: bw * 0.84, cy: bh * 0.16, rx: 48, ry: 18 },
          { cx: bw * 0.90, cy: bh * 0.14, rx: 60, ry: 18 },
        ],
        pal,
        'ghost',
      );
      drawCloudCluster(
        skyCtx,
        [
          { cx: bw * 0.12, cy: bh * 0.84, rx: 60, ry: 18 },
          { cx: bw * 0.19, cy: bh * 0.82, rx: 42, ry: 12 },
        ],
        pal,
        'ghost',
      );

      // Far-left high floating island silhouette (with tiny spire echo of Sky Kingdom)
      drawDistantIslandSilhouette(skyCtx, bw * 0.075, bh * 0.25, 102, 54, pal, 'far', true);
      // Far-right mid-high floating island silhouette
      drawDistantIslandSilhouette(skyCtx, bw * 0.925, bh * 0.28, 84, 42, pal, 'far', false);
      // Far-right lower trailing island shadow
      drawDistantIslandSilhouette(skyCtx, bw * 0.90, bh * 0.78, 72, 36, pal, 'far', false);

      // Plane 2 (Mid-far): slightly clearer distant island silhouettes + pebbles & soft clouds
      drawDistantIslandSilhouette(midCtx, bw * 0.085, bh * 0.56, 84, 42, pal, 'mid', false);
      drawDistantIslandSilhouette(midCtx, bw * 0.045, bh * 0.65, 36, 18, pal, 'far', false);

      drawDistantIslandSilhouette(midCtx, bw * 0.915, bh * 0.52, 96, 48, pal, 'mid', true);
      drawDistantIslandSilhouette(midCtx, bw * 0.955, bh * 0.64, 36, 18, pal, 'far', false);

      drawCloudCluster(
        midCtx,
        [
          { cx: bw * 0.79, cy: bh * 0.85, rx: 48, ry: 12 },
          { cx: bw * 0.85, cy: bh * 0.83, rx: 42, ry: 18 },
        ],
        pal,
        'ghost',
      );
    } else {
      // Tablet / Mobile compact outer atmospheric silhouettes (zero clutter over heatmap)
      drawCloudCluster(
        skyCtx,
        [
          { cx: bw * 0.14, cy: bh * 0.08, rx: 42, ry: 12 },
          { cx: bw * 0.22, cy: bh * 0.09, rx: 30, ry: 12 },
        ],
        pal,
        'ghost',
      );
      drawCloudCluster(
        skyCtx,
        [
          { cx: bw * 0.84, cy: bh * 0.11, rx: 42, ry: 12 },
        ],
        pal,
        'ghost',
      );
      drawDistantIslandSilhouette(midCtx, bw * 0.14, bh * 0.86, 66, 30, pal, 'mid', false);
      drawDistantIslandSilhouette(midCtx, bw * 0.88, bh * 0.82, 54, 24, pal, 'far', true);
    }
  }, [backdropSize, inkRevision]);

  // Main floating island stage canvases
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
    const frame = computeIslandFrame(geom);
    const {
      isWide,
      topY,
      frontBaseY,
      islandLeft,
      islandRight,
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

    // ------------------------------------------------------------------------
    // LAYER 3 — Organic Hero-Style Pixel Cloud Wisps (strictly beneath & behind cliff)
    // ------------------------------------------------------------------------
    const leftCloudY = cliffTopY + Math.round(maxCliffDrop * 0.42);
    const rightCloudY = cliffTopY + Math.round(maxCliffDrop * 0.56);

    drawCloudCluster(
      farCtx,
      [
        { cx: islandLeft + islandW * 0.08, cy: leftCloudY, rx: 54, ry: 18 },
        { cx: islandLeft + islandW * 0.16, cy: leftCloudY - UNIT, rx: 42, ry: 18 },
        { cx: islandLeft + islandW * 0.24, cy: leftCloudY + UNIT, rx: 36, ry: 12 },
      ],
      pal,
      'pale',
    );

    drawCloudCluster(
      farCtx,
      [
        { cx: islandLeft + islandW * 0.72, cy: rightCloudY + UNIT, rx: 48, ry: 18 },
        { cx: islandLeft + islandW * 0.82, cy: rightCloudY, rx: 60, ry: 24 },
        { cx: islandLeft + islandW * 0.91, cy: rightCloudY + UNIT, rx: 42, ry: 18 },
      ],
      pal,
      'pale',
    );

    // Soft companion cloud bank peeking below the deep keel
    drawCloudCluster(
      farCtx,
      [
        { cx: islandLeft + islandW * 0.40, cy: cliffTopY + maxCliffDrop + UNIT, rx: 48, ry: 12 },
        { cx: islandLeft + islandW * 0.49, cy: cliffTopY + maxCliffDrop, rx: 36, ry: 12 },
      ],
      pal,
      'ghost',
    );

    // ------------------------------------------------------------------------
    // LAYER 4A — Organic Asymmetrical 3D Top Plateau + Contour-Following Clean Zone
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
      mainCtx.fillRect(lx, y, UNIT, UNIT);
      mainCtx.fillRect(rx - UNIT, y, UNIT, UNIT);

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

    mainCtx.fillStyle = pal.pale;
    mainCtx.fillRect(islandLeft, frontBaseY, islandW, UNIT);
    mainCtx.fillStyle = pal.mid;
    mainCtx.fillRect(islandLeft, frontBaseY + UNIT, islandW, UNIT);
    mainCtx.fillStyle = pal.bgPage;
    mainCtx.fillRect(
      snap(platLeft, UNIT),
      frontBaseY,
      Math.max(UNIT * 4, snap(platW, UNIT)),
      DITHER,
    );

    // ------------------------------------------------------------------------
    // LAYER 4B — One Organic, Asymmetrical Floating Cliff Underside
    // ------------------------------------------------------------------------
    const colCount = Math.max(8, Math.floor(islandW / UNIT));
    const colDepths: number[] = new Array(colCount);

    for (let i = 0; i < colCount; i++) {
      const u = i / Math.max(1, colCount - 1);
      const d = snap(sampleCliffDepthNorm(u) * maxCliffDrop, UNIT);
      colDepths[i] = Math.max(UNIT * 2, d);
    }

    for (let i = 0; i < colCount; i++) {
      const x = islandLeft + i * UNIT;
      const colH = colDepths[i];
      const prevH = i > 0 ? colDepths[i - 1] : 0;
      const nextH = i < colCount - 1 ? colDepths[i + 1] : 0;
      const u = i / Math.max(1, colCount - 1);

      const band1H = Math.min(colH, snap(colH * 0.28, UNIT));
      const band2H = Math.min(colH, snap(colH * 0.62, UNIT));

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
          u > 0.56 ? 0.5 : 0.25,
          DITHER,
        );
      }

      if (colH > band2H) {
        const lowerY = cliffTopY + band2H;
        const lowerH = colH - band2H;
        if (u < 0.45 && lowerH > UNIT * 2) {
          fillBayerRect(mainCtx, x, lowerY, UNIT, UNIT * 2, pal.mid, pal.deep, 0.5, DITHER);
          mainCtx.fillStyle = pal.deep;
          mainCtx.fillRect(x, lowerY + UNIT * 2, UNIT, lowerH - UNIT * 2);
        } else {
          mainCtx.fillStyle = pal.deep;
          mainCtx.fillRect(x, lowerY, UNIT, lowerH);
        }
      }

      if (colH > nextH) {
        const shadowStart = cliffTopY + Math.max(UNIT, nextH - UNIT * 2);
        const shadowH = cliffTopY + colH - shadowStart;
        if (shadowH > 0) {
          fillBayerRect(mainCtx, x, shadowStart, UNIT, shadowH, null, pal.deep, 0.75, DITHER);
        }
      }

      if (colH > prevH) {
        const litStart = cliffTopY + Math.max(0, prevH);
        const litH = Math.min(colH - Math.max(0, prevH), Math.max(UNIT, snap(colH * 0.55, UNIT)));
        if (litH > 0) {
          mainCtx.fillStyle = pal.pale;
          mainCtx.fillRect(x, litStart, DITHER, litH);
        }
      }

      if (colH >= UNIT * 7 && i % 2 === 0) {
        const ledgeY = cliffTopY + snap(colH * 0.36, UNIT);
        mainCtx.fillStyle = u < 0.5 ? pal.pale : pal.deep;
        mainCtx.fillRect(x, ledgeY, UNIT, DITHER);
      }
    }

    // ------------------------------------------------------------------------
    // LAYER 5 — 3 Organic Detached Floating Rock Fragments (closer parallax plane)
    // ------------------------------------------------------------------------
    const frag1X = islandLeft + islandW * 0.14;
    const frag1Y = cliffTopY + snap(sampleCliffDepthNorm(0.14) * maxCliffDrop, UNIT) + UNIT * 4;
    drawDetachedRockChunk(satCtx, frag1X, frag1Y, 36, 24, pal);

    const frag2X = islandLeft + islandW * 0.62;
    const frag2Y = cliffTopY + snap(sampleCliffDepthNorm(0.62) * maxCliffDrop, UNIT) + UNIT * 5;
    drawDetachedRockChunk(satCtx, frag2X, frag2Y, 30, 18, pal);

    if (isWide) {
      const frag3X = Math.min(w - UNIT * 4, islandRight + UNIT * 4);
      const frag3Y = cliffTopY + UNIT * 3;
      drawDetachedRockChunk(satCtx, frag3X, frag3Y, 24, 18, pal);
    } else {
      const frag3X = islandLeft + islandW * 0.87;
      const frag3Y = cliffTopY + snap(sampleCliffDepthNorm(0.87) * maxCliffDrop, UNIT) + UNIT * 4;
      drawDetachedRockChunk(satCtx, frag3X, frag3Y, 24, 18, pal);
    }
  }, [geom, inkRevision]);

  const playState = inView ? 'running' : 'paused';

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
      {/* Full-bleed atmospheric distant floating islands & drifting clouds backdrop */}
      <div
        ref={skyBackdropRef}
        className="pointer-events-none absolute left-1/2 -top-44 sm:-top-56 -bottom-16 w-screen max-w-[1920px] -translate-x-1/2"
      >
        {/* Plane 1: Farthest floating island silhouettes & wispy sky clouds */}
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

        {/* Plane 2: Mid-far floating island shadows & companion clouds */}
        <div ref={midSkyWrapRef} className="pointer-events-none absolute inset-0">
          <div
            className="island-cloud-drift pointer-events-none h-full w-full"
            style={{ animationPlayState: playState }}
          >
            <canvas
              ref={midSkyCanvasRef}
              className="block h-full w-full"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
        </div>
      </div>

      {/* Plane 3: Hero-style pixel cloud wisps drifting behind/beneath main cliff */}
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

      {/* Plane 4: 3D-perspective top plateau & organic asymmetrical floating cliff underside */}
      <div className="pointer-events-none absolute inset-0">
        <canvas
          ref={mainCanvasRef}
          className="block h-full w-full"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>

      {/* Plane 5: Detached floating rock fragments with close buoyancy parallax & bob */}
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
