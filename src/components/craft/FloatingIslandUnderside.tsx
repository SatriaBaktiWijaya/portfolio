import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  DITHER,
  fillBayerRect,
  readSkyPalette,
  snap,
  UNIT,
  useDescendingParallax,
  useInkRevision,
  type SkyPalette,
} from './pixelSkyEngine';

export interface FloatingIslandCanvasProps {
  stageRef: RefObject<HTMLDivElement | null>;
  plateauRef: RefObject<HTMLDivElement | null>;
}

interface StageGeometry {
  w: number;
  h: number;
  platLeft: number;
  platTop: number;
  platW: number;
  platH: number;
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
  softPaleCore = false,
): void {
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
      fillBayerRect(ctx, cx - hw, cy + dy, hw * 2, UNIT, null, pal.pale, 0.5, DITHER);
    }
  }

  const corePath = new Path2D();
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
      corePath.rect(cx - hw, cy + dy, hw * 2, UNIT);
    }
  }
  ctx.fillStyle = softPaleCore ? pal.pale : pal.bgPage;
  ctx.fill(corePath);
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

function sampleCliffDepthNorm(u: number): number {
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
 * Hybrid 3D-Perspective Floating Sky Island Canvas:
 * - Layer 1 (farWrapRef): Hero-style pixel cloud wisps drifting strictly beneath/behind the cliff
 * - Layer 2A (mainCanvasRef top): 3D-perspective organic ground plateau with crisp pure-white Clean Zone under the tilted tiles
 * - Layer 2B (mainCanvasRef bottom): One hand-sculpted asymmetrical stair-stepped floating cliff underside
 * - Layer 3 (satWrapRef): 3 detached floating rock fragments with buoyancy parallax & gentle bobbing
 */
export function FloatingIslandCanvas({ stageRef, plateauRef }: FloatingIslandCanvasProps) {
  const farWrapRef = useRef<HTMLDivElement | null>(null);
  const satWrapRef = useRef<HTMLDivElement | null>(null);
  const farCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const satCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [geom, setGeom] = useState<StageGeometry>({
    w: 0,
    h: 0,
    platLeft: 0,
    platTop: 0,
    platW: 0,
    platH: 0,
  });

  const inkRevision = useInkRevision();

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

  useDescendingParallax(stageRef, [
    { ref: farWrapRef, speed: 22 },
    { ref: satWrapRef, speed: 14 },
  ]);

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
    const { w, h, platLeft, platTop, platW, platH } = geom;
    const isWide = w >= 760;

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

    // 3D-perspective top ground plateau dimensions around plateauRef
    const cx = snap(platLeft + platW / 2, UNIT);
    const topY = snap(Math.max(UNIT * 2, platTop - 28), UNIT);
    const frontBaseY = snap(platTop + platH + 16, UNIT);
    const plateauH = Math.max(UNIT * 12, frontBaseY - topY);

    const halfWBack = platW * 0.46;
    const halfWFront = platW * 0.56 + (isWide ? 36 : 16);
    const islandLeft = snap(Math.max(UNIT * 2, cx - halfWFront), UNIT);
    const islandRight = snap(Math.min(w - UNIT * 2, cx + halfWFront), UNIT);
    const islandW = Math.max(UNIT * 16, islandRight - islandLeft);

    const cliffTopY = frontBaseY + UNIT * 2;
    const maxCliffDrop = Math.max(UNIT * 12, snap(h - cliffTopY - UNIT * 9, UNIT));

    // ------------------------------------------------------------------------
    // LAYER 1 — Organic Hero-Style Pixel Cloud Wisps (strictly beneath & behind cliff)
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
      true,
    );

    drawCloudCluster(
      farCtx,
      [
        { cx: islandLeft + islandW * 0.72, cy: rightCloudY + UNIT, rx: 48, ry: 18 },
        { cx: islandLeft + islandW * 0.82, cy: rightCloudY, rx: 60, ry: 24 },
        { cx: islandLeft + islandW * 0.91, cy: rightCloudY + UNIT, rx: 42, ry: 18 },
      ],
      pal,
      true,
    );

    // ------------------------------------------------------------------------
    // LAYER 2A — Organic 3D-Perspective Top Ground Plateau (Clean pure-white inner zone)
    // ------------------------------------------------------------------------
    const shorePad = isWide ? UNIT * 4 : UNIT * 2;
    const innerTopY = snap(platTop - UNIT, UNIT);

    for (let y = topY; y < frontBaseY; y += UNIT) {
      const v = Math.max(0, Math.min(1, (y - topY) / plateauH));
      const perspHalf = halfWBack + (halfWFront - halfWBack) * v;
      const lobeL =
        Math.sin(v * Math.PI) * (isWide ? 24 : 10) + Math.sin(v * Math.PI * 2.4) * 6;
      const lobeR =
        Math.sin(v * Math.PI) * (isWide ? 28 : 10) + Math.cos(v * Math.PI * 2.1) * 8;

      let cornerFactor = 1;
      if (v < 0.14) {
        const t = v / 0.14;
        cornerFactor = 0.78 + 0.22 * Math.sqrt(t);
      }

      const lx = snap(Math.max(islandLeft, cx - (perspHalf + lobeL) * cornerFactor), UNIT);
      const rx = snap(Math.min(islandRight, cx + (perspHalf + lobeR) * cornerFactor), UNIT);
      const rowW = rx - lx;
      if (rowW < UNIT * 4) continue;

      if (y === topY) {
        // Clean unbroken back shoreline rim
        mainCtx.fillStyle = pal.mid;
        mainCtx.fillRect(lx, y, rowW, UNIT);
        continue;
      }

      // Sunlit sky-pale outer island shore wings
      mainCtx.fillStyle = pal.pale;
      mainCtx.fillRect(lx, y, rowW, UNIT);

      // Crisp 1-UNIT outer shoreline edge on left & right flanks
      mainCtx.fillStyle = pal.mid;
      mainCtx.fillRect(lx, y, UNIT, UNIT);
      mainCtx.fillRect(rx - UNIT, y, UNIT, UNIT);

      // Solid pure white Clean Zone directly beneath the 3D contribution grid (zero noisy dithering!)
      if (y >= innerTopY) {
        const innerL = Math.max(lx + shorePad, snap(platLeft, UNIT));
        const innerR = Math.min(rx - shorePad, snap(platLeft + platW, UNIT));
        const innerW = innerR - innerL;
        if (innerW >= UNIT * 4) {
          mainCtx.fillStyle = pal.bgPage;
          mainCtx.fillRect(innerL, y, innerW, UNIT);
        }
      }
    }

    // Continuous sunlit stone brow immediately bridging the 3D plateau into the organic cliff
    mainCtx.fillStyle = pal.pale;
    mainCtx.fillRect(islandLeft, frontBaseY, islandW, UNIT);
    mainCtx.fillStyle = pal.mid;
    mainCtx.fillRect(islandLeft, frontBaseY + UNIT, islandW, UNIT);
    // Crisp top sunlit highlight along the front plateau lip
    mainCtx.fillStyle = pal.bgPage;
    mainCtx.fillRect(
      snap(platLeft, UNIT),
      frontBaseY,
      Math.max(UNIT * 4, snap(platW, UNIT)),
      DITHER,
    );

    // ------------------------------------------------------------------------
    // LAYER 2B — One Organic, Asymmetrical Floating Cliff Underside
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
    // LAYER 3 — 3 Organic Detached Floating Rock Fragments (suspended below/beside cliff)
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

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
      {/* Layer 1: Hero-style pixel cloud wisps drifting behind/beneath cliff */}
      <div ref={farWrapRef} className="pointer-events-none absolute inset-0">
        <div className="island-cloud-drift pointer-events-none h-full w-full">
          <canvas
            ref={farCanvasRef}
            className="block h-full w-full"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>
      </div>

      {/* Layer 2: 3D-perspective top plateau & organic asymmetrical floating cliff underside */}
      <div className="pointer-events-none absolute inset-0">
        <canvas
          ref={mainCanvasRef}
          className="block h-full w-full"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>

      {/* Layer 3: Detached floating rock fragments with buoyancy parallax & gentle bob */}
      <div ref={satWrapRef} className="pointer-events-none absolute inset-0">
        <div className="island-fragment-bob pointer-events-none h-full w-full">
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
