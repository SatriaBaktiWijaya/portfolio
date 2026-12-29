import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import { useLang, type LocalizedText } from '@/context/LangContext';
import { useContactModal } from '@/components/layout/ContactModal';
import { SatriaKnightMark } from '@/components/craft/SatriaKnightMark';
import { LaunchArrow } from '@/components/craft/LaunchArrow';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';
import { TiltGlareCard } from '@/components/reactbits/TiltGlareCard';
import { FadeContent } from '@/components/reactbits/FadeContent';
import {
  ImpactNumbersCard,
  MiniVinylPlayerCard,
  PocketKingdomCard,
  PurwokertoMapCard,
} from '@/components/craft/AboutBentoWidgets';

interface BentoPhoto {
  src: string;
  alt: LocalizedText;
}

interface CertificateSlide extends BentoPhoto {
  badge: LocalizedText;
  caption: LocalizedText;
}

interface LightboxState {
  photos: BentoPhoto[];
  index: number;
  caption: LocalizedText;
  captions?: LocalizedText[];
}

/** Tiny 4-color Azure pixel-art postage stamp echoing our portfolio's sky world */
function PixelSkyStamp() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-2.5 -right-2.5 z-20 rotate-[7deg] rounded-[4px] bg-white p-1.5 shadow-[0_6px_16px_rgba(11,13,16,0.12)] border border-dashed border-[#57c1ff]"
    >
      <svg
        viewBox="0 0 24 18"
        width={48}
        height={36}
        shapeRendering="crispEdges"
        className="block rounded-[2px]"
      >
        <rect width="24" height="18" fill="#57c1ff" />
        <rect y="0" width="24" height="5" fill="#0099ff" />
        <rect x="2" y="5" width="4" height="2" fill="#0099ff" />
        <rect x="10" y="5" width="6" height="2" fill="#0099ff" />
        <rect x="19" y="5" width="3" height="2" fill="#0099ff" />
        {/* Crisp pixel cloud */}
        <rect x="5" y="7" width="8" height="3" fill="#ffffff" />
        <rect x="7" y="5" width="4" height="2" fill="#ffffff" />
        <rect x="15" y="9" width="5" height="2" fill="#bce6ff" />
        {/* Tiny pixel horizon / mountain */}
        <rect x="0" y="13" width="24" height="5" fill="#bce6ff" />
        <rect x="11" y="11" width="5" height="2" fill="#0099ff" />
        <rect x="9" y="13" width="9" height="5" fill="#0099ff" />
        <rect x="13" y="9" width="2" height="2" fill="#ffffff" />
      </svg>
    </div>
  );
}

const FEATURED_CERTIFICATES: CertificateSlide[] = [
  {
    src: '/media/nasa-galactic-certificate.webp',
    alt: {
      en: '2026 NASA Space Apps Challenge Galactic Problem Solver Certificate for Satria Bakti Wijaya',
      id: 'Sertifikat Galactic Problem Solver NASA Space Apps Challenge 2026 atas nama Satria Bakti Wijaya',
    },
    badge: {
      en: 'NASA Space Apps 2026',
      id: 'NASA Space Apps 2026',
    },
    caption: {
      en: 'Galactic Problem Solver · ROTASI',
      id: 'Galactic Problem Solver · ROTASI',
    },
  },
  {
    src: '/media/etape-krenova-certificate.webp',
    alt: {
      en: 'Official Krenova Kabupaten Banyumas 2026 Finalist Certificate for ETAPE',
      id: 'Sertifikat Finalis Lomba Krenova Kabupaten Banyumas 2026 untuk ETAPE',
    },
    badge: {
      en: 'Finalist · Krenova 2026',
      id: 'Finalis · Krenova 2026',
    },
    caption: {
      en: 'Krenova Banyumas · ETAPE',
      id: 'Krenova Banyumas · ETAPE',
    },
  },
  {
    src: '/media/lks-juara1-certificate.webp',
    alt: {
      en: '1st Place Certificate LKS SMK Kabupaten Semarang 2024 in IT Software Solution for Business',
      id: 'Sertifikat Juara 1 LKS SMK Kabupaten Semarang 2024 bidang IT Software Solution for Business',
    },
    badge: {
      en: '1st Place · LKS SMK 2024',
      id: 'Juara 1 · LKS SMK 2024',
    },
    caption: {
      en: 'IT Software Solution · Semarang',
      id: 'IT Software Solution · Semarang',
    },
  },
];

