import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { PROFILE } from '@/data/profile';

function SatriaMonogram() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" fill="#0b0d10" />
      <path d="M8 7h8v2.2H10.2v2.4H15v2.2h1v3.2H8v-2.2h5.8v-1.2H9v-2.2H8V7z" fill="#ffffff" />
      <rect x="15.5" y="6.2" width="2.5" height="2.5" fill="var(--sky-mid)" />
    </svg>
  );
}

export function Navbar() {
  const { lang, toggleLang, pick } = useLang();
  const { pathname, hash } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const [navHovered, setNavHovered] = useState(false);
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

  useEffect(() => {
    if (reducedMotion) {
      setIsScrolling(false);
      return;
    }

    let idleTimer = 0;
    const onScroll = () => {
      if (window.scrollY > 12) {
        setIsScrolling((prev) => (prev ? prev : true));
      } else {
        setIsScrolling(false);
      }
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        setIsScrolling(false);
      }, 220);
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
    { to: '/#faq', label: pick(PROFILE.nav.faq), active: pathname === '/' && hash === '#faq' },
  ];

  const hideWhileScrolling = isScrolling && !menuOpen && !navHovered && !reducedMotion;

  return (
    <header className="fixed inset-x-0 top-0 z-50 pointer-events-none px-4 sm:px-8 pt-4 sm:pt-6">
      <div
        onPointerEnter={() => setNavHovered(true)}
        onPointerLeave={() => setNavHovered(false)}
        className="mx-auto max-w-[1360px] flex items-center justify-between gap-3"
        style={
          reducedMotion
            ? undefined
            : {
                opacity: hideWhileScrolling ? 0 : 1,
                filter: hideWhileScrolling ? 'blur(6px)' : 'blur(0px)',
                transform: hideWhileScrolling ? 'translate3d(0, -12px, 0)' : 'translate3d(0, 0, 0)',
                transition: hideWhileScrolling
                  ? 'opacity 150ms ease-out, filter 150ms ease-out, transform 150ms ease-out'
                  : 'opacity 240ms cubic-bezier(0.22, 1, 0.36, 1), filter 240ms cubic-bezier(0.22, 1, 0.36, 1), transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
              }
        }
      >
        {/* Left floating white pill navigation */}
        <nav
          aria-label={pick({ en: 'Primary navigation', id: 'Navigasi utama' })}
          className={`${hideWhileScrolling ? 'pointer-events-none' : 'pointer-events-auto'} inline-flex items-center gap-1 rounded-full border border-[var(--line-faded)] bg-white/95 backdrop-blur-sm px-2.5 py-1.5 shadow-[0_4px_20px_rgba(11,13,16,0.06)]`}
        >
          <Link
            to="/"
            aria-label="Satria home"
            className="inline-flex h-9 items-center gap-2 rounded-full pl-1.5 pr-2.5 text-base font-semibold text-[var(--ink)] hover:bg-slate-100 transition-colors"
          >
            <SatriaMonogram />
            <span className="hidden xs:inline">Satria</span>
          </Link>

          <div className="hidden md:flex items-center gap-0.5">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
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

          <span className="hidden md:inline-block h-4 w-px bg-[var(--line-faded)] mx-1" aria-hidden="true" />

          {/* Language Switcher EN / ID */}
          <button
            type="button"
            onClick={toggleLang}
            aria-label={
              lang === 'en'
                ? 'Switch language to Indonesian'
                : 'Ganti bahasa ke Inggris'
            }
            className="inline-flex h-9 min-w-[44px] items-center justify-center rounded-full px-2.5 text-xs font-semibold font-mono-tech text-[var(--ink)] hover:bg-slate-100 transition-colors"
          >
            {lang === 'en' ? 'EN / id' : 'en / ID'}
          </button>

          {/* Mobile Drawer Trigger */}
          <button
            ref={triggerRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={
              menuOpen
                ? pick({ en: 'Close navigation menu', id: 'Tutup menu navigasi' })
                : pick({ en: 'Open navigation menu', id: 'Buka menu navigasi' })
            }
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--ink)] hover:bg-slate-100 transition-colors"
          >
            {menuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
          </button>
        </nav>

        {/* Right solid black CTA pill + circular arrow button */}
        <div className={`${hideWhileScrolling ? 'pointer-events-none' : 'pointer-events-auto'} flex items-center gap-1.5`}>
          <Link
            to="/#contact"
            className="inline-flex min-h-[44px] items-center rounded-full bg-[#0b0d10] px-5 py-2.5 text-base font-medium text-white shadow-[0_6px_18px_rgba(11,13,16,0.16)] hover:bg-neutral-800 transition-colors"
          >
            {pick(PROFILE.nav.cta)}
          </Link>
          <Link
            to="/#contact"
            aria-label={pick({ en: 'Jump to contact section', id: 'Menuju bagian kontak' })}
            className="hidden sm:inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#0b0d10] text-white shadow-[0_6px_18px_rgba(11,13,16,0.16)] hover:bg-neutral-800 transition-transform hover:scale-105"
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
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
