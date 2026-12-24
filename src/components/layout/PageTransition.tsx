import { useLayoutEffect, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export function PageTransition({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();

  // Notify SmoothScroll at the exact commit when the incoming route mounts
  // after AnimatePresence mode="wait" finishes unmounting the previous route.
  useLayoutEffect(() => {
    window.dispatchEvent(new Event('app:page-mounted'));
  }, []);

  return (
    <motion.div
      initial={reduced ? { opacity: 0 } : { opacity: 0, filter: 'blur(6px)', y: -10 }}
      animate={
        reduced
          ? { opacity: 1 }
          : { opacity: 1, filter: 'blur(0px)', y: 0, transitionEnd: { filter: 'none', transform: 'none' } }
      }
      exit={reduced ? { opacity: 0 } : { opacity: 0, filter: 'blur(6px)', y: -10 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
