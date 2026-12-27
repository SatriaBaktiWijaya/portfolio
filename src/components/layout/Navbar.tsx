import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { PROFILE } from '@/data/profile';
import { useContactModal } from '@/components/layout/ContactModal';
import { SatriaKnightMark } from '@/components/craft/SatriaKnightMark';
import { LaunchArrow } from '@/components/craft/LaunchArrow';
import { Magnet } from '@/components/reactbits/Magnet';

export function Navbar() {
  const { lang, toggleLang, pick } = useLang();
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

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Fold smoothly into helmet (left) + arrow (right) while scrolling; unfold again when scrolling stops
  useEffect(() => {
    if (reducedMotion) {
      setIsScrolling(false);
      return;
    }

    let idleTimer = 0;
    const onScroll = () => {
      if (window.scrollY > 40) {
        setIsScrolling((prev) => (prev ? prev : true));
      } else {
        setIsScrolling(false);
      }
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        setIsScrolling(false);
      }, 280);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(idleTimer);
      window.removeEventListener('scroll', onScroll);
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

  const leftFolded = isScrolling && !menuOpen && !leftHovered && !reducedMotion;
  const rightFolded = isScrolling && !rightHovered && !reducedMotion;

  return (
    <header className="fixed inset-x-0 top-0 z-50 pointer-events-none px-4 sm:px-8 pt-4 sm:pt-6">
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
          className={`pointer-events-auto inline-flex h-[46px] items-center rounded-full border border-[var(--line-faded)] bg-white/95 backdrop-blur-sm shadow-[0_4px_20px_rgba(11,13,16,0.06)] transition-[padding,box-shadow] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            leftFolded ? 'p-[3px] shadow-[0_6px_22px_rgba(11,13,16,0.1)]' : 'p-1 pr-2'
          }`}
        >
          {/* Always-visible Knight Helmet anchor */}
          <Link
            to="/"
            aria-label="Satria home"
            onClick={(e) => {
              // On touch screens, tapping the folded helmet unfolds the menu instead of jumping away
              if (leftFolded && window.matchMedia('(hover: none)').matches) {
                e.preventDefault();
                setLeftHovered(true);
              }
            }}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setBrandHovered(true);
            }}
            onPointerLeave={() => setBrandHovered(false)}
            className="inline-flex h-[38px] items-center rounded-full text-base font-semibold text-[var(--ink)] hover:bg-slate-100 transition-colors shrink-0 px-[7px]"
          >
            <SatriaKnightMark size={24} lookForward={brandHovered || leftFolded} />
            <span
              className={`hidden xs:inline-block overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                leftFolded ? 'max-w-0 opacity-0 ml-0' : 'max-w-[72px] opacity-100 ml-2 mr-1'
              }`}
            >
              Satria
            </span>
          </Link>

          {/* Collapsible nav links + language switch + mobile trigger */}
          <div
            aria-hidden={leftFolded}
            className={`inline-flex items-center overflow-hidden transition-[max-width,opacity,margin] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              leftFolded
                ? 'max-w-0 opacity-0 ml-0 pointer-events-none'
                : 'max-w-[360px] opacity-100 ml-0.5 pointer-events-auto'
            }`}
          >
            <div className="hidden md:flex items-center gap-0.5 whitespace-nowrap">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  tabIndex={leftFolded ? -1 : undefined}
                  aria-current={item.active ? 'page' : undefined}
                  className={`inline-flex h-9 items-center rounded-full px-3.5 text-base font-medium transition-colors ${
                    item.active
                      ? 'bg-slate-100 text-[var(--ink)]'
                      : 'text-[var(--ink-muted)] hover:bg-slate-100 hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <span
              className="hidden md:inline-block h-4 w-px shrink-0 bg-[var(--line-faded)] mx-1"
              aria-hidden="true"
            />

            <button
              type="button"
              tabIndex={leftFolded ? -1 : undefined}
              onClick={toggleLang}
              aria-label={
                lang === 'en' ? 'Switch language to Indonesian' : 'Ganti bahasa ke Inggris'
              }
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-full px-2.5 text-xs font-semibold tabular-nums whitespace-nowrap text-[var(--ink)] hover:bg-slate-100 transition-colors"
            >
              {lang === 'en' ? 'EN / id' : 'en / ID'}
            </button>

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
            className={`launch-arrow-group inline-flex h-[46px] items-center rounded-full bg-[#0b0d10] text-white shadow-[0_6px_18px_rgba(11,13,16,0.16)] hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] transition-[padding,background-color] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              rightFolded ? 'p-[3px]' : 'pl-5 pr-[4px]'
            }`}
          >
            <span
              className={`overflow-hidden whitespace-nowrap text-base font-medium transition-[max-width,opacity,margin] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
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
