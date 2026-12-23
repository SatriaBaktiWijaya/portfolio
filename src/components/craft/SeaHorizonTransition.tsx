import { useEffect, useRef } from 'react';
import {
  BLEED_Y,
  DITHER,
  drawDitheredCloudBank,
  drawTopSkyOpening,
  fillBayerRect,
  readSkyPalette,
  snap,
  UNIT,
  useContainerSize,
  useDescendingParallax,
  useInkRevision,
  WORLD_W,
  type CloudPuff,
  type SkyPalette,
} from './pixelSkyEngine';

const WORLD_H = 440;

/**
 * Draws the Sky-Blue pixel lighthouse on a stepped headland with a Bayer-dithered beacon beam
 * and shimmering water reflection below.
 */
function drawPixelLighthouse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  horizonY: number,
  pal: SkyPalette,
): void {
  const x = snap(cx, UNIT);
  const hy = snap(horizonY, UNIT);

  // Stepped headland rock base
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x - UNIT * 9, hy - UNIT * 2, UNIT * 18, UNIT * 3);
  ctx.fillStyle = pal.mid;
  ctx.fillRect(x - UNIT * 7, hy - UNIT * 4, UNIT * 14, UNIT * 2);
  ctx.fillStyle = pal.pale;
  ctx.fillRect(x - UNIT * 7, hy - UNIT * 4, UNIT * 5, DITHER);

  // Tapered lighthouse shaft (height: 15 units above headland)
  const towerBottom = hy - UNIT * 4;
  for (let r = 0; r < 15; r++) {
    const w = r < 5 ? UNIT * 6 : r < 11 ? UNIT * 5 : UNIT * 4;
    const rx = snap(x - w / 2, UNIT);
    const ry = towerBottom - (r + 1) * UNIT;
    const isBand = r === 4 || r === 5 || r === 10 || r === 11;
    ctx.fillStyle = isBand ? pal.pale : pal.mid;
    ctx.fillRect(rx, ry, w, UNIT);

    // Right-side aerial shadow
    if (!isBand) {
      fillBayerRect(ctx, rx + w - UNIT * 2, ry, UNIT * 2, UNIT, null, pal.deep, 0.5, DITHER);
      ctx.fillStyle = pal.deep;
      ctx.fillRect(rx + w - DITHER, ry, DITHER, UNIT);
    } else {
      fillBayerRect(ctx, rx + w - UNIT * 2, ry, UNIT * 2, UNIT, null, pal.mid, 0.5, DITHER);
    }
  }

  // Lantern gallery + glowing core + cap
  const lanternY = towerBottom - 15 * UNIT;
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x - UNIT * 3, lanternY - UNIT, UNIT * 6, UNIT);
  ctx.fillStyle = pal.bgPage;
  ctx.fillRect(x - UNIT * 2, lanternY - UNIT * 4, UNIT * 4, UNIT * 3);
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x - UNIT * 2, lanternY - UNIT * 5, UNIT * 4, UNIT);
  ctx.fillRect(x - UNIT, lanternY - UNIT * 6, UNIT * 2, UNIT);

  // Ordered Bayer-dithered sky-light beacon cone projecting right across the harbor sky
  const beamStartX = x + UNIT * 2;
  const beamMidY = lanternY - UNIT * 3;
  fillBayerRect(ctx, beamStartX, beamMidY - UNIT, UNIT * 8, UNIT * 3, null, pal.bgPage, 0.75, DITHER);
  fillBayerRect(ctx, beamStartX + UNIT * 8, beamMidY - UNIT * 2, UNIT * 12, UNIT * 5, null, pal.bgPage, 0.5, DITHER);
  fillBayerRect(ctx, beamStartX + UNIT * 20, beamMidY - UNIT * 3, UNIT * 16, UNIT * 7, null, pal.bgPage, 0.25, DITHER);

  // Shimmering vertical Bayer reflection on the calm sea surface
  for (let i = 0; i < 6; i++) {
    const rw = Math.max(UNIT * 2, UNIT * 8 - i * UNIT);
    fillBayerRect(ctx, x - rw / 2, hy + UNIT * (3 + i * 2), rw, UNIT, null, pal.bgPage, 0.5, DITHER);
  }
}

/**
 * Draws a stepped pixel wooden pier extending into the harbor from the right.
 */
