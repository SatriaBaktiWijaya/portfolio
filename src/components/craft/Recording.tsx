import { useEffect, useRef, useState } from 'react';

interface RecordingProps {
  src: string;
  poster?: string;
  playMode?: 'viewport' | 'hover' | 'always';
  playbackRate?: number;
  className?: string;
  aspectRatio?: string;
}

/**
 * Drop-in video showcase player modeled after high-craft portfolio cards:
 * - Lazy preload="none" until visible or hovered
 * - Pauses when scrolled out of view or browser tab is hidden
 * - Fades from 0 -> 1 over poster only when onPlaying fires (no black flash)
 */
export function Recording({
  src,
  poster,
  playMode = 'viewport',
  playbackRate = 0.72,
  className = '',
  aspectRatio = '16 / 10',
}: RecordingProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [shouldLoad, setShouldLoad] = useState(() => playMode === 'always');

  // Defer attaching video src until near viewport (or on hover/focus in hover mode)
  useEffect(() => {
    if (shouldLoad) return;
    const host = containerRef.current;
    if (!host) return;

    if (playMode === 'hover') {
      const target = host.closest('a, button') ?? host;
      const activate = () => setShouldLoad(true);
      target.addEventListener('pointerenter', activate, { once: true });
      target.addEventListener('focusin', activate, { once: true });
      return () => {
        target.removeEventListener('pointerenter', activate);
        target.removeEventListener('focusin', activate);
      };
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          io.disconnect();
        }
      },
      { rootMargin: '260px 0px' },
    );
    io.observe(host);
    return () => io.disconnect();
  }, [playMode, shouldLoad]);

  useEffect(() => {
    if (!shouldLoad) return;
    const video = videoRef.current;
    if (!video) return;

    const applyRate = () => {
      video.defaultPlaybackRate = playbackRate;
      video.playbackRate = playbackRate;
    };
    applyRate();

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const play = () => {
      applyRate();
      void video.play().catch(() => {});
    };
    const pause = () => video.pause();

    if (playMode === 'always' && !reducedMotion) {
      play();
      return () => pause();
    }

    if (reducedMotion) {
      pause();
      return;
    }

    if (playMode === 'hover') {
      const host = video.closest('a, button') ?? video.parentElement;
      let inView = true;

      const onEnter = (e: Event) => {
        if (e instanceof PointerEvent && e.pointerType !== 'mouse') return;
        if (inView && !document.hidden) play();
      };
      const onFocus = () => {
        if (inView && !document.hidden) play();
      };
      const onVis = () => {
        if (document.hidden) pause();
      };

      const io = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (!inView) pause();
      });
      io.observe(video);

      // If pointer is already hovering when src finishes mounting, start immediately
      if (host?.matches(':hover') && !document.hidden) {
        play();
      }

      host?.addEventListener('pointerenter', onEnter);
      host?.addEventListener('pointerleave', pause);
      host?.addEventListener('focusin', onFocus);
      host?.addEventListener('focusout', pause);
      document.addEventListener('visibilitychange', onVis);
      return () => {
        io.disconnect();
        host?.removeEventListener('pointerenter', onEnter);
        host?.removeEventListener('pointerleave', pause);
        host?.removeEventListener('focusin', onFocus);
        host?.removeEventListener('focusout', pause);
        document.removeEventListener('visibilitychange', onVis);
        pause();
      };
    }

    let timer = 0;
    let inView = false;

    const sync = () => {
      window.clearTimeout(timer);
      if (inView && !document.hidden) {
        timer = window.setTimeout(play, 160);
      } else {
        pause();
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });

    io.observe(video);
    document.addEventListener('visibilitychange', sync);

    return () => {
      window.clearTimeout(timer);
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
      pause();
    };
  }, [playMode, playbackRate, shouldLoad, src]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-slate-100 ${className}`}
      style={{ aspectRatio }}
    >
      {poster ? (
        <img
          src={poster}
          alt=""
          aria-hidden="true"
          width={1280}
          height={800}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
      <video
        ref={videoRef}
        src={shouldLoad ? src : undefined}
        muted
        loop
        playsInline
        preload={shouldLoad ? (playMode === 'always' ? 'auto' : 'metadata') : 'none'}
        aria-hidden="true"
        width={1280}
        height={800}
        onLoadedMetadata={(e) => {
          e.currentTarget.defaultPlaybackRate = playbackRate;
          e.currentTarget.playbackRate = playbackRate;
        }}
        onPlaying={(e) => {
          e.currentTarget.playbackRate = playbackRate;
          setIsMoving(true);
        }}
        style={{
          opacity: isMoving ? 1 : 0,
          transition: 'opacity 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="relative h-full w-full object-cover pointer-events-none"
      />
    </div>
  );
}
