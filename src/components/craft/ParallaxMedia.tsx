import { useRef, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';

interface ParallaxMediaProps {
  children: ReactNode;
  range?: number;
  className?: string;
}

/**
 * Bambuk-inspired data-speed="0.8" GPU parallax container.
 * Uses an overscanned inner track (height 124%, top -12%) translated purely via GPU transform
 * across viewport intersection progress, disabled automatically for reduced-motion users.
 */
export function ParallaxMedia({
  children,
  range = 10,
  className = '',
}: ParallaxMediaProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(
    scrollYProgress,
    [0, 1],
    reduced ? ['0%', '0%'] : [`-${range}%`, `${range}%`],
  );

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`}>
      <motion.div
        style={{
          y,
          height: reduced ? '100%' : '124%',
          top: reduced ? '0%' : '-12%',
        }}
        className="relative w-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}
