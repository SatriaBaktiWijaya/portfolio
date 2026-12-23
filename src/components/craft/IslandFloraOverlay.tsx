import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  computeIslandFrame,
  sampleCliffDepthNorm,
  type StageGeometry,
} from './FloatingIslandUnderside';
import { readSkyPalette, snap, UNIT, useInkRevision } from './pixelSkyEngine';

export type SproutSpecies = 0 | 1 | 2 | 3 | 4;

export interface IslandPlant {
  id: number;
  side: 'left' | 'right' | 'top' | 'front';
  frac: number; // 0..1 along that island edge
  jitterX: number; // px offset staying outside Clean Zone
  jitterY: number; // px offset on the stone rim/brow
  species: SproutSpecies;
  flip: boolean;
  delayMs: number;
  hasVine: boolean;
  exiting: boolean;
  wave: number;
}

export interface IslandFloraOverlayProps {
  stageRef: RefObject<HTMLDivElement | null>;
  plateauRef: RefObject<HTMLDivElement | null>;
  plants: readonly IslandPlant[];
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates `count` randomized pixel plants distributed organically around the floating island rim.
 * Always keeps plants strictly on the outer sky-blue shore/ridge/brow — never over the white Clean Zone.
 */
export function generateIslandPlants(
  count: number,
  seed: number,
  wave: number,
  startId = 0,
): IslandPlant[] {
  const safeCount = Math.max(0, Math.min(120, Math.round(count)));
  if (safeCount === 0) return [];

  const rng = mulberry32(seed);
  const sides: Array<'front' | 'top' | 'left' | 'right'> = [
    'front', 'front', 'front', 'front',
    'top', 'top', 'top',
    'left', 'left',
    'right', 'right',
  ];

  const plants: IslandPlant[] = [];
  for (let i = 0; i < safeCount; i++) {
    const idx = startId + i;
    const side = sides[Math.floor(rng() * sides.length)];
    const baseFrac = (idx * 0.61803398875 + rng() * 0.12) % 1;
    const frac =
      side === 'left' || side === 'right'
        ? 0.16 + baseFrac * 0.78
        : 0.04 + baseFrac * 0.92;

    const rSpecies = rng();
    const species: SproutSpecies =
      rSpecies < 0.22
        ? 0
        : rSpecies < 0.50
          ? 1
          : rSpecies < 0.72
            ? 2
            : rSpecies < 0.88
              ? 3
              : 4;

    const jitterX = Math.round((rng() - 0.5) * 6);
    const jitterY = Math.round((rng() - 0.5) * (side === 'front' ? 6 : 4));
    const staggerMs = Math.min(i * 11, 320);

    plants.push({
      id: idx,
      side,
      frac,
      jitterX,
      jitterY,
      species,
      flip: rng() > 0.5,
      delayMs: staggerMs,
      hasVine: side === 'front' && species >= 2 && rng() > 0.35,
      exiting: false,
      wave,
    });
  }

  return plants;
}

// 0: Tiny pixel sprout (7x6)
const SPROUT_0_ROWS = [
  '.P...P.',
  '.PM.MD.',
  '..PMD..',
  '...D...',
  '...D...',
  '..PMD..',
];

// 1: Sky daisy blossom (7x8)
const SPROUT_1_ROWS = [
  '..PWP..',
  '.PWMWP.',
  '..PWP..',
  '...D...',
  '.PMD...',
  '..MD.P.',
  '...DMD.',
  '..MDD..',
];

// 2: Leafy sky shrub (10x8)
const SPROUT_2_ROWS = [
  '...PMM....',
  '..PMPMMD..',
  '.PMMMMWMD.',
  '.PMMMPMDD.',
  'PMMMMDMDDD',
  '.PMMMDDMD.',
  '..DDDDDD..',
  '...MMMM...',
];

// 3: Tall blooming sky-fern (10x11)
const SPROUT_3_ROWS = [
  '...W..W...',
  '..PMP.MP..',
  '...MD.D...',
  '.PM.DMD.P.',
  '..MMMDMMD.',
  'PMMMTDTMMD',
  '.PMMDMDMD.',
  '...MDMD...',
  '..PMDMD...',
  '...TDT....',
  '..PMMMD...',
];

// 4: Miniature Sky-Kingdom pixel pine with white blossoms (12x14)
const SPROUT_4_ROWS = [
  '.....PP.....',
  '....PWMD....',
  '....PMMD....',
  '...PMMMMD...',
  '..PMMMWMMD..',
  '...PMMMMD...',
  '..PMMMMDMD..',
  '.PMWMMMDDMD.',
  'PMMMMMMDTDDD',
  '.PPMMTTTDDD.',
  '....DTDD....',
  '....DTDD....',
  '...PMDTDD...',
  '..PMMMMMDD..',
];

// Hanging pixel vine draping over the front cliff edge
const VINE_ROWS = [
  '.M.',
  '.D.',
  'PM.',
  '.D.',
  '.MD',
  '.D.',
  '.P.',
];

const PIXEL_SIZE = 3; // Exact match to KnightTrainingCamp & Hero DITHER = 3px
const ENTER_MS = 380;
const EXIT_MS = 220;
const SWAY_FRAME_MS = 66; // Calm ~15 FPS cadence once plants settle

type SpriteKey = SproutSpecies | 'vine';

interface CachedSprites {
  bitmaps: Record<SpriteKey, HTMLCanvasElement>;
  sizes: Record<SpriteKey, { w: number; h: number }>;
}

function buildSpriteCanvas(
  rows: readonly string[],
  palette: Record<string, string>,
): HTMLCanvasElement {
  const cols = rows[0]?.length ?? 1;
  const h = rows.length;
  const c = document.createElement('canvas');
  c.width = cols * PIXEL_SIZE;
  c.height = h * PIXEL_SIZE;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const fill = palette[ch];
      if (!fill) {
        x += 1;
        continue;
      }
      let end = x + 1;
      while (end < row.length && row[end] === ch) {
        end += 1;
      }
      ctx.fillStyle = fill;
      ctx.fillRect(x * PIXEL_SIZE, y * PIXEL_SIZE, (end - x) * PIXEL_SIZE, PIXEL_SIZE);
      x = end;
    }
  }
  return c;
}