function drawPixelPier(
  ctx: CanvasRenderingContext2D,
  startX: number,
  horizonY: number,
  width: number,
  pal: SkyPalette,
): void {
  const x0 = snap(startX, UNIT);
  const yDeck = snap(horizonY - UNIT, UNIT);
  const w = snap(width, UNIT);

  // Deck top sunlit highlight + timber beam
  ctx.fillStyle = pal.pale;
  ctx.fillRect(x0, yDeck - DITHER, w, DITHER);
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x0, yDeck, w, UNIT);
  fillBayerRect(ctx, x0, yDeck + UNIT, w, UNIT, pal.mid, pal.deep, 0.5, DITHER);

  // Support pilings descending into sea
  for (let px = x0 + UNIT * 2; px < x0 + w - UNIT; px += UNIT * 6) {
    ctx.fillStyle = pal.deep;
    ctx.fillRect(px, yDeck - UNIT * 2, UNIT, UNIT * 8);
    ctx.fillStyle = pal.pale;
    ctx.fillRect(px, yDeck - UNIT * 2, DITHER, UNIT);
  }
}

/**
 * Draws the Mini Knight Pixel Sailboat in pure Sky-Blue silhouette on the calm sea surface.
 */
function drawSkySailboat(
  ctx: CanvasRenderingContext2D,
  cx: number,
  waterY: number,
  pal: SkyPalette,
): void {
  const x = snap(cx, UNIT);
  const wy = snap(waterY, UNIT);

  // Hull (pure --sky-deep + --sky-mid upper rail, zero black outline)
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x - UNIT * 5, wy - UNIT * 2, UNIT * 10, UNIT);
  ctx.fillRect(x - UNIT * 4, wy - UNIT, UNIT * 8, UNIT);
  ctx.fillStyle = pal.mid;
  ctx.fillRect(x - UNIT * 5, wy - UNIT * 2, UNIT * 10, DITHER);

  // Mast + crisp pennant
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x - DITHER, wy - UNIT * 10, DITHER, UNIT * 8);
  ctx.fillRect(x, wy - UNIT * 10, UNIT * 3, DITHER);
  ctx.fillRect(x, wy - UNIT * 10 + DITHER, UNIT * 2, DITHER);

  // Billowing pure white + --sky-pale pixel sail
  for (let r = 0; r < 6; r++) {
    const sw = (r + 1) * UNIT;
    const ry = wy - UNIT * (9 - r);
    ctx.fillStyle = pal.bgPage;
    ctx.fillRect(x - sw, ry, sw - DITHER, UNIT);
    fillBayerRect(ctx, x - UNIT * 2, ry, UNIT * 2, UNIT, pal.bgPage, pal.pale, 0.5, DITHER);
  }

  // Mini knight helmet silhouette aboard right of mast
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x + UNIT, wy - UNIT * 4, UNIT * 2, UNIT * 2);
  ctx.fillStyle = pal.pale;
  ctx.fillRect(x + UNIT, wy - UNIT * 4, DITHER, UNIT);

  // Gentle Bayer water reflection below hull
  fillBayerRect(ctx, x - UNIT * 5, wy + UNIT, UNIT * 10, UNIT, null, pal.bgPage, 0.5, DITHER);
  fillBayerRect(ctx, x - UNIT * 3, wy + UNIT * 2, UNIT * 6, UNIT, null, pal.pale, 0.5, DITHER);
}

const SEA_FOAM_BANKS: readonly CloudPuff[] = [
  { cx: -880, baseY: 404, rx: 132, ry: 48 },
  { cx: -700, baseY: 410, rx: 144, ry: 54 },
  { cx: -510, baseY: 404, rx: 138, ry: 48 },
  { cx: -320, baseY: 410, rx: 150, ry: 54 },
  { cx: -130, baseY: 404, rx: 144, ry: 48 },
  { cx: 60, baseY: 410, rx: 150, ry: 54 },
  { cx: 250, baseY: 404, rx: 144, ry: 48 },
  { cx: 440, baseY: 410, rx: 150, ry: 54 },
  { cx: 630, baseY: 404, rx: 138, ry: 48 },
  { cx: 820, baseY: 410, rx: 144, ry: 54 },
];

