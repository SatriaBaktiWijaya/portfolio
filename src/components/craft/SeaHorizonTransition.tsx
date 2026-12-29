import { useEffect, useRef } from 'react';
import {
  BLEED_Y,
  DITHER,
  drawDitheredCloudBank,
  drawTopSkyOpening,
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

  // Lantern gallery + glowing core + cap (animated beacon beam drawn on midAnimCanvas)
  const lanternY = towerBottom - 15 * UNIT;
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x - UNIT * 3, lanternY - UNIT, UNIT * 6, UNIT);
  ctx.fillStyle = pal.bgPage;
  ctx.fillRect(x - UNIT * 2, lanternY - UNIT * 4, UNIT * 4, UNIT * 3);
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x - UNIT * 2, lanternY - UNIT * 5, UNIT * 4, UNIT);
  ctx.fillRect(x - UNIT, lanternY - UNIT * 6, UNIT * 2, UNIT);
}

/**
 * Draws the animated sweeping lighthouse beacon cone + rippling water reflection.
 */
function drawAnimatedBeacon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  horizonY: number,
  tSec: number,
  reduced: boolean,
  pal: SkyPalette,
): void {
  const x = snap(cx, UNIT);
  const hy = snap(horizonY, UNIT);
  const lanternY = hy - UNIT * 19;
  const beamMidY = lanternY - UNIT * 3;

  // Sweep phase: gently expands/contracts and switches right <-> left across harbor sky
  const sweep = reduced ? 0.85 : Math.cos(tSec * 0.85);
  const strength = Math.abs(sweep);
  if (strength > 0.12) {
    const dir = sweep >= 0 ? 1 : -1;
    const len1 = snap(UNIT * 8 * strength, UNIT);
    const len2 = snap(UNIT * 12 * strength, UNIT);
    const len3 = snap(UNIT * 15 * strength, UNIT);

    const s1 = dir === 1 ? x + UNIT * 2 : x - UNIT * 2 - len1;
    const s2 = dir === 1 ? s1 + len1 : s1 - len2;
    const s3 = dir === 1 ? s2 + len2 : s2 - len3;

    if (len1 > 0) {
      fillBayerRect(ctx, s1, beamMidY - UNIT, len1, UNIT * 3, null, pal.bgPage, 0.75, DITHER);
    }
    if (len2 > 0) {
      fillBayerRect(ctx, s2, beamMidY - UNIT * 2, len2, UNIT * 5, null, pal.bgPage, 0.5, DITHER);
    }
    if (len3 > 0) {
      fillBayerRect(ctx, s3, beamMidY - UNIT * 3, len3, UNIT * 7, null, pal.bgPage, 0.25, DITHER);
    }
  }

  // Subtle lantern twinkle pulse
  if (!reduced && Math.sin(tSec * 3.2) > 0.35) {
    ctx.fillStyle = pal.bgPage;
    ctx.fillRect(x - UNIT, lanternY - UNIT * 3, UNIT * 2, UNIT);
  }

  // Rippling vertical Bayer reflection on calm water
  for (let i = 0; i < 6; i++) {
    const waveShift = reduced ? 0 : Math.round(Math.sin(tSec * 2.1 + i * 0.9) * 1.4) * DITHER;
    const rw = Math.max(UNIT * 2, UNIT * 8 - i * UNIT);
    fillBayerRect(
      ctx,
      x - rw / 2 + waveShift,
      hy + UNIT * (3 + i * 2),
      rw,
      UNIT,
      null,
      pal.bgPage,
      0.5,
      DITHER,
    );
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
  tSec: number,
  reduced: boolean,
  pal: SkyPalette,
): void {
  const x = snap(cx, UNIT);
  const bobY = reduced ? 0 : Math.round(Math.sin(tSec * 1.8) * 1.0) * DITHER;
  const wy = snap(waterY, UNIT) + bobY;

  // Hull (pure --sky-deep + --sky-mid upper rail, zero black outline)
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x - UNIT * 5, wy - UNIT * 2, UNIT * 10, UNIT);
  ctx.fillRect(x - UNIT * 4, wy - UNIT, UNIT * 8, UNIT);
  ctx.fillStyle = pal.mid;
  ctx.fillRect(x - UNIT * 5, wy - UNIT * 2, UNIT * 10, DITHER);

  // Mast + crisp animated waving pennant
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x - DITHER, wy - UNIT * 10, DITHER, UNIT * 8);
  const flagWave = reduced ? 0 : Math.round(Math.sin(tSec * 5.0)) * DITHER;
  ctx.fillRect(x, wy - UNIT * 10, UNIT * 2, DITHER);
  ctx.fillRect(x + UNIT * 2, wy - UNIT * 10 + (flagWave > 0 ? DITHER : 0), UNIT, DITHER);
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
  const refShift = reduced ? 0 : Math.round(Math.cos(tSec * 2.1)) * DITHER;
  fillBayerRect(ctx, x - UNIT * 5 + refShift, snap(waterY, UNIT) + UNIT, UNIT * 10, UNIT, null, pal.bgPage, 0.5, DITHER);
  fillBayerRect(ctx, x - UNIT * 3 - refShift, snap(waterY, UNIT) + UNIT * 2, UNIT * 6, UNIT, null, pal.pale, 0.5, DITHER);
}

