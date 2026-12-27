import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { useLang, type LocalizedText } from '@/context/LangContext';
import { BAYER_4X4, readSkyPalette, type SkyPalette } from '@/components/craft/pixelSkyEngine';
import { SatriaKnightMark } from '@/components/craft/SatriaKnightMark';
import {
  hasCompletedBootPreload,
  markBootPreloadComplete,
  preloadSiteResources,
} from '@/utils/preloadAssets';

/* ============================================================================
 * Logical 160x90 native pixel canvas for the interactive Azure Cloud-Hop scene
 * ============================================================================ */

const SCENE_W = 160;
const SCENE_H = 90;
const GROUND_Y = 66;
const MIN_DISPLAY_MS = 1050;
const REDUCED_MIN_DISPLAY_MS = 260;
const HARD_TIMEOUT_MS = 3600;
const SKIP_REVEAL_MS = 1800;
const EXIT_DURATION_MS = 480;
const REDUCED_EXIT_MS = 220;

interface SkyCloud {
  x: number;
  y: number;
  w: number;
  speed: number;
}

interface FloatingStar {
  x: number;
  y: number;
  phase: number;
  collected: boolean;
}

interface PixelSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  tone: 'white' | 'deep' | 'mid' | 'pale';
}

interface FloatingPop {
  x: number;
  y: number;
  life: number;
}

interface DioramaState {
  tick: number;
  runwayScroll: number;
  knightY: number;
  knightVy: number;
  jumpsLeft: number;
  celebrated: boolean;
  progress: number;
  clouds: SkyCloud[];
  stars: FloatingStar[];
  sparks: PixelSpark[];
  pops: FloatingPop[];
}

interface StatusStep {
  minPercent: number;
  copy: LocalizedText;
}

const STATUS_STEPS: readonly StatusStep[] = [
  {
    minPercent: 0,
    copy: {
      en: 'Saddling the pixel steed...',
      id: 'Menyiapkan ksatria piksel...',
    },
  },
  {
    minPercent: 24,
    copy: {
      en: 'Inflating the sky clouds...',
      id: 'Meniup awan langit...',
    },
  },
  {
    minPercent: 52,
    copy: {
      en: 'Raising the floating citadel...',
      id: 'Membangun kastil melayang...',
    },
  },
  {
    minPercent: 78,
    copy: {
      en: 'Warming up the demos...',
      id: 'Memanaskan demo proyek...',
    },
  },
  {
    minPercent: 98,
    copy: {
      en: 'Welcome to the sky!',
      id: 'Selamat datang di langit!',
    },
  },
];

function getStatusCopy(percent: number): LocalizedText {
  let active = STATUS_STEPS[0].copy;
  for (const step of STATUS_STEPS) {
    if (percent >= step.minPercent) {
      active = step.copy;
    }
  }
  return active;
}

