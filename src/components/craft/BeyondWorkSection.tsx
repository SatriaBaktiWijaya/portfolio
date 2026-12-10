import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import {
  BEYOND_LINKS,
  BEYOND_PHOTOS,
  type BeyondDepth,
  type BeyondLinkItem,
  type BeyondPhotoSlot,
} from '@/data/beyondWork';

function BrandGlyph({ id }: { id: BeyondLinkItem['id'] }) {
  switch (id) {
    case 'gdgoc':
      return (
        <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden="true">
          <path
            d="M6 4.2L2.4 8L6 11.8M10 4.2L13.6 8L10 11.8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'telkom':
      return (
        <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden="true">
          <path
            d="M8 2.4L14 5.5L8 8.6L2 5.5L8 2.4Z"
            fill="currentColor"
          />
          <path
            d="M4.2 7.4V10.8C4.2 11.8 5.9 12.8 8 12.8C10.1 12.8 11.8 11.8 11.8 10.8V7.4"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'groupy':
      return (
        <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden="true">
          <path d="M5.2 3.8L12.4 8L5.2 12.2V3.8Z" fill="currentColor" />
        </svg>
      );
  }
}

function InlineBrandLink({ item }: { item: BeyondLinkItem }) {
  return (
    <a
      href={item.href}
      target="_blank"
      rel="noreferrer"
      className="group inline-flex items-baseline gap-1 font-semibold text-[var(--ink)] transition-colors hover:text-[var(--sky-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] rounded"
    >
      <span
        aria-hidden="true"
        className="inline-flex h-[1.16em] w-[1.16em] shrink-0 translate-y-[0.14em] items-center justify-center rounded-[5px] bg-[#0b0d10] text-white transition-all duration-200 group-hover:bg-[var(--sky-deep)] group-hover:-translate-y-[0.02em]"
      >
        <BrandGlyph id={item.id} />
      </span>
      <span className="underline decoration-[var(--line-strong)] underline-offset-[3px] transition-colors group-hover:decoration-[var(--sky-deep)]">
        {item.label}
      </span>
    </a>
  );
}

function CollageCard({ slot, mobile = false }: { slot: BeyondPhotoSlot; mobile?: boolean }) {
  const depthStyle =
    !mobile && slot.depth === 'far'
      ? 'opacity-45 blur-[1.4px] border-black/5 shadow-sm'
      : !mobile && slot.depth === 'mid'
        ? 'opacity-92 border-black/8 shadow-[0_14px_34px_rgba(11,13,16,0.08)]'
        : 'opacity-100 border-black/10 shadow-[0_20px_48px_rgba(11,13,16,0.12)]';

  return (
    <div
      className={`group overflow-hidden border transition-transform duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] ${
        mobile ? 'relative aspect-[4/3] rounded-[22px]' : `absolute ${slot.desktopClass}`
      } ${depthStyle} ${
        slot.depth !== 'far' ? 'pointer-events-auto hover:-translate-y-1 hover:scale-[1.02]' : ''
      }`}
      style={{ background: slot.tint }}
    >
      {slot.src ? (
        <img
          src={slot.src}
          alt={slot.tag}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-[1.04]"
        />
      ) : (
        <div className="relative flex h-full w-full flex-col justify-between p-3.5 sm:p-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2.5 rounded-[14px] border border-dashed border-black/10"
          />
          <span className="relative z-10 font-mono-tech text-xs text-[var(--ink-faint)] tabular-nums">
            {slot.label}
          </span>
          <span className="relative z-10 inline-flex w-fit rounded-full bg-white/78 backdrop-blur-sm border border-black/8 px-2.5 py-0.5 font-mono-tech text-xs text-[var(--ink-muted)]">
            {slot.tag}
          </span>
        </div>
      )}
    </div>
  );
}

export function BeyondWorkSection() {
  const { lang, pick } = useLang();
  const sectionRef = useRef<HTMLElement | null>(null);
  const farRef = useRef<HTMLDivElement | null>(null);
  const midRef = useRef<HTMLDivElement | null>(null);
  const nearRef = useRef<HTMLDivElement | null>(null);

  // Subtle GPU depth parallax across the 3 collage tiers as you scroll past
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const progress = Math.max(
        -1,
        Math.min(1, (rect.top + rect.height / 2 - vh / 2) / (vh * 0.85)),
      );

      if (farRef.current) {
        farRef.current.style.transform = `translate3d(0, ${(progress * 12).toFixed(1)}px, 0)`;
      }
      if (midRef.current) {
        midRef.current.style.transform = `translate3d(0, ${(progress * 24).toFixed(1)}px, 0)`;
      }
      if (nearRef.current) {
        nearRef.current.style.transform = `translate3d(0, ${(progress * 38).toFixed(1)}px, 0)`;
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const byDepth = (depth: BeyondDepth) => BEYOND_PHOTOS.filter((p) => p.depth === depth);
  const mobilePhotos = BEYOND_PHOTOS.filter((p) => p.featuredOnMobile);

  return (
    <section
      ref={sectionRef}
      id="beyond"
      aria-label={pick({ en: 'Beyond work', id: 'Di luar proyek' })}
      className="relative mx-auto w-full max-w-[1320px] px-4 sm:px-8 pt-28 sm:pt-36 pb-8"
    >
      <div className="relative flex flex-col items-center justify-center md:min-h-[680px] lg:min-h-[760px]">
        {/* Desktop 3-tier organic photo collage framing the centered copy */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute inset-0 overflow-visible"
        >
          <div ref={farRef} className="absolute inset-0 z-[1] will-change-transform">
            {byDepth('far').map((slot) => (
              <CollageCard key={slot.id} slot={slot} />
            ))}
          </div>

          <div ref={midRef} className="absolute inset-0 z-[2] pointer-events-none will-change-transform">
            {byDepth('mid').map((slot) => (
              <CollageCard key={slot.id} slot={slot} />
            ))}
          </div>

          <div ref={nearRef} className="absolute inset-0 z-[3] pointer-events-none will-change-transform">
            {byDepth('near').map((slot) => (
              <CollageCard key={slot.id} slot={slot} />
            ))}
          </div>
        </div>

        {/* Centered Editorial Copy + Inline Brand-Badge Hyperlinks */}
        <div className="relative z-10 mx-auto max-w-[520px] text-center md:-mt-20 lg:-mt-24 px-4 py-6 rounded-3xl bg-white/72 md:bg-transparent backdrop-blur-[2px] md:backdrop-blur-none">
          <h2
            className="font-display italic font-medium leading-[0.98] tracking-[-0.025em] text-[var(--ink)] flex flex-col items-center"
            style={{ fontSize: 'clamp(3.25rem, 6.8vw, 5.5rem)' }}
          >
            <span className="inline-block border-b border-[var(--ink)]/75 pb-0.5">
              {pick({ en: 'Beyond', id: 'Di luar' })}
            </span>
            <span className="inline-block border-b border-[var(--ink)]/75 pb-1">
              {pick({ en: 'work', id: 'proyek' })}
            </span>
          </h2>

          <p className="mt-6 text-base leading-[1.8] text-[var(--ink-muted)] text-pretty">
            {lang === 'id' ? (
              <>
                Selalu bergerak, jarang diam. Aktif sebagai Co-Lead di{' '}
                <InlineBrandLink item={BEYOND_LINKS.gdgoc} />, kuliah S1 Software Engineering di{' '}
                <InlineBrandLink item={BEYOND_LINKS.telkom} />, dan ikut membuat video kreatif
                untuk <InlineBrandLink item={BEYOND_LINKS.groupy} />, diselingi kopi dan latihan di
                sela-selanya.
              </>
            ) : (
              <>
                Always moving, rarely still. Co-leading developer communities at{' '}
                <InlineBrandLink item={BEYOND_LINKS.gdgoc} />, studying Software Engineering at{' '}
                <InlineBrandLink item={BEYOND_LINKS.telkom} />, and making videos around{' '}
                <InlineBrandLink item={BEYOND_LINKS.groupy} />, with plenty of coffee and lifting in
                between.
              </>
            )}
          </p>

          {/* Paired CTA Pill (matches reference "More about me" + circular arrow) */}
          <div className="mt-7 inline-flex items-center gap-1.5">
            <Link
              to="/about"
              className="group inline-flex min-h-[44px] items-center rounded-full bg-[#0b0d10] px-5 py-2.5 text-base font-medium text-white transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            >
              {pick({ en: 'More about me', id: 'Lebih tentang saya' })}
            </Link>
            <Link
              to="/about"
              aria-label={pick({ en: 'Open about page', id: 'Buka halaman tentang' })}
              className="group inline-flex h-[44px] w-[44px] items-center justify-center rounded-full bg-[#0b0d10] text-white transition-transform duration-200 hover:bg-neutral-800 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            >
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        {/* Clean 2-column photo grid on mobile screens (< md) */}
        <div className="mt-8 grid w-full grid-cols-2 gap-3 md:hidden">
          {mobilePhotos.map((slot) => (
            <CollageCard key={slot.id} slot={slot} mobile />
          ))}
        </div>
      </div>
    </section>
  );
}
