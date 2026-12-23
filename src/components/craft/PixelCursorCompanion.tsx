import { useEffect, useRef } from 'react';
import {
  KNIGHT_PATROL_EVENT,
  KNIGHT_STRIKE_EVENT,
  type KnightPatrolDetail,
  type KnightStrikeDetail,
  type PixelBiomeId,
} from '@/data/pixelWorld';

type PaletteKey = 'K' | 'F' | 'D' | 'M' | 'P' | 'W';

interface ThemePalette {
  ink: string;
  inkFaint: string;
  skyDeep: string;
  skyMid: string;
  skyPale: string;
  white: string;
}

interface SpriteRun {
  x: number;
  y: number;
  w: number;
  color: PaletteKey;
}

interface CompiledSprite {
  width: number;
  height: number;
  runs: SpriteRun[];
}

interface PerchPoint {
  x: number;
  y: number;
  left: number;
  right: number;
  kind: string;
}

interface PuffParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  size: number;
  color: PaletteKey;
}

interface WaterRipple {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  width: number;
  color: PaletteKey;
}

interface StrikeEffect {
  x: number;
  y: number;
  facing: 1 | -1;
  age: number;
  duration: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
}

interface HopState {
  active: boolean;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  arcHeight: number;
  elapsed: number;
  duration: number;
  landingToPerch: boolean;
}

const VALID_BIOMES: ReadonlySet<string> = new Set<PixelBiomeId>([
  'sky',
  'castle',
  'camp',
  'forest',
  'sea',
]);

const PIXEL_SCALE = 2;
const PERCH_SCAN_INTERVAL_MS = 280;
const PERCH_DETECT_RADIUS = 200;
const PERCH_RELEASE_RADIUS = 110;
const MORPH_PUFF_DURATION_MS = 180;
const STRIKE_DURATION_MS = 280;
const IDLE_DRAW_INTERVAL_MS = 120;

interface BiomeSpan {
  id: PixelBiomeId;
  top: number;
  bottom: number;
}

interface DirtyRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function compileSprite(rows: readonly string[]): CompiledSprite {
  const height = rows.length;
  let width = 0;
  const runs: SpriteRun[] = [];

  for (let y = 0; y < height; y++) {
    const row = rows[y];
    if (row.length > width) width = row.length;
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') {
        x++;
        continue;
      }
      let end = x + 1;
      while (end < row.length && row[end] === ch) {
        end++;
      }
      runs.push({
        x,
        y,
        w: end - x,
        color: ch as PaletteKey,
      });
      x = end;
    }
  }

  return { width, height, runs };
}

// ============================================================================
// 1) SKY BIOME — Pixel Bird (3-frame wing flap, facing right)
// ============================================================================
const BIRD_FRAMES: readonly CompiledSprite[] = [
  // Frame 0: Wings high
  compileSprite([
    '.....KK.........',
    '....KDDK........',
    '....KDMDK.......',
    '.....KDMDK..KK..',
    '......KDMKKKDMK.',
    '.KK...KMMMMKMWKK',
    'KDDKKKMMMMMMKMKD',
    '.KKMMMMMMMMMMKK.',
    '...KKPPPPPPKK...',
    '.....KKKKKK.....',
  ]),
  // Frame 1: Wings level / gliding
  compileSprite([
    '................',
    '............KK..',
    '...........KDMK.',
    '.KK...KKKKKKMWKK',
    'KDDKKKMMMMMMKMKD',
    '.KKMMMMMMMMMMKK.',
    '...KKDDPPDDKK...',
    '....KDDDDDDK....',
    '.....KKKKKK.....',
    '................',
  ]),
  // Frame 2: Wings swept down
  compileSprite([
    '................',
    '............KK..',
    '...........KDMK.',
    '.KK..KKKKKKKMWKK',
    'KDDKKKMMMMMMKMKD',
    '.KKMMMMMMMMMMKK.',
    '....KDDPPPPKK...',
    '....KDMDKKK.....',
    '....KDDK........',
    '.....KK.........',
  ]),
];

// ============================================================================
// 2 & 4) CASTLE & FOREST BIOMES — Pixel Monkey (ink body, sky-deep scarf, sky-pale face, curled tail)
// ============================================================================
const MONKEY_HOP_UP: CompiledSprite = compileSprite([
  '.......KKKK.....',
  '......KPPPPK....',
  '.....KKPWPWPK...',
  '.....KPKPPPPK...',
  '......KKPPPK....',
  '...KK..KDDDK....',
  '..KDDKKDDDDDK...',
  '.K....KKKPKK.KK.',
  'K..K...KKKKKK..K',
  'K.KK..KKKKKK....',
  '.KK..KKK..KKK...',
  '.....KK....KK...',
  '....KK......KK..',
  '................',
]);

const MONKEY_HOP_DOWN: CompiledSprite = compileSprite([
  '.......KKKK.....',
  '......KPPPPK....',
  '.....KKPWPWPK...',
  '.....KPKPPPPK...',
  '....K.KKPPPK....',
  '..KKD..KDDDK....',
  '.K.KK.KDDDDDK...',
  'K.....KKKPKKK...',
  'K..K..KKKKKK.KK.',
  '.KK...KKKKKK..KK',
  '.....KKK..KKK...',
  '....KKK....KKK..',
  '................',
  '................',
]);

const MONKEY_PERCH_A: CompiledSprite = compileSprite([
  '......KKKK......',
  '.....KPPPPK.....',
  '....KKPWPWPK....',
  '....KPKPPPPK....',
  '.....KKPPPK.....',
  '.KK...KDDDK.....',
  'K..K.KDDDDDK....',
  'K.KK.KKKPKKK....',
  '.KK..KKKKKKK....',
  '....KKKKKKKK....',
  '....KKKPPKKK....',
  '...KKKK..KKKK...',
  '...KKK....KKK...',
  '................',
]);

const MONKEY_PERCH_B: CompiledSprite = compileSprite([
  '......KKKK......',
  '.....KPPPPK.....',
  '....KKPWPWPK....',
  '....KPKPPPPK....',
  '.....KKPPPK.....',
  '..KK..KDDDK.....',
  '.K..KKDDDDDK....',
  '.K...KKKPKKK....',
  '..KK.KKKKKKK....',
  '....KKKKKKKK....',
  '....KKKPPKKK....',
  '...KKKK..KKKK...',
  '...KKK....KKK...',
  '................',
]);

