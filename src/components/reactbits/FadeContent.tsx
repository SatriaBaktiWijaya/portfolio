import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface FadeContentProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  blur?: boolean;
  scale?: number;
}

/**
 * React Bits-inspired FadeContent / AnimatedContent scroll reveal.
 * Smoothly glides elements into focus with subtle upward motion & optional blur-clear
 * as they enter the viewport. Respects prefers-reduced-motion.
 */
export function FadeContent({
  children,
  className = '',
  delay = 0,
  y = 20,
  blur = true,
  scale = 0.985,
}: FadeContentProps) {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{
        opacity: 0,
        y,
        scale,
        filter: blur ? 'blur(5px)' : 'blur(0px)',
      }}
      whileInView={{
        opacity: 1,
        y: 0,
        scale: 1,
        filter: 'blur(0px)',
      }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration: 0.52,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
