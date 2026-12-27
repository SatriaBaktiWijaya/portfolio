import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

interface CountUpProps {
  to: number;
  durationMs?: number;
  padZero?: number;
  separator?: string;
}

/**
 * React Bits-inspired CountUp animation triggered once on viewport entry.
 */
export function CountUp({
  to,
  durationMs = 1100,
  padZero = 0,
  separator = ',',
}: CountUpProps) {
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const [value, setValue] = useState(reducedMotion ? to : 0);
  const startedRef = useRef(false);

  useEffect(() => {
    if (reducedMotion) {
      setValue(to);
      return;
    }
    const el = ref.current;
    if (!el) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || startedRef.current) return;
        startedRef.current = true;
        const start = performance.now();

        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / durationMs);
          // Ease out expo
          const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
          setValue(Math.round(eased * to));
          if (t < 1) {
            window.requestAnimationFrame(tick);
          }
        };
        window.requestAnimationFrame(tick);
        io.disconnect();
      },
      { threshold: 0.25 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, [to, durationMs, reducedMotion]);

  let formatted = String(value);
  if (padZero > 0) {
    formatted = formatted.padStart(padZero, '0');
  } else if (separator) {
    formatted = formatted.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  }

  return <span ref={ref}>{formatted}</span>;
}