// ============================================================================
// 3) CAMP BIOME — Knight on Horseback (plumed helm, sky-deep cape, 4-frame trot + strike)
// ============================================================================
const KNIGHT_TROT_FRAMES: readonly CompiledSprite[] = [
  // Trot 0
  compileSprite([
    '......DDM.............',
    '.....DDDDKK...........',
    '......KKKPPK..........',
    '.....KKKPKWK..........',
    '....KDDKKKKK..........',
    '..KKDDDKKPKK....W.....',
    '.KDDDDDKKKKKKKWWP.....',
    '.KDDDDKKFFKKKPPK......',
    '..KKKKKFFFFKKKKK......',
    '....KKFFFFFFFKKFK.....',
    '....KFFFFFFFFFKKFK....',
    '....KFFKKKKKFFK.KK....',
    '....KFK.....KFK.......',
    '...KFK.......KFK......',
    '...KK.........KK......',
    '......................',
  ]),
  // Trot 1
  compileSprite([
    '.....DDM..............',
    '....DDDDKK............',
    '.....KKKPPK...........',
    '....KKKPKWK...........',
    '...KDDKKKKK...........',
    '.KKDDDKKPKK.....W.....',
    'KDDDDDKKKKKKKWWP......',
    '.KDDDDKKFFKKKPPK......',
    '..KKKKKFFFFKKKKK......',
    '....KKFFFFFFFKKFK.....',
    '....KFFFFFFFFFKKFK....',
    '....KFFKKKKKFFK.KK....',
    '.....KFK...KFK........',
    '.....KFK...KFK........',
    '.....KK.....KK........',
    '......................',
  ]),
  // Trot 2
  compileSprite([
    '......DDM.............',
    '.....DDDDKK...........',
    '......KKKPPK..........',
    '.....KKKPKWK..........',
    '....KDDKKKKK..........',
    '..KKDDDKKPKK....W.....',
    '.KDDDDDKKKKKKKWWP.....',
    '.KDDDDKKFFKKKPPK......',
    '..KKKKKFFFFKKKKK......',
    '....KKFFFFFFFKKFK.....',
    '....KFFFFFFFFFKKFK....',
    '....KFFKKKKKFFK.KK....',
    '.....KFK....KFK.......',
    '....KFK......KFK......',
    '....KK........KK......',
    '......................',
  ]),
  // Trot 3
  compileSprite([
    '.....DDM..............',
    '....DDDDKK............',
    '.....KKKPPK...........',
    '....KKKPKWK...........',
    '...KDDKKKKK...........',
    '.KKDDDKKPKK.....W.....',
    'KDDDDDKKKKKKKWWP......',
    '.KDDDDKKFFKKKPPK......',
    '..KKKKKFFFFKKKKK......',
    '....KKFFFFFFFKKFK.....',
    '....KFFFFFFFFFKKFK....',
    '....KFFKKKKKFFK.KK....',
    '....KFK.....KFK.......',
    '....KK.......KK.......',
    '......................',
    '......................',
  ]),
];

const KNIGHT_STRIKE_FRAME: CompiledSprite = compileSprite([
  '.....DDM..............',
  '....DDDDKK............',
  '.....KKKPPK...........',
  '....KKKPKWK...........',
  '...KDDKKKKK...........',
  '.KKDDDKKPKKKKKWWWWW...',
  'KDDDDDKKKKKKKKPPPPWW..',
  '.KDDDDKKFFKKKKKK......',
  '..KKKKKFFFFKKKKK......',
  '....KKFFFFFFFKKFK.....',
  '....KFFFFFFFFFKKFK....',
  '....KFFKKKKKFFK.KK....',
  '...KFK.......KFK......',
  '..KFK.........KFK.....',
  '..KK...........KK.....',
  '......................',
]);

// ============================================================================
// 5) SEA BIOME — Mini Knight in Pixel Sailboat (2 sail frames + anchored)
// ============================================================================
const SAILBOAT_SAIL_0: CompiledSprite = compileSprite([
  '........KDD.........',
  '........KDDD........',
  '........KWK.........',
  '.......KWWPK........',
  '......KWWWPPK.......',
  '.....KWWWWPPPK......',
  '....KWWWWMPPPPK.....',
  '....KWWWWMPPPPK.....',
  '....KKKKKKKKKKK.....',
  '........K..DD.......',
  '........K.KKPK......',
  '.KKKKKKKKKKKWKKKKKK.',
  '..KDDDDDDDDDDDDDDK..',
  '...KFFFFFFFFFFFFK...',
  '....KKKKKKKKKKKK....',
  '....................',
]);

const SAILBOAT_SAIL_1: CompiledSprite = compileSprite([
  '........KDDD........',
  '........KDD.........',
  '........KWK.........',
  '.......KWWPK........',
  '......KWWWPPK.......',
  '.....KWWWWPPPK......',
  '.....KWWWMPPPPK.....',
  '.....KWWWMPPPPK.....',
  '.....KKKKKKKKKK.....',
  '........K..DD.......',
  '........K.KKPK......',
  '.KKKKKKKKKKKWKKKKKK.',
  '..KDDDDDDDDDDDDDDK..',
  '...KFFFFFFFFFFFFK...',
  '....KKKKKKKKKKKK....',
  '....................',
]);

const SAILBOAT_ANCHORED: CompiledSprite = compileSprite([
  '........KDD.........',
  '........KDD.........',
  '........KWK.........',
  '.......KWWK.........',
  '.......KWPPK........',
  '......KWWPPK........',
  '......KWMPPK........',
  '......KKKKKK........',
  '........K..DD.......',
  '........K.KKPK......',
  '.KKKKKKKKKKKWKKKKKK.',
  '..KDDDDDDDDDDDDDDK..',
  '...KFFFFFFFFFFFFK...',
  '....KKKKKKKKKKKK....',
  '..............F.....',
  '..............F.....',
]);

const TINY_ANCHOR: CompiledSprite = compileSprite([
  '..F..',
  '..K..',
  'K.K.K',
  '.KKK.',
  '..K..',
]);

