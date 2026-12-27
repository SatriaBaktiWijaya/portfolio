import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';

interface TiltGlareCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  hoverScale?: number;
}

/**
 * High-framerate React Bits TiltedCard + GlareHover hybrid.
 * Uses direct DOM refs + RAF spring-damped lerp (zero React re-renders during mousemove)
 * so hovering video-backed artwork cards stays 120Hz silky-smooth.
 */
export function TiltGlareCard({
  children,
  className = '',
  maxTilt = 2.4,
  hoverScale = 1.012,
}: TiltGlareCardProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();

  const targetRef = useRef({ rx: 0, ry: 0, scale: 1, gx: 50, gy: 50, glare: 0 });
  const currentRef = useRef({ rx: 0, ry: 0, scale: 1, gx: 50, gy: 50, glare: 0 });
  const rafRef = useRef(0);

  const stepLoop = () => {
    rafRef.current = 0;
    const t = targetRef.current;
    const c = currentRef.current;
    const k = 0.14;

    c.rx += (t.rx - c.rx) * k;
    c.ry += (t.ry - c.ry) * k;
    c.scale += (t.scale - c.scale) * k;
    c.gx += (t.gx - c.gx) * 0.18;
    c.gy += (t.gy - c.gy) * 0.18;
    c.glare += (t.glare - c.glare) * 0.14;

    const wrap = wrapRef.current;
    if (wrap) {
      wrap.style.transform = `perspective(1200px) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg) scale3d(${c.scale.toFixed(4)}, ${c.scale.toFixed(4)}, 1)`;
    }

    const glare = glareRef.current;
    if (glare) {
      glare.style.opacity = c.glare.toFixed(3);
      glare.style.background = `radial-gradient(520px circle at ${c.gx.toFixed(1)}% ${c.gy.toFixed(1)}%, rgba(255,255,255,0.22), rgba(188,230,255,0.08) 38%, transparent 66%)`;
    }

    const settled =
      Math.abs(t.rx - c.rx) < 0.01 &&
      Math.abs(t.ry - c.ry) < 0.01 &&
      Math.abs(t.scale - c.scale) < 0.0005 &&
      Math.abs(t.glare - c.glare) < 0.005;

    if (!settled) {
      rafRef.current = window.requestAnimationFrame(stepLoop);
    } else if (t.glare === 0 && wrap) {
      wrap.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    }
  };

  const kick = () => {
    if (!rafRef.current) {
      rafRef.current = window.requestAnimationFrame(stepLoop);
    }
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !wrapRef.current) return;
    if (window.matchMedia('(hover: none)').matches) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    targetRef.current = {
      rx: (0.5 - py) * maxTilt * 2,
      ry: (px - 0.5) * maxTilt * 2,
      scale: hoverScale,
      gx: px * 100,
      gy: py * 100,
      glare: 1,
    };
    kick();
  };

  const handleMouseLeave = () => {
    targetRef.current = { rx: 0, ry: 0, scale: 1, gx: 50, gy: 50, glare: 0 };
    kick();
  };

  return (
    <div
      ref={wrapRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative will-change-transform ${className}`}
    >
      {children}
      <div
        ref={glareRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 rounded-[inherit]"
        style={{ opacity: 0 }}
      />
    </div>
  );
}
