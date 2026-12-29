import { useEffect, useRef, useState } from 'react';
import { fillBayerRect, getHorizonWorldScale } from './pixelSkyEngine';

interface SkyPalette {
  bgPage: string;
  pale: string;
  mid: string;
  deep: string;
}

// Native pixel unit sizes aligned as exact divisors of Hero SkyCanvas (cell = 18px)
const UNIT = 6; // Macro architectural & cloud stair-step block (18 / 3)
const DITHER = 3; // Ordered Bayer sub-pixel unit (18 / 6)
const WORLD_W = 1920; // Fixed panoramic kingdom width, centered on all viewports
const WORLD_H = 480; // Logical height before parallax bleed
const BLEED_Y = 96; // Generous vertical bleed so deep descending parallax never reveals an edge

function readSkyPalette(): SkyPalette {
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

function snap(v: number, step = UNIT): number {
  return Math.round(v / step) * step;
}

/**
 * Draws a crisp stair-stepped pixel spire/roof triangle pointing upward.
 */
function drawPixelSpire(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  baseY: number,
  baseW: number,
  height: number,
  fill: string,
  rimHighlight: string | null,
  shadowColor: string | null,
  shadowRatio = 0.5,
): void {
  const rows = Math.max(2, Math.round(height / UNIT));
  for (let r = 0; r < rows; r++) {
    const t = r / rows;
    const rowW = Math.max(UNIT, snap(baseW * (1 - t), UNIT));
    const rx = snap(centerX - rowW / 2, UNIT);
    const ry = baseY - (r + 1) * UNIT;

    ctx.fillStyle = fill;
    ctx.fillRect(rx, ry, rowW, UNIT);

    // Subtle shaded right half using ordered Bayer dither
    if (shadowColor && rowW >= UNIT * 2) {
      const shW = Math.max(UNIT, snap(rowW * 0.42, UNIT));
      fillBayerRect(ctx, rx + rowW - shW, ry, shW, UNIT, null, shadowColor, shadowRatio, DITHER);
    }

    // Sparse top-left sky-light rim highlight (3px)
    if (rimHighlight && r > 0 && r % 2 === 0) {
      ctx.fillStyle = rimHighlight;
      ctx.fillRect(rx, ry, DITHER, UNIT);
    }
  }
}

/**
 * Draws a pixel castle tower with optional crenellated battlements, spire roof, and crisp pennant.
 */
interface TowerSpec {
  cx: number; // Relative to WORLD_W / 2
  topY: number;
  baseY: number;
  w: number;
  spireH?: number;
  battlements?: boolean;
  pennantDir?: 1 | -1;
  tone: 'far' | 'mid' | 'deep';
  rim?: boolean;
}

function drawPixelTower(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  spec: TowerSpec,
  pal: SkyPalette,
): void {
  const cx = snap(ox + WORLD_W / 2 + spec.cx, UNIT);
  const w = snap(spec.w, UNIT);
  const x = snap(cx - w / 2, UNIT);
  const topY = snap(oy + spec.topY, UNIT);
  const baseY = snap(oy + spec.baseY, UNIT);
  const h = Math.max(UNIT, baseY - topY);

  const mainFill =
    spec.tone === 'far' ? pal.pale : spec.tone === 'deep' ? pal.deep : pal.mid;

  // Tower shaft
  if (spec.tone === 'far') {
    fillBayerRect(ctx, x, topY, w, h, pal.pale, pal.mid, 0.25, DITHER);
  } else {
    ctx.fillStyle = mainFill;
    ctx.fillRect(x, topY, w, h);

    // Volumetric shadow on right edge via ordered Bayer dithering (zero grey/black)
    if (spec.tone === 'mid' && w >= UNIT * 4) {
      const shW = snap(w * 0.36, UNIT);
      fillBayerRect(ctx, x + w - shW, topY, shW, h, null, pal.deep, 0.5, DITHER);
      const deepStrip = Math.max(DITHER, snap(w * 0.14, DITHER));
      ctx.fillStyle = pal.deep;
      ctx.fillRect(x + w - deepStrip, topY, deepStrip, h);
    } else if (spec.tone === 'deep' && w >= UNIT * 4) {
      // Subtle sunlit left edge on foreground deep towers
      const litW = snap(w * 0.22, UNIT);
      fillBayerRect(ctx, x, topY, litW, h, null, pal.mid, 0.5, DITHER);
    }

    // Sparse top-left sunlit rim highlight (3px)
    if (spec.rim) {
      ctx.fillStyle = pal.pale;
      ctx.fillRect(x, topY, DITHER, Math.min(h, UNIT * 12));
    }
  }

  // Optional crenellated battlements
  if (spec.battlements) {
    const crownW = w + UNIT * 2;
    const crownX = x - UNIT;
    const crownY = topY - UNIT;
    if (spec.tone === 'far') {
      fillBayerRect(ctx, crownX, crownY, crownW, UNIT, pal.pale, pal.mid, 0.25, DITHER);
    } else {
      ctx.fillStyle = mainFill;
      ctx.fillRect(crownX, crownY, crownW, UNIT);
      if (spec.tone === 'mid') {
        fillBayerRect(ctx, crownX + crownW - UNIT * 2, crownY, UNIT * 2, UNIT, null, pal.deep, 0.5, DITHER);
      }
      if (spec.rim) {
        ctx.fillStyle = pal.pale;
        ctx.fillRect(crownX, crownY, crownW - UNIT * 2, DITHER);
      }
    }

    // Merlons (crenellations)
    const merlonY = crownY - UNIT;
    for (let mx = crownX; mx < crownX + crownW; mx += UNIT * 2) {
      if (spec.tone === 'far') {
        fillBayerRect(ctx, mx, merlonY, UNIT, UNIT, pal.pale, pal.mid, 0.25, DITHER);
      } else {
        ctx.fillStyle = mx > crownX + crownW - UNIT * 3 && spec.tone === 'mid' ? pal.deep : mainFill;
        ctx.fillRect(mx, merlonY, UNIT, UNIT);
        if (spec.rim && mx === crownX) {
          ctx.fillStyle = pal.pale;
          ctx.fillRect(mx, merlonY, UNIT, DITHER);
        }
      }
    }
  }

  // Optional pointed pixel spire roof
  if (spec.spireH && spec.spireH > 0) {
    const spireBaseY = spec.battlements ? topY - UNIT : topY;
    if (spec.tone === 'far') {
      const rows = Math.max(2, Math.round(spec.spireH / UNIT));
      for (let r = 0; r < rows; r++) {
        const rowW = Math.max(UNIT, snap((w + UNIT) * (1 - r / rows), UNIT));
        const rx = snap(cx - rowW / 2, UNIT);
        const ry = spireBaseY - (r + 1) * UNIT;
        fillBayerRect(ctx, rx, ry, rowW, UNIT, pal.pale, pal.mid, 0.25, DITHER);
      }
    } else {
      drawPixelSpire(
        ctx,
        cx,
        spireBaseY,
        w + UNIT,
        spec.spireH,
        mainFill,
        spec.rim ? pal.pale : null,
        spec.tone === 'mid' ? pal.deep : null,
        0.5,
      );
    }

    // Crisp silhouette flagpole (animated waving pennant drawn on midAnimCanvas)
    if (spec.pennantDir && spec.tone !== 'far') {
      const peakY = spireBaseY - snap(spec.spireH, UNIT);
      const poleX = cx - Math.floor(DITHER / 2);
      const poleH = UNIT * 3;
      ctx.fillStyle = pal.deep;
      ctx.fillRect(poleX, peakY - poleH, DITHER, poleH);
    }
  }
}

/**
 * Draws a connecting stepped pixel wall / arched sky viaduct between two X offsets (relative to center).
 */
function drawArchedWall(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  xStartRel: number,
  xEndRel: number,
  topYRel: number,
  baseYRel: number,
  archSpan: number,
  tone: 'far' | 'mid' | 'deep',
  pal: SkyPalette,
): void {
  const x0 = snap(ox + WORLD_W / 2 + xStartRel, UNIT);
  const x1 = snap(ox + WORLD_W / 2 + xEndRel, UNIT);
  const topY = snap(oy + topYRel, UNIT);
  const baseY = snap(oy + baseYRel, UNIT);
  const w = Math.max(UNIT, x1 - x0);
  const h = Math.max(UNIT, baseY - topY);

  if (tone === 'far') {
    fillBayerRect(ctx, x0, topY, w, h, pal.pale, pal.mid, 0.25, DITHER);
  } else {
    const fill = tone === 'deep' ? pal.deep : pal.mid;
    ctx.fillStyle = fill;
    ctx.fillRect(x0, topY, w, h);

    // Subtle lower Bayer shadow band under parapet
    if (tone === 'mid') {
      fillBayerRect(ctx, x0, topY + UNIT * 2, w, UNIT * 2, null, pal.deep, 0.5, DITHER);
      ctx.fillStyle = pal.pale;
      ctx.fillRect(x0, topY, w, DITHER);
    }

    // Small crenellations along wall top
    for (let mx = x0; mx < x1 - UNIT; mx += UNIT * 3) {
      ctx.fillStyle = fill;
      ctx.fillRect(mx, topY - UNIT, UNIT * 2, UNIT);
    }
  }

  // Carve crisp pixel arches along the viaduct so Layer 1 sky shows through!
  if (archSpan >= UNIT * 4 && h >= UNIT * 7) {
    const archTopY = topY + UNIT * 4;
    const archH = baseY - archTopY;
    const pitch = snap(archSpan + UNIT * 3, UNIT);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    for (let ax = x0 + UNIT * 2; ax + archSpan <= x1 - UNIT * 2; ax += pitch) {
      // Stepped pixel arch top
      ctx.fillRect(ax + UNIT, archTopY, archSpan - UNIT * 2, UNIT);
      ctx.fillRect(ax, archTopY + UNIT, archSpan, archH - UNIT);
    }
    ctx.restore();
  }
}

/**
 * Draws an organic blocky stair-step cloud puff cluster with ordered Bayer dithering along its rim.
 */
interface CloudPuff {
  cx: number; // relative to WORLD_W / 2
  baseY: number;
  rx: number;
  ry: number;
}

function drawDitheredCloudBank(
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

  // Step 1: Outer Bayer rim halo (50% checkerboard coreColor/rimColor + sparse outer dots)
  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const cx = snap(worldCenter + p.cx, UNIT);
    const by = snap(oy + p.baseY, UNIT);
    const rx = snap(p.rx, UNIT);
    const ry = snap(p.ry, UNIT);

    // Outer light dither rim (25% core over rimColor -> subtle stair-step cloud mist)
    for (let row = 0; row <= ry + UNIT * 2; row += UNIT) {
      const ny = row / (ry + UNIT * 2);
      if (ny > 1) continue;
      const halfW = snap(Math.sqrt(Math.max(0, 1 - ny * ny)) * (rx + UNIT * 2), UNIT);
      if (halfW < UNIT) continue;
      const yPos = by - row;
      fillBayerRect(
        ctx,
        cx - halfW,
        yPos,
        halfW * 2,
        UNIT,
        null,
        rimColor,
        0.5,
        DITHER,
      );
    }
  }

  // Step 2: Mid Bayer transition ring (50% coreColor + rimColor)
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
      const yPos = by - row;
      fillBayerRect(
        ctx,
        cx - halfW,
        yPos,
        halfW * 2,
        UNIT,
        rimColor,
        coreColor,
        0.5,
        DITHER,
      );
    }
  }

  // Step 3: Crisp solid white core cloud domes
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

  // Solid apron merging seamlessly into #ffffff Selected Work below
  const floorY = snap(oy + solidFloorY, UNIT);
  if (floorY < canvasH) {
    corePath.rect(0, floorY, canvasW, canvasH - floorY);
  }

  ctx.fillStyle = coreColor;
  ctx.fill(corePath);
}