function readThemePalette(): ThemePalette {
  const styles = getComputedStyle(document.documentElement);
  const readVar = (name: string, fallback: string): string => {
    const val = styles.getPropertyValue(name).trim();
    return val.length > 0 ? val : fallback;
  };

  return {
    ink: readVar('--ink', '#18181b'),
    inkFaint: readVar('--ink-faint', '#71717a'),
    skyDeep: readVar('--sky-deep', '#0284c7'),
    skyMid: readVar('--sky-mid', '#38bdf8'),
    skyPale: readVar('--sky-pale', '#bae6fd'),
    white: '#ffffff',
  };
}

function resolveColor(palette: ThemePalette, key: PaletteKey): string {
  switch (key) {
    case 'K':
      return palette.ink;
    case 'F':
      return palette.inkFaint;
    case 'D':
      return palette.skyDeep;
    case 'M':
      return palette.skyMid;
    case 'P':
      return palette.skyPale;
    case 'W':
      return palette.white;
  }
}

function drawCompiledSprite(
  ctx: CanvasRenderingContext2D,
  sprite: CompiledSprite,
  centerX: number,
  bottomY: number,
  facing: 1 | -1,
  palette: ThemePalette,
  scale = PIXEL_SCALE,
): void {
  const totalW = sprite.width * scale;
  const totalH = sprite.height * scale;
  const originX = Math.round(centerX - totalW / 2);
  const originY = Math.round(bottomY - totalH);

  for (let i = 0; i < sprite.runs.length; i++) {
    const run = sprite.runs[i];
    ctx.fillStyle = resolveColor(palette, run.color);
    const rx =
      facing === 1
        ? originX + run.x * scale
        : originX + (sprite.width - run.x - run.w) * scale;
    const ry = originY + run.y * scale;
    ctx.fillRect(rx, ry, run.w * scale, scale);
  }
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function measureBiomeSpans(): BiomeSpan[] {
  const sections = document.querySelectorAll<HTMLElement>('[data-biome]');
  const scrollY = window.scrollY;
  const spans: BiomeSpan[] = [];

  for (let i = 0; i < sections.length; i++) {
    const el = sections[i];
    const raw = el.dataset.biome;
    if (!raw || !VALID_BIOMES.has(raw)) continue;
    const rect = el.getBoundingClientRect();
    if (rect.height <= 0) continue;
    spans.push({
      id: raw as PixelBiomeId,
      top: rect.top + scrollY,
      bottom: rect.bottom + scrollY,
    });
  }

  return spans;
}

function detectActiveBiomeFromCache(
  spans: readonly BiomeSpan[],
  viewportSampleY: number,
): PixelBiomeId {
  if (spans.length === 0) return 'sky';
  const docY = window.scrollY + viewportSampleY;

  let bestBiome: PixelBiomeId = 'sky';
  let bestDist = Number.POSITIVE_INFINITY;

  for (let i = 0; i < spans.length; i++) {
    const span = spans[i];
    if (docY >= span.top && docY <= span.bottom) {
      return span.id;
    }
    const dist = docY < span.top ? span.top - docY : docY - span.bottom;
    if (dist < bestDist) {
      bestDist = dist;
      bestBiome = span.id;
    }
  }

  return bestBiome;
}

function scanPerchesForBiome(
  biome: PixelBiomeId,
  viewportW: number,
  viewportH: number,
): PerchPoint[] {
  let selector = '';
  if (biome === 'castle') {
    selector = '.work-card, [data-perch="castle"]';
  } else if (biome === 'forest') {
    selector = '[data-perch="tree"], [data-perch="card"]';
  } else if (biome === 'camp') {
    selector = '[data-perch="camp"]';
  } else if (biome === 'sea') {
    selector = '[data-perch="dock"]';
  } else {
    return [];
  }

  const nodes = document.querySelectorAll<HTMLElement>(selector);
  const perches: PerchPoint[] = [];

  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i];
    const rect = el.getBoundingClientRect();
    if (rect.width < 12 || rect.height < 2) continue;
    // Keep only landmarks reasonably visible in the viewport
    if (rect.top < 28 || rect.top > viewportH - 24) continue;
    if (rect.right < 16 || rect.left > viewportW - 16) continue;

    const inset = Math.min(20, rect.width * 0.2);
    const left = clamp(rect.left + inset, 20, viewportW - 20);
    const right = clamp(rect.right - inset, left, viewportW - 20);
    perches.push({
      x: (left + right) * 0.5,
      y: rect.top,
      left,
      right,
      kind: el.dataset.perch ?? 'card',
    });
  }

  return perches;
}

function findNearestPerch(
  perches: readonly PerchPoint[],
  refX: number,
  refY: number,
  maxDist: number,
): { x: number; y: number; dist: number; perch: PerchPoint } | null {
  let best: { x: number; y: number; dist: number; perch: PerchPoint } | null =
    null;

  for (let i = 0; i < perches.length; i++) {
    const p = perches[i];
    const clampedX = clamp(refX, p.left, p.right);
    const dx = clampedX - refX;
    const dy = p.y - refY;
    const dist = Math.hypot(dx, dy);
    if (dist <= maxDist && (!best || dist < best.dist)) {
      best = { x: clampedX, y: p.y, dist, perch: p };
    }
  }

  return best;
}

