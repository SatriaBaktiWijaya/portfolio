import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Mail, Moon, Sun } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useLang } from '@/context/LangContext';
import { PROFILE } from '@/data/profile';
import { useContactModal } from '@/components/layout/ContactModal';
import { Magnet } from '@/components/reactbits/Magnet';
import {
  KNIGHT_HELMET_FRONT_PATH,
  KNIGHT_HELMET_PATH,
} from '@/components/craft/SatriaKnightMark';

interface ClockCity {
  id: string;
  label: string;
  timeZone: string;
  isHome?: boolean;
}

const FOOTER_CITIES: ClockCity[] = [
  { id: 'purwokerto', label: 'Purwokerto, ID', timeZone: 'Asia/Jakarta', isHome: true },
  { id: 'london', label: 'London, UK', timeZone: 'Europe/London' },
  { id: 'sf', label: 'San Francisco, US', timeZone: 'America/Los_Angeles' },
];

interface CityClockReading {
  id: string;
  label: string;
  time: string;
  gmt: string;
  isDay: boolean;
  isHome?: boolean;
}

function readCityClocks(): CityClockReading[] {
  const now = new Date();
  return FOOTER_CITIES.map((city) => {
    const time = new Intl.DateTimeFormat('en-GB', {
      timeZone: city.timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(now);

    const hourStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: city.timeZone,
      hour: '2-digit',
      hour12: false,
    }).format(now);
    const hour = Number.parseInt(hourStr, 10);

    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: city.timeZone,
      timeZoneName: 'shortOffset',
    }).formatToParts(now);
    const rawOffset = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
    const gmt = rawOffset === 'GMT' ? 'GMT+0' : rawOffset;

    return {
      id: city.id,
      label: city.label,
      time,
      gmt,
      isDay: hour >= 6 && hour < 18,
      isHome: city.isHome,
    };
  });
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

const HELMET_SPRING = {
  type: 'spring' as const,
  duration: 0.42,
  bounce: 0.12,
};

export function Footer() {
  const { pick } = useLang();
  const { openContact } = useContactModal();
  const shouldReduceMotion = useReducedMotion();
  const hatchId = useId();
  const [clocks, setClocks] = useState<CityClockReading[]>(readCityClocks);
  const [helmetHovered, setHelmetHovered] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setClocks(readCityClocks());
      }
    }, 10000);
    return () => window.clearInterval(id);
  }, []);

  const lookForward = !shouldReduceMotion && helmetHovered;

  return (
    <footer
      aria-label={pick({ en: 'Site footer', id: 'Footer situs' })}
      className="relative overflow-hidden bg-white pt-14 sm:pt-20"
    >
      {/* Top 3-Column Editorial Band */}
      <div className="relative z-10 mx-auto max-w-[1200px] px-6 sm:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
          {/* Column 1: Signature Serif Name + Social Pills */}
          <div className="lg:col-span-6">
            <h2
              className="font-display italic font-normal leading-[0.98] tracking-[-0.02em] text-[var(--ink)]"
              style={{ fontSize: 'clamp(2.85rem, 5.2vw, 4.35rem)' }}
            >
              Satria
              <br />
              Bakti Wijaya
            </h2>

            <ul
              aria-label={pick({ en: 'Elsewhere', id: 'Tautan lain' })}
              className="mt-7 flex flex-wrap items-center gap-2"
            >
              <li>
                <Magnet magnetStrength={6}>
                  <a
                    href={PROFILE.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#f3f5f8] px-2.5 text-xs font-medium text-[var(--ink)] hover:bg-[#e7ecf3] transition-colors"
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
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#f3f5f8] px-2.5 text-xs font-medium text-[var(--ink)] hover:bg-[#e7ecf3] transition-colors"
                  >
                    <GitHubIcon />
                    <span>GitHub</span>
                  </a>
                </Magnet>
              </li>

              <li>
                <Magnet magnetStrength={6}>
                  <button
                    type="button"
                    onClick={openContact}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#f3f5f8] px-2.5 text-xs font-medium text-[var(--ink)] hover:bg-[#e7ecf3] transition-colors"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Email</span>
                  </button>
                </Magnet>
              </li>

              {PROFILE.cvUrl && (
                <li>
                  <a
                    href={PROFILE.cvUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#f3f5f8] px-2.5 text-xs font-medium text-[var(--ink)] hover:bg-[#e7ecf3] transition-colors"
                  >
                    <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>CV</span>
                  </a>
                </li>
              )}

              <li className="inline-flex h-8 items-center gap-1.5 pl-1.5 text-xs text-[var(--ink-muted)]">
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

          {/* Column 2: Clean Vertical Site Links */}
          <nav
            aria-label={pick({ en: 'Footer navigation', id: 'Navigasi footer' })}
            className="lg:col-span-2 lg:pt-1"
          >
            <ul className="space-y-2.5 text-[14px] font-medium text-[var(--ink)]">
              <li>
                <Link to="/#work" className="hover:text-[#0077d4] transition-colors">
                  {pick(PROFILE.nav.work)}
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#0077d4] transition-colors">
                  {pick(PROFILE.nav.about)}
                </Link>
              </li>
              <li>
                <Link to="/#github" className="hover:text-[#0077d4] transition-colors">
                  GitHub
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors"
                >
                  {pick({ en: 'Back to top', id: 'Ke atas' })}
                </button>
              </li>
            </ul>
          </nav>

          {/* Column 3: Live 3-City Timezone Clocks (Active home city highlighted) */}
          <ul
            aria-label={pick({ en: 'Local times', id: 'Waktu lokal' })}
            className="lg:col-span-4 lg:pt-1 space-y-2.5 text-[13.5px] tabular-nums"
          >
            {clocks.map((city) => (
              <li
                key={city.id}
                className={`grid grid-cols-[16px_minmax(0,1fr)_auto_auto] items-center gap-x-3 ${
                  city.isHome
                    ? 'font-semibold text-[var(--ink)]'
                    : 'font-normal text-[var(--ink-faint)]'
                }`}
              >
                <span className="inline-flex items-center justify-center" aria-hidden="true">
                  {city.isDay ? (
                    <Sun className="h-3.5 w-3.5" />
                  ) : (
                    <Moon className="h-3.5 w-3.5" />
                  )}
                </span>
                <span className="whitespace-nowrap">{city.label}</span>
                <time>{city.time}</time>
                <span className="min-w-[52px] text-right">{city.gmt}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Giant 45° Diagonal Azure-Blue Hatched Knight Helmet Artwork Bleeding Into Bottom Edge */}
      <div className="relative mt-8 sm:mt-10 flex justify-center pointer-events-none select-none">
        <div
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setHelmetHovered(true);
          }}
          onPointerLeave={() => setHelmetHovered(false)}
          className="pointer-events-auto w-[min(88vw,460px)] sm:w-[540px] lg:w-[600px] leading-none"
        >
          <svg
            viewBox="70 36 400 358"
            className="block w-full h-auto"
            aria-hidden="true"
          >
            <defs>
              <pattern
                id={hatchId}
                width="6.5"
                height="6.5"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="6.5"
                  stroke="#1aa3ff"
                  strokeWidth="2.4"
                />
              </pattern>
            </defs>

            <motion.path
              fillRule="evenodd"
              fill={`url(#${hatchId})`}
              initial={false}
              animate={{ d: lookForward ? KNIGHT_HELMET_FRONT_PATH : KNIGHT_HELMET_PATH }}
              transition={HELMET_SPRING}
            />
          </svg>
        </div>
      </div>
    </footer>
  );
}
