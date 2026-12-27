import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { readSkyPalette } from '@/components/craft/pixelSkyEngine';

interface PageTransitionContextValue {
  transitioning: boolean;
  setTransitioning: (active: boolean) => void;
  saveScrollForPath: (path: string, y: number) => void;
  getSavedScrollForPath: (path: string) => number | undefined;
}

const PageTransitionContext = createContext<PageTransitionContextValue>({
  transitioning: false,
  setTransitioning: () => {},
  saveScrollForPath: () => {},
  getSavedScrollForPath: () => undefined,
});

export function usePageTransitionState() {
  return useContext(PageTransitionContext);
}

const backdropPatternCache = new WeakMap<
  CanvasRenderingContext2D,
  Map<string, CanvasPattern | null>
>();

const SKY_THRESHOLDS = [0.22, 0.34, 0.45, 0.55, 0.65, 0.76];
const DRIFT_OVERSCAN_PX = 176;
const DRIFT_TRAVEL_PX = 132;
const DRIFT_DURATION_MS = 2400;

function hash2d(x: number, y: number, seed: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const n00 = hash2d(xi, yi, seed);
  const n10 = hash2d(xi + 1, yi, seed);
  const n01 = hash2d(xi, yi + 1, seed);
  const n11 = hash2d(xi + 1, yi + 1, seed);
  const top = n00 + (n10 - n00) * u;
  const bottom = n01 + (n11 - n01) * u;
  return top + (bottom - top) * v;
}

function fbm(x: number, y: number, seed: number): number {
  return (
    0.6 * valueNoise(x, y, seed) +
    0.3 * valueNoise(x * 2, y * 2, seed + 1) +
    0.1 * valueNoise(x * 4, y * 4, seed + 2)
  );
}

function getCheckerPattern(
  ctx: CanvasRenderingContext2D,
  colorA: string,
  colorB: string,
  size: number,
): CanvasPattern | string {
  let map = backdropPatternCache.get(ctx);
  if (!map) {
    map = new Map();
    backdropPatternCache.set(ctx, map);
  }
  const key = `${colorA}|${colorB}|${size}`;
  const existing = map.get(key);
  if (existing) return existing;

  const tile = document.createElement('canvas');
  tile.width = size * 2;
  tile.height = size * 2;
  const tctx = tile.getContext('2d');
  if (!tctx) return colorA;

  tctx.fillStyle = colorA;
  tctx.fillRect(0, 0, size * 2, size * 2);
  tctx.fillStyle = colorB;
  tctx.fillRect(0, 0, size, size);
  tctx.fillRect(size, size, size, size);

  const pat = ctx.createPattern(tile, 'repeat');
  if (map.size >= 32) map.clear();
  map.set(key, pat);
  return pat ?? colorA;
}

/**
 * Animated 4-color Azure pixel-dithered sky frame rendered strictly behind the
 * simultaneous outgoing & incoming viewport cards during route transitions.
 * Paints ONCE synchronously on frame 0 with horizontal overscan and glides smoothly
 * on the GPU compositor thread via WAAPI (zero per-frame JS redraws or main-thread
 * stutter while the incoming route mounts). Zero CPU when idle.
 */
export function PixelTransitionBackdrop({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pal = readSkyPalette();
    const CELL = 22;
    const SEED = 12;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const pSize = Math.max(2, Math.round(CELL / 10));
    const toneStyles: Array<string | CanvasPattern> = [
      pal.deep,
      getCheckerPattern(ctx, pal.deep, pal.mid, pSize),
      pal.mid,
      getCheckerPattern(ctx, pal.mid, pal.pale, pSize),
      pal.pale,
      getCheckerPattern(ctx, pal.pale, pal.bgPage, pSize),
      pal.bgPage,
    ];

    const paintOnce = () => {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const canvasW = vw + (reducedMotion ? 0 : DRIFT_OVERSCAN_PX);
      canvas.width = canvasW;
      canvas.height = vh;
      canvas.style.width = `${canvasW}px`;
      canvas.style.height = `${vh}px`;

      const freq = 2.4 / Math.max(vw, 320);
      const block = CELL * 3;
      const paths = toneStyles.map(() => new Path2D());

      for (let y = 0; y < vh; y += CELL) {
        const ch = Math.min(CELL, vh - y);
        const py = y + ch / 2;
        for (let x = 0; x < canvasW; x += CELL) {
          const cw = Math.min(CELL, canvasW - x);
          const sx = x + cw / 2;
          const coarse = valueNoise(sx * freq * 1.3, py * freq * 1.3, SEED + 7) > 0.6;
          const qx = coarse ? Math.floor(sx / block) * block + block / 2 : sx;
          const qy = coarse ? Math.floor(py / block) * block + block / 2 : py;
          const val = fbm(qx * freq, qy * freq * 2.2, SEED);

          let tone = 0;
          for (let t = 0; t < SKY_THRESHOLDS.length; t++) {
            if (val >= SKY_THRESHOLDS[t]) tone = t + 1;
          }
          paths[tone].rect(x, y, cw, ch);
        }
      }

      for (let t = 0; t < paths.length; t++) {
        ctx.fillStyle = toneStyles[t];
        ctx.fill(paths[t]);
      }
    };

    paintOnce();

    let driftAnim: Animation | null = null;
    if (!reducedMotion) {
      driftAnim = canvas.animate(
        [
          { transform: 'translate3d(0px, 0, 0)' },
          { transform: `translate3d(-${DRIFT_TRAVEL_PX}px, 0, 0)` },
        ],
        {
          duration: DRIFT_DURATION_MS,
          easing: 'linear',
          fill: 'forwards',
        },
      );
    }

    const onResize = () => {
      paintOnce();
    };
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      driftAnim?.cancel();
      window.removeEventListener('resize', onResize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[45] overflow-hidden bg-[var(--sky-deep)]"
    >
      <canvas
        ref={canvasRef}
        className="block max-w-none will-change-transform"
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
  );
}

export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const [transitioning, setTransitioningState] = useState(false);
  const savedScrollRef = useRef<Map<string, number>>(new Map());

  const setTransitioning = useCallback((active: boolean) => {
    setTransitioningState((prev) => (prev === active ? prev : active));
  }, []);

  const saveScrollForPath = useCallback((path: string, y: number) => {
    savedScrollRef.current.set(path, Math.max(0, Math.round(y)));
  }, []);

  const getSavedScrollForPath = useCallback((path: string) => {
    return savedScrollRef.current.get(path);
  }, []);

  return (
    <PageTransitionContext.Provider
      value={{
        transitioning,
        setTransitioning,
        saveScrollForPath,
        getSavedScrollForPath,
      }}
    >
      <PixelTransitionBackdrop active={transitioning} />
      {children}
    </PageTransitionContext.Provider>
  );
}
