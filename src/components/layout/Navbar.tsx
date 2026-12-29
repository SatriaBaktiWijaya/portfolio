import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { PROFILE } from '@/data/profile';
import { useContactModal } from '@/components/layout/ContactModal';
import { SatriaKnightMark } from '@/components/craft/SatriaKnightMark';
import { LaunchArrow } from '@/components/craft/LaunchArrow';
import { Magnet } from '@/components/reactbits/Magnet';

function triggerSmoothScroll(target: 'top' | string, offset?: number) {
  window.dispatchEvent(
    new CustomEvent('app:smooth-scroll', {
      detail: { target, offset },
    }),
  );
}

export function Navbar() {
  const { pick } = useLang();
  const { openContact } = useContactModal();
  const { pathname, hash } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const [leftHovered, setLeftHovered] = useState(false);
  const [rightHovered, setRightHovered] = useState(false);
  const [brandHovered, setBrandHovered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const suppressFoldRef = useRef(false);
  const suppressFoldUntilRef = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Fold smoothly into helmet (left) + arrow (right) while user scrolls; unfold cleanly when idle.
  // Suppressed during route transitions, preloader, and programmatic nav scrolls so Navbar never jitters.
  useEffect(() => {
    if (reducedMotion) {
      setIsScrolling(false);
      return;
    }

    let idleTimer = 0;
    let lastScrollY = window.scrollY;
    const isCompactTouch = () =>
      window.matchMedia('(max-width: 767px), (hover: none)').matches;

    const cancelFold = (cooldownMs = 0) => {
      window.clearTimeout(idleTimer);
      lastScrollY = window.scrollY;
      setIsScrolling(false);
      if (cooldownMs > 0) {
        suppressFoldUntilRef.current = Math.max(
          suppressFoldUntilRef.current,
          performance.now() + cooldownMs,
        );
      }
    };

    const onTransitionStart = () => {
      suppressFoldRef.current = true;
      cancelFold();
    };

    const onPageMounted = () => {
      suppressFoldRef.current = false;
      lastScrollY = window.scrollY;
      cancelFold(320);
    };

    const onPreloaderStart = () => {
      suppressFoldRef.current = true;
      cancelFold();
    };

    const onPreloaderDone = () => {
      suppressFoldRef.current = false;
      cancelFold(280);
    };

    const onSmoothScroll = () => {
      cancelFold(960);
    };

    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastScrollY;
      lastScrollY = y;

      if (suppressFoldRef.current || performance.now() < suppressFoldUntilRef.current) {
        return;
      }

      if (y <= 40) {
        window.clearTimeout(idleTimer);
        setIsScrolling(false);
        return;
      }

      if (isCompactTouch()) {
        if (Math.abs(delta) > 8) {
          setLeftHovered(false);
        }

        if (delta < -18) {
          window.clearTimeout(idleTimer);
          setIsScrolling(false);
          return;
        }

        if (delta > 3) {
          setIsScrolling((prev) => (prev ? prev : true));
          window.clearTimeout(idleTimer);
          idleTimer = window.setTimeout(() => {
            setIsScrolling(false);
          }, 1350);
          return;
        }

        setIsScrolling((prev) => {
          if (prev) {
            window.clearTimeout(idleTimer);
            idleTimer = window.setTimeout(() => {
              setIsScrolling(false);
            }, 1350);
          }
          return prev;
        });
        return;
      }

      setIsScrolling((prev) => (prev ? prev : true));
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        setIsScrolling(false);
      }, 280);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('app:transition-start', onTransitionStart);
    window.addEventListener('app:page-mounted', onPageMounted);
    window.addEventListener('app:preloader-start', onPreloaderStart);
    window.addEventListener('app:preloader-done', onPreloaderDone);
    window.addEventListener('app:smooth-scroll', onSmoothScroll);
    return () => {
      window.clearTimeout(idleTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('app:transition-start', onTransitionStart);
      window.removeEventListener('app:page-mounted', onPageMounted);
      window.removeEventListener('app:preloader-start', onPreloaderStart);
      window.removeEventListener('app:preloader-done', onPreloaderDone);
      window.removeEventListener('app:smooth-scroll', onSmoothScroll);
    };
  }, [reducedMotion]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname, hash]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const navItems = [
    { to: '/#work', label: pick(PROFILE.nav.work), active: pathname === '/' && hash === '#work' },
    { to: '/about', label: pick(PROFILE.nav.about), active: pathname === '/about' },
  ];

  const handleHomeClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // On touch screens, tapping the folded helmet unfolds the menu instead of jumping away
    if (leftFolded && window.matchMedia('(hover: none)').matches) {
      e.preventDefault();
      setLeftHovered(true);
      return;
    }

    if (pathname === '/') {
      // Keep Navbar calmly unfolded during smooth glide back to top
      suppressFoldUntilRef.current = Math.max(
        suppressFoldUntilRef.current,
        performance.now() + 960,
      );
      setIsScrolling(false);

      if (!hash) {
        e.preventDefault();
        if (window.scrollY > 2) {
          triggerSmoothScroll('top');
        }
      }
      // If hash is set (e.g. /#work), let React Router update URL to "/" and SmoothScroll
      // will smoothly scroll to top without teleporting.
    }
  };

  const handleNavItemClick = (e: MouseEvent<HTMLAnchorElement>, to: string) => {
    setMenuOpen(false);

    if (to === '/#work' && pathname === '/') {
      suppressFoldUntilRef.current = Math.max(
        suppressFoldUntilRef.current,
        performance.now() + 960,
      );
      setIsScrolling(false);

      if (hash === '#work') {
        e.preventDefault();
        triggerSmoothScroll('work', -92);
      }
      return;
    }

    if (to === '/about' && pathname === '/about') {
      e.preventDefault();
      if (window.scrollY > 2) {
        triggerSmoothScroll('top');
      }
    }
  };

  const leftFolded = isScrolling && !menuOpen && !leftHovered && !reducedMotion;
  const rightFolded = isScrolling && !rightHovered && !reducedMotion;

  return (
    <header className="fixed inset-x-0 top-0 z-[60] pointer-events-none px-4 sm:px-8 pt-4 sm:pt-6">
      <div className="mx-auto max-w-[1360px] flex items-center justify-between gap-3">
        {/* Left floating white pill navigation: folds smoothly into just the Knight Helmet circle on scroll */}
        <nav
          aria-label={pick({ en: 'Primary navigation', id: 'Navigasi utama' })}
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setLeftHovered(true);
          }}
          onPointerLeave={() => {
            setLeftHovered(false);
            setBrandHovered(false);
          }}
          onFocus={() => setLeftHovered(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setLeftHovered(false);
            }
          }}
          className={`pointer-events-auto inline-flex h-[48px] items-center rounded-full border border-[var(--line-faded)] bg-white/95 backdrop-blur-sm transition-[padding,box-shadow] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            leftFolded
              ? 'p-[4px] shadow-[0_4px_16px_rgba(11,13,16,0.08)]'
              : 'py-1.5 pl-2 pr-2.5 shadow-[0_2px_12px_rgba(11,13,16,0.05)]'
          }`}
        >
          {/* Always-visible Knight Helmet anchor */}
          <Link
            to="/"
            aria-label="Satria home"
            onClick={handleHomeClick}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setBrandHovered(true);
            }}
            onPointerLeave={() => setBrandHovered(false)}
            className={`inline-flex h-[38px] items-center rounded-full text-[15px] font-semibold text-[var(--ink)] hover:bg-slate-100/80 transition-colors shrink-0 ${
              leftFolded ? 'px-[7px]' : 'px-2.5'
            }`}
          >
            <SatriaKnightMark size={24} lookForward={brandHovered || leftFolded} />
            <span
              className={`hidden xs:inline-block overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                leftFolded ? 'max-w-0 opacity-0 ml-0' : 'max-w-[72px] opacity-100 ml-2 mr-0.5'
              }`}
            >
              Satria
            </span>
          </Link>

          {/* Collapsible nav links + mobile trigger */}
          <div
            aria-hidden={leftFolded}
            className={`inline-flex items-center overflow-hidden transition-[max-width,opacity,margin] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              leftFolded
                ? 'max-w-0 opacity-0 ml-0 pointer-events-none'
                : 'max-w-[260px] opacity-100 ml-1 pointer-events-auto'
            }`}
          >
            <div className="hidden md:flex items-center gap-1 whitespace-nowrap">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={(e) => handleNavItemClick(e, item.to)}
                  tabIndex={leftFolded ? -1 : undefined}
                  aria-current={item.active ? 'page' : undefined}
                  className={`inline-flex h-9 items-center rounded-full px-3.5 text-[15px] font-medium transition-colors ${
                    item.active
                      ? 'bg-slate-100 text-[var(--ink)]'
                      : 'text-[var(--ink-muted)] hover:bg-slate-100/80 hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <button
              ref={triggerRef}
              type="button"
              tabIndex={leftFolded ? -1 : undefined}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={
                menuOpen
                  ? pick({ en: 'Close navigation menu', id: 'Tutup menu navigasi' })
                  : pick({ en: 'Open navigation menu', id: 'Buka menu navigasi' })
              }
              onClick={() => setMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--ink)] hover:bg-slate-100 transition-colors"
            >
              {menuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </nav>

        {/* Right unified CTA: opens Quick Contact Modal; folds into just the arrow circle on scroll */}
        <Magnet magnetStrength={5} className="pointer-events-auto">
          <button
            type="button"
            onClick={openContact}
            aria-label={pick(PROFILE.nav.cta)}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setRightHovered(true);
            }}
            onPointerLeave={() => setRightHovered(false)}
            onFocus={() => setRightHovered(true)}
            onBlur={() => setRightHovered(false)}
            className={`launch-arrow-group inline-flex h-[48px] items-center rounded-full bg-[#0b0d10] text-white shadow-[0_4px_14px_rgba(11,13,16,0.13)] hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] transition-[padding,background-color] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              rightFolded ? 'p-[4px]' : 'pl-5 pr-[5px]'
            }`}
          >
            <span
              className={`overflow-hidden whitespace-nowrap text-[15px] font-medium transition-[max-width,opacity,margin] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                rightFolded ? 'max-w-0 opacity-0 mr-0' : 'max-w-[140px] opacity-100 mr-2.5'
              }`}
            >
              {pick(PROFILE.nav.cta)}
            </span>
            <span
              aria-hidden="true"
              className={`inline-flex shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${
                rightFolded ? 'h-[40px] w-[40px]' : 'h-[38px] w-[38px] bg-white/12'
              }`}
            >
              <LaunchArrow className="h-4 w-4" />
            </span>
          </button>
        </Magnet>
      </div>

      {/* Mobile Menu Sheet */}
      {menuOpen && (
        <div
          id="mobile-nav-drawer"
          className="pointer-events-auto md:hidden mx-auto mt-2.5 max-w-[1360px] rounded-2xl border border-[var(--line-strong)] bg-white p-3 shadow-lg"
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={(e) => handleNavItemClick(e, item.to)}
                className="flex min-h-[44px] items-center rounded-xl px-4 text-base font-medium text-[var(--ink)] hover:bg-slate-100 transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