// ============================================================================
// Scene Blueprints (Centered around WORLD_W / 2 for symmetric mobile cropping)
// ============================================================================

const FAR_TOWERS: readonly TowerSpec[] = [
  { cx: -760, topY: 162, baseY: 360, w: 36, spireH: 54, tone: 'far' },
  { cx: -590, topY: 146, baseY: 360, w: 42, spireH: 66, battlements: true, tone: 'far' },
  { cx: -410, topY: 132, baseY: 360, w: 36, spireH: 72, tone: 'far' },
  { cx: -220, topY: 120, baseY: 360, w: 48, spireH: 84, battlements: true, tone: 'far' },
  { cx: 195, topY: 124, baseY: 360, w: 42, spireH: 78, battlements: true, tone: 'far' },
  { cx: 380, topY: 138, baseY: 360, w: 36, spireH: 66, tone: 'far' },
  { cx: 560, topY: 148, baseY: 360, w: 48, spireH: 60, battlements: true, tone: 'far' },
  { cx: 740, topY: 164, baseY: 360, w: 36, spireH: 48, tone: 'far' },
];

const MID_TOWERS: readonly TowerSpec[] = [
  // Far-left panoramic wing
  { cx: -840, topY: 236, baseY: 420, w: 48, spireH: 48, battlements: true, tone: 'mid', rim: true },
  { cx: -700, topY: 214, baseY: 420, w: 54, spireH: 66, battlements: true, tone: 'mid', rim: true },
  { cx: -540, topY: 192, baseY: 420, w: 60, spireH: 78, battlements: true, pennantDir: 1, tone: 'mid', rim: true },
  { cx: -390, topY: 220, baseY: 420, w: 42, spireH: 54, tone: 'deep', rim: true },

  // Central Royal Citadel Keep (always framed dead-center on mobile, tablet & desktop!)
  { cx: -216, topY: 184, baseY: 420, w: 54, spireH: 78, battlements: true, tone: 'mid', rim: true },
  { cx: -120, topY: 158, baseY: 420, w: 66, spireH: 90, battlements: true, pennantDir: -1, tone: 'mid', rim: true },
  { cx: 0, topY: 138, baseY: 420, w: 84, spireH: 102, battlements: true, pennantDir: 1, tone: 'deep', rim: true },
  { cx: 108, topY: 164, baseY: 420, w: 60, spireH: 84, battlements: true, pennantDir: 1, tone: 'mid', rim: true },
  { cx: 204, topY: 192, baseY: 420, w: 48, spireH: 66, battlements: true, tone: 'deep', rim: true },

  // Far-right panoramic wing
  { cx: 366, topY: 214, baseY: 420, w: 48, spireH: 60, tone: 'mid', rim: true },
  { cx: 516, topY: 188, baseY: 420, w: 60, spireH: 84, battlements: true, pennantDir: 1, tone: 'mid', rim: true },
  { cx: 684, topY: 216, baseY: 420, w: 54, spireH: 60, battlements: true, tone: 'deep', rim: true },
  { cx: 834, topY: 240, baseY: 420, w: 48, spireH: 48, battlements: true, tone: 'mid', rim: true },
];

