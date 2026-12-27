import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';

interface ClickSparkProps {
  children: ReactNode;
  className?: string;
  sparkColor?: string;
  sparkCount?: number;
  sparkRadius?: number;
}

interface Spark {
  x: number;
  y: number;
  angle: number;
  startTime: number;
}

/**
 * React Bits-inspired ClickSpark micro-interaction.
 * Fires a crisp Azure spark burst radiating outward from any click inside the container.
 */
export function ClickSpark({
  children,
  className = '',
  sparkColor = '#0099ff',
  sparkCount = 8,
  sparkRadius = 22,
}: ClickSparkProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sparksRef = useRef<Spark[]>([]);
  const rafRef = useRef(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const resize = () => {
      canvas.width = wrap.clientWidth;
      canvas.height = wrap.clientHeight;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => {
      ro.disconnect();
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const drawLoop = (now: number) => {
    rafRef.current = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const DURATION = 380;
    sparksRef.current = sparksRef.current.filter((spark) => {
      const elapsed = now - spark.startTime;
      if (elapsed >= DURATION) return false;
      const t = elapsed / DURATION;
      const eased = 1 - (1 - t) ** 3;
      const dist = eased * sparkRadius;
      const len = 7 * (1 - eased);

      const x1 = spark.x + Math.cos(spark.angle) * dist;
      const y1 = spark.y + Math.sin(spark.angle) * dist;
      const x2 = spark.x + Math.cos(spark.angle) * (dist + len);
      const y2 = spark.y + Math.sin(spark.angle) * (dist + len);

      ctx.strokeStyle = sparkColor;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 1 - t;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      return true;
    });
    ctx.globalAlpha = 1;

    if (sparksRef.current.length > 0) {
      rafRef.current = window.requestAnimationFrame(drawLoop);
    }
  };

  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const now = performance.now();

    for (let i = 0; i < sparkCount; i++) {
      sparksRef.current.push({
        x,
        y,
        angle: (Math.PI * 2 * i) / sparkCount,
        startTime: now,
      });
    }

    if (!rafRef.current) {
      rafRef.current = window.requestAnimationFrame(drawLoop);
    }
  };

  return (
    <div ref={wrapRef} onClick={handleClick} className={`relative ${className}`}>
      {children}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-40 h-full w-full"
      />
    </div>
  );
}
