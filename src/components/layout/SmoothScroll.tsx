import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import Lenis from 'lenis';

interface RouteLocationState {
  returnToSlug?: string;
}

export interface SmoothScrollEventDetail {
  target: 'top' | string;
  offset?: number;
  duration?: number;
}

interface PageMountedEventDetail {
  scrollY?: number;
}

function instantScrollTo(y: number) {
  const top = Math.max(0, Math.round(y));
  try {
    window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
  } catch {
    window.scrollTo(0, top);
  }
}

export function SmoothScroll() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const lenisRef = useRef<Lenis | null>(null);
  const prevPathRef = useRef<string>(location.pathname);
  const lastHomeScrollRef = useRef<number>(0);
  const pauseLocksRef = useRef<Set<string>>(new Set());

  // Latest navigation metadata accessible inside custom event listeners
  const navMetaRef = useRef({
    pathname: location.pathname,
    hash: location.hash,
    state: (location.state as RouteLocationState | null) ?? null,
    navigationType,
    routeChanged: false,
  });

  useEffect(() => {
    const prevRestoration = window.history.scrollRestoration;
    const prevScrollBehavior = document.documentElement.style.scrollBehavior;
    window.history.scrollRestoration = 'manual';

    const onScroll = () => {
      if (navMetaRef.current.pathname === '/') {
        lastHomeScrollRef.current = window.scrollY;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      return () => {
        window.removeEventListener('scroll', onScroll);
        window.history.scrollRestoration = prevRestoration;
      };
    }

    // Prevent CSS `scroll-behavior: smooth` on <html> from fighting Lenis per-frame updates
    // and from turning instant post-transition handoff snaps into delayed native scrolls.
    document.documentElement.style.scrollBehavior = 'auto';

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    // Respect any pause lock acquired before Lenis initialized (e.g. InitialPreloader)
    if (pauseLocksRef.current.size > 0) {
      lenis.stop();
    }

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.history.scrollRestoration = prevRestoration;
      document.documentElement.style.scrollBehavior = prevScrollBehavior;
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollToTop = (immediate: boolean, duration = 0.9) => {
    const lenis = lenisRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (immediate || reduced) {
      if (lenis) {
        lenis.scrollTo(0, { immediate: true, force: true });
      }
      instantScrollTo(0);
      return;
    }

    if (lenis) {
      lenis.scrollTo(0, { duration });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToElementId = (
    id: string,
    offset: number,
    immediate: boolean,
    duration = 0.85,
    returnToSlug?: string,
  ): boolean => {
    const section = document.getElementById(id);
    if (!section) return false;

    const lenis = lenisRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // When returning from a case study via "Back to Work", land directly on the
    // card if it sits lower down in the Selected Work grid, or on #work for row 1.
    let target: HTMLElement = section;
    let resolvedOffset = offset;

    if (id === 'work' && returnToSlug) {
      const card = document.querySelector<HTMLElement>(
        `[data-project-slug="${CSS.escape(returnToSlug)}"]`,
      );
      if (card) {
        const deltaFromSectionTop =
          card.getBoundingClientRect().top - section.getBoundingClientRect().top;
        if (deltaFromSectionTop > 360) {
          target = card;
          resolvedOffset = -116;
        }
      }
    }

    if (lenis) {
      if (immediate || reduced) {
        lenis.scrollTo(target, { offset: resolvedOffset, immediate: true, force: true });
      } else {
        lenis.scrollTo(target, { offset: resolvedOffset, duration });
      }
    } else {
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY + resolvedOffset);
      if (immediate || reduced) {
        instantScrollTo(top);
      } else {
        window.scrollTo({ top, behavior: 'smooth' });
      }
    }
    return true;
  };

  const applyScrollPosition = (immediate: boolean, hintScrollY?: number) => {
    const lenis = lenisRef.current;
    const { pathname, hash, state, navigationType: navType } = navMetaRef.current;

    lenis?.resize();

    if (hash) {
      return scrollToElementId(hash.slice(1), -92, immediate, 0.85, state?.returnToSlug);
    }

    // Browser Back/Forward returning to home restores previous scroll spot cleanly on route change
    if (immediate && pathname === '/' && navType === 'POP') {
      const y =
        typeof hintScrollY === 'number' && hintScrollY >= 0
          ? hintScrollY
          : lastHomeScrollRef.current;
      if (y > 0) {
        if (lenis) {
          lenis.scrollTo(y, { immediate: true, force: true });
        }
        instantScrollTo(y);
        return true;
      }
    }

    if (immediate && typeof hintScrollY === 'number' && hintScrollY > 0) {
      if (lenis) {
        lenis.scrollTo(hintScrollY, { immediate: true, force: true });
      }
      instantScrollTo(hintScrollY);
      return true;
    }

    // Route change without hash snaps cleanly to 0; same-page navigation (e.g. clicking Helmet logo
    // while on /#work or scrolled down on /) glides smoothly to top!
    scrollToTop(immediate, 0.9);
    return true;
  };

  // Coordinate Lenis pause/resume across transitions, modals, initial preloader, and smooth-scroll events
  useEffect(() => {
    let rafA = 0;
    let rafB = 0;

    const addLock = (reason: string) => {
      pauseLocksRef.current.add(reason);
      lenisRef.current?.stop();
    };

    const removeLock = (reason: string) => {
      pauseLocksRef.current.delete(reason);
      if (pauseLocksRef.current.size === 0) {
        lenisRef.current?.start();
      }
    };

    const onTransitionStart = () => {
      cancelAnimationFrame(rafA);
      cancelAnimationFrame(rafB);
      addLock('transition');
    };

    const onPageMounted = (ev: Event) => {
      cancelAnimationFrame(rafA);
      cancelAnimationFrame(rafB);
      const detail = (ev as CustomEvent<PageMountedEventDetail>).detail;
      const hintScrollY = detail?.scrollY;

      // Resize and snap Lenis atomically BEFORE resuming so animatedScroll never fights window.scrollY
      lenisRef.current?.resize();
      applyScrollPosition(true, hintScrollY);
      removeLock('transition');

      rafA = requestAnimationFrame(() => {
        lenisRef.current?.resize();
        if (navMetaRef.current.hash) {
          applyScrollPosition(true, hintScrollY);
        }
        rafB = requestAnimationFrame(() => {
          lenisRef.current?.resize();
        });
      });
    };

    const onModalOpen = () => addLock('modal');
    const onModalClose = () => removeLock('modal');

    const onPreloaderStart = () => addLock('preloader');
    const onPreloaderDone = () => {
      removeLock('preloader');
      lenisRef.current?.resize();
    };

    const onSmoothScroll = (ev: Event) => {
      const detail = (ev as CustomEvent<SmoothScrollEventDetail>).detail;
      if (!detail || pauseLocksRef.current.size > 0) return;

      lenisRef.current?.resize();
      if (detail.target === 'top') {
        scrollToTop(false, detail.duration ?? 0.9);
      } else {
        scrollToElementId(detail.target, detail.offset ?? -92, false, detail.duration ?? 0.85);
      }
    };

    window.addEventListener('app:transition-start', onTransitionStart);
    window.addEventListener('app:page-mounted', onPageMounted);
    window.addEventListener('app:modal-open', onModalOpen);
    window.addEventListener('app:modal-close', onModalClose);
    window.addEventListener('app:preloader-start', onPreloaderStart);
    window.addEventListener('app:preloader-done', onPreloaderDone);
    window.addEventListener('app:smooth-scroll', onSmoothScroll);

    return () => {
      cancelAnimationFrame(rafA);
      cancelAnimationFrame(rafB);
      window.removeEventListener('app:transition-start', onTransitionStart);
      window.removeEventListener('app:page-mounted', onPageMounted);
      window.removeEventListener('app:modal-open', onModalOpen);
      window.removeEventListener('app:modal-close', onModalClose);
      window.removeEventListener('app:preloader-start', onPreloaderStart);
      window.removeEventListener('app:preloader-done', onPreloaderDone);
      window.removeEventListener('app:smooth-scroll', onSmoothScroll);
    };
  }, []);

  // Handle same-page navigation (e.g. clicking "Work" or Knight Helmet while already on "/")
  useEffect(() => {
    const routeChanged = prevPathRef.current !== location.pathname;
    if (routeChanged && prevPathRef.current === '/') {
      lastHomeScrollRef.current = window.scrollY;
    }
    prevPathRef.current = location.pathname;

    navMetaRef.current = {
      pathname: location.pathname,
      hash: location.hash,
      state: (location.state as RouteLocationState | null) ?? null,
      navigationType,
      routeChanged,
    };

    // If pathname changed, wait for app:page-mounted from PageTransitionStage so we don't
    // disturb the outgoing page during the dual-card pixel-frame transition.
    if (routeChanged) return;

    const rafId = requestAnimationFrame(() => {
      applyScrollPosition(false);
    });
    return () => cancelAnimationFrame(rafId);
  }, [location.pathname, location.hash, location.key, location.state, navigationType]);

  return null;
}
