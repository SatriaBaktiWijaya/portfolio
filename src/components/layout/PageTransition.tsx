import { useLayoutEffect, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { usePageTransitionState } from '@/components/layout/PixelPageTransition';

/**
 * Andreas.vision-inspired Pixel-Frame Page Transition:
 * - On cold first load: renders immediately full-bleed with zero jarring zoom.
 * - On route navigation: outgoing page pulls back into a framed white viewport window
 *   surrounded by animated 4-color Azure pixel clouds, gently blurs & glides out;
 *   incoming page slides up inside the pixel frame, sharpens, and expands seamlessly to full bleed.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const { hasNavigated, transitioning, finishTransition } = usePageTransitionState();

  // Notify SmoothScroll at the exact commit when the incoming route mounts
  // after AnimatePresence mode="wait" finishes unmounting the previous route.
  useLayoutEffect(() => {
    window.dispatchEvent(new Event('app:page-mounted'));
  }, []);

  const usePixelZoom = !reduced && hasNavigated;

  return (
    <motion.div
      initial={
        !usePixelZoom
          ? { opacity: 1 }
          : {
              opacity: 0,
              scale: 0.88,
              y: 34,
              filter: 'blur(5px)',
              borderRadius: '18px',
            }
      }
      animate={
        reduced
          ? { opacity: 1 }
          : {
              opacity: 1,
              scale: 1,
              y: 0,
              filter: 'blur(0px)',
              borderRadius: '0px',
              transitionEnd: {
                filter: 'none',
                transform: 'none',
                borderRadius: '0px',
              },
            }
      }
      exit={
        reduced
          ? { opacity: 0 }
          : {
              opacity: 0,
              scale: 0.88,
              y: -30,
              filter: 'blur(5px)',
              borderRadius: '18px',
            }
      }
      transition={{
        duration: usePixelZoom ? 0.38 : 0.24,
        ease: [0.22, 1, 0.36, 1],
      }}
      onAnimationComplete={(def) => {
        if (transitioning && typeof def === 'object' && def !== null && 'scale' in def && def.scale === 1) {
          finishTransition();
        }
      }}
      style={{ transformOrigin: 'center top' }}
      className={`min-h-screen bg-[var(--bg-page)] ${
        transitioning
          ? 'overflow-hidden shadow-[0_24px_72px_rgba(0,119,212,0.18),0_0_0_1px_rgba(0,153,255,0.12)]'
          : ''
      }`}
    >
      {children}
    </motion.div>
  );
}