function createSpriteCache(): CachedSprites {
  const pal = readSkyPalette();
  const twilight =
    getComputedStyle(document.documentElement).getPropertyValue('--sky-twilight').trim() ||
    '#0b2e59';

  const palette: Record<string, string> = {
    W: pal.bgPage,
    P: pal.pale,
    M: pal.mid,
    D: pal.deep,
    T: twilight,
  };

  const rowsMap: Record<SpriteKey, readonly string[]> = {
    0: SPROUT_0_ROWS,
    1: SPROUT_1_ROWS,
    2: SPROUT_2_ROWS,
    3: SPROUT_3_ROWS,
    4: SPROUT_4_ROWS,
    vine: VINE_ROWS,
  };

  const bitmaps = {} as Record<SpriteKey, HTMLCanvasElement>;
  const sizes = {} as Record<SpriteKey, { w: number; h: number }>;

  (Object.keys(rowsMap) as SpriteKey[]).forEach((k) => {
    const bmp = buildSpriteCanvas(rowsMap[k], palette);
    bitmaps[k] = bmp;
    sizes[k] = { w: bmp.width, h: bmp.height };
  });

  return { bitmaps, sizes };
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/**
 * Single-<canvas> pixel-art garden growing/shrinking around the floating island rim.
 * Replaces dozens of SVG elements (1,000+ DOM nodes) with 1 canvas + cached offscreen bitmaps.
 */
export function IslandFloraOverlay({ stageRef, plateauRef, plants }: IslandFloraOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spriteCacheRef = useRef<CachedSprites | null>(null);
  const animStateRef = useRef<Map<string, { mode: 'enter' | 'exit'; start: number }>>(new Map());
  const plantsRef = useRef<readonly IslandPlant[]>(plants);
  const geomRef = useRef<StageGeometry>({
    w: 0,
    h: 0,
    platLeft: 0,
    platTop: 0,
    platW: 0,
    platH: 0,
  });

  const [geom, setGeom] = useState<StageGeometry>(geomRef.current);
  const inkRevision = useInkRevision();

  plantsRef.current = plants;
  geomRef.current = geom;

  // Rebuild cached offscreen pixel bitmaps whenever the Sky Ink theme changes
  useEffect(() => {
    spriteCacheRef.current = createSpriteCanvasSafe();
  }, [inkRevision]);

  // Track stage & plateau dimensions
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

  // Track per-plant enter/exit start timestamps & drive the single-canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const stageEl = stageRef.current;
    if (!canvas || !stageEl) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!spriteCacheRef.current) {
      spriteCacheRef.current = createSpriteCanvasSafe();
    }

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mq.matches;
    let inView = true;
    let rafId = 0;
    let lastDraw = 0;

    // Sync enter/exit timestamps for current plants list
    const nowInit = performance.now();
    const stateMap = animStateRef.current;
    const activeKeys = new Set<string>();
    for (const p of plants) {
      const key = `${p.wave}-${p.id}`;
      activeKeys.add(key);
      const prev = stateMap.get(key);
      if (!prev) {
        stateMap.set(key, { mode: p.exiting ? 'exit' : 'enter', start: nowInit });
      } else if (p.exiting && prev.mode !== 'exit') {
        stateMap.set(key, { mode: 'exit', start: nowInit });
      }
    }
    for (const key of stateMap.keys()) {
      if (!activeKeys.has(key)) stateMap.delete(key);
    }

    const renderFrame = (now: number): boolean => {
      const g = geomRef.current;
      const list = plantsRef.current;
      const cache = spriteCacheRef.current;
      if (g.w === 0 || g.h === 0 || g.platW === 0 || !cache) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return false;
      }

      if (canvas.width !== g.w || canvas.height !== g.h) {
        canvas.width = g.w;
        canvas.height = g.h;
      }
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, g.w, g.h);

      if (list.length === 0) return false;

      const frame = computeIslandFrame(g);
      const {
        topY,
        frontBaseY,
        plateauH,
        islandLeft,
        islandW,
        cliffTopY,
        maxCliffDrop,
        rimPad,
        rowEdges,
      } = frame;

      let hasActiveTransition = false;
      let hasSwayingPlant = false;
      const vineSize = cache.sizes.vine;
      const vineBmp = cache.bitmaps.vine;

      for (let i = 0; i < list.length; i++) {
        const plant = list[i];
        const key = `${plant.wave}-${plant.id}`;
        const anim = stateMap.get(key);
        let scaleX = 1;
        let scaleY = 1;
        let offsetY = 0;
        let alpha = 1;

        if (!reduced && anim) {
          const elapsed = now - anim.start - plant.delayMs;
          if (anim.mode === 'enter') {
            if (elapsed <= 0) {
              hasActiveTransition = true;
              continue;
            }
            if (elapsed < ENTER_MS) {
              hasActiveTransition = true;
              const t = Math.min(1, elapsed / ENTER_MS);
              const e = easeOutBack(t);
              scaleY = Math.max(0.12, e);
              scaleX = 0.82 + 0.18 * Math.min(1, t * 1.4);
              offsetY = (1 - Math.min(1, t * 1.6)) * 6;
              alpha = Math.min(1, t * 2.4);
            }
          } else {
            if (elapsed <= 0) {
              hasActiveTransition = true;
            } else if (elapsed < EXIT_MS) {
              hasActiveTransition = true;
              const t = Math.min(1, elapsed / EXIT_MS);
              const eased = t * t;
              scaleY = Math.max(0.08, 1 - 0.9 * eased);
              scaleX = 1 - 0.25 * eased;
              offsetY = eased * 6;
              alpha = Math.max(0, 1 - eased);
            } else {
              continue;
            }
          }
        }

        const sz = cache.sizes[plant.species];
        const bmp = cache.bitmaps[plant.species];

        let anchorX = 0;
        let anchorY = 0;
        if (plant.side === 'left') {
          const y = snap(topY + plateauH * plant.frac, UNIT);
          const { lx } = rowEdges(y);
          anchorX = Math.max(10, lx + Math.round(rimPad * 0.45) + Math.round(plant.jitterX * 0.5));
          anchorY = y + plant.jitterY;
        } else if (plant.side === 'right') {
          const y = snap(topY + plateauH * plant.frac, UNIT);
          const { rx } = rowEdges(y);
          anchorX = Math.min(
            g.w - 10,
            rx - Math.round(rimPad * 0.45) + Math.round(plant.jitterX * 0.5),
          );
          anchorY = y + plant.jitterY;
        } else if (plant.side === 'top') {
          const { lx, rx } = rowEdges(topY + UNIT);
          const span = Math.max(UNIT * 6, rx - lx - rimPad * 2);
          anchorX = snap(lx + rimPad + span * plant.frac + plant.jitterX, PIXEL_SIZE);
          anchorY = topY + UNIT + Math.round(plant.jitterY * 0.5);
        } else {
          anchorX = snap(
            islandLeft + UNIT * 2 + (islandW - UNIT * 4) * plant.frac + plant.jitterX,
            PIXEL_SIZE,
          );
          anchorY = frontBaseY + UNIT + plant.jitterY;
        }

        // Gentle calm sway on taller settled plants (ferns & pines)
        let swayX = 0;
        if (!reduced && !plant.exiting && plant.species >= 3) {
          hasSwayingPlant = true;
          swayX = Math.sin(now * 0.0014 + (plant.id % 7) * 0.9) * 1.4;
        }

        const drawW = Math.round(sz.w * scaleX);
        const drawH = Math.round(sz.h * scaleY);
        const rootY = Math.round(anchorY + 3 + offsetY);

        ctx.save();
        ctx.globalAlpha = alpha;
        if (plant.flip) {
          ctx.translate(Math.round(anchorX + swayX), rootY);
          ctx.scale(-1, 1);
          ctx.drawImage(bmp, Math.round(-drawW / 2), -drawH, drawW, drawH);
        } else {
          ctx.drawImage(
            bmp,
            Math.round(anchorX + swayX - drawW / 2),
            rootY - drawH,
            drawW,
            drawH,
          );
        }
        ctx.restore();

        // Hanging cliff vine for lush front-brow plants
        const localCliffPx = sampleCliffDepthNorm(plant.frac) * maxCliffDrop;
        if (plant.hasVine && localCliffPx >= vineSize.h + UNIT) {
          const vH = Math.round(vineSize.h * scaleY);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.drawImage(
            vineBmp,
            Math.round(anchorX - vineSize.w / 2),
            Math.round(cliffTopY + (plant.exiting ? offsetY : 0)),
            vineSize.w,
            vH,
          );
          ctx.restore();
        }
      }

      return hasActiveTransition || (!reduced && hasSwayingPlant);
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!inView) return;

      const list = plantsRef.current;
      const hasPending = list.some((p) => {
        const anim = animStateRef.current.get(`${p.wave}-${p.id}`);
        if (!anim) return false;
        const dur = anim.mode === 'exit' ? EXIT_MS : ENTER_MS;
        return now - anim.start - p.delayMs < dur;
      });

      // Run 60 FPS during pop/retract transitions; calm ~15 FPS for idle sway
      if (!hasPending && lastDraw !== 0 && now - lastDraw < SWAY_FRAME_MS) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      lastDraw = now;
      const keepGoing = renderFrame(now);
      if (keepGoing && inView && !reduced) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (!rafId && inView && !reduced && plantsRef.current.length > 0) {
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
        renderFrame(performance.now());
      } else {
        startLoop();
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
        if (inView) {
          const keepGoing = renderFrame(performance.now());
          if (keepGoing && !reduced) startLoop();
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: '160px 0px' },
    );
    io.observe(stageEl);

    mq.addEventListener('change', onReducedChange);

    // Paint initial frame immediately
    lastDraw = 0;
    const keepGoing = renderFrame(nowInit);
    if (keepGoing && !reduced) {
      startLoop();
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      mq.removeEventListener('change', onReducedChange);
    };
  }, [plants, geom, inkRevision, stageRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 block h-full w-full select-none"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

function createSpriteCanvasSafe(): CachedSprites | null {
  if (typeof document === 'undefined') return null;
  return createSpriteCache();
}
