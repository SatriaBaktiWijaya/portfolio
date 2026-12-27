import { useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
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
import {
  KNIGHT_HELMET_FRONT_PATH,
  KNIGHT_HELMET_PATH,
} from './SatriaKnightMark';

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
  offsetX: number; // relative to center
  speed: number;
  phase: number;
  size: number; // DITHER or UNIT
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

const HELMET_SPRING = {
  type: 'spring' as const,
  duration: 0.44,
  bounce: 0.14,
};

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
    // Crisp 6x3 pixel fish with sunlit dorsal edge
    ctx.fillStyle = pal.deep;
    ctx.fillRect(px - s * 2, py, s * 5, s * 2);
    ctx.fillRect(px - s, py - s, s * 3, s);
    // Tail fin
    ctx.fillRect(px + (dir > 0 ? -s * 4 : s * 3), py - s, s, s * 3);
    ctx.fillRect(px + (dir > 0 ? -s * 3 : s * 2), py, s, s * 2);
    // Bright highlight & tiny white eye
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

  // Trunk
  const h = Math.round(5 * scale) * u;
  ctx.fillStyle = main;
  ctx.fillRect(x - u, y - h, u * 2, h);
  ctx.fillStyle = hi;
  ctx.fillRect(x - u, y - h, DITHER, h - u);

  // Left staghorn branch
  const lbY = y - Math.round(h * 0.55);
  const lbW = Math.round(3 * scale) * u;
  const lbH = Math.round(3 * scale) * u;
  ctx.fillStyle = main;
  ctx.fillRect(x - u - lbW, lbY, lbW, u);
  ctx.fillRect(x - u - lbW, lbY - lbH, u, lbH);
  ctx.fillStyle = hi;
  ctx.fillRect(x - u - lbW, lbY - lbH, DITHER, lbH);

  // Right staghorn branch
  const rbY = y - Math.round(h * 0.72);
  const rbW = Math.round(3 * scale) * u;
  const rbH = Math.round(3.5 * scale) * u;
  ctx.fillStyle = main;
  ctx.fillRect(x + u, rbY, rbW, u);
  ctx.fillRect(x + rbW, rbY - rbH, u, rbH);
  ctx.fillStyle = hi;
  ctx.fillRect(x + rbW, rbY - rbH, DITHER, rbH);

  // Crown tip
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
      fillBayerRect(ctx, x - hw, ryPos, Math.max(UNIT, snap(hw * 1.1, UNIT)), UNIT, null, hi, 0.5, DITHER);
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
 * Compact 4-color Azure pixel-art Underwater Coral Reef Footer Stage:
 * - Back layer: soft Bayer-dithered underwater light caustics, far reef silhouettes & swimming pixel fish
 * - Mid layer: Satria's 45° diagonal Azure-hatched Knight Helmet sunken peacefully among the reef (turns forward on hover)
 * - Front layer: sculpted branching & brain corals overlapping the helmet base, swaying pixel kelp, and rising bubbles
 */
export function UnderwaterReefScene() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const backWrapRef = useRef<HTMLDivElement | null>(null);
  const helmetWrapRef = useRef<HTMLDivElement | null>(null);

  const backCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const hatchId = useId();
  const shouldReduceMotion = useReducedMotion();
  const [helmetHovered, setHelmetHovered] = useState(false);
  const hoveredRef = useRef(false);
  hoveredRef.current = helmetHovered;

  const size = useContainerSize(rootRef);
  const inkRevision = useInkRevision();

  // Gentle depth parallax between far underwater caustics, sunken helmet, and foreground coral reef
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
    const h = size.h + 72; // parallax vertical bleed
    canvas.width = w;
    canvas.height = h;
    ctx.imageSmoothingEnabled = false;

    // Top seamless merge from white footer editorial band into airy pale underwater light
    ctx.fillStyle = pal.bgPage;
    ctx.fillRect(0, 0, w, h);

    const waterStart = 34;
    fillBayerRect(ctx, 0, waterStart, w, UNIT * 4, pal.bgPage, pal.pale, 0.25, DITHER);
    fillBayerRect(ctx, 0, waterStart + UNIT * 4, w, UNIT * 5, pal.bgPage, pal.pale, 0.5, DITHER);
    fillBayerRect(ctx, 0, waterStart + UNIT * 9, w, UNIT * 4, pal.bgPage, pal.pale, 0.75, DITHER);
    ctx.fillStyle = pal.pale;
    ctx.fillRect(0, waterStart + UNIT * 13, w, h - (waterStart + UNIT * 13));

    // Gentle diagonal underwater sunlight caustic beams filtering down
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

    // Distant hazy mid-blue reef mounds along the lower third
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

      // 1. Swimming pixel fish gliding across mid-water
      const span = Math.max(w + 180, 1200);
      for (const f of REEF_FISH) {
        const drift = reduced ? 0 : tSec * f.speed * f.dir;
        const raw = ((f.baseX + drift + span / 2) % span + span) % span - span / 2;
        const fx = cx + raw;
        const fy = h * f.yRatio + (reduced ? 0 : Math.sin(tSec * 2 + f.phase) * 5);
        drawPixelFish(ctx, fx, fy, f.dir, Boolean(f.large), pal);
      }

      // 2. Swaying underwater kelp ribbons framing left & right flanks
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

      // 3. Sculpted foreground coral reef clusters flanking & cradling the sunken Knight Helmet
      // Left reef cluster
      drawBranchingCoral(ctx, cx - 340, seabedY + UNIT, 1.25, 'deep', pal);
      drawBrainCoralMound(ctx, cx - 230, seabedY + UNIT * 2, 68, 34, 'mid', pal);
      drawBranchingCoral(ctx, cx - 145, seabedY + UNIT, 1.0, 'deep', pal);

      // Right reef cluster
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

      // 4. Rising pixel air bubbles (gentle ambient stream + lively surge on helmet hover!)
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

      // Extra festive hover bubbles rising straight from the helmet visor when hovered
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

  const lookForward = !shouldReduceMotion && helmetHovered;

  return (
    <div
      ref={rootRef}
      className="relative w-full h-[270px] sm:h-[320px] lg:h-[360px] overflow-hidden select-none"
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

      {/* Layer 2: Compact 45° Hatched Knight Helmet Sunken Gently Among the Coral Reef */}
      <div
        ref={helmetWrapRef}
        className="pointer-events-none absolute inset-x-0 bottom-[18px] sm:bottom-[22px] z-10 flex justify-center"
      >
        <motion.div
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setHelmetHovered(true);
          }}
          onPointerLeave={() => setHelmetHovered(false)}
          animate={{
            rotate: lookForward ? 0 : -6,
            y: lookForward ? -6 : 0,
          }}
          transition={HELMET_SPRING}
          className="pointer-events-auto w-[180px] sm:w-[220px] lg:w-[250px] leading-none cursor-pointer"
        >
          <svg viewBox="70 36 400 390" className="block w-full h-auto" aria-hidden="true">
            <defs>
              <pattern
                id={hatchId}
                width="7.5"
                height="7.5"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect width="7.5" height="7.5" fill="rgba(255,255,255,0.84)" />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="7.5"
                  stroke="#0099ff"
                  strokeWidth="2.8"
                />
              </pattern>
            </defs>

            <motion.path
              fillRule="evenodd"
              fill={`url(#${hatchId})`}
              stroke="rgba(0, 153, 255, 0.28)"
              strokeWidth="4"
              initial={false}
              animate={{ d: lookForward ? KNIGHT_HELMET_FRONT_PATH : KNIGHT_HELMET_PATH }}
              transition={HELMET_SPRING}
            />
          </svg>
        </motion.div>
      </div>

      {/* Layer 3: Foreground Coral Reef, Swaying Kelp, Swimming Fish & Rising Bubbles (partially cradles helmet base!) */}
      <canvas
        ref={animCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 block h-full w-full"
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
  );
}