export function PixelCursorCompanion() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const coarseQuery = window.matchMedia('(pointer: coarse)');
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    let isCoarse = coarseQuery.matches;
    let prefersReduced = reducedQuery.matches;
    let palette = readThemePalette();

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let biomeSpans: BiomeSpan[] = measureBiomeSpans();
    let lastDirtyRect: DirtyRect | null = null;
    let lastDrawAt = 0;
    let bodyResizeTimer = 0;

    const resizeCanvas = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      // Pixelated 2px sprites look identical at DPR 1 while cutting canvas VRAM/fill by 75% on HiDPI
      canvas.width = Math.max(1, Math.floor(vw));
      canvas.height = Math.max(1, Math.floor(vh));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      lastDirtyRect = null;
    };
    resizeCanvas();

    const bodyResizeObserver = new ResizeObserver(() => {
      if (bodyResizeTimer) window.clearTimeout(bodyResizeTimer);
      bodyResizeTimer = window.setTimeout(() => {
        biomeSpans = measureBiomeSpans();
        perchDirty = true;
      }, 160);
    });
    bodyResizeObserver.observe(document.body);

    // Companion simulation state (zero React state, imperative only)
    let activeBiome: PixelBiomeId = detectActiveBiomeFromCache(biomeSpans, vh * 0.45);
    let x = Math.round(vw * 0.78);
    let y = Math.round(vh * 0.36);
    let vx = 0;
    let vy = 0;
    let facing: 1 | -1 = 1;

    // Pointer state
    let pointerActive = false;
    let pointerX = x;
    let pointerY = y;
    let lastPointerMoveAt = performance.now();
    let pointerSpeed = 0;

    // Perch & landmark cache
    let perches: PerchPoint[] = scanPerchesForBiome(activeBiome, vw, vh);
    let lastPerchScanAt = performance.now();
    let perchDirty = false;
    let isPerched = false;
    let perchedX = x;
    let perchedY = y;

    // Monkey parabolic hop state
    const hop: HopState = {
      active: false,
      startX: x,
      startY: y,
      targetX: x,
      targetY: y,
      arcHeight: 28,
      elapsed: 0,
      duration: 320,
      landingToPerch: false,
    };
    let hopCooldownMs = 0;

    // Camp knight patrol & strike state
    let patrolActive = false;
    let patrolX = vw * 0.5;
    let patrolY = vh * 0.35;
    let patrolUpdatedAt = 0;
    let strike: StrikeEffect | null = null;

    // Sea sailboat anchor & wake state
    let anchorProgress = 0; // 0 = raised, 1 = dropped
    let wakeTimerMs = 0;
    const ripples: WaterRipple[] = [];

    // Particles (biome morph puff + strike sparks)
    const particles: PuffParticle[] = [];

    // Mobile autopilot timers
    let mobilePerchIdx = 0;
    let mobileSwitchAt = performance.now() + 3600;

    // Animation clock
    let rafId = 0;
    let lastFrameAt = performance.now();
    let animTimeMs = 0;
    let isHidden = document.hidden;

    const spawnMorphPuff = (px: number, py: number) => {
      if (prefersReduced) return;
      const colors: readonly PaletteKey[] = ['D', 'M', 'P', 'W', 'D', 'P'];
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI * 2 * i) / 6 + (i % 2 === 0 ? 0.2 : -0.15);
        const speed = 52 + (i % 3) * 18;
        particles.push({
          x: px,
          y: py - 12,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          maxAge: MORPH_PUFF_DURATION_MS,
          size: i % 2 === 0 ? 4 : 3,
          color: colors[i],
        });
      }
    };

    const spawnStrikeSparks = (sx: number, sy: number, dir: 1 | -1) => {
      if (prefersReduced) return;
      const colors: readonly PaletteKey[] = ['W', 'D', 'M', 'P', 'W', 'D', 'M', 'W'];
      for (let i = 0; i < 8; i++) {
        const spread = -1.1 + (i / 7) * 2.2;
        const baseAngle = dir === 1 ? 0 : Math.PI;
        const angle = baseAngle + spread;
        const speed = 75 + (i % 4) * 28;
        particles.push({
          x: sx,
          y: sy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          age: 0,
          maxAge: 220 + (i % 3) * 45,
          size: i % 3 === 0 ? 4 : 2,
          color: colors[i],
        });
      }
    };

    const switchBiome = (nextBiome: PixelBiomeId) => {
      if (nextBiome === activeBiome) return;
      activeBiome = nextBiome;
      spawnMorphPuff(x, y);
      isPerched = false;
      hop.active = false;
      hopCooldownMs = 60;
      patrolActive = false;
      anchorProgress = 0;
      perches = scanPerchesForBiome(activeBiome, vw, vh);
      lastPerchScanAt = performance.now();
      perchDirty = false;
      mobilePerchIdx = 0;
      mobileSwitchAt = performance.now() + 2600;
    };

    const startHop = (
      tx: number,
      ty: number,
      landingToPerch: boolean,
    ) => {
      const clampedX = clamp(tx, 24, vw - 24);
      const clampedY = clamp(ty, 44, vh - 16);
      const dist = Math.hypot(clampedX - x, clampedY - y);
      hop.active = true;
      hop.startX = x;
      hop.startY = y;
      hop.targetX = clampedX;
      hop.targetY = clampedY;
      hop.arcHeight = clamp(dist * 0.34, 20, 58);
      hop.elapsed = 0;
      hop.duration = clamp(240 + dist * 0.55, 240, 410);
      hop.landingToPerch = landingToPerch;
      isPerched = false;

      if (Math.abs(clampedX - x) > 3) {
        facing = clampedX >= x ? 1 : -1;
      }
    };

    // Draw reduced-motion static perched sprite at active biome landmark
    const renderReducedMotionFrame = () => {
      ctx.clearRect(0, 0, vw, vh);
      lastDirtyRect = null;
      const sampleY = vh * 0.45;
      const biome = detectActiveBiomeFromCache(biomeSpans, sampleY);
      if (biome !== activeBiome) {
        activeBiome = biome;
      }
      perches = scanPerchesForBiome(activeBiome, vw, vh);

      let rx = Math.round(vw - 64);
      let ry = Math.round(vh * 0.42);
      const landmark = perches[0];
      if (landmark) {
        rx = Math.round(landmark.x);
        ry = Math.round(landmark.y);
      } else if (activeBiome === 'sky') {
        rx = Math.round(vw * 0.84);
        ry = Math.round(Math.min(180, vh * 0.24));
      } else if (activeBiome === 'sea') {
        rx = Math.round(vw * 0.82);
        ry = Math.round(vh * 0.72);
      }

      const dir: 1 | -1 = rx > vw * 0.5 ? -1 : 1;
      if (activeBiome === 'sky') {
        drawCompiledSprite(ctx, BIRD_FRAMES[1], rx, ry, dir, palette);
      } else if (activeBiome === 'castle' || activeBiome === 'forest') {
        drawCompiledSprite(ctx, MONKEY_PERCH_A, rx, ry, dir, palette);
      } else if (activeBiome === 'camp') {
        drawCompiledSprite(ctx, KNIGHT_TROT_FRAMES[0], rx, ry, dir, palette);
      } else {
        drawCompiledSprite(ctx, SAILBOAT_ANCHORED, rx, ry, dir, palette);
        drawCompiledSprite(ctx, TINY_ANCHOR, rx + (dir === 1 ? 10 : -10), ry + 10, 1, palette);
      }
    };

    // ========================================================================
    // Event Listeners
    // ========================================================================
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      const dtSec = Math.max(0.008, (now - lastPointerMoveAt) / 1000);
      const dx = e.clientX - pointerX;
      const dy = e.clientY - pointerY;
      pointerSpeed = Math.hypot(dx, dy) / dtSec;
      pointerX = e.clientX;
      pointerY = e.clientY;
      pointerActive = true;
      lastPointerMoveAt = now;
    };

    const onPointerLeave = () => {
      pointerActive = false;
    };

    const onScroll = () => {
      perchDirty = true;
      if (prefersReduced) {
        renderReducedMotionFrame();
      }
    };

    const onResize = () => {
      resizeCanvas();
      biomeSpans = measureBiomeSpans();
      perchDirty = true;
      if (prefersReduced) {
        renderReducedMotionFrame();
      }
    };

    const onKnightPatrol = (ev: Event) => {
      const detail = (ev as CustomEvent<KnightPatrolDetail>).detail;
      if (!detail) return;
      patrolActive = true;
      patrolX = clamp(detail.clientX, 40, vw - 40);
      // Stay cleanly above the hovered column & clear of the commit tooltip
      patrolY = clamp(detail.clientY - 68, 46, vh - 40);
      patrolUpdatedAt = performance.now();
    };

    const onKnightStrike = (ev: Event) => {
      const detail = (ev as CustomEvent<KnightStrikeDetail>).detail;
      if (!detail) return;
      if (prefersReduced) return;
      if (activeBiome !== 'camp') {
        switchBiome('camp');
      }

      const sx = clamp(detail.clientX, 32, vw - 32);
      const sy = clamp(detail.clientY, 44, vh - 24);
      const dir: 1 | -1 = sx >= x ? 1 : -1;
      facing = dir;

      const stopOffset = dir === 1 ? -22 : 22;
      strike = {
        x: sx,
        y: sy,
        facing: dir,
        age: 0,
        duration: STRIKE_DURATION_MS,
        startX: x,
        startY: y,
        targetX: clamp(sx + stopOffset, 28, vw - 28),
        targetY: clamp(sy + 4, 44, vh - 16),
      };
      spawnStrikeSparks(sx, sy, dir);
    };

    const onVisibilityChange = () => {
      isHidden = document.hidden;
      if (!isHidden && !prefersReduced && rafId === 0) {
        lastFrameAt = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const onCoarseChange = (e: MediaQueryListEvent) => {
      isCoarse = e.matches;
      perchDirty = true;
    };

    const onReducedChange = (e: MediaQueryListEvent) => {
      prefersReduced = e.matches;
      if (prefersReduced) {
        if (rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        renderReducedMotionFrame();
      } else if (!isHidden && rafId === 0) {
        lastFrameAt = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const themeObserver = new MutationObserver(() => {
      palette = readThemePalette();
      if (prefersReduced) {
        renderReducedMotionFrame();
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-ink', 'class', 'style'],
    });

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener(KNIGHT_PATROL_EVENT, onKnightPatrol);
    window.addEventListener(KNIGHT_STRIKE_EVENT, onKnightStrike);
    document.addEventListener('visibilitychange', onVisibilityChange);
    coarseQuery.addEventListener('change', onCoarseChange);
    reducedQuery.addEventListener('change', onReducedChange);

    // ========================================================================
    // Per-Biome Update Logic
    // ========================================================================
    const updateSkyBird = (dt: number, now: number) => {
      const idleMs = now - lastPointerMoveAt;
      let targetX: number;
      let targetY: number;

      if (isCoarse || !pointerActive) {
        const baseX = vw * 0.78;
        const baseY = Math.min(200, vh * 0.28);
        targetX = baseX + Math.cos(animTimeMs * 0.0012) * 34;
        targetY = baseY + Math.sin(animTimeMs * 0.0024) * 14;
      } else if (idleMs > 550) {
        // Gentle figure-8 / orbit around cursor when idle
        const t = animTimeMs * 0.0022;
        targetX = pointerX + Math.cos(t) * 34;
        targetY = pointerY - 22 + Math.sin(t * 2) * 10;
      } else {
        // Trail slightly behind and above cursor so OS pointer stays clear
        targetX = pointerX + (facing === 1 ? -22 : 22);
        targetY = pointerY - 18;
      }

      targetX = clamp(targetX, 24, vw - 24);
      targetY = clamp(targetY, 32, vh - 20);

      const spring = 9.5;
      const damping = 0.84;
      vx = (vx + (targetX - x) * spring * dt) * Math.pow(damping, dt * 60);
      vy = (vy + (targetY - y) * spring * dt) * Math.pow(damping, dt * 60);
      x += vx * dt;
      y += vy * dt;

      if (Math.abs(vx) > 6) {
        facing = vx >= 0 ? 1 : -1;
      }
    };

    const updateMonkey = (dt: number, now: number) => {
      const dtMs = dt * 1000;

      // Active parabolic hop
      if (hop.active) {
        hop.elapsed += dtMs;
        const t = clamp(hop.elapsed / hop.duration, 0, 1);
        const arc = 4 * t * (1 - t) * hop.arcHeight;
        x = hop.startX + (hop.targetX - hop.startX) * t;
        y = hop.startY + (hop.targetY - hop.startY) * t - arc;

        if (t >= 1) {
          hop.active = false;
          x = hop.targetX;
          y = hop.targetY;
          if (hop.landingToPerch) {
            isPerched = true;
            perchedX = x;
            perchedY = y;
          } else {
            hopCooldownMs = 85;
          }
        }
        return;
      }

      if (hopCooldownMs > 0) {
        hopCooldownMs -= dtMs;
      }

      // Mobile / coarse pointer: hop gently between visible perches
      if (isCoarse || !pointerActive) {
        if (perches.length > 0) {
          if (now >= mobileSwitchAt || !isPerched) {
            const p = perches[mobilePerchIdx % perches.length];
            mobilePerchIdx = (mobilePerchIdx + 1) % perches.length;
            mobileSwitchAt = now + 3800;
            const dist = Math.hypot(p.x - x, p.y - y);
            if (dist > 14) {
              startHop(p.x, p.y, true);
            } else {
              isPerched = true;
              perchedX = p.x;
              perchedY = p.y;
            }
          }
        }
        return;
      }

      const idleMs = now - lastPointerMoveAt;
      const cursorSlow = idleMs > 240 || pointerSpeed < 65;

      // If currently perched on a ledge
      if (isPerched) {
        // Keep perched monkey glued to ledge if page scrolled
        const currentLedge = findNearestPerch(perches, perchedX, perchedY, 44);
        if (currentLedge) {
          perchedX = currentLedge.x;
          perchedY = currentLedge.y;
          x = perchedX;
          y = perchedY;
        } else {
          // Ledge scrolled away
          isPerched = false;
        }

        // Look toward cursor while perched
        if (Math.abs(pointerX - x) > 8) {
          facing = pointerX >= x ? 1 : -1;
        }

        // Release perch when cursor moves >110px away
        const distToCursor = Math.hypot(pointerX - x, pointerY - y);
        if (distToCursor > PERCH_RELEASE_RADIUS) {
          isPerched = false;
          hopCooldownMs = 0;
        } else {
          return;
        }
      }

      // Check if cursor is slow/idle near a visible ledge (~200px) -> leap onto perch!
      if (cursorSlow && hopCooldownMs <= 0 && perches.length > 0) {
        const candidate = findNearestPerch(
          perches,
          pointerX,
          pointerY,
          PERCH_DETECT_RADIUS,
        );
        if (candidate) {
          const distToPerch = Math.hypot(candidate.x - x, candidate.y - y);
          if (distToPerch < 10) {
            isPerched = true;
            perchedX = candidate.x;
            perchedY = candidate.y;
            x = perchedX;
            y = perchedY;
          } else {
            startHop(candidate.x, candidate.y, true);
          }
          return;
        }
      }

      // Otherwise chase cursor in parabolic hops (loncat-loncat)
      const desiredX = pointerX + (pointerX >= x ? -26 : 26);
      const desiredY = pointerY + 12;
      const dist = Math.hypot(desiredX - x, desiredY - y);

      if (dist > 28 && hopCooldownMs <= 0) {
        // Take a bounded parabolic hop step toward cursor
        const maxStep = 130;
        const ratio = dist > maxStep ? maxStep / dist : 1;
        const stepX = x + (desiredX - x) * ratio;
        const stepY = y + (desiredY - y) * ratio;
        startHop(stepX, stepY, false);
      } else if (Math.abs(pointerX - x) > 8) {
        facing = pointerX >= x ? 1 : -1;
      }
    };

    const updateCampKnight = (dt: number, now: number) => {
      const dtMs = dt * 1000;

      // Active 280ms sword/lance strike dash
      if (strike) {
        strike.age += dtMs;
        const t = clamp(strike.age / strike.duration, 0, 1);
        // Fast ease-out lunge into strike point
        const lungeT = 1 - Math.pow(1 - Math.min(t * 1.5, 1), 3);
        x = strike.startX + (strike.targetX - strike.startX) * lungeT;
        y = strike.startY + (strike.targetY - strike.startY) * lungeT;
        facing = strike.facing;

        if (strike.age >= strike.duration) {
          strike = null;
        }
        return;
      }

      let targetX = x;
      let targetY = y;

      // Patrol above hovered week column (recent KNIGHT_PATROL_EVENT)
      if (patrolActive && now - patrolUpdatedAt < 3500) {
        const pace = Math.sin(animTimeMs * 0.0032) * 16;
        targetX = clamp(patrolX + pace, 36, vw - 36);
        targetY = patrolY;
      } else if (isCoarse || !pointerActive) {
        // Gentle mobile patrol across camp landmarks
        const campPerch = perches[0];
        const anchorX = campPerch ? campPerch.x : vw * 0.5;
        const anchorY = campPerch ? campPerch.y - 4 : vh * 0.42;
        targetX = clamp(anchorX + Math.sin(animTimeMs * 0.0014) * 56, 36, vw - 36);
        targetY = anchorY;
      } else {
        // Follow cursor cleanly at camp offset
        targetX = clamp(pointerX + (facing === 1 ? -30 : 30), 36, vw - 36);
        targetY = clamp(pointerY - 20, 44, vh - 20);
      }

      const dx = targetX - x;
      const dy = targetY - y;
      const stepFactor = 1 - Math.exp(-7.5 * dt);
      vx = (dx * stepFactor) / Math.max(dt, 0.001);
      vy = (dy * stepFactor) / Math.max(dt, 0.001);
      x += dx * stepFactor;
      y += dy * stepFactor;

      if (Math.abs(vx) > 8) {
        facing = vx >= 0 ? 1 : -1;
      }
    };

    const updateSeaSailboat = (dt: number, now: number) => {
      const dtMs = dt * 1000;
      const idleMs = now - lastPointerMoveAt;
      let wantAnchor = false;
      let targetX = x;
      let targetY = y;

      if (isCoarse || !pointerActive) {
        const dock = perches[0];
        if (dock) {
          targetX = dock.x;
          targetY = dock.y + 4;
          wantAnchor = Math.hypot(targetX - x, targetY - y) < 18;
        } else {
          targetX = vw * 0.72 + Math.sin(animTimeMs * 0.0009) * 48;
          targetY = vh * 0.62;
          wantAnchor = Math.abs(Math.cos(animTimeMs * 0.0009)) < 0.25;
        }
      } else {
        const cursorSlow = idleMs > 420 || pointerSpeed < 45;
        const nearDock =
          perches.length > 0
            ? findNearestPerch(perches, pointerX, pointerY, PERCH_DETECT_RADIUS)
            : null;

        if (isPerched) {
          if (nearDock) {
            perchedX = nearDock.x;
            perchedY = nearDock.y + 4;
          }
          const distToCursor = Math.hypot(pointerX - x, pointerY - y);
          if (distToCursor > PERCH_RELEASE_RADIUS && idleMs < 350) {
            isPerched = false;
          } else {
            targetX = perchedX;
            targetY = perchedY;
            wantAnchor = true;
          }
        }

        if (!isPerched) {
          if (cursorSlow && nearDock) {
            targetX = nearDock.x;
            targetY = nearDock.y + 4;
            if (Math.hypot(targetX - x, targetY - y) < 14) {
              isPerched = true;
              perchedX = targetX;
              perchedY = targetY;
              wantAnchor = true;
            }
          } else if (idleMs > 520) {
            targetX = x;
            targetY = y;
            wantAnchor = true;
          } else {
            targetX = clamp(pointerX + (facing === 1 ? -28 : 28), 32, vw - 32);
            targetY = clamp(pointerY + 10, 44, vh - 24);
          }
        }
      }

      // Smooth maritime glide
      const glideFactor = 1 - Math.exp(-4.6 * dt);
      const prevX = x;
      const prevY = y;
      x += (targetX - x) * glideFactor;
      y += (targetY - y) * glideFactor;
      vx = (x - prevX) / Math.max(dt, 0.001);
      vy = (y - prevY) / Math.max(dt, 0.001);

      const speed = Math.hypot(vx, vy);
      if (Math.abs(vx) > 6) {
        facing = vx >= 0 ? 1 : -1;
      }

      // Anchor drop / raise interpolation
      const anchorTarget = wantAnchor && speed < 24 ? 1 : 0;
      anchorProgress += (anchorTarget - anchorProgress) * Math.min(1, dt * 8);

      // Emit horizontal pixel water-wake ripples
      wakeTimerMs -= dtMs;
      if (speed > 26 && wakeTimerMs <= 0) {
        wakeTimerMs = 85;
        ripples.push({
          x: x - facing * 14,
          y: y - 2 + (Math.random() > 0.5 ? 2 : 0),
          age: 0,
          maxAge: 460,
          width: 10 + Math.floor(Math.min(speed * 0.04, 10)),
          color: ripples.length % 2 === 0 ? 'M' : 'P',
        });
      } else if (anchorProgress > 0.65 && wakeTimerMs <= 0) {
        // Soft calm bobbing water ripple while anchored
        wakeTimerMs = 520;
        ripples.push({
          x,
          y: y - 1,
          age: 0,
          maxAge: 680,
          width: 24,
          color: 'P',
        });
      }
    };

    // ========================================================================
    // Rendering Helpers
    // ========================================================================
    const renderParticlesAndRipples = (dtMs: number) => {
      // Water ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.age += dtMs;
        if (r.age >= r.maxAge) {
          ripples.splice(i, 1);
          continue;
        }
        const progress = r.age / r.maxAge;
        const alpha = (1 - progress) * 0.72;
        const curW = Math.round(r.width + progress * 14);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = resolveColor(palette, r.color);
        ctx.fillRect(
          Math.round(r.x - curW / 2),
          Math.round(r.y),
          curW,
          2,
        );
        ctx.restore();
      }

      // Pixel morph puff & strike sparks
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dtMs;
        if (p.age >= p.maxAge) {
          particles.splice(i, 1);
          continue;
        }
        const dtSec = dtMs / 1000;
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        p.vx *= 0.92;
        p.vy *= 0.92;

        const alpha = 1 - p.age / p.maxAge;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = resolveColor(palette, p.color);
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        ctx.restore();
      }
    };

    const renderSlashArc = (eff: StrikeEffect) => {
      const t = clamp(eff.age / eff.duration, 0, 1);
      const alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      const cx = Math.round(eff.x);
      const cy = Math.round(eff.y);
      const dir = eff.facing;

      // Crisp pixel crescent slash blocks
      const points: ReadonlyArray<readonly [number, number, PaletteKey]> = [
        [-6, -12, 'P'],
        [-2, -10, 'W'],
        [2, -6, 'W'],
        [4, -2, 'D'],
        [4, 2, 'W'],
        [2, 6, 'P'],
        [-2, 10, 'D'],
      ];

      ctx.save();
      ctx.globalAlpha = alpha;
      const visibleCount = Math.max(2, Math.ceil(points.length * Math.min(1, t * 2.2)));
      for (let i = 0; i < visibleCount; i++) {
        const [ox, oy, col] = points[i];
        ctx.fillStyle = resolveColor(palette, col);
        ctx.fillRect(
          cx + ox * dir - 2,
          cy + oy - 2,
          4,
          4,
        );
      }
      ctx.restore();
    };

    const renderActiveCompanion = () => {
      const rx = Math.round(x);
      const ry = Math.round(y);

      if (activeBiome === 'sky') {
        const speed = Math.hypot(vx, vy);
        const flapPeriod = speed > 90 ? 110 : 185;
        const frameIdx = Math.floor(animTimeMs / flapPeriod) % BIRD_FRAMES.length;
        // Subtle banking lift/dip with vertical velocity (integer snapped)
        const bankY = Math.round(clamp(vy * 0.015, -3, 3));
        drawCompiledSprite(ctx, BIRD_FRAMES[frameIdx], rx, ry + bankY, facing, palette);
        return;
      }

      if (activeBiome === 'castle' || activeBiome === 'forest') {
        let sprite: CompiledSprite;
        if (hop.active) {
          const t = hop.elapsed / hop.duration;
          sprite = t < 0.5 ? MONKEY_HOP_UP : MONKEY_HOP_DOWN;
        } else {
          // Gentle tail sway while perched or pausing
          const swayFrame = Math.floor(animTimeMs / 380) % 2;
          sprite = swayFrame === 0 ? MONKEY_PERCH_A : MONKEY_PERCH_B;
        }
        drawCompiledSprite(ctx, sprite, rx, ry, facing, palette);
        return;
      }

      if (activeBiome === 'camp') {
        if (strike) {
          drawCompiledSprite(ctx, KNIGHT_STRIKE_FRAME, rx, ry, facing, palette);
          renderSlashArc(strike);
          return;
        }
        const speed = Math.hypot(vx, vy);
        const stepPeriod = speed > 95 ? 85 : 150;
        const frameIdx =
          speed > 10 || patrolActive
            ? Math.floor(animTimeMs / stepPeriod) % KNIGHT_TROT_FRAMES.length
            : 0;
        drawCompiledSprite(ctx, KNIGHT_TROT_FRAMES[frameIdx], rx, ry, facing, palette);
        return;
      }

      // Sea biome — Mini Knight in Pixel Sailboat
      const bobY = Math.round(Math.sin(animTimeMs * 0.0036) * 2);
      if (anchorProgress > 0.35) {
        drawCompiledSprite(ctx, SAILBOAT_ANCHORED, rx, ry + bobY, facing, palette);
        const dropLen = Math.round(anchorProgress * 12);
        const anchorX = rx + (facing === 1 ? 8 : -8);
        // Pixel anchor chain
        ctx.fillStyle = palette.inkFaint;
        for (let cy = 0; cy < dropLen; cy += 4) {
          ctx.fillRect(anchorX, ry + bobY + cy - 2, 2, 2);
        }
        drawCompiledSprite(
          ctx,
          TINY_ANCHOR,
          anchorX + 1,
          ry + bobY + dropLen + 8,
          1,
          palette,
        );
      } else {
        const sailFrame = Math.floor(animTimeMs / 320) % 2;
        drawCompiledSprite(
          ctx,
          sailFrame === 0 ? SAILBOAT_SAIL_0 : SAILBOAT_SAIL_1,
          rx,
          ry + bobY,
          facing,
          palette,
        );
      }
    };

    // ========================================================================
    // Main Imperative Animation Loop
    // ========================================================================
    const tick = (now: number) => {
      if (isHidden || prefersReduced) {
        rafId = 0;
        return;
      }

      const rawDtMs = now - lastFrameAt;
      const dtMs = clamp(rawDtMs, 1, 50);
      const dt = dtMs / 1000;
      lastFrameAt = now;
      animTimeMs += dtMs;

      // Decay pointer speed when pointer stops
      if (now - lastPointerMoveAt > 120) {
        pointerSpeed *= 0.85;
      }

      // Detect active biome via cached document-space spans (zero DOM queries per frame)
      const biomeSampleY =
        !isCoarse && pointerActive ? pointerY : vh * 0.45;
      const detectedBiome = detectActiveBiomeFromCache(biomeSpans, biomeSampleY);
      if (detectedBiome !== activeBiome) {
        switchBiome(detectedBiome);
      }

      // Strictly throttled perch landmark scan (never forced on every scroll pixel)
      if (
        (perchDirty && now - lastPerchScanAt >= PERCH_SCAN_INTERVAL_MS) ||
        now - lastPerchScanAt >= PERCH_SCAN_INTERVAL_MS * 2
      ) {
        perches = scanPerchesForBiome(activeBiome, vw, vh);
        lastPerchScanAt = now;
        perchDirty = false;
      }

      // Update active biome physics
      if (activeBiome === 'sky') {
        updateSkyBird(dt, now);
      } else if (activeBiome === 'castle' || activeBiome === 'forest') {
        updateMonkey(dt, now);
      } else if (activeBiome === 'camp') {
        updateCampKnight(dt, now);
      } else {
        updateSeaSailboat(dt, now);
      }

      const isQuietIdle =
        !hop.active &&
        !strike &&
        particles.length === 0 &&
        ripples.length === 0 &&
        Math.hypot(vx, vy) < 1.2 &&
        (isPerched || activeBiome === 'camp' || (activeBiome === 'sea' && anchorProgress > 0.7));

      if (isQuietIdle && lastDirtyRect !== null && now - lastDrawAt < IDLE_DRAW_INTERVAL_MS) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      lastDrawAt = now;

      // Clear only previous dirty bounding box (falls back to full clear after resize)
      if (lastDirtyRect) {
        ctx.clearRect(lastDirtyRect.x, lastDirtyRect.y, lastDirtyRect.w, lastDirtyRect.h);
      } else {
        ctx.clearRect(0, 0, vw, vh);
      }

      renderParticlesAndRipples(dtMs);
      renderActiveCompanion();

      // Compute padded dirty bounding box for next frame's clear
      let minX = x - 48;
      let minY = y - 64;
      let maxX = x + 48;
      let maxY = y + 36;
      if (strike) {
        minX = Math.min(minX, strike.x - 28);
        minY = Math.min(minY, strike.y - 28);
        maxX = Math.max(maxX, strike.x + 28);
        maxY = Math.max(maxY, strike.y + 28);
      }
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        minX = Math.min(minX, p.x - 8);
        minY = Math.min(minY, p.y - 8);
        maxX = Math.max(maxX, p.x + p.size + 8);
        maxY = Math.max(maxY, p.y + p.size + 8);
      }
      for (let i = 0; i < ripples.length; i++) {
        const r = ripples[i];
        const halfW = (r.width + 18) * 0.5;
        minX = Math.min(minX, r.x - halfW);
        minY = Math.min(minY, r.y - 6);
        maxX = Math.max(maxX, r.x + halfW);
        maxY = Math.max(maxY, r.y + 10);
      }
      const dx = Math.max(0, Math.floor(minX));
      const dy = Math.max(0, Math.floor(minY));
      const dw = Math.min(vw - dx, Math.ceil(maxX - dx));
      const dh = Math.min(vh - dy, Math.ceil(maxY - dy));
      lastDirtyRect = dw > 0 && dh > 0 ? { x: dx, y: dy, w: dw, h: dh } : null;

      rafId = requestAnimationFrame(tick);
    };

    if (prefersReduced) {
      renderReducedMotionFrame();
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        renderReducedMotionFrame();
      });
    } else if (!isHidden) {
      lastFrameAt = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      if (bodyResizeTimer) window.clearTimeout(bodyResizeTimer);
      bodyResizeObserver.disconnect();
      themeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener(KNIGHT_PATROL_EVENT, onKnightPatrol);
      window.removeEventListener(KNIGHT_STRIKE_EVENT, onKnightStrike);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      coarseQuery.removeEventListener('change', onCoarseChange);
      reducedQuery.removeEventListener('change', onReducedChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}
