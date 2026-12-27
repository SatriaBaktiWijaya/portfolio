import { useEffect, useRef, useState, type PointerEvent } from 'react';
import {
  BAYER_4X4,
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
import { KNIGHT_HELMET_PATH } from './SatriaKnightMark';

interface FishSpec {
  baseX: number; // relative to center (-700..700)
  yRatio: number; // 0.25..0.68
  speed: number;
  dir: 1 | -1;
  phase: number;
  large?: boolean;
}

const REEF_FISH: FishSpec[] = [
  { baseX: -460, yRatio: 0.34, speed: 24, dir: 1, phase: 0.4, large: true },
  { baseX: -410, yRatio: 0.40, speed: 24, dir: 1, phase: 1.2 },
  { baseX: -495, yRatio: 0.43, speed: 24, dir: 1, phase: 2.1 },
  { baseX: 380, yRatio: 0.28, speed: 20, dir: -1, phase: 0.9, large: true },
  { baseX: 430, yRatio: 0.34, speed: 20, dir: -1, phase: 1.8 },
  { baseX: 160, yRatio: 0.56, speed: 16, dir: -1, phase: 2.8 },
  { baseX: -220, yRatio: 0.60, speed: 18, dir: 1, phase: 3.6 },
];

interface BubbleSpec {
  offsetX: number;
  speed: number;
  phase: number;
  size: number;
  fromHelmet?: boolean;
}

const REEF_BUBBLES: BubbleSpec[] = [
  { offsetX: -340, speed: 22, phase: 0.2, size: DITHER },
  { offsetX: -190, speed: 18, phase: 1.4, size: UNIT },
  { offsetX: -54, speed: 26, phase: 0.7, size: DITHER, fromHelmet: true },
  { offsetX: -12, speed: 20, phase: 2.1, size: UNIT, fromHelmet: true },
  { offsetX: 36, speed: 24, phase: 3.4, size: DITHER, fromHelmet: true },
  { offsetX: 74, speed: 19, phase: 1.0, size: DITHER, fromHelmet: true },
  { offsetX: 210, speed: 21, phase: 2.6, size: UNIT },
  { offsetX: 360, speed: 25, phase: 0.5, size: DITHER },
  { offsetX: -480, speed: 17, phase: 3.1, size: DITHER },
  { offsetX: 490, speed: 20, phase: 1.9, size: UNIT },
];

function drawPixelFish(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: 1 | -1,
  large: boolean,
  pal: SkyPalette,
) {
  const px = snap(x, DITHER);
  const py = snap(y, DITHER);
  const s = DITHER;

  if (large) {
    ctx.fillStyle = pal.deep;
    ctx.fillRect(px - s * 2, py, s * 5, s * 2);
    ctx.fillRect(px - s, py - s, s * 3, s);
    ctx.fillRect(px + (dir > 0 ? -s * 4 : s * 3), py - s, s, s * 3);
    ctx.fillRect(px + (dir > 0 ? -s * 3 : s * 2), py, s, s * 2);
    ctx.fillStyle = pal.mid;
    ctx.fillRect(px - s, py, s * 3, s);
    ctx.fillStyle = pal.bgPage;
    ctx.fillRect(px + (dir > 0 ? s * 2 : -s * 2), py, s, s);
  } else {
    ctx.fillStyle = pal.mid;
    ctx.fillRect(px - s, py, s * 3, s * 2);
    ctx.fillRect(px + (dir > 0 ? -s * 2 : s * 2), py, s, s * 2);
    ctx.fillStyle = pal.deep;
    ctx.fillRect(px + (dir > 0 ? s : -s), py, s, s);
  }
}

function drawBranchingCoral(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  scale: number,
  tone: 'mid' | 'deep',
  pal: SkyPalette,
) {
  const x = snap(cx, UNIT);
  const y = snap(baseY, UNIT);
  const u = UNIT;
  const main = tone === 'deep' ? pal.deep : pal.mid;
  const hi = tone === 'deep' ? pal.mid : pal.pale;

  const h = Math.round(5 * scale) * u;
  ctx.fillStyle = main;
  ctx.fillRect(x - u, y - h, u * 2, h);
  ctx.fillStyle = hi;
  ctx.fillRect(x - u, y - h, DITHER, h - u);

  const lbY = y - Math.round(h * 0.55);
  const lbW = Math.round(3 * scale) * u;
  const lbH = Math.round(3 * scale) * u;
  ctx.fillStyle = main;
  ctx.fillRect(x - u - lbW, lbY, lbW, u);
  ctx.fillRect(x - u - lbW, lbY - lbH, u, lbH);
  ctx.fillStyle = hi;
  ctx.fillRect(x - u - lbW, lbY - lbH, DITHER, lbH);

  const rbY = y - Math.round(h * 0.72);
  const rbW = Math.round(3 * scale) * u;
  const rbH = Math.round(3.5 * scale) * u;
  ctx.fillStyle = main;
  ctx.fillRect(x + u, rbY, rbW, u);
  ctx.fillRect(x + rbW, rbY - rbH, u, rbH);
  ctx.fillStyle = hi;
  ctx.fillRect(x + rbW, rbY - rbH, DITHER, rbH);

  ctx.fillStyle = hi;
  ctx.fillRect(x - u, y - h - u, u, u);
  ctx.fillStyle = main;
  ctx.fillRect(x, y - h - u, u, u);
}

function drawBrainCoralMound(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  rx: number,
  ry: number,
  tone: 'mid' | 'deep',
  pal: SkyPalette,
) {
  const x = snap(cx, UNIT);
  const y = snap(baseY, UNIT);
  const main = tone === 'deep' ? pal.deep : pal.mid;
  const hi = tone === 'deep' ? pal.mid : pal.pale;

  for (let row = 0; row <= ry; row += UNIT) {
    const ny = row / Math.max(UNIT, ry);
    if (ny > 1) continue;
    const hw = snap(Math.sqrt(Math.max(0, 1 - ny * ny)) * rx, UNIT);
    if (hw < UNIT) continue;
    const ryPos = y - row;
    ctx.fillStyle = main;
    ctx.fillRect(x - hw, ryPos, hw * 2, UNIT);
    if (row > ry * 0.4) {
      fillBayerRect(
        ctx,
        x - hw,
        ryPos,
        Math.max(UNIT, snap(hw * 1.1, UNIT)),
        UNIT,
        null,
        hi,
        0.5,
        DITHER,
      );
    }
  }
}

function drawSwayingKelp(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  segments: number,
  tSec: number,
  phase: number,
  tone: 'pale' | 'mid' | 'deep',
  pal: SkyPalette,
) {
  const fill = tone === 'deep' ? pal.deep : tone === 'mid' ? pal.mid : pal.pale;
  const hi = tone === 'deep' ? pal.mid : pal.pale;

  for (let i = 0; i < segments; i++) {
    const frac = i / Math.max(1, segments - 1);
    const sway = Math.sin(tSec * 1.5 + phase + frac * 2.1) * (frac * UNIT * 2.2);
    const sx = snap(baseX + sway, DITHER);
    const sy = snap(baseY - (i + 1) * UNIT, UNIT);
    const w = i < segments - 2 ? UNIT : DITHER;
    ctx.fillStyle = fill;
    ctx.fillRect(sx, sy, w, UNIT);
    if (i % 2 === 1 && w >= UNIT) {
      ctx.fillStyle = hi;
      ctx.fillRect(sx, sy, DITHER, UNIT);
    }
  }
}

/**
 * Interactive Sunken Knight Helmet Canvas (inspired by andreas.vision's footer horse):
 * - Stays peacefully still & sunken in its iconic silhouette (zero spinning/turning)
 * - At rest: crisp 45° diagonal Azure-blue hatching inside the helmet silhouette
 * - On cursor hover: a chunky organic 4-color Azure pixel-dithered cloud bloom spreads
 *   from the cursor position inside the clipped helmet silhouette, turning the hatched
 *   lines into crisp Bayer-dithered pixel art right under your cursor!
 */
function HatchedPixelHelmet({
  onHoverChange,
  inkRevision,
}: {
  onHoverChange: (hovered: boolean) => void;
  inkRevision: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({
    hovered: false,
    tx: 260,
    ty: 240,
    cx: 260,
    cy: 240,
    strength: 0,
    time: 0,
  });
  const rafRef = useRef(0);
  const drawRef = useRef<(() => void) | null>(null);
  const touchTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pal = readSkyPalette();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const VB_X = 70;
    const VB_Y = 36;
    const VB_W = 400;
    const VB_H = 390;

    const CSS_W = 260;
    const CSS_H = Math.round((CSS_W * VB_H) / VB_W);
    canvas.width = Math.round(CSS_W * dpr);
    canvas.height = Math.round(CSS_H * dpr);

    const helmetPath = new Path2D(KNIGHT_HELMET_PATH);

    // Pre-render crisp 45° diagonal hatch tile pattern in viewBox units
    const hatchTile = document.createElement('canvas');
    hatchTile.width = 16;
    hatchTile.height = 16;
    const hctx = hatchTile.getContext('2d');
    if (hctx) {
      hctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
      hctx.fillRect(0, 0, 16, 16);
      hctx.strokeStyle = pal.deep;
      hctx.lineWidth = 3.2;
      hctx.beginPath();
      hctx.moveTo(-4, 16);
      hctx.lineTo(16, -4);
      hctx.moveTo(4, 24);
      hctx.lineTo(24, 4);
      hctx.stroke();
    }
    const hatchPattern = ctx.createPattern(hatchTile, 'repeat');

    const CELL = 16; // Chunky pixel block size in 400x390 SVG coords (~10px on screen)
    const SUB = 4; // Crisp 4px Bayer checker dots inside dithered pixel blocks

    const paint = () => {
      const p = pointerRef.current;
      const sx = canvas.width / VB_W;
      const sy = canvas.height / VB_H;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.scale(sx, sy);
      ctx.translate(-VB_X, -VB_Y);

      // Clip everything strictly inside the Knight Helmet silhouette
      ctx.save();
      ctx.clip(helmetPath, 'evenodd');

      // 1. Base 45° diagonal Azure hatching
      ctx.fillStyle = hatchPattern ?? pal.bgPage;
      ctx.fillRect(VB_X, VB_Y, VB_W, VB_H);

      // 2. Organic Bayer-dithered pixel-art bloom spreading around cursor on hover
      if (p.strength > 0.015) {
        const maxR = 175 * p.strength;
        const t = p.time;

        for (let y = VB_Y; y < VB_Y + VB_H; y += CELL) {
          for (let x = VB_X; x < VB_X + VB_W; x += CELL) {
            const bx = x + CELL * 0.5;
            const by = y + CELL * 0.5;
            const dx = bx - p.cx;
            const dy = by - p.cy;
            const dist = Math.hypot(dx, dy);

            // Organic lumpy cloud wobble so perimeter is playful chunky pixels, not a smooth circle
            const ang = Math.atan2(dy, dx);
            const wobble =
              Math.sin(ang * 3 + t * 1.4) * 18 +
              Math.cos(ang * 5 - t * 0.9) * 12 +
              Math.sin((bx + by) * 0.045) * 10;
            const norm = 1 - (dist + wobble) / Math.max(24, maxR);
            if (norm <= 0) continue;

            const gx = Math.floor(x / CELL);
            const gy = Math.floor(y / CELL);
            const bayer = BAYER_4X4[(gy & 3) * 4 + (gx & 3)] / 16;

            // Occasional crisp white pixel sparkle cutouts inside mid-ring (like reference horse!)
            const whiteHole =
              norm > 0.18 &&
              norm < 0.56 &&
              ((gx * 7 + gy * 13) & 15) === 3;

            if (whiteHole) {
              ctx.fillStyle = pal.bgPage;
              ctx.fillRect(x, y, CELL, CELL);
            } else if (norm > 0.62 + bayer * 0.14) {
              // Deep vibrant Azure solid pixel core
              ctx.fillStyle = pal.deep;
              ctx.fillRect(x, y, CELL, CELL);
            } else if (norm > 0.38 + bayer * 0.16) {
              // Ordered checkerboard dither: deep <-> mid
              ctx.fillStyle = pal.mid;
              ctx.fillRect(x, y, CELL, CELL);
              ctx.fillStyle = pal.deep;
              for (let cy = 0; cy < CELL; cy += SUB) {
                for (let cx = 0; cx < CELL; cx += SUB) {
                  if (((cx / SUB + cy / SUB) & 1) === 0) {
                    ctx.fillRect(x + cx, y + cy, SUB, SUB);
                  }
                }
              }
            } else if (norm > 0.18 + bayer * 0.14) {
              // Mid sky solid pixel band
              ctx.fillStyle = pal.mid;
              ctx.fillRect(x, y, CELL, CELL);
            } else {
              // Outer crisp dither fringe: pale <-> mid
              ctx.fillStyle = pal.pale;
              ctx.fillRect(x, y, CELL, CELL);
              ctx.fillStyle = pal.mid;
              for (let cy = 0; cy < CELL; cy += SUB) {
                for (let cx = 0; cx < CELL; cx += SUB) {
                  if (((cx / SUB + cy / SUB) & 1) === 0) {
                    ctx.fillRect(x + cx, y + cy, SUB, SUB);
                  }
                }
              }
            }
          }
        }
      }

      ctx.restore();

      // Clean subtle silhouette edge stroke
      ctx.strokeStyle = 'rgba(0, 153, 255, 0.30)';
      ctx.lineWidth = 3.5;
      ctx.stroke(helmetPath);

      ctx.restore();
    };

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const tick = () => {
      rafRef.current = 0;
      const p = pointerRef.current;
      const targetS = p.hovered ? 1 : 0;

      if (reduced) {
        p.strength = targetS;
        p.cx = p.tx;
        p.cy = p.ty;
        paint();
        return;
      }

      p.strength += (targetS - p.strength) * (p.hovered ? 0.14 : 0.12);
      p.cx += (p.tx - p.cx) * 0.18;
      p.cy += (p.ty - p.cy) * 0.18;
      p.time += 0.03;

      paint();

      if (p.hovered || p.strength > 0.015) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        p.strength = 0;
        paint();
      }
    };

    drawRef.current = () => {
      if (!rafRef.current) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    paint();

    return () => {
      drawRef.current = null;
      if (touchTimerRef.current !== null) {
        window.clearTimeout(touchTimerRef.current);
        touchTimerRef.current = null;
      }
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [inkRevision]);

  const updatePointer = (e: PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    pointerRef.current.tx = 70 + rx * 400;
    pointerRef.current.ty = 36 + ry * 390;
  };

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse') return;
        updatePointer(e);
        pointerRef.current.cx = pointerRef.current.tx;
        pointerRef.current.cy = pointerRef.current.ty;
        pointerRef.current.hovered = true;
        onHoverChange(true);
        drawRef.current?.();
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        updatePointer(e);
        if (!pointerRef.current.hovered) {
          pointerRef.current.hovered = true;
          onHoverChange(true);
        }
        drawRef.current?.();
      }}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse') return;
        updatePointer(e);
        pointerRef.current.cx = pointerRef.current.tx;
        pointerRef.current.cy = pointerRef.current.ty;
        pointerRef.current.hovered = true;
        onHoverChange(true);
        drawRef.current?.();
        if (touchTimerRef.current !== null) window.clearTimeout(touchTimerRef.current);
        touchTimerRef.current = window.setTimeout(() => {
          pointerRef.current.hovered = false;
          onHoverChange(false);
          drawRef.current?.();
          touchTimerRef.current = null;
        }, 1150);
      }}
      onPointerLeave={() => {
        pointerRef.current.hovered = false;
        onHoverChange(false);
        drawRef.current?.();
      }}
      style={{ transform: 'rotate(-5deg)' }}
      className="pointer-events-auto block w-[166px] sm:w-[218px] lg:w-[250px] h-auto cursor-pointer touch-manipulation"
    />
  );
}

