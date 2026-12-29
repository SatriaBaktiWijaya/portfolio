import { useEffect, useRef } from 'react';
import {
  BLEED_Y,
  DITHER,
  drawDitheredCloudBank,
  fillBayerRect,
  getHorizonWorldScale,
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
 * Accepts optional `swayPx` so upper tiers gently sway in the breeze while the base stays rooted.
 */
function drawPixelPine(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  spec: PineSpec,
  pal: SkyPalette,
  swayPx = 0,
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
      const ry = snap(tTop + r * UNIT, UNIT);
      // Rooted height factor: 0 at tree base -> 1 at treetop
      const heightRatio = Math.max(0, Math.min(1, (baseY - ry) / totalH));
      const rowShift = Math.round(swayPx * heightRatio * heightRatio / DITHER) * DITHER;
      const rx = snap(cx - rowW / 2, UNIT) + rowShift;

      if (spec.tone === 'far') {
        fillBayerRect(ctx, rx, ry, rowW, UNIT, pal.pale, pal.mid, 0.25, DITHER);
        continue;
      }

      const mainFill = spec.tone === 'deep' ? pal.deep : pal.mid;
      ctx.fillStyle = mainFill;
      ctx.fillRect(rx, ry, rowW, UNIT);

      if (spec.tone === 'mid' && rowW >= UNIT * 3) {
        const shW = snap(rowW * 0.4, UNIT);
        fillBayerRect(ctx, rx + rowW - shW, ry, shW, UNIT, null, pal.deep, 0.5, DITHER);
      } else if (spec.tone === 'deep' && rowW >= UNIT * 3) {
        const litW = snap(rowW * 0.25, UNIT);
        fillBayerRect(ctx, rx, ry, litW, UNIT, null, pal.mid, 0.5, DITHER);
      }

      // Crisp sunlit snow/frost highlight along left branch edge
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

const FOREST_BIRDS: ReadonlyArray<{ y: number; speed: number; offset: number; phase: number; tone: 'mid' | 'deep' }> = [
  { y: 118, speed: 22, offset: 0.16, phase: 0.0, tone: 'mid' },
  { y: 136, speed: 18, offset: 0.54, phase: 1.5, tone: 'deep' },
  { y: 108, speed: 26, offset: 0.82, phase: 2.3, tone: 'mid' },
];

const FOREST_MOTES: ReadonlyArray<{ cx: number; baseY: number; amp: number; speed: number; phase: number }> = [
  { cx: -620, baseY: 270, amp: 24, speed: 0.7, phase: 0.2 },
  { cx: -410, baseY: 240, amp: 28, speed: 0.55, phase: 1.1 },
  { cx: -210, baseY: 265, amp: 22, speed: 0.8, phase: 2.0 },
  { cx: -60, baseY: 230, amp: 26, speed: 0.6, phase: 0.8 },
  { cx: 120, baseY: 255, amp: 24, speed: 0.75, phase: 1.7 },
  { cx: 290, baseY: 245, amp: 20, speed: 0.65, phase: 2.6 },
  { cx: 480, baseY: 268, amp: 24, speed: 0.58, phase: 0.5 },
  { cx: 660, baseY: 235, amp: 26, speed: 0.72, phase: 1.9 },
];

const FOREST_WISPS: ReadonlyArray<{ cx: number; y: number; w: number; speed: number }> = [
  { cx: -520, y: 278, w: 96, speed: 11 },
  { cx: -120, y: 292, w: 114, speed: 8 },
  { cx: 280, y: 272, w: 102, speed: 12 },
  { cx: 620, y: 288, w: 90, speed: 9 },
];

function drawForestBird(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  wingsUp: boolean,
  color: string,
): void {
  const px = snap(x, DITHER);
  const py = snap(y, DITHER);
  ctx.fillStyle = color;
  ctx.fillRect(px + DITHER * 2, py + DITHER, DITHER, DITHER);
  if (wingsUp) {
    ctx.fillRect(px + DITHER, py, DITHER, DITHER);
    ctx.fillRect(px + DITHER * 3, py, DITHER, DITHER);
    ctx.fillRect(px, py - DITHER, DITHER, DITHER);
    ctx.fillRect(px + DITHER * 4, py - DITHER, DITHER, DITHER);
  } else {
    ctx.fillRect(px + DITHER, py + DITHER, DITHER, DITHER);
    ctx.fillRect(px + DITHER * 3, py + DITHER, DITHER, DITHER);
    ctx.fillRect(px, py + DITHER * 2, DITHER, DITHER);
    ctx.fillRect(px + DITHER * 4, py + DITHER * 2, DITHER, DITHER);
  }
}

/**
 * Transparent top forest sky that blends invisibly into BeyondWorkSection's continuous --sky-pale backdrop.
 * Zero hard white bar and zero repetitive rectangular scalloped notches!
 */
function drawSoftForestSkyOpening(
  ctx: CanvasRenderingContext2D,
  vw: number,
  bleedH: number,
  ox: number,
  oyBleed: number,
  pal: SkyPalette,
): void {
  ctx.clearRect(0, 0, vw, bleedH);

  // 100% solid --sky-pale matching BeyondWorkSection's bottom edge pixel-for-pixel (zero seam at any scroll!)
  ctx.fillStyle = pal.pale;
  ctx.fillRect(0, 0, vw, bleedH);

  const midHazeY = oyBleed + 210;
  if (midHazeY < bleedH) {
    fillBayerRect(ctx, 0, midHazeY, vw, bleedH - midHazeY, pal.pale, pal.mid, 0.25, DITHER);
  }

  // Subtle organic floating white cloud wisps drifting high in the pale sky
  const worldCenter = ox + WORLD_W / 2;
  const puffs = [
    { cx: -640, y: 120, w: 120 },
    { cx: -260, y: 98, w: 108 },
    { cx: 180, y: 112, w: 126 },
    { cx: 580, y: 104, w: 102 },
  ];
  for (const p of puffs) {
    const px = snap(worldCenter + p.cx, UNIT);
    const py = snap(oyBleed + p.y, UNIT);
    fillBayerRect(ctx, px - p.w / 2, py, p.w, UNIT * 2, null, pal.bgPage, 0.5, DITHER);
    ctx.fillStyle = pal.bgPage;
    ctx.fillRect(px - Math.round(p.w * 0.3), py + DITHER, snap(p.w * 0.6, UNIT), UNIT);
  }
}

export function ForestHorizonTransition() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const farWrapRef = useRef<HTMLDivElement | null>(null);
  const midWrapRef = useRef<HTMLDivElement | null>(null);
  const farCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const farAnimCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const midCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const midAnimCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const foreCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const size = useContainerSize(rootRef);
  const inkRevision = useInkRevision();

  const worldScale = getHorizonWorldScale(
    size.w || (typeof window !== 'undefined' ? window.innerWidth : 1024),
  );
  const cssBleedY = Math.round(BLEED_Y * worldScale);

  useDescendingParallax(rootRef, [
    { ref: farWrapRef, speed: 74 * worldScale },
    { ref: midWrapRef, speed: 38 * worldScale },
  ]);

  // Static background sky, distant pines, forest floor ridge & foreground white mist bank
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
    const scale = getHorizonWorldScale(size.w);
    const logicalW = Math.max(1, Math.round(size.w / scale));
    const logicalH = Math.max(1, Math.round(size.h / scale));
    const bleedH = logicalH + BLEED_Y * 2;

    farCanvas.width = logicalW;
    farCanvas.height = bleedH;
    midCanvas.width = logicalW;
    midCanvas.height = bleedH;
    foreCanvas.width = logicalW;
    foreCanvas.height = logicalH;

    farCtx.imageSmoothingEnabled = false;
    midCtx.imageSmoothingEnabled = false;
    foreCtx.imageSmoothingEnabled = false;

    const ox = snap((logicalW - WORLD_W) / 2, UNIT);
    const oyFore = snap(logicalH - WORLD_H, UNIT);
    const oyBleed = oyFore + BLEED_Y;

    drawSoftForestSkyOpening(farCtx, logicalW, bleedH, ox, oyBleed, pal);
    for (const pine of FAR_PINES) {
      drawPixelPine(farCtx, ox, oyBleed, pine, pal, 0);
    }

    // Forest floor ridge behind the swaying foreground pines
    midCtx.clearRect(0, 0, logicalW, bleedH);
    midCtx.fillStyle = pal.mid;
    midCtx.fillRect(0, snap(oyBleed + 312, UNIT), logicalW, bleedH - snap(oyBleed + 312, UNIT));

    foreCtx.clearRect(0, 0, logicalW, logicalH);
    drawDitheredCloudBank(
      foreCtx,
      ox,
      oyFore,
      logicalW,
      logicalH,
      FOREST_MIST_CLOUDS,
      pal.bgPage,
      pal.pale,
      378,
    );
  }, [size, inkRevision]);