/**
 * Auto-switching fanned 3-certificate deck matching the stacked photo card style.
 * Cycles automatically every 3.4s (pauses on hover/focus, offscreen, or reduced motion)
 * and supports manual click cycling + full lightbox zoom.
 */
function CertificateDeckCard({
  certificates,
  onInspect,
}: {
  certificates: CertificateSlide[];
  onInspect: (state: LightboxState) => void;
}) {
  const { pick } = useLang();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [frontIndex, setFrontIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const count = certificates.length;

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry?.isIntersecting ?? true),
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (paused || !inView || count <= 1) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setFrontIndex((prev) => (prev + 1) % count);
      }
    }, 3400);

    return () => window.clearInterval(timer);
  }, [paused, inView, count]);

  const active = certificates[frontIndex];
  const layers = certificates.map((cert, idx) => ({
    cert,
    offset: (idx - frontIndex + count) % count,
  }));
  layers.sort((a, b) => b.offset - a.offset);

  const openLightbox = () => {
    onInspect({
      photos: certificates.map((c) => ({ src: c.src, alt: c.alt })),
      index: frontIndex,
      caption: active.caption,
      captions: certificates.map((c) => c.caption),
    });
  };

  return (
    <SpotlightCard className="group grid sm:block w-full flex-1 min-h-[340px] sm:flex-none sm:min-h-0 sm:aspect-square rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-4 sm:p-6 transition-colors hover:border-[var(--line-strong)]">
      <div
        ref={cardRef}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') setPaused(true);
        }}
        onPointerLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setPaused(false);
          }
        }}
        className="flex h-full w-full flex-col items-center justify-between"
      >
      {/* Dynamic top badge matching active certificate */}
      <span className="relative z-20 inline-flex items-center rounded-full border border-[#bce6ff] bg-[#e8f6ff] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#0077d4]">
        {pick(active.badge)}
      </span>

      {/* Zoom trigger (always subtly visible on touch devices, hover-revealed on desktop) */}
      <button
        type="button"
        onClick={openLightbox}
        aria-label={pick({ en: 'Inspect certificate larger', id: 'Perbesar sertifikat' })}
        className="absolute right-3 top-3 sm:right-3.5 sm:top-3.5 z-30 inline-flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-white/92 text-[var(--ink-muted)] border border-[var(--line-faded)] opacity-85 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 hover:text-[var(--ink)] active:scale-95 touch-manipulation transition-[opacity,color,transform] shadow-xs"
      >
        <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {/* Auto-switching fanned landscape certificate stack */}
      <div className="relative flex-1 w-full flex items-center justify-center py-2">
        <button
          type="button"
          onClick={() => setFrontIndex((prev) => (prev + 1) % count)}
          aria-label={pick({
            en: `Switch certificate (${frontIndex + 1} of ${count})`,
            id: `Ganti sertifikat (${frontIndex + 1} dari ${count})`,
          })}
          className="relative w-[84%] aspect-[4/3] touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-ring)] rounded-xl"
        >
          {layers.map(({ cert, offset }) => {
            const isFront = offset === 0;
            const rot = offset === 0 ? -1.5 : offset === 1 ? 5.5 : -6.5;
            const tx = offset === 0 ? 0 : offset === 1 ? 8 : -8;
            const ty = offset === 0 ? 0 : offset === 1 ? 5 : 7;
            const sc = offset === 0 ? 1 : offset === 1 ? 0.94 : 0.89;

            return (
              <div
                key={cert.src}
                style={{
                  transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`,
                  zIndex: count - offset,
                }}
                className={`absolute inset-0 overflow-hidden rounded-xl border border-[var(--line-faded)] bg-white p-1 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isFront
                    ? 'shadow-[0_12px_28px_rgba(11,13,16,0.14)] group-hover:scale-[1.02]'
                    : 'shadow-[0_6px_16px_rgba(11,13,16,0.08)]'
                }`}
              >
                <img
                  src={cert.src}
                  alt={pick(cert.alt)}
                  loading="lazy"
                  className="h-full w-full rounded-lg object-cover"
                />
              </div>
            );
          })}
        </button>
      </div>

      {/* Stack dots + active certificate caption */}
      <div className="relative z-20 mt-1 flex flex-col items-center gap-1.5 text-center">
        <div className="flex items-center gap-1" aria-hidden="true">
          {certificates.map((c, i) => (
            <span
              key={c.src}
              className={`h-1 rounded-full transition-all duration-300 ${
                i === frontIndex ? 'w-4 bg-[#0099ff]' : 'w-1.5 bg-slate-300'
              }`}
            />
          ))}
        </div>
        <p className="max-w-[260px] text-xs sm:text-[13px] leading-snug text-[var(--ink-muted)]">
          {pick(active.caption)}
        </p>
      </div>
      </div>
    </SpotlightCard>
  );
}

/**
 * Interactive fanned photo deck inspired by andreas.vision/about:
 * Back cards peek gently behind the front portrait; clicking cycles the stack smoothly.
 */
function PhotoDeckCard({
  photos,
  caption,
  onInspect,
}: {
  photos: BentoPhoto[];
  caption: LocalizedText;
  onInspect: (state: LightboxState) => void;
}) {
  const { pick } = useLang();
  const [frontIndex, setFrontIndex] = useState(0);
  const count = photos.length;

  const cycleNext = () => {
    if (count > 1) {
      setFrontIndex((prev) => (prev + 1) % count);
    } else {
      onInspect({ photos, index: 0, caption });
    }
  };

  // Order layers back-to-front so active card sits cleanly on top
  const layers = photos.map((photo, idx) => {
    const offset = (idx - frontIndex + count) % count;
    return { photo, idx, offset };
  });

  // Sort highest offset first (furthest back rendered first)
  layers.sort((a, b) => b.offset - a.offset);

  return (
    <SpotlightCard className="group grid sm:block w-full flex-1 min-h-[340px] sm:flex-none sm:min-h-0 sm:aspect-square rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-4 sm:p-6 transition-colors hover:border-[var(--line-strong)]">
      <div className="flex h-full w-full flex-col items-center justify-between">
      {/* Subtle zoom trigger (visible on touch, hover-revealed on desktop) */}
      <button
        type="button"
        onClick={() => onInspect({ photos, index: frontIndex, caption })}
        aria-label={pick({ en: 'View photo larger', id: 'Perbesar foto' })}
        className="absolute right-3 top-3 sm:right-3.5 sm:top-3.5 z-30 inline-flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-white/92 text-[var(--ink-muted)] border border-[var(--line-faded)] opacity-85 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 hover:text-[var(--ink)] active:scale-95 touch-manipulation transition-[opacity,color,transform] shadow-xs"
      >
        <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {/* Interactive stacked photo deck */}
      <div className="relative flex-1 w-full flex items-center justify-center py-1">
        <button
          type="button"
          onClick={cycleNext}
          aria-label={
            count > 1
              ? pick({
                  en: `Cycle photo stack (${frontIndex + 1} of ${count})`,
                  id: `Ganti foto tumpukan (${frontIndex + 1} dari ${count})`,
                })
              : pick({ en: 'Open photo', id: 'Buka foto' })
          }
          className="relative w-[62%] h-[84%] max-w-[200px] touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-ring)] rounded-[18px]"
        >
          {layers.map(({ photo, offset }) => {
            const isFront = offset === 0;
            const rot =
              offset === 0
                ? 0
                : offset === 1
                  ? 7
                  : offset === 2
                    ? -7
                    : offset % 2 === 0
                      ? -10
                      : 10;
            const tx =
              offset === 0 ? 0 : offset === 1 ? 10 : offset === 2 ? -10 : offset % 2 === 0 ? -14 : 14;
            const ty = offset === 0 ? 0 : Math.min(offset * 3, 7);
            const sc = Math.max(0.86, 1 - offset * 0.05);

            return (
              <div
                key={photo.src}
                style={{
                  transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`,
                  zIndex: count - offset,
                }}
                className={`absolute inset-0 overflow-hidden rounded-[18px] border-2 border-white bg-slate-200 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isFront
                    ? 'shadow-[0_12px_28px_rgba(11,13,16,0.14)] group-hover:-translate-y-0.5'
                    : 'shadow-[0_6px_16px_rgba(11,13,16,0.08)]'
                }`}
              >
                <img
                  src={photo.src}
                  alt={pick(photo.alt)}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
            );
          })}
        </button>
      </div>

      {/* Caption + tiny stack dots */}
      <div className="relative z-20 mt-2 flex flex-col items-center gap-1.5 text-center">
        {count > 1 && (
          <div className="flex items-center gap-1" aria-hidden="true">
            {photos.map((p, i) => (
              <span
                key={p.src}
                className={`h-1 rounded-full transition-all duration-200 ${
                  i === frontIndex ? 'w-4 bg-[#0099ff]' : 'w-1.5 bg-slate-300'
                }`}
              />
            ))}
          </div>
        )}
        <p className="max-w-[260px] text-xs sm:text-[13px] leading-snug text-[var(--ink-muted)]">
          {pick(caption)}
        </p>
      </div>
      </div>
    </SpotlightCard>
  );
}