export function SeaHorizonTransition() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const farWrapRef = useRef<HTMLDivElement | null>(null);
  const midWrapRef = useRef<HTMLDivElement | null>(null);
  const farCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const midCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const foreCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const size = useContainerSize(rootRef);
  const inkRevision = useInkRevision();

  useDescendingParallax(rootRef, [
    { ref: farWrapRef, speed: 30 },
    { ref: midWrapRef, speed: 14 },
  ]);

  useEffect(() => {
    const farCanvas = farCanvasRef.current;
    const midCanvas = midCanvasRef.current;
    const foreCanvas = foreCanvasRef.current;
    if (!farCanvas || !midCanvas || !foreCanvas || size.w === 0 || size.h === 0) return;

    const farCtx = farCanvas.getContext('2d');
    const midCtx = midCanvas.getContext('2d');
    const foreCtx = foreCanvas.getContext('2d');
    if (!farCtx || !midCtx || !foreCtx) return;

    const pal = readSkyPalette();
    const vw = size.w;
    const vh = size.h;
    const bleedH = vh + BLEED_Y * 2;

    farCanvas.width = vw;
    farCanvas.height = bleedH;
    midCanvas.width = vw;
    midCanvas.height = bleedH;
    foreCanvas.width = vw;
    foreCanvas.height = vh;

    farCtx.imageSmoothingEnabled = false;
    midCtx.imageSmoothingEnabled = false;
    foreCtx.imageSmoothingEnabled = false;

    const ox = snap((vw - WORLD_W) / 2, UNIT);
    const oyFore = snap(vh - WORLD_H, UNIT);
    const oyBleed = oyFore + BLEED_Y;
    const center = ox + WORLD_W / 2;

    // ------------------------------------------------------------------------
    // LAYER 1 — Far Sea Sky + Distant Islets + Drifting Sky Wisps
    // ------------------------------------------------------------------------
    drawTopSkyOpening(farCtx, vw, bleedH, ox, oyBleed, pal, 240);

    // Distant faint sea islets sitting on the horizon line
    const horizonY = snap(oyBleed + 246, UNIT);
    const drawFarIslet = (cx: number, w: number, h: number) => {
      const rows = Math.max(2, Math.round(h / UNIT));
      for (let r = 0; r < rows; r++) {
        const rw = snap(w * (1 - (r / rows) * 0.72), UNIT);
        fillBayerRect(
          farCtx,
          snap(cx - rw / 2, UNIT),
          horizonY - (r + 1) * UNIT,
          rw,
          UNIT,
          pal.pale,
          pal.mid,
          0.25,
          DITHER,
        );
      }
    };
    drawFarIslet(center - 540, 144, 30);
    drawFarIslet(center + 490, 168, 36);

    // ------------------------------------------------------------------------
    // LAYER 2 — Mid-ground Sea Bands + Pixel Lighthouse + Pier + Mini Knight Sailboat
    // ------------------------------------------------------------------------
    midCtx.clearRect(0, 0, vw, bleedH);

    // Ordered Bayer layered sea depth bands from horizon down
    midCtx.fillStyle = pal.pale;
    midCtx.fillRect(0, horizonY, vw, UNIT * 3);
    fillBayerRect(midCtx, 0, horizonY + UNIT * 3, vw, UNIT * 5, pal.pale, pal.mid, 0.5, DITHER);
    midCtx.fillStyle = pal.mid;
    midCtx.fillRect(0, horizonY + UNIT * 8, vw, UNIT * 7);
    fillBayerRect(midCtx, 0, horizonY + UNIT * 15, vw, bleedH - (horizonY + UNIT * 15), pal.mid, pal.deep, 0.5, DITHER);

    // Crisp horizontal white shimmer bars across open water
    const glints = [-680, -420, -280, -60, 140, 340, 620];
    midCtx.fillStyle = pal.bgPage;
    for (let i = 0; i < glints.length; i++) {
      const gx = snap(center + glints[i], UNIT);
      const gy = horizonY + UNIT * (2 + (i % 4) * 3);
      midCtx.fillRect(gx, gy, UNIT * (3 + (i % 3)), DITHER);
    }

    // Lighthouse (framed cleanly left-of-center so visible on mobile, tablet & desktop)
    drawPixelLighthouse(midCtx, center - 156, horizonY + UNIT * 2, pal);

    // Wooden Pier (framed right-of-center)
    drawPixelPier(midCtx, center + 168, horizonY + UNIT * 4, 240, pal);

    // Mini Knight Pixel Sailboat sailing calmly in the center harbor water
    drawSkySailboat(midCtx, center + 18, horizonY + UNIT * 10, pal);

    // ------------------------------------------------------------------------
    // LAYER 3 — Foreground White Bayer Sea-Foam Bank (Seamless Merge to Footer)
    // ------------------------------------------------------------------------
    foreCtx.clearRect(0, 0, vw, vh);
    drawDitheredCloudBank(
      foreCtx,
      ox,
      oyFore,
      vw,
      vh,
      SEA_FOAM_BANKS,
      pal.bgPage,
      pal.pale,
      404,
    );
  }, [size, inkRevision]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none relative z-0 w-full overflow-hidden select-none bg-[var(--bg-page)] h-[300px] sm:h-[360px] lg:h-[420px]"
    >
      <div
        ref={farWrapRef}
        className="pointer-events-none absolute inset-x-0 -top-[48px] -bottom-[48px]"
      >
        <canvas
          ref={farCanvasRef}
          className="block h-full w-full"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>

      <div
        ref={midWrapRef}
        className="pointer-events-none absolute inset-x-0 -top-[48px] -bottom-[48px]"
      >
        <canvas
          ref={midCanvasRef}
          className="block h-full w-full"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>

      <div className="pointer-events-none absolute inset-0">
        <canvas
          ref={foreCanvasRef}
          className="block h-full w-full"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>
    </div>
  );
}