function drawBayerBand(
  ctx: CanvasRenderingContext2D,
  yStart: number,
  height: number,
  colorA: string,
  colorB: string,
  ratio: number,
): void {
  ctx.fillStyle = colorA;
  ctx.fillRect(0, yStart, SCENE_W, height);
  ctx.fillStyle = colorB;
  const threshold = Math.round(ratio * 16);
  for (let y = yStart; y < yStart + height; y++) {
    for (let x = 0; x < SCENE_W; x++) {
      if (BAYER_4X4[(y & 3) * 4 + (x & 3)] < threshold) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

function drawPixelBird(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  wingsUp: boolean,
  color: string,
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  ctx.fillStyle = color;
  ctx.fillRect(px + 2, py + 2, 1, 1);
  if (wingsUp) {
    ctx.fillRect(px, py, 1, 1);
    ctx.fillRect(px + 1, py + 1, 1, 1);
    ctx.fillRect(px + 3, py + 1, 1, 1);
    ctx.fillRect(px + 4, py, 1, 1);
  } else {
    ctx.fillRect(px + 1, py + 2, 1, 1);
    ctx.fillRect(px + 3, py + 2, 1, 1);
    ctx.fillRect(px, py + 3, 1, 1);
    ctx.fillRect(px + 4, py + 3, 1, 1);
  }
}

function drawFloatingCitadel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  tick: number,
  pal: SkyPalette,
): void {
  const bob = Math.round(Math.sin(tick * 0.08) * 1);
  const x = Math.round(cx);
  const y = Math.round(baseY) + bob;

  // Floating Azure cloud-island underside
  ctx.fillStyle = pal.bgPage;
  ctx.fillRect(x - 16, y, 32, 2);
  ctx.fillStyle = pal.mid;
  ctx.fillRect(x - 14, y + 2, 28, 2);
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x - 11, y + 4, 22, 2);
  ctx.fillRect(x - 7, y + 6, 14, 2);
  ctx.fillRect(x - 3, y + 8, 6, 2);

  // Far pale flanking spires
  ctx.fillStyle = pal.pale;
  ctx.fillRect(x - 14, y - 10, 5, 10);
  ctx.fillRect(x - 13, y - 13, 3, 3);
  ctx.fillRect(x - 12, y - 15, 1, 2);
  ctx.fillRect(x + 9, y - 9, 5, 9);
  ctx.fillRect(x + 10, y - 12, 3, 3);
  ctx.fillRect(x + 11, y - 14, 1, 2);

  // Mid curtain wall + arches
  ctx.fillStyle = pal.mid;
  ctx.fillRect(x - 10, y - 8, 20, 8);
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x - 10, y - 9, 3, 1);
  ctx.fillRect(x - 5, y - 9, 3, 1);
  ctx.fillRect(x + 2, y - 9, 3, 1);
  ctx.fillRect(x + 7, y - 9, 3, 1);

  // Side turrets (mid + deep edge shade)
  ctx.fillStyle = pal.mid;
  ctx.fillRect(x - 10, y - 16, 6, 16);
  ctx.fillRect(x + 4, y - 15, 6, 15);
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x - 6, y - 16, 2, 16);
  ctx.fillRect(x + 8, y - 15, 2, 15);
  // Turret spires
  ctx.fillRect(x - 9, y - 19, 4, 3);
  ctx.fillRect(x - 8, y - 21, 2, 2);
  ctx.fillRect(x + 5, y - 18, 4, 3);
  ctx.fillRect(x + 6, y - 20, 2, 2);

  // Central Royal Keep
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x - 4, y - 21, 8, 21);
  // Sunlit left rim
  ctx.fillStyle = pal.mid;
  ctx.fillRect(x - 4, y - 21, 2, 21);
  // Battlements + tall royal spire
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x - 5, y - 23, 2, 2);
  ctx.fillRect(x - 1, y - 23, 2, 2);
  ctx.fillRect(x + 3, y - 23, 2, 2);
  ctx.fillRect(x - 3, y - 26, 6, 3);
  ctx.fillRect(x - 2, y - 29, 4, 3);
  ctx.fillRect(x - 1, y - 31, 2, 2);

  // Warm welcoming white archway gate + window slits
  ctx.fillStyle = pal.bgPage;
  ctx.fillRect(x - 1, y - 5, 2, 5);
  ctx.fillRect(x - 1, y - 15, 2, 3);
  ctx.fillRect(x - 8, y - 12, 1, 2);
  ctx.fillRect(x + 6, y - 11, 1, 2);

  // Flagpole + waving Azure royal pennant
  const wave = Math.floor(tick / 5) % 4;
  ctx.fillStyle = pal.bgPage;
  ctx.fillRect(x, y - 36, 1, 5);
  ctx.fillStyle = pal.deep;
  ctx.fillRect(x + 1, y - 36, 3, 2);
  ctx.fillRect(x + 4, y - 36 + (wave === 1 || wave === 2 ? 1 : 0), 3, 2);
  ctx.fillStyle = pal.bgPage;
  ctx.fillRect(x + 1, y - 36, 1, 1);
}

function drawPixelStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  phase: number,
  pal: SkyPalette,
): void {
  const px = Math.round(x);
  const py = Math.round(y + Math.sin(tick * 0.14 + phase) * 1.6);
  const pulse = Math.floor((tick * 0.18 + phase) % 2) === 0;

  // Crisp 5x5 Azure halo + gleaming white pixel core
  ctx.fillStyle = pulse ? pal.deep : pal.mid;
  ctx.fillRect(px, py - 2, 1, 5);
  ctx.fillRect(px - 2, py, 5, 1);
  ctx.fillStyle = pal.mid;
  ctx.fillRect(px - 1, py - 1, 3, 3);
  ctx.fillStyle = pal.bgPage;
  ctx.fillRect(px, py - 1, 1, 3);
  ctx.fillRect(px - 1, py, 3, 1);
}

