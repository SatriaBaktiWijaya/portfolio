import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import Lenis from 'lenis';

interface RouteLocationState {
  returnToSlug?: string;
}

export function SmoothScroll() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const lenisRef = useRef<Lenis | null>(null);
  const prevPathRef = useRef<string>(location.pathname);
  const lastHomeScrollRef = useRef<number>(0);

  // Latest navigation metadata accessible inside the app:page-mounted listener
  const navMetaRef = useRef({
    pathname: location.pathname,
    hash: location.hash,
    state: (location.state as RouteLocationState | null) ?? null,
    navigationType,
    routeChanged: false,
  });

  useEffect(() => {
    const prevRestoration = window.history.scrollRestoration;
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

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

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
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const applyScrollPosition = (immediate: boolean) => {
    const lenis = lenisRef.current;
    const { pathname, hash, state, navigationType: navType } = navMetaRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    lenis?.resize();

    if (hash) {
      const id = hash.slice(1);
      const section = document.getElementById(id);
      if (!section) return false;

      // When returning from a case study via "Back to Work", land directly on the
      // card if it sits lower down in the Selected Work grid, or on #work for row 1.
      let target: HTMLElement = section;
      let offset = -92;

      if (id === 'work' && state?.returnToSlug) {
        const card = document.querySelector<HTMLElement>(
          `[data-project-slug="${CSS.escape(state.returnToSlug)}"]`,
        );
        if (card) {
          const deltaFromSectionTop =
            card.getBoundingClientRect().top - section.getBoundingClientRect().top;
          if (deltaFromSectionTop > 360) {
            target = card;
            offset = -116;
          }
        }
      }

      if (lenis) {
        if (immediate || reduced) {
          lenis.scrollTo(target, { offset, immediate: true });
        } else {
          lenis.scrollTo(target, { offset, duration: 0.85 });
        }
      } else {
        const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY + offset);
        window.scrollTo({ top, behavior: immediate || reduced ? 'auto' : 'smooth' });
      }
      return true;
    }

    // Browser Back/Forward returning to home restores previous scroll spot cleanly
    if (pathname === '/' && navType === 'POP' && lastHomeScrollRef.current > 0) {
      const y = lastHomeScrollRef.current;
      if (lenis) {
        lenis.scrollTo(y, { immediate: true });
      }
      window.scrollTo({ top: y, behavior: 'auto' });
      return true;
    }

    // New route without hash (e.g. /work/:slug, /about, or logo click to /): start cleanly at top
    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    return true;
  };

  // Pause Lenis during page transition so wheel momentum cannot bleed across cards;
  // resume and synchronize immediately when the incoming page settles at scale(1).
  useEffect(() => {
    let rafA = 0;
    let rafB = 0;

    const onTransitionStart = () => {
      cancelAnimationFrame(rafA);
      cancelAnimationFrame(rafB);
      lenisRef.current?.stop();
    };

    const onPageMounted = () => {
      cancelAnimationFrame(rafA);
      cancelAnimationFrame(rafB);
      lenisRef.current?.start();
      applyScrollPosition(true);
      rafA = requestAnimationFrame(() => {
        lenisRef.current?.resize();
        applyScrollPosition(true);
        rafB = requestAnimationFrame(() => {
          lenisRef.current?.resize();
        });
      });
    };

    window.addEventListener('app:transition-start', onTransitionStart);
    window.addEventListener('app:page-mounted', onPageMounted);
    return () => {
      cancelAnimationFrame(rafA);
      cancelAnimationFrame(rafB);
      window.removeEventListener('app:transition-start', onTransitionStart);
      window.removeEventListener('app:page-mounted', onPageMounted);
    };
  }, []);

  // Handle same-page navigation (e.g. clicking "Work" in Navbar while already on "/")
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
