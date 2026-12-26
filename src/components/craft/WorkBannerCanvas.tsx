import { useEffect, useRef, useState } from 'react';
import type { ProjectPreviewKind } from '@/data/projects';
import { useInkRevision } from './pixelSkyEngine';
import { SCENE_H, setActiveAzureProfile, type WorkScenePainter } from './workScenes/pixelSceneKit';
import { paintKopiLokaScene } from './workScenes/KopiLokaScene';
import { paintRiceGuardScene } from './workScenes/RiceGuardScene';
import { paintRotasiScene } from './workScenes/RotasiScene';
import { paintEtalaseScene } from './workScenes/EtalaseScene';
import { paintNgelaprakScene } from './workScenes/NgelaprakScene';
import { paintSpeakMateScene } from './workScenes/SpeakMateScene';

const SCENE_PAINTERS: Record<ProjectPreviewKind, WorkScenePainter> = {
  'riceguard': paintRiceGuardScene,
  'speakmate': paintSpeakMateScene,
  'field-shift': paintRotasiScene,
  'ngelaprak': paintNgelaprakScene,
  'etalase-pertanian': paintEtalaseScene,
  'kopi-loka': paintKopiLokaScene,
};

const TARGET_FPS = 10;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

interface WorkBannerCanvasProps {
  previewKind: ProjectPreviewKind;
  className?: string;
}

export function WorkBannerCanvas({ previewKind, className = '' }: WorkBannerCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inkRevision = useInkRevision();

  const [containerWidth, setContainerWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280,
  );

  // Measure container width via ResizeObserver for exact integer pixel scaling
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const next = Math.round(el.clientWidth);
      if (next > 0) {
        setContainerWidth((prev) => (prev === next ? prev : next));
      }
    };

    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);

    return () => {
      ro.disconnect();
    };
  }, []);

  const scale = containerWidth < 640 ? 2 : 3;
  const logicalW = Math.max(120, Math.ceil(containerWidth / scale));
  const displayW = logicalW * scale;
  const displayH = SCENE_H * scale;
  const offsetLeft = Math.floor((containerWidth - displayW) / 2);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    canvas.width = logicalW;
    canvas.height = SCENE_H;
    ctx.imageSmoothingEnabled = false;

    const painter = SCENE_PAINTERS[previewKind];
    const cx = Math.floor(logicalW / 2);

    const draw = (frame: number, time: number, reducedMotion: boolean) => {
      setActiveAzureProfile(previewKind);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, logicalW, SCENE_H);
      painter({
        ctx,
        w: logicalW,
        h: SCENE_H,
        cx,
        frame,
        time,
        reducedMotion,
      });
    };

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mediaQuery.matches;
    let rafId = 0;
    let isVisible = true;
    let frame = 0;
    let lastDrawTime = performance.now();

    // Immediate crisp first frame with zero blank flash
    draw(0, 0, reducedMotion);

    const scheduleNext = () => {
      if (rafId || reducedMotion || !isVisible || document.hidden) return;
      rafId = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (reducedMotion || !isVisible || document.hidden) return;

      if (now - lastDrawTime >= FRAME_INTERVAL_MS) {
        lastDrawTime = now - ((now - lastDrawTime) % FRAME_INTERVAL_MS);
        frame += 1;
        draw(frame, frame / TARGET_FPS, false);
      }

      scheduleNext();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry?.isIntersecting ?? true;
        if (isVisible && !document.hidden && !reducedMotion) {
          lastDrawTime = performance.now();
          scheduleNext();
        } else {
          stopLoop();
        }
      },
      { threshold: 0 },
    );
    io.observe(container);

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else if (isVisible && !reducedMotion) {
        lastDrawTime = performance.now();
        scheduleNext();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        stopLoop();
        frame = 0;
        draw(0, 0, true);
      } else if (isVisible && !document.hidden) {
        lastDrawTime = performance.now();
        scheduleNext();
      }
    };
    mediaQuery.addEventListener('change', onMotionChange);

    if (!reducedMotion) {
      scheduleNext();
    }

    return () => {
      stopLoop();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      mediaQuery.removeEventListener('change', onMotionChange);
    };
  }, [previewKind, logicalW, inkRevision]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`relative w-full overflow-hidden pointer-events-none select-none bg-white ${className}`}
      style={{ height: `${displayH}px` }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="block pointer-events-none"
        style={{
          position: 'absolute',
          top: 0,
          left: `${offsetLeft}px`,
          width: `${displayW}px`,
          height: `${displayH}px`,
          imageRendering: 'pixelated',
        }}
      />
    </div>
  );
}