function drawPixelKnight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  isAirborne: boolean,
  vy: number,
  tick: number,
  pal: SkyPalette,
): void {
  const kx = Math.round(x);
  const ky = Math.round(y);
  const stride = Math.floor(tick / 5) % 4;
  const capeWave = Math.floor(tick / 4) % 2;

  // Ground shadow scales inversely with jump height
  const heightAboveGround = Math.max(0, GROUND_Y - ky);
  const shadowW = Math.max(3, Math.round(9 - heightAboveGround * 0.22));
  ctx.fillStyle = heightAboveGround > 10 ? pal.pale : pal.mid;
  ctx.fillRect(kx - Math.floor(shadowW / 2), GROUND_Y, shadowW, 1);

  // Flowing Azure cape behind the knight
  ctx.fillStyle = pal.deep;
  ctx.fillRect(kx - 5, ky - 6 + (isAirborne ? 1 : 0), 3, 4);
  ctx.fillStyle = pal.mid;
  ctx.fillRect(kx - 7, ky - 5 + capeWave + (isAirborne ? 1 : 0), 2, 3);
  ctx.fillRect(kx - 8, ky - 4 + (capeWave === 0 ? 1 : 0), 1, 2);

  // Boots (4-frame bouncy trot on clouds, tucked stride when airborne)
  ctx.fillStyle = '#0b0d10';
  if (isAirborne) {
    const tuck = vy < 0 ? -1 : 0;
    ctx.fillRect(kx - 2, ky - 2 + tuck, 2, 2);
    ctx.fillRect(kx + 1, ky - 3 + tuck, 2, 2);
  } else {
    const leftLift = stride === 0 || stride === 1 ? 0 : -1;
    const rightLift = stride === 2 || stride === 3 ? 0 : -1;
    ctx.fillRect(kx - 2, ky - 2 + leftLift, 2, 2);
    ctx.fillRect(kx + 1, ky - 2 + rightLift, 2, 2);
  }

  // Armor tunic + crisp white chest emblem
  ctx.fillStyle = pal.deep;
  ctx.fillRect(kx - 2, ky - 6, 5, 4);
  ctx.fillStyle = pal.mid;
  ctx.fillRect(kx - 2, ky - 6, 2, 4);
  ctx.fillStyle = pal.bgPage;
  ctx.fillRect(kx + 2, ky - 5, 2, 3);
  ctx.fillStyle = pal.deep;
  ctx.fillRect(kx + 3, ky - 4, 1, 1);

  // Iconic Satria Corinthian Helmet (#0b0d10 ink silhouette + bright Azure pixel eye + plume)
  const headBob = !isAirborne && (stride === 1 || stride === 3) ? -1 : 0;
  const hy = ky - 11 + headBob;
  // Waving Azure crest plume
  ctx.fillStyle = pal.deep;
  ctx.fillRect(kx - 3, hy - 2, 4, 2);
  ctx.fillStyle = pal.mid;
  ctx.fillRect(kx - 5, hy - 1 + capeWave, 2, 2);
  // Rounded helmet crown & cheek guard
  ctx.fillStyle = '#0b0d10';
  ctx.fillRect(kx - 2, hy, 6, 5);
  ctx.fillRect(kx - 1, hy - 1, 4, 1);
  ctx.fillRect(kx + 3, hy + 1, 2, 3);
  // Helmet top sky-light highlight
  ctx.fillStyle = pal.bgPage;
  ctx.fillRect(kx - 1, hy, 2, 1);
  // Visor slit with glowing #0099ff square pixel eye
  ctx.fillStyle = pal.deep;
  ctx.fillRect(kx + 2, hy + 2, 2, 1);
  ctx.fillStyle = pal.bgPage;
  ctx.fillRect(kx + 3, hy + 2, 1, 1);
}

function drawPlusOnePop(ctx: CanvasRenderingContext2D, x: number, y: number, pal: SkyPalette): void {
  const px = Math.round(x);
  const py = Math.round(y);
  ctx.fillStyle = pal.deep;
  // Tiny '+'
  ctx.fillRect(px - 3, py, 3, 1);
  ctx.fillRect(px - 2, py - 1, 1, 3);
  // Tiny '1'
  ctx.fillRect(px + 2, py - 1, 1, 3);
  ctx.fillRect(px + 1, py, 1, 1);
}

function createInitialState(): DioramaState {
  return {
    tick: 0,
    runwayScroll: 0,
    knightY: GROUND_Y,
    knightVy: 0,
    jumpsLeft: 2,
    celebrated: false,
    progress: 0,
    clouds: [
      { x: 18, y: 18, w: 18, speed: 0.16 },
      { x: 64, y: 13, w: 14, speed: 0.11 },
      { x: 112, y: 24, w: 16, speed: 0.2 },
      { x: 146, y: 16, w: 12, speed: 0.14 },
    ],
    stars: [
      { x: 72, y: 46, phase: 0.2, collected: false },
      { x: 116, y: 42, phase: 1.7, collected: false },
      { x: 162, y: 46, phase: 3.1, collected: false },
    ],
    sparks: [],
    pops: [],
  };
}

/**
 * Joyful interactive 4-color Azure Pixel Kingdom preloader that genuinely preloads
 * fonts, decoded images, and video metadata upfront on first site visit.
 * Unmounts completely (`return null`) after lifting cleanly into the Hero.
 */
