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

const WORLD_H = 420;

interface PineSpec {
  cx: number; // relative to WORLD_W / 2
  tipY: number;
  baseY: number;
  maxW: number;
  tiers: number;
  tone: 'far' | 'mid' | 'deep';
}

/**
 * Draws a stepped pixel-art layered pine/fir tree strictly using the Hero's sky palette
 * and ordered 4x4 Bayer dithering (zero greys, zero black outlines).
 */
function drawPixelPine(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  spec: PineSpec,
  pal: SkyPalette,
): void {
  const cx = snap(ox + WORLD_W / 2 + spec.cx, UNIT);
  const tipY = snap(oy + spec.tipY, UNIT);
  const baseY = snap(oy + spec.baseY, UNIT);
  const totalH = Math.max(UNIT * 6, baseY - tipY);
  const tierH = snap(totalH / spec.tiers, UNIT);

  for (let tier = 0; tier < spec.tiers; tier++) {
    const tTop = tipY + tier * Math.round(tierH * 0.72);
    const tHeight = tier === spec.tiers - 1 ? baseY - tTop : tierH + UNIT;
    const tMaxW = snap(spec.maxW * (0.48 + (tier / Math.max(1, spec.tiers - 1)) * 0.52), UNIT);
    const rows = Math.max(2, Math.round(tHeight / UNIT));

    for (let r = 0; r < rows; r++) {
      const frac = (r + 1) / rows;
      const rowW = Math.max(UNIT, snap(tMaxW * frac, UNIT));
      const rx = snap(cx - rowW / 2, UNIT);
      const ry = snap(tTop + r * UNIT, UNIT);

      if (spec.tone === 'far') {
        fillBayerRect(ctx, rx, ry, rowW, UNIT, pal.pale, pal.mid, 0.25, DITHER);
        continue;
      }

      const mainFill = spec.tone === 'deep' ? pal.deep : pal.mid;
      ctx.fillStyle = mainFill;
      ctx.fillRect(rx, ry, rowW, UNIT);

      // Aerial volume shading on right half via ordered Bayer dithering
      if (spec.tone === 'mid' && rowW >= UNIT * 3) {
        const shW = snap(rowW * 0.4, UNIT);
        fillBayerRect(ctx, rx + rowW - shW, ry, shW, UNIT, null, pal.deep, 0.5, DITHER);
      } else if (spec.tone === 'deep' && rowW >= UNIT * 3) {
        const litW = snap(rowW * 0.25, UNIT);
        fillBayerRect(ctx, rx, ry, litW, UNIT, null, pal.mid, 0.5, DITHER);
      }

      // Sparse 3px top-left sunlit rim highlight
      if (r % 2 === 0 && r < rows - 1) {
        ctx.fillStyle = pal.pale;
        ctx.fillRect(rx, ry, DITHER, UNIT);
      }
    }
  }
}

const FAR_PINES: readonly PineSpec[] = [
  { cx: -820, tipY: 146, baseY: 340, maxW: 66, tiers: 3, tone: 'far' },
  { cx: -660, tipY: 132, baseY: 340, maxW: 72, tiers: 3, tone: 'far' },
  { cx: -490, tipY: 120, baseY: 340, maxW: 78, tiers: 3, tone: 'far' },
  { cx: -320, tipY: 136, baseY: 340, maxW: 66, tiers: 3, tone: 'far' },
  { cx: -140, tipY: 118, baseY: 340, maxW: 84, tiers: 4, tone: 'far' },
  { cx: 60, tipY: 128, baseY: 340, maxW: 72, tiers: 3, tone: 'far' },
  { cx: 230, tipY: 114, baseY: 340, maxW: 78, tiers: 4, tone: 'far' },
  { cx: 420, tipY: 130, baseY: 340, maxW: 72, tiers: 3, tone: 'far' },
  { cx: 600, tipY: 122, baseY: 340, maxW: 78, tiers: 3, tone: 'far' },
  { cx: 790, tipY: 140, baseY: 340, maxW: 66, tiers: 3, tone: 'far' },
];