interface CachedPine {
  spec: PineSpec;
  canvas: HTMLCanvasElement;
  drawX: number;
  drawY: number;
  w: number;
  h: number;
}

/**
 * Pre-renders a pine tree once onto a small offscreen canvas so the wind-sway animation
 * only blits 3 horizontal strips via drawImage() instead of rasterizing hundreds of paths per frame.
 */
function buildCachedPine(
  ox: number,
  oy: number,
  spec: PineSpec,
  pal: SkyPalette,
): CachedPine {
  const pad = UNIT * 2;
  const w = snap(spec.maxW + pad * 2, UNIT);
  const h = snap(Math.max(UNIT * 6, spec.baseY - spec.tipY) + UNIT, UNIT);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const pctx = canvas.getContext('2d');
  if (pctx) {
    pctx.imageSmoothingEnabled = false;
    const localSpec: PineSpec = {
      ...spec,
      cx: 0,
      tipY: 0,
      baseY: h - UNIT,
    };
    drawPixelPine(pctx, w / 2 - WORLD_W / 2, 0, localSpec, pal, 0);
  }
  const cx = snap(ox + WORLD_W / 2 + spec.cx, UNIT);
  return {
    spec,
    canvas,
    drawX: snap(cx - w / 2, UNIT),
    drawY: snap(oy + spec.tipY, UNIT),
    w,
    h,
  };
}