const BENTO_SLOT_CLASS =
  'w-[84vw] max-w-[330px] shrink-0 snap-center sm:w-auto sm:max-w-none flex flex-col';

function BentoCardSlot({
  isCompact,
  delay,
  y,
  children,
}: {
  isCompact: boolean;
  delay: number;
  y: number;
  children: ReactNode;
}) {
  if (isCompact) {
    return <div className={BENTO_SLOT_CLASS}>{children}</div>;
  }
  return (
    <FadeContent delay={delay} y={y} className={BENTO_SLOT_CLASS}>
      {children}
    </FadeContent>
  );
}

export function AboutBentoGrid() {
  const { pick } = useLang();
  const { openContact } = useContactModal();
  const [helmetHovered, setHelmetHovered] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const [isCompact, setIsCompact] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = (e: MediaQueryListEvent) => setIsCompact(e.matches);
    setIsCompact(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightbox(null);
      } else if (e.key === 'ArrowRight' && lightbox.photos.length > 1) {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.photos.length } : null,
        );
      } else if (e.key === 'ArrowLeft' && lightbox.photos.length > 1) {
        setLightbox((prev) =>
          prev
            ? { ...prev, index: (prev.index - 1 + prev.photos.length) % prev.photos.length }
            : null,
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const activePhoto = lightbox ? lightbox.photos[lightbox.index] : null;

  return (
    <>
      <section aria-label={pick({ en: 'Life and snapshots', id: 'Galeri dan cerita singkat' })}>
        {/* Compact mobile header strip for horizontal snap Bento Deck */}
        <div className="flex sm:hidden items-center justify-between mb-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-faint)]">
            {pick({ en: 'Snapshots & Toys', id: 'Galeri & Mainan' })}
          </h2>
          <span aria-hidden="true" className="text-xs font-medium text-[#0077d4]">
            {pick({ en: 'Swipe →', id: 'Geser →' })}
          </span>
        </div>

        <div className="flex items-stretch overflow-x-auto snap-x snap-mandatory gap-3.5 pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-6 no-scrollbar">
          {/* Card 1: Portrait + Azure Pixel Sky Backdrop + Postage Stamp + Tilted Sticky Note */}
          <BentoCardSlot isCompact={isCompact} delay={0} y={20}>
            <SpotlightCard className="grid sm:block w-full flex-1 min-h-[340px] sm:flex-none sm:min-h-0 sm:aspect-square rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-5 sm:p-6 transition-colors hover:border-[var(--line-strong)]">
            <div className="flex h-full w-full items-center justify-center">
              <TiltGlareCard maxTilt={3.2} className="w-[76%] sm:w-[74%] aspect-square rounded-[20px]">
                <div className="relative h-full w-full rounded-[20px] bg-[#57c1ff] shadow-[0_10px_24px_rgba(0,153,255,0.16)] overflow-visible">
              {/* Crisp 4-color Azure pixel sky clouds behind transparent portrait cutout */}
              <div className="absolute inset-0 overflow-hidden rounded-[20px]" aria-hidden="true">
                <svg
                  viewBox="0 0 80 80"
                  preserveAspectRatio="xMidYMid slice"
                  shapeRendering="crispEdges"
                  className="h-full w-full"
                >
                  <rect width="80" height="80" fill="#57c1ff" />
                  <rect y="0" width="80" height="16" fill="#0099ff" />
                  <rect x="6" y="16" width="14" height="4" fill="#0099ff" />
                  <rect x="34" y="16" width="18" height="4" fill="#0099ff" />
                  <rect x="62" y="16" width="12" height="4" fill="#0099ff" />
                  <rect y="54" width="80" height="26" fill="#bce6ff" />
                  {/* Fluffy pixel clouds */}
                  <rect x="6" y="24" width="20" height="6" fill="#ffffff" />
                  <rect x="10" y="20" width="12" height="4" fill="#ffffff" />
                  <rect x="52" y="34" width="22" height="6" fill="#ffffff" />
                  <rect x="56" y="30" width="12" height="4" fill="#ffffff" />
                  <rect x="12" y="46" width="14" height="4" fill="#bce6ff" />
                </svg>
                <img
                  src="/media/satria-portrait.png"
                  alt="Satria Bakti Wijaya"
                  loading="lazy"
                  className="absolute right-0 bottom-0 h-[92%] w-auto translate-x-3 object-contain object-bottom drop-shadow-[0_6px_14px_rgba(11,13,16,0.18)]"
                />
              </div>

              {/* Pixel Azure postage stamp */}
              <PixelSkyStamp />

              {/* Tilted warm sticky note overlapping bottom-left shoulder without covering face or clipping */}
              <div className="absolute -bottom-3 -left-3 sm:-bottom-5 sm:-left-5 z-20 w-[62%] sm:w-[56%] max-w-[156px] sm:max-w-[162px] -rotate-[4deg] rounded-[4px] bg-[#fef1b3] px-2.5 py-2 sm:px-3 sm:py-2 shadow-[0_8px_20px_rgba(11,13,16,0.12)] border border-[#ead98a]/70">
                <p className="font-display italic font-medium text-[13px] sm:text-[14px] leading-[1.2] text-[#2b2412]">
                  {pick({
                    en: 'Communities, websites & a little content. Ship it ;)',
                    id: 'Komunitas, website & sedikit konten. Gas ship ;)',
                  })}
                </p>
              </div>
                </div>
              </TiltGlareCard>
            </div>
          </SpotlightCard>
          </BentoCardSlot>

          {/* Card 2: Auto-switching 3-Certificate Deck (NASA, Krenova ETAPE, LKS Juara 1) */}
          <BentoCardSlot isCompact={isCompact} delay={0.07} y={20}>
            <CertificateDeckCard
              certificates={FEATURED_CERTIFICATES}
              onInspect={setLightbox}
            />
          </BentoCardSlot>

          {/* Card 3: Community & Stage Deck */}
          <BentoCardSlot isCompact={isCompact} delay={0.14} y={20}>
            <PhotoDeckCard
              photos={[
                {
                  src: '/media/beyond-02.webp',
                  alt: {
                    en: 'Building developer sessions with the GDGoC TUP crew',
                    id: 'Sesi komunitas bersama tim GDGoC Telkom University Purwokerto',
                  },
                },
                {
                  src: '/media/beyond-01.webp',
                  alt: {
                    en: 'Presenting a live software project on stage at campus',
                    id: 'Mempresentasikan proyek langsung di depan peserta pameran kampus',
                  },
                },
                {
                  src: '/media/beyond-03.webp',
                  alt: {
                    en: 'Innovation to Impact exhibition booth with lecturers and ETAPE demo',
                    id: 'Booth pameran Innovation to Impact bersama dosen dan demo ETAPE',
                  },
                },
              ]}
              caption={{
                en: 'GDGoC TUP & campus demo days',
                id: 'GDGoC TUP & demo kampus',
              }}
              onInspect={setLightbox}
            />
          </BentoCardSlot>

          {/* Card 4: Live Purwokerto Map + WIB Clock */}
          <BentoCardSlot isCompact={isCompact} delay={0} y={22}>
            <PurwokertoMapCard />
          </BentoCardSlot>

          {/* Card 5: Impact "By the Numbers" */}
          <BentoCardSlot isCompact={isCompact} delay={0.07} y={22}>
            <ImpactNumbersCard />
          </BentoCardSlot>

          {/* Card 6: Pocket Kingdom (Mini Interactive 4-Color Azure Pixel Toy) */}
          <BentoCardSlot isCompact={isCompact} delay={0.14} y={22}>
            <PocketKingdomCard />
          </BentoCardSlot>

          {/* Card 7: On Repeat / Interactive Mini Vinyl Player */}
          <BentoCardSlot isCompact={isCompact} delay={0} y={22}>
            <MiniVinylPlayerCard />
          </BentoCardSlot>

          {/* Card 8: Knight Helmet Brand Mark Story */}
          <BentoCardSlot isCompact={isCompact} delay={0.07} y={22}>
            <SpotlightCard className="grid sm:block w-full flex-1 min-h-[340px] sm:flex-none sm:min-h-0 sm:aspect-square rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-5 sm:p-6 transition-colors hover:border-[var(--line-strong)]">
              <button
                type="button"
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') setHelmetHovered(true);
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === 'mouse') setHelmetHovered(false);
                }}
                onClick={() => setHelmetHovered((prev) => !prev)}
                aria-label={pick({
                  en: 'Toggle knight helmet mark pose',
                  id: 'Ubah arah logo helm ksatria',
                })}
                className="flex h-full w-full flex-col items-center justify-between gap-2 touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] rounded-[18px]"
              >
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-[#0099ff] scale-90 sm:scale-100">
                    <SatriaKnightMark size={118} lookForward={helmetHovered} />
                  </div>
                </div>

                <p className="px-2 text-center text-xs leading-snug text-balance text-[var(--ink-faint)]">
                  {pick({
                    en: 'Knight mark, straight from my name: Satria. lol',
                    id: 'Logo ksatria, dari namaku: Satria. wkwk',
                  })}
                </p>
              </button>
            </SpotlightCard>
          </BentoCardSlot>

          {/* Card 9: Quick Snapshot / Currently Card */}
          <BentoCardSlot isCompact={isCompact} delay={0.14} y={22}>
            <SpotlightCard className="grid sm:block w-full flex-1 min-h-[340px] sm:flex-none sm:min-h-0 sm:aspect-square rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-4 sm:p-5 lg:p-6 transition-colors hover:border-[var(--line-strong)]">
            <div className="flex h-full w-full flex-col items-center justify-center">
            <div className="w-full h-full rounded-[18px] bg-white border border-[var(--line-faded)] shadow-[0_8px_24px_rgba(11,13,16,0.05)] overflow-hidden flex flex-col justify-between">
              {/* Mini 4-color Azure pixel horizon bar */}
              <div className="h-4 sm:h-5 w-full overflow-hidden shrink-0" aria-hidden="true">
                <svg
                  viewBox="0 0 120 10"
                  preserveAspectRatio="none"
                  shapeRendering="crispEdges"
                  className="h-full w-full block"
                >
                  <rect width="120" height="10" fill="#bce6ff" />
                  <rect width="120" height="4" fill="#57c1ff" />
                  <rect x="0" y="0" width="120" height="2" fill="#0099ff" />
                  <rect x="14" y="3" width="18" height="3" fill="#ffffff" />
                  <rect x="64" y="4" width="22" height="3" fill="#ffffff" />
                  <rect x="98" y="2" width="12" height="2" fill="#ffffff" />
                </svg>
              </div>

              <div className="p-3.5 sm:p-4 lg:p-5 flex-1 flex flex-col justify-between min-h-0">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0077d4]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0099ff]" aria-hidden="true" />
                    {pick({ en: 'Right now', id: 'Saat ini' })}
                  </span>
                  <dl className="mt-2 space-y-1.5 sm:mt-2.5 sm:space-y-2.5 text-xs">
                    <div>
                      <dt className="text-[var(--ink-faint)]">
                        {pick({ en: 'Studying', id: 'Kuliah' })}
                      </dt>
                      <dd className="font-medium text-[var(--ink)]">
                        {pick({
                          en: 'Software Eng. · TUP',
                          id: 'RPL · TUP',
                        })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--ink-faint)]">
                        {pick({ en: 'Focus', id: 'Fokus' })}
                      </dt>
                      <dd className="font-medium text-[var(--ink)]">
                        {pick({
                          en: 'Community · Web · a bit of Content',
                          id: 'Komunitas · Web · sedikit Konten',
                        })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--ink-faint)]">
                        {pick({ en: 'Status', id: 'Status' })}
                      </dt>
                      <dd className="font-medium text-[var(--ink)]">
                        {pick({
                          en: 'Open for collabs',
                          id: 'Terbuka kolaborasi',
                        })}
                      </dd>
                    </div>
                  </dl>
                </div>

                <button
                  type="button"
                  onClick={openContact}
                  className="launch-arrow-group mt-2.5 inline-flex w-full min-h-[42px] sm:min-h-[38px] items-center justify-between rounded-full bg-[#0b0d10] px-4 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 active:scale-[0.98] touch-manipulation select-none transition-[background-color,transform]"
                >
                  <span>{pick({ en: 'Say hi', id: 'Sapa saya' })}</span>
                  <LaunchArrow className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            </div>
          </SpotlightCard>
          </BentoCardSlot>
        </div>
      </section>

      {/* Shared Lightbox Modal for inspecting Bento photos & certificate */}
      {lightbox && activePhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={pick(activePhoto.alt)}
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[860px] rounded-2xl bg-white p-2.5 sm:p-3 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label={pick({ en: 'Close preview', id: 'Tutup pratinjau' })}
              className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/85 active:scale-95 touch-manipulation transition-[background-color,transform]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="relative overflow-hidden rounded-xl bg-slate-950">
              <img
                src={activePhoto.src}
                alt={pick(activePhoto.alt)}
                className="max-h-[70dvh] w-full object-contain"
              />

              {lightbox.photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev
                          ? {
                              ...prev,
                              index: (prev.index - 1 + prev.photos.length) % prev.photos.length,
                            }
                          : null,
                      )
                    }
                    aria-label={pick({ en: 'Previous photo', id: 'Foto sebelumnya' })}
                    className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 active:scale-95 touch-manipulation transition-[background-color,transform]"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev ? { ...prev, index: (prev.index + 1) % prev.photos.length } : null,
                      )
                    }
                    aria-label={pick({ en: 'Next photo', id: 'Foto berikutnya' })}
                    className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 active:scale-95 touch-manipulation transition-[background-color,transform]"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 px-2 pt-2.5 pb-1">
              <p className="text-xs sm:text-sm text-[var(--ink-muted)]">
                {pick(lightbox.captions?.[lightbox.index] ?? lightbox.caption)}
              </p>
              {lightbox.photos.length > 1 && (
                <span className="shrink-0 text-xs font-medium text-[var(--ink-faint)]">
                  {lightbox.index + 1} / {lightbox.photos.length}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