const MID_PINES: readonly PineSpec[] = [
  // Back ridge mid-tone pines
  { cx: -880, tipY: 186, baseY: 380, maxW: 84, tiers: 3, tone: 'mid' },
  { cx: -730, tipY: 162, baseY: 380, maxW: 96, tiers: 4, tone: 'mid' },
  { cx: -570, tipY: 174, baseY: 380, maxW: 84, tiers: 3, tone: 'mid' },
  { cx: -410, tipY: 150, baseY: 380, maxW: 96, tiers: 4, tone: 'mid' },
  { cx: -250, tipY: 166, baseY: 380, maxW: 90, tiers: 4, tone: 'mid' },
  { cx: -90, tipY: 144, baseY: 380, maxW: 102, tiers: 4, tone: 'mid' },
  { cx: 90, tipY: 152, baseY: 380, maxW: 96, tiers: 4, tone: 'mid' },
  { cx: 250, tipY: 164, baseY: 380, maxW: 90, tiers: 4, tone: 'mid' },
  { cx: 410, tipY: 148, baseY: 380, maxW: 96, tiers: 4, tone: 'mid' },
  { cx: 580, tipY: 170, baseY: 380, maxW: 84, tiers: 3, tone: 'mid' },
  { cx: 740, tipY: 160, baseY: 380, maxW: 96, tiers: 4, tone: 'mid' },
  { cx: 890, tipY: 184, baseY: 380, maxW: 84, tiers: 3, tone: 'mid' },

  // Foreground deep-sky sentinel pines (frame the centered horizon cleanly on mobile & desktop)
  { cx: -650, tipY: 194, baseY: 380, maxW: 90, tiers: 3, tone: 'deep' },
  { cx: -480, tipY: 184, baseY: 380, maxW: 96, tiers: 4, tone: 'deep' },
  { cx: -180, tipY: 176, baseY: 380, maxW: 96, tiers: 4, tone: 'deep' },
  { cx: 0, tipY: 168, baseY: 380, maxW: 102, tiers: 4, tone: 'deep' },
  { cx: 180, tipY: 180, baseY: 380, maxW: 90, tiers: 4, tone: 'deep' },
  { cx: 490, tipY: 188, baseY: 380, maxW: 96, tiers: 3, tone: 'deep' },
  { cx: 670, tipY: 196, baseY: 380, maxW: 84, tiers: 3, tone: 'deep' },
];

const FOREST_MIST_CLOUDS: readonly CloudPuff[] = [
  { cx: -880, baseY: 378, rx: 138, ry: 66 },
  { cx: -700, baseY: 384, rx: 150, ry: 78 },
  { cx: -510, baseY: 378, rx: 144, ry: 66 },
  { cx: -330, baseY: 384, rx: 150, ry: 78 },
  { cx: -150, baseY: 378, rx: 144, ry: 72 },
  { cx: 30, baseY: 384, rx: 156, ry: 78 },
  { cx: 210, baseY: 378, rx: 144, ry: 72 },
  { cx: 390, baseY: 384, rx: 150, ry: 78 },
  { cx: 570, baseY: 378, rx: 144, ry: 66 },
  { cx: 750, baseY: 384, rx: 150, ry: 78 },
  { cx: 920, baseY: 378, rx: 132, ry: 66 },
];

export function ForestHorizonTransition() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const farWrapRef = useRef<HTMLDivElement | null>(null);
  const midWrapRef = useRef<HTMLDivElement | null>(null);
  const farCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const midCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const foreCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const size = useContainerSize(rootRef);
  const inkRevision = useInkRevision();

  useDescendingParallax(rootRef, [
    { ref: farWrapRef, speed: 32 },
    { ref: midWrapRef, speed: 16 },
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

    // Layer 1: Seamless white-to-sky Bayer opening + misty distant pine hills
    drawTopSkyOpening(farCtx, vw, bleedH, ox, oyBleed, pal, 210);
    for (const pine of FAR_PINES) {
      drawPixelPine(farCtx, ox, oyBleed, pine, pal);
    }

    // Layer 2: Layered Sky-Blue pixel pine forest silhouette
    midCtx.clearRect(0, 0, vw, bleedH);
    // Solid continuous forest floor ridge behind tree bases
    midCtx.fillStyle = pal.mid;
    midCtx.fillRect(0, snap(oyBleed + 312, UNIT), vw, bleedH - snap(oyBleed + 312, UNIT));
    for (const pine of MID_PINES) {
      drawPixelPine(midCtx, ox, oyBleed, pine, pal);
    }

    // Layer 3: Foreground pure-white Bayer-dithered mist bank merging seamlessly into Beyond Work
    foreCtx.clearRect(0, 0, vw, vh);
    drawDitheredCloudBank(
      foreCtx,
      ox,
      oyFore,
      vw,
      vh,
      FOREST_MIST_CLOUDS,
      pal.bgPage,
      pal.pale,
      378,
    );
  }, [size, inkRevision]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none relative z-0 w-full overflow-hidden select-none bg-[var(--bg-page)] h-[280px] sm:h-[340px] lg:h-[400px]"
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
