import { useEffect, useState, type MouseEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FileText, Mail, Moon, Sun } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { PROFILE } from '@/data/profile';
import { useContactModal } from '@/components/layout/ContactModal';
import { Magnet } from '@/components/reactbits/Magnet';
import { BlurText } from '@/components/reactbits/BlurText';
import { UnderwaterReefScene } from '@/components/craft/UnderwaterReefScene';

interface LocalClockReading {
  time: string;
  isDay: boolean;
}

function readPurwokertoClock(): LocalClockReading {
  const now = new Date();
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);
  const hour = Number.parseInt(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      hour12: false,
    }).format(now),
    10,
  );
  return { time, isDay: hour >= 6 && hour < 18 };
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.36-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.31.1-2.72 0 0 .84-.28 2.75 1.05A9.35 9.35 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.46.1 2.72.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.6.69.49A10.22 10.22 0 0 0 22 12.23C22 6.58 17.52 2 12 2Z" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.78 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.2-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1-2.41.26-.29.57-.36.76-.36h.55c.18 0 .41-.07.64.49.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.2-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.28 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.64-.14.26.1 1.67.79 1.96.93.29.14.48.22.55.34.07.12.07.69-.17 1.37Z" />
    </svg>
  );
}

export function Footer() {
  const { pick } = useLang();
  const { openContact } = useContactModal();
  const { pathname, hash } = useLocation();
  const [clock, setClock] = useState<LocalClockReading>(readPurwokertoClock);

  const handleSamePageLink = (e: MouseEvent<HTMLAnchorElement>, to: string) => {
    if (to === '/#work' && pathname === '/' && hash === '#work') {
      e.preventDefault();
      window.dispatchEvent(
        new CustomEvent('app:smooth-scroll', { detail: { target: 'work', offset: -92 } }),
      );
      return;
    }
    if (to === '/#github' && pathname === '/' && hash === '#github') {
      e.preventDefault();
      window.dispatchEvent(
        new CustomEvent('app:smooth-scroll', { detail: { target: 'github', offset: -92 } }),
      );
      return;
    }
    if (to === '/about' && pathname === '/about') {
      e.preventDefault();
      window.dispatchEvent(
        new CustomEvent('app:smooth-scroll', { detail: { target: 'top', duration: 0.95 } }),
      );
    }
  };

  const handleBackToTop = () => {
    window.dispatchEvent(
      new CustomEvent('app:smooth-scroll', { detail: { target: 'top', duration: 0.95 } }),
    );
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setClock(readPurwokertoClock());
      }
    }, 10000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <footer
      aria-label={pick({ en: 'Site footer', id: 'Footer situs' })}
      className="relative overflow-hidden bg-white pt-10 sm:pt-14 lg:pt-16"
    >
      {/* Top 3-Column Editorial Band (compact so entire footer fits gracefully within 100vh) */}
      <div className="relative z-10 mx-auto max-w-[1200px] px-5 sm:px-10 pb-5 sm:pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* Column 1: Signature Serif Name + Magnetic Social Pills */}
          <div className="lg:col-span-6">
            <h2
              className="font-display italic font-normal leading-[0.98] tracking-[-0.02em] text-[var(--ink)] flex flex-col items-start"
              style={{ fontSize: 'clamp(2.25rem, 4.4vw, 3.65rem)' }}
            >
              <BlurText text="Satria" />
              <BlurText text="Bakti Wijaya" baseDelay={0.08} />
            </h2>

            <ul
              aria-label={pick({ en: 'Elsewhere', id: 'Tautan lain' })}
              className="mt-4 sm:mt-5 flex flex-wrap items-center gap-2"
            >
              <li>
                <Magnet magnetStrength={6}>
                  <a
                    href={PROFILE.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[36px] sm:min-h-0 sm:h-8 items-center gap-1.5 rounded-lg bg-[#f3f5f8] px-3 sm:px-2.5 text-xs font-medium text-[var(--ink)] hover:bg-[#e7ecf3] active:scale-[0.97] touch-manipulation select-none transition-[background-color,transform]"
                  >
                    <LinkedInIcon />
                    <span>LinkedIn</span>
                  </a>
                </Magnet>
              </li>

              <li>
                <Magnet magnetStrength={6}>
                  <a
                    href={PROFILE.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[36px] sm:min-h-0 sm:h-8 items-center gap-1.5 rounded-lg bg-[#f3f5f8] px-3 sm:px-2.5 text-xs font-medium text-[var(--ink)] hover:bg-[#e7ecf3] active:scale-[0.97] touch-manipulation select-none transition-[background-color,transform]"
                  >
                    <GitHubIcon />
                    <span>GitHub</span>
                  </a>
                </Magnet>
              </li>

              <li>
                <Magnet magnetStrength={6}>
                  <a
                    href={PROFILE.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[36px] sm:min-h-0 sm:h-8 items-center gap-1.5 rounded-lg bg-[#f3f5f8] px-3 sm:px-2.5 text-xs font-medium text-[var(--ink)] hover:bg-[#e7ecf3] active:scale-[0.97] touch-manipulation select-none transition-[background-color,transform]"
                  >
                    <WhatsAppIcon />
                    <span>WhatsApp</span>
                  </a>
                </Magnet>
              </li>

              <li>
                <Magnet magnetStrength={6}>
                  <button
                    type="button"
                    onClick={openContact}
                    className="inline-flex min-h-[36px] sm:min-h-0 sm:h-8 items-center gap-1.5 rounded-lg bg-[#f3f5f8] px-3 sm:px-2.5 text-xs font-medium text-[var(--ink)] hover:bg-[#e7ecf3] active:scale-[0.97] touch-manipulation select-none transition-[background-color,transform]"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Email</span>
                  </button>
                </Magnet>
              </li>

              {PROFILE.cvUrl && (
                <li>
                  <Magnet magnetStrength={6}>
                    <a
                      href={PROFILE.cvUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[36px] sm:min-h-0 sm:h-8 items-center gap-1.5 rounded-lg bg-[#f3f5f8] px-3 sm:px-2.5 text-xs font-medium text-[var(--ink)] hover:bg-[#e7ecf3] active:scale-[0.97] touch-manipulation select-none transition-[background-color,transform]"
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>CV</span>
                    </a>
                  </Magnet>
                </li>
              )}

              <li className="inline-flex min-h-[32px] sm:h-8 items-center gap-1.5 pl-0.5 sm:pl-1.5 text-xs text-[var(--ink-muted)]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                <span className="font-medium text-[var(--ink)]">
                  {pick({ en: 'Available', id: 'Tersedia' })}
                </span>
                <span className="text-[var(--ink-faint)]">
                  {pick({ en: 'for projects', id: 'untuk proyek' })}
                </span>
              </li>
            </ul>
          </div>

          {/* Column 2: Clean Site Links (compact horizontal wrap on mobile, vertical stack on desktop) */}
          <nav
            aria-label={pick({ en: 'Footer navigation', id: 'Navigasi footer' })}
            className="lg:col-span-2 lg:pt-1"
          >
            <ul className="flex flex-wrap items-center gap-x-5 gap-y-1.5 lg:block lg:space-y-2 text-[14px] font-medium text-[var(--ink)]">
              <li>
                <Link
                  to="/#work"
                  onClick={(e) => handleSamePageLink(e, '/#work')}
                  className="inline-flex items-center py-1 lg:py-0 hover:text-[#0077d4] touch-manipulation transition-colors"
                >
                  {pick(PROFILE.nav.work)}
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  onClick={(e) => handleSamePageLink(e, '/about')}
                  className="inline-flex items-center py-1 lg:py-0 hover:text-[#0077d4] touch-manipulation transition-colors"
                >
                  {pick(PROFILE.nav.about)}
                </Link>
              </li>
              <li>
                <Link
                  to="/#github"
                  onClick={(e) => handleSamePageLink(e, '/#github')}
                  className="inline-flex items-center py-1 lg:py-0 hover:text-[#0077d4] touch-manipulation transition-colors"
                >
                  GitHub
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleBackToTop}
                  className="inline-flex items-center py-1 lg:py-0 text-[var(--ink-muted)] hover:text-[var(--ink)] touch-manipulation transition-colors"
                >
                  {pick({ en: 'Back to top', id: 'Ke atas' })}
                </button>
              </li>
            </ul>
          </nav>

          {/* Column 3: Local Purwokerto Time Only (clean, focused) */}
          <div className="lg:col-span-4 lg:pt-1 lg:flex lg:justify-end">
            <div
              aria-label={pick({ en: 'Local time in Purwokerto', id: 'Waktu lokal Purwokerto' })}
              className="inline-flex max-w-full flex-wrap items-center gap-x-2.5 gap-y-1 sm:gap-3 rounded-full border border-[var(--line-faded)] bg-[#f6f8fb] px-3.5 py-2 text-[13px] font-medium text-[var(--ink)] tabular-nums"
            >
              <span className="inline-flex items-center justify-center text-[#0077d4]" aria-hidden="true">
                {clock.isDay ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </span>
              <span className="font-semibold">Purwokerto, ID</span>
              <time>{clock.time}</time>
              <span className="text-xs text-[var(--ink-faint)]">GMT+7</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Sunken Hatched Knight Helmet Nestled in Underwater 4-Color Azure Pixel Coral Reef */}
      <UnderwaterReefScene />
    </footer>
  );
}
