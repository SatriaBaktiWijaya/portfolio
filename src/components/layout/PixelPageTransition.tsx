import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import { useReducedMotion } from 'motion/react';
import { BAYER_4X4, readSkyPalette } from '@/components/craft/pixelSkyEngine';

interface PageTransitionContextValue {
  hasNavigated: boolean;
  transitioning: boolean;
  finishTransition: () => void;
}

const PageTransitionContext = createContext<PageTransitionContextValue>({
  hasNavigated: false,
  transitioning: false,
  finishTransition: () => {},
});

export function usePageTransitionState() {
  return useContext(PageTransitionContext);
}

/**
 * Animated 4-color Azure pixel-dithered sky frame shown around the zoomed-out page window
 * during route transitions (inspired by andreas.vision's pixel-border page transition).
 * Zero CPU when idle: canvas animation runs strictly while `active` is true.
 */
function PixelTransitionBackdrop({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pal = readSkyPalette();
    const CELL = 18; // Exact Hero SkyCanvas macro pixel block size
    const DITHER = 6; // Crisp Bayer block
    let rafId = 0;
    let lastStep = 0;
    let tick = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    const paint = (frame: number) => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = pal.bgPage;
      ctx.fillRect(0, 0, w, h);

      const shiftX = frame * 16;
      const shiftY = frame * 7;

      // Perimeter-weighted Azure Bayer cloud field framing the centered white page card
      for (let y = 0; y < h; y += CELL) {
        const ny = (y + CELL * 0.5) / h;
        const edgeY = Math.min(ny, 1 - ny);

        for (let x = 0; x < w; x += CELL) {
          const nx = (x + CELL * 0.5) / w;
          const edgeX = Math.min(nx, 1 - nx);
          const edgeDist = Math.min(edgeX, edgeY);

          // Strong saturated Azure sky on outer border frame, airy organic pixel wisps drifting inward
          const wave =
            Math.sin((x + shiftX) * 0.0085 + Math.cos((y + shiftY) * 0.007)) * 0.5 +
            Math.cos((y - shiftY) * 0.011 + (x + shiftX) * 0.005) * 0.5;
          const borderBias = Math.max(0, 1 - edgeDist / 0.24);
          const v = borderBias * 0.88 + (wave * 0.5 + 0.5) * 0.42;

          const gx = Math.floor(x / CELL);
          const gy = Math.floor(y / CELL);
          const bayer = BAYER_4X4[(gy & 3) * 4 + (gx & 3)] / 16;

          if (v > 0.88 + bayer * 0.14) {
            ctx.fillStyle = pal.deep;
            ctx.fillRect(x, y, CELL, CELL);
          } else if (v > 0.62 + bayer * 0.18) {
            // Ordered Bayer checkerboard between deep & mid
            ctx.fillStyle = pal.mid;
            ctx.fillRect(x, y, CELL, CELL);
            ctx.fillStyle = pal.deep;
            for (let sy = 0; sy < CELL; sy += DITHER) {
              for (let sx = 0; sx < CELL; sx += DITHER) {
                if (((sx / DITHER + sy / DITHER) & 1) === 0) {
                  ctx.fillRect(x + sx, y + sy, DITHER, DITHER);
                }
              }
            }
          } else if (v > 0.4 + bayer * 0.18) {
            ctx.fillStyle = pal.mid;
            ctx.fillRect(x, y, CELL, CELL);
          } else if (v > 0.22 + bayer * 0.18) {
            ctx.fillStyle = pal.pale;
            ctx.fillRect(x, y, CELL, CELL);
          }
        }
      }
    };

    paint(0);
    if (reducedMotion) return;

    const loop = (now: number) => {
      rafId = window.requestAnimationFrame(loop);
      if (now - lastStep < 68) return; // crisp ~15 FPS moving pixel sky frame
      lastStep = now;
      tick += 1;
      paint(tick);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [active, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[1] transition-opacity duration-300 ease-out ${
        active ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {active && (
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          style={{ imageRendering: 'pixelated' }}
        />
      )}
    </div>
  );
}

export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const prevPathRef = useRef(pathname);
  const [hasNavigated, setHasNavigated] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const fallbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname;
      setHasNavigated(true);
      setTransitioning(true);

      // Safety fallback in case animation callback doesn't fire (e.g. rapid double click)
      if (fallbackTimerRef.current) window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = window.setTimeout(() => {
        setTransitioning(false);
      }, 950);
    }
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current) window.clearTimeout(fallbackTimerRef.current);
    };
  }, []);

  const finishTransition = useCallback(() => {
    if (fallbackTimerRef.current) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    setTransitioning(false);
  }, []);

  return (
    <PageTransitionContext.Provider value={{ hasNavigated, transitioning, finishTransition }}>
      <PixelTransitionBackdrop active={transitioning} />
      {children}
    </PageTransitionContext.Provider>
  );
}