export function InitialPreloader(): ReactElement | null {
  const { pick } = useLang();

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [phase, setPhase] = useState<'loading' | 'exiting' | 'done'>(() =>
    hasCompletedBootPreload() ? 'done' : 'loading',
  );
  const [displayPercent, setDisplayPercent] = useState(0);
  const [starsCollected, setStarsCollected] = useState(0);
  const [starBump, setStarBump] = useState(false);
  const [canSkip, setCanSkip] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dioramaRef = useRef<DioramaState>(createInitialState());
  const realPercentRef = useRef(0);
  const resourcesSettledRef = useRef(false);
  const exitingRef = useRef(false);
  const startTimeRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : 0);
  const starBumpTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const triggerExit = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    markBootPreloadComplete();
    setDisplayPercent(100);
    setPhase('exiting');

    // Release scroll lock and notify SmoothScroll + canvases right as the curtain parts
    window.dispatchEvent(new Event('app:preloader-done'));
    window.dispatchEvent(new Event('app:page-mounted'));
  }, []);

  const triggerKnightHop = useCallback(() => {
    if (reducedMotion || exitingRef.current) return;
    const s = dioramaRef.current;
    if (s.jumpsLeft <= 0) return;

    const isDouble = s.jumpsLeft === 1 && s.knightY < GROUND_Y - 1;
    s.knightVy = isDouble ? -3.45 : -4.15;
    s.jumpsLeft -= 1;

    // Kick up fluffy cloud puffs beneath boots
    const kx = 32 + (s.progress / 100) * 18;
    const count = isDouble ? 5 : 4;
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * 0.48;
      s.sparks.push({
        x: kx + spread * 3,
        y: s.knightY - 1,
        vx: spread - 0.35,
        vy: isDouble ? 0.4 + Math.random() * 0.4 : -0.4 - Math.random() * 0.5,
        life: 0,
        maxLife: 16 + Math.floor(Math.random() * 8),
        tone: isDouble ? 'pale' : 'white',
      });
    }
  }, [reducedMotion]);

  // Body scroll lock + app:preloader-start lifecycle + real upfront resource preloading
  useEffect(() => {
    if (phase === 'done') return;

    const prevOverflow = document.body.style.overflow;
    if (phase === 'loading') {
      document.body.style.overflow = 'hidden';
      window.dispatchEvent(new Event('app:preloader-start'));
    }

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [phase]);

  // Start real asset preloading + reveal Skip after 1.8s + safety timeout
  useEffect(() => {
    if (phase !== 'loading') return;

    let cancelled = false;
    startTimeRef.current = performance.now();

    const skipTimer = window.setTimeout(() => {
      if (!cancelled) setCanSkip(true);
    }, SKIP_REVEAL_MS);

    const hardSafetyTimer = window.setTimeout(() => {
      if (!cancelled) {
        resourcesSettledRef.current = true;
        realPercentRef.current = 100;
        triggerExit();
      }
    }, HARD_TIMEOUT_MS + 250);

    preloadSiteResources({
      maxTimeoutMs: HARD_TIMEOUT_MS,
      onProgress: (info) => {
        if (cancelled) return;
        realPercentRef.current = Math.max(realPercentRef.current, info.percent);
        if (info.percent >= 100 || info.stage === 'ready') {
          resourcesSettledRef.current = true;
        }
      },
    }).finally(() => {
      if (cancelled) return;
      realPercentRef.current = 100;
      resourcesSettledRef.current = true;
    });

    return () => {
      cancelled = true;
      window.clearTimeout(skipTimer);
      window.clearTimeout(hardSafetyTimer);
    };
  }, [phase, triggerExit]);

  // Complete unmount after cloud-curtain exit transition finishes
  useEffect(() => {
    if (phase !== 'exiting') return;
    const dur = reducedMotion ? REDUCED_EXIT_MS : EXIT_DURATION_MS;
    const timer = window.setTimeout(() => {
      window.dispatchEvent(new Event('app:page-mounted'));
      setPhase('done');
    }, dur + 30);
    return () => window.clearTimeout(timer);
  }, [phase, reducedMotion]);

  // Keyboard controls: Space / ArrowUp / W to hop, Escape to skip when available
  useEffect(() => {
    if (phase !== 'loading') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        triggerKnightHop();
      } else if (e.key === 'Escape' && canSkip) {
        e.preventDefault();
        triggerExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, canSkip, triggerKnightHop, triggerExit]);

  // Cleanup star bump timer on unmount
  useEffect(() => {
    return () => {
      if (starBumpTimerRef.current) window.clearTimeout(starBumpTimerRef.current);
    };
  }, []);

  // Main interactive Pixel Kingdom Canvas 2D loop + smooth progress pacing
  useEffect(() => {
    if (phase === 'done') return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    canvas.width = SCENE_W;
    canvas.height = SCENE_H;
    ctx.imageSmoothingEnabled = false;

    const pal = readSkyPalette();
    let rafId = 0;
    let lastUiPercent = -1;
    let readyAtMs: number | null = null;
    let lastFrameTime = performance.now();

    const paintFrame = () => {
      const s = dioramaRef.current;
      const t = s.tick;

      // 1. 4-Color Bayer-dithered Azure sky backdrop
      ctx.fillStyle = pal.deep;
      ctx.fillRect(0, 0, SCENE_W, 10);
      drawBayerBand(ctx, 10, 7, pal.deep, pal.mid, 0.5);
      ctx.fillStyle = pal.mid;
      ctx.fillRect(0, 17, SCENE_W, 13);
      drawBayerBand(ctx, 30, 8, pal.mid, pal.pale, 0.5);
      ctx.fillStyle = pal.pale;
      ctx.fillRect(0, 38, SCENE_W, 18);
      drawBayerBand(ctx, 56, 10, pal.pale, pal.bgPage, 0.5);
      ctx.fillStyle = pal.bgPage;
      ctx.fillRect(0, 66, SCENE_W, SCENE_H - 66);

      // 2. Drifting background pixel clouds
      for (const cloud of s.clouds) {
        const cx = Math.round(cloud.x);
        const cy = Math.round(cloud.y);
        ctx.fillStyle = pal.pale;
        ctx.fillRect(cx + 1, cy + 3, cloud.w - 2, 2);
        ctx.fillStyle = pal.bgPage;
        ctx.fillRect(cx, cy + 1, cloud.w, 2);
        ctx.fillRect(cx + 3, cy - 1, Math.max(4, cloud.w - 6), 2);
      }

      // 3. Minimalist gliding 5x4 pixel V-birds matching Hero & SkyKingdom
      const bird1X = ((t * 0.24 + 28) % (SCENE_W + 24)) - 12;
      const bird2X = ((t * 0.18 + 94) % (SCENE_W + 24)) - 12;
      drawPixelBird(
        ctx,
        bird1X,
        13 + Math.sin(t * 0.06) * 1.4,
        Math.floor(t / 14) % 2 === 0,
        pal.bgPage,
      );
      drawPixelBird(
        ctx,
        bird2X,
        22 + Math.cos(t * 0.05) * 1.2,
        Math.floor((t + 7) / 16) % 2 === 0,
        pal.deep,
      );

      // 4. Approaching Floating Royal Sky Citadel on the horizon
      const citadelX = 146 - (s.progress / 100) * 30;
      drawFloatingCitadel(ctx, citadelX, 55, t, pal);

      // 5. Scrolling foreground pixel cloud runway
      const scroll = Math.floor(s.runwayScroll);
      const puffSpan = 26;
      const offset = scroll % puffSpan;
      // Soft pale cloud shadow mounds behind runway
      ctx.fillStyle = pal.pale;
      for (let rx = -puffSpan; rx < SCENE_W + puffSpan; rx += puffSpan) {
        const x = rx - offset;
        ctx.fillRect(x + 2, GROUND_Y - 3, 18, 4);
        ctx.fillRect(x + 6, GROUND_Y - 5, 10, 2);
      }
      // Crisp bright white cloud runway tops
      ctx.fillStyle = pal.bgPage;
      for (let rx = -puffSpan; rx < SCENE_W + puffSpan; rx += puffSpan) {
        const x = rx - ((scroll + 11) % puffSpan);
        ctx.fillRect(x, GROUND_Y - 1, 22, 6);
        ctx.fillRect(x + 4, GROUND_Y - 3, 14, 3);
      }
      ctx.fillRect(0, GROUND_Y + 3, SCENE_W, SCENE_H - GROUND_Y - 3);
      // Subtle pale cloud under-texture speckles scrolling along bottom
      ctx.fillStyle = pal.pale;
      for (let rx = -20; rx < SCENE_W + 20; rx += 20) {
        const x = rx - (Math.floor(s.runwayScroll * 1.2) % 20);
        ctx.fillRect(x + 3, GROUND_Y + 8, 6, 1);
        ctx.fillRect(x + 11, GROUND_Y + 13, 8, 1);
      }

      // 6. Floating collectible pixel stars
      for (const star of s.stars) {
        if (star.collected) continue;
        drawPixelStar(ctx, star.x, star.y, t, star.phase, pal);
      }

      // 7. Little 4-color Pixel Knight
      const knightX = 32 + (s.progress / 100) * 18;
      const isAirborne = s.knightY < GROUND_Y - 0.4;
      drawPixelKnight(ctx, knightX, s.knightY, isAirborne, s.knightVy, t, pal);

      // 8. Sparkles & cloud puffs
      for (const sp of s.sparks) {
        ctx.fillStyle =
          sp.tone === 'white'
            ? pal.bgPage
            : sp.tone === 'deep'
              ? pal.deep
              : sp.tone === 'mid'
                ? pal.mid
                : pal.pale;
        const size = sp.life < sp.maxLife * 0.45 ? 2 : 1;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), size, size);
      }

      // 9. Floating "+1" star collection pops
      for (const pop of s.pops) {
        drawPlusOnePop(ctx, pop.x, pop.y, pal);
      }
    };

    const stepLoop = (now: number) => {
      const dt = Math.min(2.2, Math.max(0.5, (now - lastFrameTime) / 16.667));
      lastFrameTime = now;

      const s = dioramaRef.current;
      const elapsed = now - startTimeRef.current;
      const minMs = reducedMotion ? REDUCED_MIN_DISPLAY_MS : MIN_DISPLAY_MS;

      // Smoothly pace displayed progress against both real loaded assets & minimum showcase time
      const timeProgress = Math.min(100, (elapsed / minMs) * 100);
      const targetProgress = resourcesSettledRef.current
        ? Math.min(100, timeProgress)
        : Math.min(96, Math.max(realPercentRef.current, Math.min(82, timeProgress * 0.85)));

      s.progress += (targetProgress - s.progress) * Math.min(1, 0.14 * dt);
      if (targetProgress >= 99.6 && s.progress > 98.8) {
        s.progress = 100;
      }

      const roundedPct = Math.min(100, Math.round(s.progress));
      if (roundedPct !== lastUiPercent) {
        lastUiPercent = roundedPct;
        setDisplayPercent(roundedPct);
      }

      // Check completion + joyful celebratory beat before lifting the curtain
      if (
        phase === 'loading' &&
        !exitingRef.current &&
        resourcesSettledRef.current &&
        elapsed >= minMs &&
        s.progress >= 99.5
      ) {
        if (readyAtMs === null) {
          readyAtMs = now;
          if (!reducedMotion && !s.celebrated && s.knightY >= GROUND_Y - 0.5) {
            s.celebrated = true;
            s.knightVy = -3.2;
            const kx = 32 + (s.progress / 100) * 18;
            const tones: PixelSpark['tone'][] = ['white', 'deep', 'mid', 'pale'];
            for (let i = 0; i < 10; i++) {
              const angle = (i / 10) * Math.PI * 2;
              s.sparks.push({
                x: kx,
                y: s.knightY - 6,
                vx: Math.cos(angle) * (0.9 + Math.random() * 0.8),
                vy: Math.sin(angle) * (0.9 + Math.random() * 0.8) - 0.4,
                life: 0,
                maxLife: 24,
                tone: tones[i % tones.length],
              });
            }
          }
        } else if (now - readyAtMs >= (reducedMotion ? 80 : 180)) {
          triggerExit();
        }
      }

      if (!reducedMotion) {
        s.tick += dt;
        s.runwayScroll += 1.08 * dt;

        // Drift clouds
        for (const cloud of s.clouds) {
          cloud.x -= cloud.speed * dt;
          if (cloud.x + cloud.w < -4) {
            cloud.x = SCENE_W + 6 + Math.random() * 16;
          }
        }

        // Knight jump physics
        if (s.knightY < GROUND_Y || s.knightVy < 0) {
          s.knightY += s.knightVy * dt;
          s.knightVy += 0.27 * dt;
          if (s.knightY >= GROUND_Y) {
            s.knightY = GROUND_Y;
            s.knightVy = 0;
            s.jumpsLeft = 2;
            const kx = 32 + (s.progress / 100) * 18;
            for (let i = 0; i < 3; i++) {
              s.sparks.push({
                x: kx + (i - 1) * 3,
                y: GROUND_Y - 1,
                vx: (i - 1) * 0.45 - 0.25,
                vy: -0.35 - Math.random() * 0.3,
                life: 0,
                maxLife: 12,
                tone: 'pale',
              });
            }
          }
        }

        // Move stars & check joyful collection collision
        const knightX = 32 + (s.progress / 100) * 18;
        const knightMidY = s.knightY - 6;
        let newlyCollected = 0;

        for (const star of s.stars) {
          star.x -= 1.15 * dt;
          if (star.x < -10) {
            star.x = SCENE_W + 16 + Math.random() * 32;
            star.y = 40 + Math.random() * 11;
            star.collected = false;
          }
          if (
            !star.collected &&
            Math.abs(star.x - knightX) < 10.5 &&
            Math.abs(star.y - knightMidY) < 10.5
          ) {
            star.collected = true;
            newlyCollected += 1;
            const tones: PixelSpark['tone'][] = ['white', 'deep', 'mid', 'pale'];
            for (let i = 0; i < 8; i++) {
              const angle = (i / 8) * Math.PI * 2;
              const spd = 0.85 + Math.random() * 0.8;
              s.sparks.push({
                x: star.x,
                y: star.y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd - 0.25,
                life: 0,
                maxLife: 20 + Math.floor(Math.random() * 8),
                tone: tones[i % tones.length],
              });
            }
            s.pops.push({ x: star.x, y: star.y - 4, life: 0 });
          }
        }

        if (newlyCollected > 0) {
          setStarsCollected((prev) => prev + newlyCollected);
          setStarBump(true);
          if (starBumpTimerRef.current) window.clearTimeout(starBumpTimerRef.current);
          starBumpTimerRef.current = window.setTimeout(() => setStarBump(false), 220);
        }

        // Advance sparks
        for (let i = s.sparks.length - 1; i >= 0; i--) {
          const sp = s.sparks[i];
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vy += 0.03 * dt;
          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            s.sparks.splice(i, 1);
          }
        }

        // Advance "+1" pops
        for (let i = s.pops.length - 1; i >= 0; i--) {
          const pop = s.pops[i];
          pop.y -= 0.35 * dt;
          pop.life += dt;
          if (pop.life >= 28) {
            s.pops.splice(i, 1);
          }
        }
      }

      paintFrame();
      rafId = requestAnimationFrame(stepLoop);
    };

    paintFrame();
    rafId = requestAnimationFrame(stepLoop);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [phase, reducedMotion, triggerExit]);

  if (phase === 'done') return null;

  const isExiting = phase === 'exiting';
  const statusCopy = getStatusCopy(displayPercent);
  // Crisp stepped pixel bar fill in 5% increments (20 pixel blocks)
  const steppedBlocks = Math.min(20, Math.max(1, Math.round(displayPercent / 5)));

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={pick({
        en: 'Loading Satria portfolio resources',
        id: 'Memuat resource portofolio Satria',
      })}
      onPointerDown={(e) => {
        if (isExiting) return;
        const target = e.target as HTMLElement | null;
        if (target?.closest('[data-preloader-skip="true"]')) return;
        triggerKnightHop();
      }}
      style={{
        transform: isExiting && !reducedMotion ? 'translate3d(0, -114%, 0)' : 'translate3d(0, 0, 0)',
        opacity: isExiting && reducedMotion ? 0 : 1,
        transition: reducedMotion
          ? `opacity ${REDUCED_EXIT_MS}ms ease-out`
          : `transform ${EXIT_DURATION_MS}ms cubic-bezier(0.65, 0, 0.35, 1)`,
        willChange: 'transform, opacity',
      }}
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#ffffff] select-none touch-manipulation ${
        isExiting ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'
      }`}
    >
      {/* Top airy Azure pixel-sky ceiling tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-32 sm:h-40 opacity-90"
        style={{
          background:
            'linear-gradient(180deg, #bce6ff 0%, rgba(188, 230, 255, 0.42) 48%, rgba(255, 255, 255, 0) 100%)',
        }}
      />

      {/* Centered Interactive Pixel Kingdom Card */}
      <div className="relative z-10 w-full max-w-[448px] px-5 sm:px-6 flex flex-col items-center">
        {/* Brand Emblem + Editorial Serif Greeting */}
        <div className="flex items-center gap-2.5 text-[#0b0d10]">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#e8f6ff] border border-[#bce6ff] text-[#0099ff]">
            <SatriaKnightMark size={20} lookForward={displayPercent >= 96} />
          </span>
          <span className="font-display italic font-medium text-[26px] sm:text-[30px] leading-none tracking-[-0.02em] text-[#0b0d10]">
            {pick({ en: 'Entering the Sky', id: 'Memasuki Langit' })}
          </span>
        </div>

        {/* Interactive 4-Color Azure Pixel Cloud-Hop Diorama */}
        <div className="relative mt-4 sm:mt-5 w-full overflow-hidden rounded-2xl border border-[#bce6ff] bg-[#57c1ff] shadow-[0_20px_50px_-14px_rgba(0,119,212,0.22),0_4px_14px_rgba(11,13,16,0.05)]">
          <canvas
            ref={canvasRef}
            className="block w-full aspect-[16/9]"
            style={{ imageRendering: 'pixelated' }}
          />

          {/* Top-right live collectible star counter */}
          {!reducedMotion && (
            <div
              aria-label={pick({
                en: `${starsCollected} pixel stars collected`,
                id: `${starsCollected} bintang piksel terkumpul`,
              })}
              style={{
                transform: starBump ? 'scale(1.14)' : 'scale(1)',
                transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-white/92 backdrop-blur-xs border border-[#bce6ff] px-2.5 py-0.5 text-[11px] font-semibold text-[#0077d4] shadow-[0_2px_8px_rgba(0,119,212,0.12)] tabular-nums"
            >
              <span aria-hidden="true" className="text-[#0099ff]">
                ★
              </span>
              <span>+{starsCollected}</span>
            </div>
          )}
        </div>

        {/* Stepped Pixel Progress Bar + Status Copy + Percentage */}
        <div className="mt-4 sm:mt-5 w-full">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-xs sm:text-[13px] font-medium text-[#4b5563] truncate">
              {pick(statusCopy)}
            </p>
            <span className="text-xs sm:text-[13px] font-semibold text-[#0b0d10] tabular-nums shrink-0">
              {displayPercent}%
            </span>
          </div>

          {/* Crisp 20-segment stepped pixel progress bar */}
          <div
            aria-hidden="true"
            className="mt-2 grid grid-cols-[repeat(20,minmax(0,1fr))] gap-[2px] rounded-md border border-[#bce6ff] bg-[#eef8ff] p-[3px]"
          >
            {Array.from({ length: 20 }, (_, i) => {
              const filled = i < steppedBlocks;
              const isTip = filled && i === steppedBlocks - 1 && displayPercent < 100;
              return (
                <span
                  key={i}
                  className="h-2 rounded-[1px]"
                  style={{
                    backgroundColor: !filled
                      ? 'rgba(188, 230, 255, 0.36)'
                      : isTip
                        ? '#57c1ff'
                        : '#0099ff',
                  }}
                />
              );
            })}
          </div>

          {/* Interactive hint + subtle Skip control after 1.8s */}
          <div className="mt-3.5 flex items-center justify-between gap-3 min-h-[28px]">
            {!reducedMotion ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-[#64748b]">
                <span
                  aria-hidden="true"
                  className="inline-block h-1.5 w-1.5 rounded-[1px] bg-[#0099ff]"
                />
                <span>{pick({ en: 'Tap or press', id: 'Ketuk atau tekan' })}</span>
                <kbd className="hidden sm:inline-flex items-center rounded border border-[#bce6ff] bg-[#f4faff] px-1.5 py-0.5 text-[10px] font-semibold text-[#0077d4] leading-none">
                  Space
                </kbd>
                <span className="sm:hidden font-semibold text-[#0077d4]">
                  {pick({ en: 'Space', id: 'Spasi' })}
                </span>
                <span>{pick({ en: 'to hop', id: 'untuk lompat' })}</span>
              </span>
            ) : (
              <span className="text-xs text-[#64748b]">
                {pick({ en: 'Preparing assets...', id: 'Menyiapkan aset...' })}
              </span>
            )}

            <button
              type="button"
              data-preloader-skip="true"
              onClick={(e) => {
                e.stopPropagation();
                triggerExit();
              }}
              style={{
                opacity: canSkip ? 1 : 0,
                pointerEvents: canSkip ? 'auto' : 'none',
                transition: 'opacity 240ms ease',
              }}
              tabIndex={canSkip ? 0 : -1}
              className="shrink-0 rounded-full border border-[#bce6ff] bg-white px-3 py-1 text-[11px] font-semibold text-[#0077d4] hover:bg-[#eef8ff] hover:border-[#57c1ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0077e6]"
            >
              {pick({ en: 'Skip', id: 'Lewati' })}
            </button>
          </div>
        </div>
      </div>

      {/* Parting Stair-Stepped Pixel Cloud Fringe hanging below the curtain during upward lift */}
      {!reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-full h-14 sm:h-20 overflow-hidden"
        >
          <svg
            viewBox="0 0 160 20"
            preserveAspectRatio="none"
            shapeRendering="crispEdges"
            className="block h-full w-full"
          >
            {/* Pale Azure outer cloud rim */}
            <rect x="0" y="0" width="160" height="8" fill="#bce6ff" />
            <rect x="6" y="8" width="22" height="5" fill="#bce6ff" />
            <rect x="34" y="8" width="30" height="7" fill="#bce6ff" />
            <rect x="70" y="8" width="24" height="5" fill="#bce6ff" />
            <rect x="100" y="8" width="28" height="7" fill="#bce6ff" />
            <rect x="134" y="8" width="22" height="5" fill="#bce6ff" />
            {/* Crisp sky-mid accent pixels below fringe */}
            <rect x="12" y="13" width="10" height="2" fill="#57c1ff" />
            <rect x="42" y="15" width="14" height="2" fill="#57c1ff" />
            <rect x="108" y="15" width="12" height="2" fill="#57c1ff" />
            {/* Solid white top cloud bank bridging seamlessly into curtain */}
            <rect x="0" y="0" width="160" height="5" fill="#ffffff" />
            <rect x="8" y="5" width="18" height="5" fill="#ffffff" />
            <rect x="36" y="5" width="26" height="7" fill="#ffffff" />
            <rect x="72" y="5" width="20" height="5" fill="#ffffff" />
            <rect x="102" y="5" width="24" height="7" fill="#ffffff" />
            <rect x="136" y="5" width="18" height="5" fill="#ffffff" />
          </svg>
        </div>
      )}
    </div>
  );
}