/**
 * Compact 4-color Azure pixel-art Underwater Coral Reef Footer Stage:
 * - Back layer: soft Bayer-dithered underwater light caustics & far reef silhouettes
 * - Mid layer: Sunken 45° hatched Knight Helmet that blooms into chunky Azure pixel art on hover
 * - Front layer: sculpted branching & brain corals cradling the helmet base, swaying kelp, fish & bubbles
 */
export function UnderwaterReefScene() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const backWrapRef = useRef<HTMLDivElement | null>(null);
  const helmetWrapRef = useRef<HTMLDivElement | null>(null);

  const backCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [helmetHovered, setHelmetHovered] = useState(false);
  const hoveredRef = useRef(false);
  hoveredRef.current = helmetHovered;

  const size = useContainerSize(rootRef);
  const inkRevision = useInkRevision();

  useDescendingParallax(rootRef, [
    { ref: backWrapRef, speed: 34 },
    { ref: helmetWrapRef, speed: 12 },
  ]);

  // Static underwater gradient caustics + distant reef horizon
  useEffect(() => {
    const canvas = backCanvasRef.current;
    if (!canvas || size.w === 0 || size.h === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pal = readSkyPalette();
    const w = size.w;
    const h = size.h + 72;
    canvas.width = w;
    canvas.height = h;
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = pal.bgPage;
    ctx.fillRect(0, 0, w, h);

    const waterStart = 34;
    fillBayerRect(ctx, 0, waterStart, w, UNIT * 4, pal.bgPage, pal.pale, 0.25, DITHER);
    fillBayerRect(ctx, 0, waterStart + UNIT * 4, w, UNIT * 5, pal.bgPage, pal.pale, 0.5, DITHER);
    fillBayerRect(ctx, 0, waterStart + UNIT * 9, w, UNIT * 4, pal.bgPage, pal.pale, 0.75, DITHER);
    ctx.fillStyle = pal.pale;
    ctx.fillRect(0, waterStart + UNIT * 13, w, h - (waterStart + UNIT * 13));

    const cx = w / 2;
    const beamOffsets = [-380, -140, 110, 340];
    for (const bx of beamOffsets) {
      for (let row = 0; row < 28; row++) {
        const ry = waterStart + UNIT * 10 + row * UNIT;
        const rx = snap(cx + bx + row * 3, UNIT);
        const bw = snap(42 - row * 0.6, UNIT);
        if (bw < UNIT * 2) continue;
        fillBayerRect(ctx, rx, ry, bw, UNIT, null, pal.bgPage, row < 12 ? 0.5 : 0.25, DITHER);
      }
    }

    const farFloor = h - 72;
    fillBayerRect(ctx, 0, farFloor - UNIT * 6, w, UNIT * 6, pal.pale, pal.mid, 0.25, DITHER);
    fillBayerRect(ctx, 0, farFloor, w, h - farFloor, pal.pale, pal.mid, 0.5, DITHER);

    const distantMounds = [
      { dx: -520, rx: 110, ry: 42 },
      { dx: -260, rx: 90, ry: 34 },
      { dx: 240, rx: 96, ry: 38 },
      { dx: 510, rx: 118, ry: 46 },
    ];
    for (const m of distantMounds) {
      drawBrainCoralMound(ctx, cx + m.dx, farFloor + UNIT * 2, m.rx, m.ry, 'mid', pal);
    }
  }, [size, inkRevision]);

  // Animated foreground coral reef, swaying kelp, swimming fish & rising pixel bubbles
  useEffect(() => {
    const canvas = animCanvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root || size.w === 0 || size.h === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pal = readSkyPalette();
    const w = size.w;
    const h = size.h;
    canvas.width = w;
    canvas.height = h;
    ctx.imageSmoothingEnabled = false;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mq.matches;
    let inView = false;
    let rafId = 0;
    let lastTick = 0;
    const cx = w / 2;
    const seabedY = h - UNIT * 4;

    const drawFrame = (tSec: number) => {
      ctx.clearRect(0, 0, w, h);

      // 1. Swimming pixel fish
      const span = Math.max(w + 180, 1200);
      for (const f of REEF_FISH) {
        const drift = reduced ? 0 : tSec * f.speed * f.dir;
        const raw = (((f.baseX + drift + span / 2) % span) + span) % span - span / 2;
        const fx = cx + raw;
        const fy = h * f.yRatio + (reduced ? 0 : Math.sin(tSec * 2 + f.phase) * 5);
        drawPixelFish(ctx, fx, fy, f.dir, Boolean(f.large), pal);
      }

      // 2. Swaying underwater kelp ribbons
      const kelpSpecs: Array<[number, number, number, 'mid' | 'deep']> = [
        [-470, 15, 0.2, 'mid'],
        [-444, 11, 1.4, 'deep'],
        [-290, 14, 2.2, 'mid'],
        [-178, 10, 0.8, 'deep'],
        [182, 11, 1.7, 'deep'],
        [296, 15, 0.5, 'mid'],
        [456, 12, 2.8, 'deep'],
        [482, 16, 1.1, 'mid'],
      ];
      for (const [dx, segs, phase, tone] of kelpSpecs) {
        drawSwayingKelp(ctx, cx + dx, seabedY + UNIT, segs, reduced ? 0 : tSec, phase, tone, pal);
      }

      // 3. Sculpted foreground coral reef clusters flanking & cradling the sunken helmet
      drawBranchingCoral(ctx, cx - 340, seabedY + UNIT, 1.25, 'deep', pal);
      drawBrainCoralMound(ctx, cx - 230, seabedY + UNIT * 2, 68, 34, 'mid', pal);
      drawBranchingCoral(ctx, cx - 145, seabedY + UNIT, 1.0, 'deep', pal);

      drawBranchingCoral(ctx, cx + 150, seabedY + UNIT, 1.05, 'deep', pal);
      drawBrainCoralMound(ctx, cx + 245, seabedY + UNIT * 2, 74, 36, 'mid', pal);
      drawBranchingCoral(ctx, cx + 360, seabedY + UNIT, 1.2, 'deep', pal);

      // Center-front lush coral mounds & small coral branches cradling the sunken helmet base
      drawBrainCoralMound(ctx, cx - 92, seabedY + UNIT * 2, 62, 34, 'deep', pal);
      drawBrainCoralMound(ctx, cx + 88, seabedY + UNIT * 2, 58, 32, 'deep', pal);
      drawBrainCoralMound(ctx, cx - 4, seabedY + UNIT * 2, 56, 22, 'mid', pal);
      drawBranchingCoral(ctx, cx - 82, seabedY + UNIT, 0.85, 'mid', pal);
      drawBranchingCoral(ctx, cx + 86, seabedY + UNIT, 0.8, 'deep', pal);

      // Solid Bayer-dithered sandy seabed anchoring bottom edge
      fillBayerRect(ctx, 0, seabedY - UNIT, w, UNIT * 2, null, pal.mid, 0.5, DITHER);
      ctx.fillStyle = pal.mid;
      ctx.fillRect(0, seabedY + UNIT, w, UNIT * 2);
      fillBayerRect(ctx, 0, seabedY + UNIT * 2, w, UNIT * 2, pal.mid, pal.deep, 0.5, DITHER);
      ctx.fillStyle = pal.deep;
      ctx.fillRect(0, seabedY + UNIT * 3, w, h - (seabedY + UNIT * 3));

      // 4. Rising pixel air bubbles
      const activeBoost = hoveredRef.current ? 1.45 : 1;
      for (const b of REEF_BUBBLES) {
        const travel = h - UNIT * 6;
        const cycle = reduced
          ? (b.phase * 58) % travel
          : (tSec * b.speed * activeBoost + b.phase * 64) % travel;
        const by = snap(seabedY - UNIT * 2 - cycle, DITHER);
        if (by < UNIT * 3) continue;
        const wobble = reduced ? 0 : Math.sin(tSec * 2.4 + b.phase) * 7;
        const bx = snap(cx + b.offsetX + wobble, DITHER);

        ctx.fillStyle = pal.bgPage;
        ctx.fillRect(bx, by, b.size, b.size);
        if (b.size >= UNIT) {
          ctx.fillStyle = pal.mid;
          ctx.fillRect(bx + DITHER, by + DITHER, DITHER, DITHER);
        }
      }

      if (hoveredRef.current && !reduced) {
        for (let i = 0; i < 4; i++) {
          const cycle = (tSec * 52 + i * 38) % (h * 0.65);
          const bx = snap(cx - 24 + i * 16 + Math.sin(tSec * 4 + i) * 5, DITHER);
          const by = snap(seabedY - 58 - cycle, DITHER);
          ctx.fillStyle = pal.bgPage;
          ctx.fillRect(bx, by, DITHER, DITHER);
        }
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!inView || reduced) return;
      if (now - lastTick >= 115) {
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
      { rootMargin: '140px 0px' },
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
      className="relative w-full h-[248px] sm:h-[310px] lg:h-[360px] overflow-hidden select-none"
    >
      {/* Layer 1: Underwater light caustics & distant reef silhouettes */}
      <div
        ref={backWrapRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-[36px] -bottom-[36px] z-0"
      >
        <canvas
          ref={backCanvasRef}
          className="block h-full w-full"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>

      {/* Layer 2: Sunken 45° Hatched Knight Helmet (blooms into chunky Azure pixels under cursor!) */}
      <div
        ref={helmetWrapRef}
        className="pointer-events-none absolute inset-x-0 bottom-[16px] sm:bottom-[22px] z-10 flex justify-center"
      >
        <HatchedPixelHelmet onHoverChange={setHelmetHovered} inkRevision={inkRevision} />
      </div>

      {/* Layer 3: Foreground Coral Reef, Swaying Kelp, Swimming Fish & Rising Bubbles */}
      <canvas
        ref={animCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 block h-full w-full"
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
  );
}