const FOREGROUND_CLOUDS: readonly CloudPuff[] = [
  { cx: -900, baseY: 432, rx: 126, ry: 72 },
  { cx: -740, baseY: 438, rx: 144, ry: 84 },
  { cx: -560, baseY: 432, rx: 132, ry: 72 },
  { cx: -390, baseY: 444, rx: 150, ry: 90 },
  { cx: -210, baseY: 438, rx: 138, ry: 78 },
  { cx: -40, baseY: 444, rx: 156, ry: 84 },
  { cx: 140, baseY: 438, rx: 144, ry: 78 },
  { cx: 320, baseY: 444, rx: 150, ry: 90 },
  { cx: 500, baseY: 432, rx: 138, ry: 72 },
  { cx: 680, baseY: 438, rx: 144, ry: 84 },
  { cx: 860, baseY: 432, rx: 132, ry: 72 },
];

const FLOATING_WISPS: ReadonlyArray<{ cx: number; y: number; w: number; h: number; speed: number }> = [
  { cx: -640, y: 126, w: 120, h: 12, speed: 9 },
  { cx: -290, y: 108, w: 96, h: 12, speed: 12 },
  { cx: 260, y: 114, w: 114, h: 12, speed: 8 },
  { cx: 610, y: 132, w: 108, h: 12, speed: 10 },
];

