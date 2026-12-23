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
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isMoving, setIsMoving] = useState(false);

  useEffect(() => {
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
      const onVis = () => {
        if (document.hidden) pause();
      };
      host?.addEventListener('pointerenter', play);
      host?.addEventListener('pointerleave', pause);
      host?.addEventListener('focusin', play);
      host?.addEventListener('focusout', pause);
      document.addEventListener('visibilitychange', onVis);
      return () => {
        host?.removeEventListener('pointerenter', play);
        host?.removeEventListener('pointerleave', pause);
        host?.removeEventListener('focusin', play);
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
        timer = window.setTimeout(play, 200);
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
  }, [playMode, playbackRate, src]);

  return (
    <div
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
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
      <video
        ref={videoRef}
        src={src}
        muted
        loop
        playsInline
        preload={playMode === 'always' ? 'auto' : 'none'}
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