function drawSeagull(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  wingsUp: boolean,
  pal: SkyPalette,
): void {
  const px = snap(x, DITHER);
  const py = snap(y, DITHER);
  ctx.fillStyle = pal.bgPage;
  ctx.fillRect(px + DITHER * 2, py + DITHER, DITHER, DITHER);
  if (wingsUp) {
    ctx.fillRect(px + DITHER, py, DITHER, DITHER);
    ctx.fillRect(px + DITHER * 3, py, DITHER, DITHER);
    ctx.fillStyle = pal.mid;
    ctx.fillRect(px, py - DITHER, DITHER, DITHER);
    ctx.fillRect(px + DITHER * 4, py - DITHER, DITHER, DITHER);
  } else {
    ctx.fillRect(px + DITHER, py + DITHER, DITHER, DITHER);
    ctx.fillRect(px + DITHER * 3, py + DITHER, DITHER, DITHER);
    ctx.fillStyle = pal.mid;
    ctx.fillRect(px, py + DITHER * 2, DITHER, DITHER);
    ctx.fillRect(px + DITHER * 4, py + DITHER * 2, DITHER, DITHER);
  }
}

const SEA_GULLS: ReadonlyArray<{ y: number; speed: number; offset: number; phase: number }> = [
  { y: 146, speed: 22, offset: 0.14, phase: 0.0 },
  { y: 162, speed: 18, offset: 0.42, phase: 1.2 },
  { y: 132, speed: 25, offset: 0.78, phase: 2.4 },
];