const GLIDING_BIRDS: ReadonlyArray<{
  y: number;
  speed: number;
  offset: number;
  flapOffset: number;
  tone: 'mid' | 'deep';
}> = [
  { y: 118, speed: 24, offset: 0.12, flapOffset: 0, tone: 'deep' },
  { y: 136, speed: 20, offset: 0.48, flapOffset: 1.4, tone: 'mid' },
  { y: 102, speed: 28, offset: 0.78, flapOffset: 2.3, tone: 'mid' },
];

const SKY_SPARKLES: ReadonlyArray<{ cx: number; y: number; phase: number }> = [
  { cx: -540, y: 100, phase: 0.0 },
  { cx: -195, y: 92, phase: 1.2 },
  { cx: 62, y: 78, phase: 2.1 },
  { cx: 240, y: 118, phase: 0.7 },
  { cx: 516, y: 98, phase: 1.8 },
];

/**
 * Draws a crisp 4-frame waving pixel pennant flag at the top of a castle spire flagpole.
 */
function drawWavingPennant(
  ctx: CanvasRenderingContext2D,
  poleX: number,
  poleTopY: number,
  dir: 1 | -1,
  frame: number,
  isRoyalKeep: boolean,
  pal: SkyPalette,
): void {
  const segW = UNIT;
  const segCount = isRoyalKeep ? 4 : 3;
  const flagH = isRoyalKeep ? DITHER * 3 : DITHER * 2;
  const stepX = dir === 1 ? poleX + DITHER : poleX - segW;

  for (let s = 0; s < segCount; s++) {
    const sx = stepX + s * segW * dir;
    const waveOffset = Math.round(Math.sin((frame * 0.9) - s * 1.15) * 1.0) * DITHER;
    const taper = s === segCount - 1 ? DITHER : 0;
    const sy = poleTopY + waveOffset;
    const sh = Math.max(DITHER, flagH - taper);

    ctx.fillStyle = pal.deep;
    ctx.fillRect(sx, sy, segW, sh);

    // Subtle sunlit top pixel highlight on royal banners
    if (s < segCount - 1 && isRoyalKeep) {
      ctx.fillStyle = pal.pale;
      ctx.fillRect(sx, sy, segW, DITHER);
    } else if (s === 0) {
      ctx.fillStyle = pal.mid;
      ctx.fillRect(sx, sy, segW, DITHER);
    }
  }
}