/**
 * Blits a cached pine in 3 horizontal strips so the trunk stays rooted while upper tiers sway gently.
 */
function drawSwayingCachedPine(
  ctx: CanvasRenderingContext2D,
  p: CachedPine,
  swayPx: number,
): void {
  const h1 = Math.round(p.h * 0.34);
  const h2 = Math.round(p.h * 0.68);
  const sTop = Math.round(swayPx / DITHER) * DITHER;
  const sMid = Math.round((swayPx * 0.45) / DITHER) * DITHER;
  // Top canopy (full sway)
  ctx.drawImage(p.canvas, 0, 0, p.w, h1, p.drawX + sTop, p.drawY, p.w, h1);
  // Middle canopy (gentle half sway)
  ctx.drawImage(p.canvas, 0, h1, p.w, h2 - h1, p.drawX + sMid, p.drawY + h1, p.w, h2 - h1);
  // Lower base (rooted)
  ctx.drawImage(p.canvas, 0, h2, p.w, p.h - h2, p.drawX, p.drawY + h2, p.w, p.h - h2);
}

  // Lightweight ~8 FPS wind-sway animation using cached offscreen pine bitmaps (0 Path2D allocations/frame!)
  useEffect(() => {
    const root = rootRef.current;
    const farAnimCanvas = farAnimCanvasRef.current;
    const midAnimCanvas = midAnimCanvasRef.current;
    if (!root || !farAnimCanvas || !midAnimCanvas || size.w === 0 || size.h === 0) return;

    const farCtx = farAnimCanvas.getContext('2d');
    const midCtx = midAnimCanvas.getContext('2d');
    if (!farCtx || !midCtx) return;

    const scale = getHorizonWorldScale(size.w);
    const logicalW = Math.max(1, Math.round(size.w / scale));
    const logicalH = Math.max(1, Math.round(size.h / scale));
    const bleedH = logicalH + BLEED_Y * 2;
    farAnimCanvas.width = logicalW;
    farAnimCanvas.height = bleedH;
    midAnimCanvas.width = logicalW;
    midAnimCanvas.height = bleedH;
    farCtx.imageSmoothingEnabled = false;
    midCtx.imageSmoothingEnabled = false;

    const pal = readSkyPalette();
    const ox = snap((logicalW - WORLD_W) / 2, UNIT);
    const oyFore = snap(logicalH - WORLD_H, UNIT);
    const oyBleed = oyFore + BLEED_Y;
    const center = ox + WORLD_W / 2;

    // Pre-cache every visible pine tree once per resize/theme
    const cachedMidPines = MID_PINES.filter((p) => p.tone === 'mid')
      .map((p) => buildCachedPine(ox, oyBleed, p, pal))
      .filter((c) => c.drawX + c.w >= -24 && c.drawX <= logicalW + 24);
    const cachedDeepPines = MID_PINES.filter((p) => p.tone === 'deep')
      .map((p) => buildCachedPine(ox, oyBleed, p, pal))
      .filter((c) => c.drawX + c.w >= -24 && c.drawX <= logicalW + 24);

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mq.matches;
    let inView = false;
    let rafId = 0;
    let lastTick = 0;

    const drawFrame = (tSec: number) => {
      farCtx.clearRect(0, 0, logicalW, bleedH);
      midCtx.clearRect(0, 0, logicalW, bleedH);

      // 1. Calm pixel birds gliding above the pine canopy
      for (let i = 0; i < FOREST_BIRDS.length; i++) {
        const b = FOREST_BIRDS[i];
        const span = logicalW + 120;
        const bx = reduced
          ? logicalW * (0.24 + i * 0.26)
          : ((b.offset * span + tSec * b.speed) % span) - 60;
        const by = oyBleed + b.y + (reduced ? 0 : Math.sin(tSec * 0.8 + b.phase) * 4);
        const wingsUp = reduced ? i % 2 === 0 : Math.floor((tSec * 2.3 + b.phase) % 2) === 0;
        drawForestBird(farCtx, bx, by, wingsUp, b.tone === 'deep' ? pal.deep : pal.mid);
      }

      // 2. Layered Sky-Blue cached pines swaying softly in a rippling breeze
      for (let i = 0; i < cachedMidPines.length; i++) {
        const cp = cachedMidPines[i];
        const sway = reduced ? 0 : Math.sin(tSec * 1.15 - cp.spec.cx * 0.004) * 3.4;
        drawSwayingCachedPine(midCtx, cp, sway);
      }
      for (let i = 0; i < cachedDeepPines.length; i++) {
        const cp = cachedDeepPines[i];
        const sway = reduced ? 0 : Math.sin(tSec * 1.3 - cp.spec.cx * 0.004 + 0.6) * 4.2;
        drawSwayingCachedPine(midCtx, cp, sway);
      }

      // 3. Drifting white mist wisps weaving softly between the pine bases (cached CanvasPattern!)
      for (let i = 0; i < FOREST_WISPS.length; i++) {
        const wisp = FOREST_WISPS[i];
        const drift = reduced ? 0 : Math.sin(tSec * 0.3 + i * 1.4) * 26;
        const wx = snap(center + wisp.cx + drift, UNIT);
        const wy = snap(oyBleed + wisp.y, UNIT);
        fillBayerRect(midCtx, wx - wisp.w / 2, wy, wisp.w, UNIT * 2, null, pal.bgPage, 0.5, DITHER);
      }

      // 4. Soft glowing pollen / frost motes floating gently among the trees
      for (const m of FOREST_MOTES) {
        const blink = reduced ? 0.6 : (Math.sin(tSec * 1.7 + m.phase) + 1) * 0.5;
        if (blink < 0.35) continue;
        const mx = snap(center + m.cx + (reduced ? 0 : Math.sin(tSec * m.speed + m.phase) * 10), DITHER);
        const my = snap(oyBleed + m.baseY + (reduced ? 0 : Math.cos(tSec * m.speed * 0.8 + m.phase) * m.amp * 0.45), DITHER);
        midCtx.fillStyle = blink > 0.72 ? pal.bgPage : pal.pale;
        midCtx.fillRect(mx, my, DITHER, DITHER);
      }

      // 5. Sparse falling sky-leaf / snow pixels drifting diagonally among foreground pines
      if (!reduced) {
        midCtx.fillStyle = pal.bgPage;
        for (let i = 0; i < 5; i++) {
          const cycle = (tSec * 16 + i * 39) % 150;
          const lx = snap(center - 420 + i * 210 + Math.sin(tSec * 1.4 + i) * 16 + cycle * 0.22, DITHER);
          const ly = snap(oyBleed + 175 + cycle, DITHER);
          midCtx.fillRect(lx, ly, DITHER, DITHER);
        }
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!inView || reduced) return;
      if (now - lastTick >= 125) {
        lastTick = now;
        drawFrame(now / 1000);
      }
      rafId = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!rafId && inView && !reduced) {
        lastTick = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    const onReducedChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
      if (reduced) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        drawFrame(0);
      } else {
        start();
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
        if (inView) {
          drawFrame(performance.now() / 1000);
          start();
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: '120px 0px' },
    );
    io.observe(root);
    mq.addEventListener('change', onReducedChange);
    drawFrame(0);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      mq.removeEventListener('change', onReducedChange);
    };
  }, [size, inkRevision]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none relative z-0 w-full overflow-hidden select-none bg-[var(--sky-pale)] h-[210px] sm:h-[290px] lg:h-[320px]"
    >
      <div
        ref={farWrapRef}
        style={{ top: -cssBleedY, bottom: -cssBleedY }}
        className="pointer-events-none absolute inset-x-0"
      >
        <canvas
          ref={farCanvasRef}
          className="block h-full w-full"
          style={{ imageRendering: 'pixelated' }}
        />
        <canvas
          ref={farAnimCanvasRef}
          className="pointer-events-none absolute inset-0 block h-full w-full"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>

      <div
        ref={midWrapRef}
        style={{ top: -cssBleedY, bottom: -cssBleedY }}
        className="pointer-events-none absolute inset-x-0"
      >
        <canvas
          ref={midCanvasRef}
          className="block h-full w-full"
          style={{ imageRendering: 'pixelated' }}
        />
        <canvas
          ref={midAnimCanvasRef}
          className="pointer-events-none absolute inset-0 block h-full w-full"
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