const SEA_GLINTS: ReadonlyArray<{ cx: number; rowOffset: number; lenUnits: number; phase: number }> = [
  { cx: -680, rowOffset: 2, lenUnits: 3, phase: 0.0 },
  { cx: -420, rowOffset: 5, lenUnits: 4, phase: 1.1 },
  { cx: -280, rowOffset: 8, lenUnits: 5, phase: 2.3 },
  { cx: -60, rowOffset: 11, lenUnits: 3, phase: 0.7 },
  { cx: 140, rowOffset: 3, lenUnits: 4, phase: 1.8 },
  { cx: 340, rowOffset: 6, lenUnits: 5, phase: 2.9 },
  { cx: 620, rowOffset: 9, lenUnits: 3, phase: 1.4 },
];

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
    { ref: farWrapRef, speed: 72 * worldScale },
    { ref: midWrapRef, speed: 36 * worldScale },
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
    const center = ox + WORLD_W / 2;
    const isCompactWorld = logicalW < 920;

    // ------------------------------------------------------------------------
    // LAYER 1: Far Sea Sky + Distant Islets + Drifting Sky Wisps
    // ------------------------------------------------------------------------
    drawTopSkyOpening(farCtx, logicalW, bleedH, ox, oyBleed, pal, 240);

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
    drawFarIslet(center - (isCompactWorld ? 270 : 540), 144, 30);
    drawFarIslet(center + (isCompactWorld ? 265 : 490), 168, 36);

    // ------------------------------------------------------------------------
    // LAYER 2: Mid-ground Sea Bands + Pixel Lighthouse + Pier + Mini Knight Sailboat
    // ------------------------------------------------------------------------
    midCtx.clearRect(0, 0, logicalW, bleedH);

    // Ordered Bayer layered sea depth bands from horizon down
    midCtx.fillStyle = pal.pale;
    midCtx.fillRect(0, horizonY, logicalW, UNIT * 3);
    fillBayerRect(midCtx, 0, horizonY + UNIT * 3, logicalW, UNIT * 5, pal.pale, pal.mid, 0.5, DITHER);
    midCtx.fillStyle = pal.mid;
    midCtx.fillRect(0, horizonY + UNIT * 8, logicalW, UNIT * 7);
    fillBayerRect(
      midCtx,
      0,
      horizonY + UNIT * 15,
      logicalW,
      bleedH - (horizonY + UNIT * 15),
      pal.mid,
      pal.deep,
      0.5,
      DITHER,
    );

    // Static sea shimmer glints, beacon beam & bobbing sailboat moved to animated midAnimCanvas

    // Lighthouse (framed cleanly left-of-center so visible on mobile, tablet & desktop)
    drawPixelLighthouse(midCtx, center - 156, horizonY + UNIT * 2, pal);

    // Wooden Pier (framed right-of-center, pulled closer on narrow logical viewports)
    drawPixelPier(
      midCtx,
      center + (isCompactWorld ? 148 : 168),
      horizonY + UNIT * 4,
      isCompactWorld ? 228 : 240,
      pal,
    );

    // ------------------------------------------------------------------------
    // LAYER 3: Foreground White Bayer Sea-Foam Bank (Seamless Merge to Footer)
    // ------------------------------------------------------------------------
    foreCtx.clearRect(0, 0, logicalW, logicalH);
    drawDitheredCloudBank(
      foreCtx,
      ox,
      oyFore,
      logicalW,
      logicalH,
      SEA_FOAM_BANKS,
      pal.bgPage,
      pal.pale,
      404,
    );
  }, [size, inkRevision]);

  // Lightweight ~10 FPS stepped micro-animations: sweeping beacon, bobbing boat, seagulls & water shimmers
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
    const horizonY = snap(oyBleed + 246, UNIT);

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mq.matches;
    let inView = false;
    let rafId = 0;
    let lastTick = 0;

    const drawFrame = (tSec: number) => {
      farCtx.clearRect(0, 0, logicalW, bleedH);
      midCtx.clearRect(0, 0, logicalW, bleedH);

      // 1. Calm drifting sky cloud wisps above horizon
      const drift1 = reduced ? 0 : Math.sin(tSec * 0.25) * 26;
      const drift2 = reduced ? 0 : Math.cos(tSec * 0.2) * 22;
      fillBayerRect(
        farCtx,
        snap(center - 460 + drift1, UNIT),
        snap(oyBleed + 118, UNIT),
        120,
        UNIT * 2,
        null,
        pal.bgPage,
        0.5,
        DITHER,
      );
      fillBayerRect(
        farCtx,
        snap(center + 320 + drift2, UNIT),
        snap(oyBleed + 104, UNIT),
        108,
        UNIT * 2,
        null,
        pal.bgPage,
        0.5,
        DITHER,
      );

      // 2. Tiny gliding pixel seagulls over the open sea
      for (let i = 0; i < SEA_GULLS.length; i++) {
        const g = SEA_GULLS[i];
        const span = logicalW + 120;
        const gx = reduced
          ? logicalW * (0.28 + i * 0.24)
          : ((g.offset * span + tSec * g.speed) % span) - 60;
        const gy = oyBleed + g.y + (reduced ? 0 : Math.sin(tSec * 0.9 + g.phase) * 4);
        const wingsUp = reduced ? i % 2 === 0 : Math.floor((tSec * 2.2 + g.phase) % 2) === 0;
        drawSeagull(farCtx, gx, gy, wingsUp, pal);
      }

      // 3. Animated white sea shimmer bars glinting softly across the tide
      for (const gl of SEA_GLINTS) {
        const pulse = reduced ? 0.8 : (Math.sin(tSec * 1.9 + gl.phase) + 1) * 0.5;
        if (pulse < 0.25) continue;
        const gx = snap(center + gl.cx + (reduced ? 0 : Math.sin(tSec * 0.7 + gl.phase) * 12), UNIT);
        const gy = horizonY + UNIT * gl.rowOffset;
        midCtx.fillStyle = pulse > 0.6 ? pal.bgPage : pal.pale;
        midCtx.fillRect(gx, gy, UNIT * gl.lenUnits, DITHER);
      }

      // 4. Sweeping lighthouse beacon beam + rippling water reflection
      drawAnimatedBeacon(midCtx, center - 156, horizonY + UNIT * 2, tSec, reduced, pal);

      // 5. Gently bobbing Mini Knight Sailboat + waving pennant flag
      drawSkySailboat(midCtx, center + 18, horizonY + UNIT * 10, tSec, reduced, pal);
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!inView || reduced) return;
      if (now - lastTick >= 100) {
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
      className="pointer-events-none relative z-0 w-full overflow-hidden select-none bg-[var(--bg-page)] h-[235px] sm:h-[340px] lg:h-[420px]"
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