/**
 * Draws a tiny crisp 2-frame pixel bird silhouette gliding across the sky horizon.
 */
function drawPixelBird(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  wingsUp: boolean,
  color: string,
): void {
  const px = snap(x, DITHER);
  const py = snap(y, DITHER);
  ctx.fillStyle = color;
  // Body center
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
 * Draws a crisp 3-state pixel sparkle twinkle in the sky haze.
 */
function drawPixelSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  stage: number,
  color: string,
): void {
  if (stage <= 0) return;
  const px = snap(x, DITHER);
  const py = snap(y, DITHER);
  ctx.fillStyle = color;
  if (stage === 1) {
    ctx.fillRect(px, py, DITHER, DITHER);
  } else {
    ctx.fillRect(px, py, DITHER, DITHER);
    ctx.fillRect(px - DITHER, py, DITHER, DITHER);
    ctx.fillRect(px + DITHER, py, DITHER, DITHER);
    ctx.fillRect(px, py - DITHER, DITHER, DITHER);
    ctx.fillRect(px, py + DITHER, DITHER, DITHER);
  }
}

export function SkyKingdomTransition() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const farWrapRef = useRef<HTMLDivElement | null>(null);
  const midWrapRef = useRef<HTMLDivElement | null>(null);
  const farCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const farAnimCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const midCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const midAnimCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const foreCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [size, setSize] = useState({ w: 0, h: 0 });
  const [inkRevision, setInkRevision] = useState(0);

  // Repaint instantaneously when user switches Sky Ink palette in Footer (Azure / Cobalt / Teal)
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

  // Measure container width & height (+ re-sync cleanly after page transitions / preloader)
  useEffect(() => {
    const el = rootRef.current;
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
  }, []);

  const worldScale = getHorizonWorldScale(
    size.w || (typeof window !== 'undefined' ? window.innerWidth : 1024),
  );
  const cssBleedY = Math.round(BLEED_Y * worldScale);

  // Draw all 3 native pixel-art layers whenever viewport size or Sky Ink palette changes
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

    // Centered horizontal world offset snapped to native UNIT (6px) with zero stretch on mobile
    const ox = snap((logicalW - WORLD_W) / 2, UNIT);
    // Align logical WORLD_H bottom with container bottom so cloud bank sits flush
    const oyFore = snap(logicalH - WORLD_H, UNIT);
    const oyBleed = oyFore + BLEED_Y;

    // ------------------------------------------------------------------------
    // LAYER 1: Far Horizon - Seamless White-to-Sky Bayer Opening + Distant Spires
    // ------------------------------------------------------------------------
    farCtx.clearRect(0, 0, logicalW, bleedH);
    farCtx.fillStyle = pal.bgPage;
    farCtx.fillRect(0, 0, logicalW, bleedH);

    // Organic stair-stepped top cloud opening from #ffffff into atmospheric --sky-pale haze
    const skyStartY = Math.max(BLEED_Y, oyBleed + 24);
    fillBayerRect(farCtx, 0, skyStartY, logicalW, UNIT * 4, pal.bgPage, pal.pale, 0.25, DITHER);
    fillBayerRect(farCtx, 0, skyStartY + UNIT * 4, logicalW, UNIT * 5, pal.bgPage, pal.pale, 0.5, DITHER);
    fillBayerRect(farCtx, 0, skyStartY + UNIT * 9, logicalW, UNIT * 4, pal.bgPage, pal.pale, 0.75, DITHER);

    // Solid pale atmospheric sky haze behind kingdom
    const solidSkyY = skyStartY + UNIT * 13;
    farCtx.fillStyle = pal.pale;
    farCtx.fillRect(0, solidSkyY, logicalW, bleedH - solidSkyY);

    // Subtle deeper sky-mid Bayer haze near lower horizon behind the citadel
    const midHazeY = oyBleed + 240;
    fillBayerRect(farCtx, 0, midHazeY, logicalW, bleedH - midHazeY, pal.pale, pal.mid, 0.25, DITHER);

    // Crisp stair-stepped white upper-cloud scallops breaking up any horizontal top line
    for (let wx = -960; wx <= 960; wx += 180) {
      const cx = snap(ox + WORLD_W / 2 + wx + ((Math.abs(wx) / 180) % 2 === 0 ? 0 : 42), UNIT);
      const bumpW = snap(96 + ((Math.abs(wx) * 7) % 48), UNIT);
      const bumpH = snap(18 + ((Math.abs(wx) * 5) % 18), UNIT);
      farCtx.fillStyle = pal.bgPage;
      farCtx.fillRect(cx - bumpW / 2, 0, bumpW, skyStartY + bumpH);
      fillBayerRect(
        farCtx,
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

    // Distant floating cloud wisps moved to animated farAnimCanvas for calm drifting motion

    // Far horizon castle spires & connecting distant ridge wall
    drawArchedWall(farCtx, ox, oyBleed, -740, 720, 250, 380, UNIT * 5, 'far', pal);
    for (const tower of FAR_TOWERS) {
      drawPixelTower(farCtx, ox, oyBleed, tower, pal);
    }

    // ------------------------------------------------------------------------
    // LAYER 2: Mid-ground Royal Citadel Silhouette (Aerial Perspective Sky Palette)
    // ------------------------------------------------------------------------
    midCtx.clearRect(0, 0, logicalW, bleedH);

    // Connecting royal arched sky-bridges & stepped fortress curtain walls
    drawArchedWall(midCtx, ox, oyBleed, -820, -540, 290, 420, UNIT * 4, 'mid', pal);
    drawArchedWall(midCtx, ox, oyBleed, -540, -216, 266, 420, UNIT * 5, 'mid', pal);
    drawArchedWall(midCtx, ox, oyBleed, -216, 204, 248, 420, UNIT * 5, 'mid', pal);
    drawArchedWall(midCtx, ox, oyBleed, 204, 516, 266, 420, UNIT * 5, 'mid', pal);
    drawArchedWall(midCtx, ox, oyBleed, 516, 820, 292, 420, UNIT * 4, 'mid', pal);

    // Draw back mid-tone towers first, then bold deep foreground keep towers
    for (const tower of MID_TOWERS) {
      if (tower.tone === 'mid') {
        drawPixelTower(midCtx, ox, oyBleed, tower, pal);
      }
    }
    for (const tower of MID_TOWERS) {
      if (tower.tone === 'deep') {
        drawPixelTower(midCtx, ox, oyBleed, tower, pal);
      }
    }

    // ------------------------------------------------------------------------
    // LAYER 3: Foreground White Cloud Bank (Seamless Ordered Bayer Merge to #ffffff)
    // ------------------------------------------------------------------------
    foreCtx.clearRect(0, 0, logicalW, logicalH);
    drawDitheredCloudBank(
      foreCtx,
      ox,
      oyFore,
      logicalW,
      logicalH,
      FOREGROUND_CLOUDS,
      pal.bgPage,
      pal.pale,
      432,
    );

    // Sparse floating pixel cloud dots rising gently above the cloud bank (matching Hero sky puffs)
    const dotPath = new Path2D();
    const dotSeeds = [-780, -610, -450, -290, -145, 72, 235, 415, 595, 760];
    for (let i = 0; i < dotSeeds.length; i++) {
      const dx = snap(ox + WORLD_W / 2 + dotSeeds[i], UNIT);
      const dy = snap(oyFore + 332 + (i % 3) * 14, UNIT);
      dotPath.rect(dx, dy, UNIT * 2, UNIT);
      dotPath.rect(dx + UNIT * 2, dy + UNIT, UNIT, UNIT);
    }
    foreCtx.fillStyle = pal.bgPage;
    foreCtx.fill(dotPath);
  }, [size, inkRevision]);

  // Lightweight ~10 FPS stepped pixel animations: waving flags, drifting cloud wisps, gliding birds & sky sparkles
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
    const worldCenter = ox + WORLD_W / 2;

    const flagTowers = MID_TOWERS.filter((t) => t.pennantDir && t.tone !== 'far' && t.spireH);

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mq.matches;
    let inView = false;
    let rafId = 0;
    let lastTick = 0;

    const drawAnimFrame = (tSec: number) => {
      farCtx.clearRect(0, 0, logicalW, bleedH);
      midCtx.clearRect(0, 0, logicalW, bleedH);

      // 1. Slowly drifting atmospheric pixel cloud wisps
      for (let i = 0; i < FLOATING_WISPS.length; i++) {
        const wisp = FLOATING_WISPS[i];
        const drift = reduced ? 0 : Math.sin(tSec * 0.25 + i * 1.6) * 28;
        const wx = snap(worldCenter + wisp.cx + drift, UNIT);
        const wy = snap(oyBleed + wisp.y, UNIT);
        fillBayerRect(farCtx, wx - wisp.w / 2, wy, wisp.w, wisp.h, null, pal.bgPage, 0.5, DITHER);
        farCtx.fillStyle = pal.bgPage;
        farCtx.fillRect(wx - wisp.w * 0.3, wy + DITHER, snap(wisp.w * 0.6, UNIT), UNIT);
      }

      // 2. Calm gliding pixel birds behind the citadel spires
      for (let i = 0; i < GLIDING_BIRDS.length; i++) {
        const b = GLIDING_BIRDS[i];
        const span = logicalW + 120;
        const bx = reduced
          ? logicalW * (0.28 + i * 0.24)
          : ((b.offset * span + tSec * b.speed) % span) - 60;
        const by = oyBleed + b.y + (reduced ? 0 : Math.sin(tSec * 0.9 + b.flapOffset) * 4);
        const wingsUp = reduced ? i % 2 === 0 : Math.floor((tSec * 2.4 + b.flapOffset) % 2) === 0;
        drawPixelBird(farCtx, bx, by, wingsUp, b.tone === 'deep' ? pal.deep : pal.mid);
      }

      // 3. Subtle white sky-light sparkles near tall spires
      for (const sp of SKY_SPARKLES) {
        const wave = reduced ? 0.5 : (Math.sin(tSec * 1.5 + sp.phase) + 1) * 0.5;
        const stage = wave > 0.86 ? 2 : wave > 0.68 ? 1 : 0;
        drawPixelSparkle(farCtx, worldCenter + sp.cx, oyBleed + sp.y, stage, pal.bgPage);
      }

      // 4. Crisp waving royal pennant flags locked 1:1 on top of the midground citadel spires
      const stepFrame = reduced ? 0 : tSec * 4.5;
      for (let i = 0; i < flagTowers.length; i++) {
        const spec = flagTowers[i];
        const cx = snap(worldCenter + spec.cx, UNIT);
        const topY = snap(oyBleed + spec.topY, UNIT);
        const spireBaseY = spec.battlements ? topY - UNIT : topY;
        const peakY = spireBaseY - snap(spec.spireH ?? 0, UNIT);
        const poleX = cx - Math.floor(DITHER / 2);
        const poleTopY = peakY - UNIT * 3;
        drawWavingPennant(
          midCtx,
          poleX,
          poleTopY,
          spec.pennantDir ?? 1,
          stepFrame + i * 1.1,
          spec.cx === 0,
          pal,
        );
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!inView || reduced) return;
      if (now - lastTick >= 100) {
        lastTick = now;
        drawAnimFrame(now / 1000);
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
        drawAnimFrame(0);
      } else {
        start();
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
        if (inView) {
          drawAnimFrame(performance.now() / 1000);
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

    // Paint initial static frame immediately
    drawAnimFrame(0);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      mq.removeEventListener('change', onReducedChange);
    };
  }, [size, inkRevision]);

  // Smooth GPU-accelerated scroll parallax ("descending past the floating kingdom")
  useEffect(() => {
    const root = rootRef.current;
    const farWrap = farWrapRef.current;
    const midWrap = midWrapRef.current;
    if (!root || !farWrap || !midWrap) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mq.matches;
    let inView = false;
    let rafId = 0;

    const reset = () => {
      farWrap.style.transform = 'translate3d(0, 0, 0)';
      midWrap.style.transform = 'translate3d(0, 0, 0)';
    };

    const applyParallax = () => {
      rafId = 0;
      if (reduced || !inView) return;
      const rect = root.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // norm: -1 when below viewport -> 0 centered -> +1 scrolled past top
      const centerOffset = (vh * 0.5 - (rect.top + rect.height * 0.5)) / vh;
      const norm = Math.max(-1, Math.min(1, centerOffset));

      // Deep aerial parallax: far spires lag strongly, royal citadel glides at mid-depth, foreground clouds stay 1:1
      const ws = getHorizonWorldScale(rect.width || window.innerWidth);
      farWrap.style.transform = `translate3d(0, ${(norm * 84 * ws).toFixed(1)}px, 0)`;
      midWrap.style.transform = `translate3d(0, ${(norm * 42 * ws).toFixed(1)}px, 0)`;
    };

    const schedule = () => {
      if (reduced || !inView || rafId) return;
      rafId = requestAnimationFrame(applyParallax);
    };

    const onPostSettle = () => {
      if (reduced) return;
      const rect = root.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      inView = rect.bottom >= -220 && rect.top <= vh + 220;
      if (inView) schedule();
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
  }, []);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none relative z-0 w-full overflow-hidden select-none bg-[var(--bg-page)] h-[255px] sm:h-[380px] lg:h-[480px]"
    >
      {/* Layer 1: Far Horizon (lightest atmospheric sky haze + distant spires + drifting wisps/birds) */}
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

      {/* Layer 2: Mid-ground Royal Citadel Silhouette + waving royal pennant flags */}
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

      {/* Layer 3: Foreground White Bayer-Dithered Cloud Bank (normal scroll flow, seamless merge into #work) */}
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
