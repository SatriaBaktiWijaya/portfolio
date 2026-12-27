import { useEffect, useRef } from 'react';
import { SNOW_BURST_EVENT, type SnowBurstDetail } from '@/data/pixelWorld';
import { DITHER, readSkyPalette } from './pixelSkyEngine';

interface Snowflake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  swayFreq: number;
  swayAmp: number;
  phase: number;
  maxVy: number;
  size: 3 | 6;
  crystal: boolean;
  tone: 'white' | 'pale' | 'mid';
  alpha: number;
}

const MAX_FLAKES = 140;
const GRAVITY = 28; // Gentle buoyant snowfall acceleration (px/s^2)
const WIND_BIAS = 6; // Subtle breeze matching swaying pine trees

/**
 * Single lightweight physics <canvas> spanning across Beyond Work -> ForestHorizonTransition.
 * Snow gently sheds off the frosted bottoms of orbiting photo cards, and clicking any photo
 * triggers a fluttering left-right physics snow burst that drifts down into the swaying pines.
 */
export function BeyondSnowLayer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = canvas?.parentElement;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mq.matches;
    let inView = false;
    let rafId = 0;
    let lastTs = 0;
    let ambientTimer = 0;
    let w = 0;
    let h = 0;

    const flakes: Snowflake[] = [];
    const pal = readSkyPalette();

    const resize = () => {
      const nextW = Math.max(1, container.clientWidth);
      const nextH = Math.max(1, container.clientHeight);
      if (nextW !== w || nextH !== h) {
        w = nextW;
        h = nextH;
        canvas.width = w;
        canvas.height = h;
        ctx.imageSmoothingEnabled = false;
      }
    };

    const spawnFlake = (
      x: number,
      y: number,
      isBurst: boolean,
    ) => {
      if (flakes.length >= MAX_FLAKES) {
        flakes.shift();
      }
      const size: 3 | 6 = isBurst
        ? Math.random() < 0.34 ? 6 : 3
        : Math.random() < 0.2 ? 6 : 3;
      const rTone = Math.random();
      const tone: 'white' | 'pale' | 'mid' =
        rTone < 0.38 ? 'white' : rTone < 0.78 ? 'pale' : 'mid';

      flakes.push({
        x,
        y,
        vx: isBurst ? (Math.random() - 0.5) * 95 : (Math.random() - 0.5) * 18,
        vy: isBurst ? -18 + Math.random() * 44 : 10 + Math.random() * 14,
        age: 0,
        swayFreq: 2.2 + Math.random() * 2.2, // Flutter kanan-kiri speed
        swayAmp: 16 + Math.random() * 26, // Flutter kanan-kiri width
        phase: Math.random() * Math.PI * 2,
        maxVy: 34 + Math.random() * 34, // Air terminal velocity
        size,
        crystal: size === 6 && Math.random() < 0.45,
        tone,
        alpha: 0.75 + Math.random() * 0.25,
      });
    };

    const startLoop = () => {
      if (!rafId && inView && !reduced) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    const onBurst = (ev: Event) => {
      if (reduced || !inView) return;
      const detail = (ev as CustomEvent<SnowBurstDetail>).detail;
      if (!detail) return;
      const rect = container.getBoundingClientRect();
      const rawScaleX = container.clientWidth > 0 ? rect.width / container.clientWidth : 1;
      const rawScaleY = container.clientHeight > 0 ? rect.height / container.clientHeight : 1;
      const scaleX = rawScaleX > 0.01 ? rawScaleX : 1;
      const scaleY = rawScaleY > 0.01 ? rawScaleY : 1;
      const baseX = (detail.clientX - rect.left) / scaleX;
      const baseY = (detail.clientY - rect.top) / scaleY;
      const spread = Math.max(40, (detail.width / scaleX) * 0.86);

      for (let i = 0; i < detail.count; i++) {
        const x = baseX + (Math.random() - 0.5) * spread;
        const y = baseY - 2 + Math.random() * 8;
        spawnFlake(x, y, true);
      }
      startLoop();
    };

    const tick = (ts: number) => {
      rafId = 0;
      if (!inView || reduced) return;

      // Throttle canvas snowfall to smooth ~30 FPS (halves clear/draw cost with zero visual drop)
      if (lastTs && ts - lastTs < 32) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.032;
      lastTs = ts;

      // Gentle ambient snow shedding across the Beyond Work orbit band (zero DOM queries / zero layout thrash!)
      ambientTimer += dt;
      if (ambientTimer >= 0.45 && flakes.length < 44) {
        ambientTimer = 0;
        const sx = w * (0.14 + Math.random() * 0.72);
        const sy = Math.min(h * 0.56, 120 + Math.random() * Math.max(120, h * 0.34));
        spawnFlake(sx, sy, false);
      }

      ctx.clearRect(0, 0, w, h);

      const floorY = h - 36;
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        f.age += dt;

        // Air drag on burst impulse + terminal velocity gravity + left-right flutter sway
        const drag = Math.pow(0.18, dt);
        f.vx *= drag;
        f.vy = Math.min(f.maxVy, f.vy + GRAVITY * dt);

        const flutterVx = Math.sin(f.age * f.swayFreq + f.phase) * f.swayAmp;
        f.x += (f.vx + flutterVx + WIND_BIAS) * dt;
        f.y += f.vy * dt;

        // Fade out gently near bottom of pine forest mist
        let alpha = f.alpha;
        if (f.y > floorY - 72) {
          alpha *= Math.max(0, (floorY - f.y) / 72);
        }

        if (f.y > floorY || f.x < -24 || f.x > w + 24 || alpha <= 0.02) {
          flakes.splice(i, 1);
          continue;
        }

        const px = Math.round(f.x / DITHER) * DITHER;
        const py = Math.round(f.y / DITHER) * DITHER;

        ctx.globalAlpha = alpha;
        // White flakes on white sky need a subtle pale/mid edge to stay visible
        if (f.tone === 'white') {
          if (f.crystal) {
            ctx.fillStyle = pal.mid;
            ctx.fillRect(px + DITHER, py, DITHER, DITHER);
            ctx.fillRect(px, py + DITHER, DITHER, DITHER);
            ctx.fillRect(px + DITHER * 2, py + DITHER, DITHER, DITHER);
            ctx.fillRect(px + DITHER, py + DITHER * 2, DITHER, DITHER);
            ctx.fillStyle = pal.bgPage;
            ctx.fillRect(px + DITHER, py + DITHER, DITHER, DITHER);
          } else {
            ctx.fillStyle = pal.pale;
            ctx.fillRect(px - 1, py - 1, f.size + 2, f.size + 2);
            ctx.fillStyle = pal.bgPage;
            ctx.fillRect(px, py, f.size, f.size);
          }
        } else {
          ctx.fillStyle = f.tone === 'pale' ? pal.pale : pal.mid;
          if (f.crystal) {
            ctx.fillRect(px + DITHER, py, DITHER, DITHER);
            ctx.fillRect(px, py + DITHER, DITHER, DITHER);
            ctx.fillRect(px + DITHER * 2, py + DITHER, DITHER, DITHER);
            ctx.fillRect(px + DITHER, py + DITHER * 2, DITHER, DITHER);
            ctx.fillStyle = pal.bgPage;
            ctx.fillRect(px + DITHER, py + DITHER, DITHER, DITHER);
          } else {
            ctx.fillRect(px, py, f.size, f.size);
          }
        }
      }
      ctx.globalAlpha = 1;

      if (inView && !reduced) {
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
        flakes.length = 0;
        ctx.clearRect(0, 0, w, h);
      } else {
        startLoop();
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
        if (inView) {
          startLoop();
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: '140px 0px' },
    );
    io.observe(container);

    window.addEventListener(SNOW_BURST_EVENT, onBurst);
    window.addEventListener('app:page-mounted', resize);
    window.addEventListener('app:preloader-done', resize);
    mq.addEventListener('change', onReducedChange);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener(SNOW_BURST_EVENT, onBurst);
      window.removeEventListener('app:page-mounted', resize);
      window.removeEventListener('app:preloader-done', resize);
      mq.removeEventListener('change', onReducedChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 block h-full w-full select-none"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}
