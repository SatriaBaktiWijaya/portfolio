import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import { useLang, type LocalizedText } from '@/context/LangContext';
import { PROFILE } from '@/data/profile';
import { SatriaKnightMark } from '@/components/craft/SatriaKnightMark';
import { LaunchArrow } from '@/components/craft/LaunchArrow';

interface BentoPhoto {
  src: string;
  alt: LocalizedText;
}

interface LightboxState {
  photos: BentoPhoto[];
  index: number;
  caption: LocalizedText;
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
    <div className="group relative aspect-square rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-5 sm:p-6 flex flex-col items-center justify-between overflow-hidden transition-colors hover:border-[var(--line-strong)]">
      {/* Subtle zoom trigger on hover */}
      <button
        type="button"
        onClick={() => onInspect({ photos, index: frontIndex, caption })}
        aria-label={pick({ en: 'View photo larger', id: 'Perbesar foto' })}
        className="absolute right-3.5 top-3.5 z-30 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[var(--ink-muted)] border border-[var(--line-faded)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[var(--ink)] transition-opacity shadow-xs"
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
          className="relative w-[62%] h-[84%] max-w-[200px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-ring)] rounded-[18px]"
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
  );
}

export function AboutBentoGrid() {
  const { pick } = useLang();
  const [helmetHovered, setHelmetHovered] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {/* Card 1: Portrait + Azure Pixel Sky Backdrop + Postage Stamp + Tilted Sticky Note */}
          <div className="relative aspect-square rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-6 flex items-center justify-center overflow-hidden">
            <div className="relative w-[74%] aspect-square rounded-[20px] bg-[#57c1ff] shadow-[0_10px_24px_rgba(0,153,255,0.16)] overflow-visible">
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

              {/* Tilted warm sticky note overlapping bottom-left shoulder without covering face */}
              <div className="absolute -bottom-7 -left-7 z-20 w-[56%] -rotate-[4deg] rounded-[4px] bg-[#fef1b3] px-3 py-2.5 shadow-[0_8px_20px_rgba(11,13,16,0.12)] border border-[#ead98a]/70">
                <p className="font-display italic font-medium text-[13.5px] sm:text-[14.5px] leading-[1.18] text-[#2b2412]">
                  {pick({
                    en: 'Web developer, CS student & community builder — always down to ship ;)',
                    id: 'Web developer, mahasiswa RPL & pegiat komunitas — selalu siap nge-ship ;)',
                  })}
                </p>
              </div>
            </div>
          </div>

          {/* Card 2: Krenova Banyumas 2026 Certificate Showcase */}
          <div className="group relative aspect-square rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-5 sm:p-6 flex flex-col items-center justify-between overflow-hidden transition-colors hover:border-[var(--line-strong)]">
            <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#0077d4]">
              {pick({ en: 'Finalist · Krenova 2026', id: 'Finalis · Krenova 2026' })}
            </span>

            <button
              type="button"
              onClick={() =>
                setLightbox({
                  photos: [
                    {
                      src: '/media/etape-krenova-certificate.webp',
                      alt: {
                        en: 'Official Krenova Kabupaten Banyumas 2026 Finalist Certificate for ETAPE',
                        id: 'Sertifikat Finalis Lomba Krenova Kabupaten Banyumas 2026 untuk ETAPE',
                      },
                    },
                  ],
                  index: 0,
                  caption: {
                    en: 'Finalist in Lomba Krenova Kabupaten Banyumas 2026 with ETAPE.',
                    id: 'Finalis Lomba Krenova Kabupaten Banyumas 2026 bersama tim ETAPE.',
                  },
                })
              }
              aria-label={pick({
                en: 'Inspect Krenova Banyumas 2026 certificate',
                id: 'Perbesar sertifikat Krenova Banyumas 2026',
              })}
              className="relative my-2 w-[84%] -rotate-[2deg] group-hover:rotate-0 group-hover:scale-[1.02] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] rounded-xl bg-white p-1.5 shadow-[0_12px_28px_rgba(11,13,16,0.12)] border border-[var(--line-faded)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-ring)]"
            >
              <img
                src="/media/etape-krenova-certificate.webp"
                alt={pick({
                  en: 'Krenova Banyumas 2026 Finalist Certificate',
                  id: 'Sertifikat Finalis Krenova Banyumas 2026',
                })}
                loading="lazy"
                className="w-full h-auto rounded-lg object-contain"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 top-2.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </span>
            </button>

            <p className="max-w-[260px] text-center text-xs sm:text-[13px] leading-snug text-[var(--ink-muted)]">
              {pick({
                en: 'Finalist at Krenova Banyumas 2026 with ETAPE — bringing local harvest data online.',
                id: 'Finalis Krenova Banyumas 2026 lewat ETAPE — mendigitalkan data panen daerah.',
              })}
            </p>
          </div>

          {/* Card 3: Community & Stage Deck */}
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
              en: 'Community is what makes building fun — GDGoC TUP & campus demo days!',
              id: 'Komunitas bikin proses ngoding makin seru — GDGoC TUP & demo kampus!',
            }}
            onInspect={setLightbox}
          />

          {/* Card 4: Shipping With Friends Deck */}
          <PhotoDeckCard
            photos={[
              {
                src: '/media/beyond-04.webp',
                alt: {
                  en: 'Standing behind our laptop demo after shipping a project together',
                  id: 'Di balik laptop demo setelah menuntaskan proyek bareng teman',
                },
              },
              {
                src: '/media/beyond-08.webp',
                alt: {
                  en: 'Hanging out with old friends at the courtyard',
                  id: 'Kumpul santai bareng teman-teman lama di lapangan',
                },
              },
            ]}
            caption={{
              en: 'The best projects always happen shoulder-to-shoulder with good friends.',
              id: 'Proyek terbaik selalu lahir dari kolaborasi bareng teman-teman.',
            }}
            onInspect={setLightbox}
          />

          {/* Card 5: Training & Badminton Deck */}
          <PhotoDeckCard
            photos={[
              {
                src: '/media/beyond-05.webp',
                alt: {
                  en: 'Gym training session between coding sprints',
                  id: 'Latihan rutin di gym di sela sprint ngoding',
                },
              },
              {
                src: '/media/beyond-06.webp',
                alt: {
                  en: 'Badminton court night with friends',
                  id: 'Main badminton malam bareng teman setelah kuliah',
                },
              },
            ]}
            caption={{
              en: 'Lifting & badminton nights to clear my head between builds.',
              id: 'Angkat beban & badminton biar pikiran tetap segar di sela proyek.',
            }}
            onInspect={setLightbox}
          />

          {/* Card 6: Foodie & Fuel Deck */}
          <PhotoDeckCard
            photos={[
              {
                src: '/media/beyond-07.webp',
                alt: {
                  en: 'Warm soto, fried snacks, and iced tea around the table',
                  id: 'Soto hangat, gorengan, dan es teh rame-rame',
                },
              },
              {
                src: '/media/beyond-10.webp',
                alt: {
                  en: 'Sweet shaved-ice es campur bowl',
                  id: 'Semangkuk es campur manis setelah sore yang panjang',
                },
              },
            ]}
            caption={{
              en: 'Big fan of warm soto, coffee, and sweet es campur stops ;)',
              id: 'Pecinta soto hangat, kopi, dan mampir es campur sore-sore ;)',
            }}
            onInspect={setLightbox}
          />

          {/* Card 7: Off-Hours Desk & Gaming */}
          <PhotoDeckCard
            photos={[
              {
                src: '/media/beyond-09.webp',
                alt: {
                  en: 'Late-night Valorant screen and dinner plate at the desk',
                  id: 'Mabar Valorant malam hari ditemani sepiring nasi di meja',
                },
              },
            ]}
            caption={{
              en: 'When the terminal closes, late-night Valorant queues take over.',
              id: 'Begitu terminal ditutup, waktunya push rank Valorant malam hari.',
            }}
            onInspect={setLightbox}
          />

          {/* Card 8: Knight Helmet Brand Mark Story */}
          <div
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setHelmetHovered(true);
            }}
            onPointerLeave={() => setHelmetHovered(false)}
            className="relative aspect-square rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-6 flex flex-col items-center justify-between overflow-hidden transition-colors hover:border-[var(--line-strong)]"
          >
            <div className="flex-1 flex items-center justify-center">
              <div className="text-[#0099ff]">
                <SatriaKnightMark size={118} lookForward={helmetHovered} />
              </div>
            </div>

            <p className="max-w-[260px] text-center text-xs sm:text-[13px] leading-snug text-[var(--ink-muted)]">
              {pick({
                en: 'My knight helmet mark — friendly silhouette on the outside, solid craft underneath.',
                id: 'Logo helm ksatria saya — simpel dan ramah di luar, kokoh di balik layar.',
              })}
            </p>
          </div>

          {/* Card 9: Quick Snapshot / Currently Card */}
          <div className="relative aspect-square rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-5 sm:p-6 flex flex-col items-center justify-center overflow-hidden">
            <div className="w-full h-full rounded-[18px] bg-white border border-[var(--line-faded)] shadow-[0_8px_24px_rgba(11,13,16,0.05)] overflow-hidden flex flex-col justify-between">
              {/* Mini 4-color Azure pixel horizon bar */}
              <div className="h-5 w-full overflow-hidden" aria-hidden="true">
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

              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0077d4]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0099ff]" aria-hidden="true" />
                    {pick({ en: 'Right now', id: 'Saat ini' })}
                  </span>
                  <dl className="mt-3 space-y-2.5 text-xs">
                    <div>
                      <dt className="text-[var(--ink-faint)]">
                        {pick({ en: 'Studying', id: 'Kuliah' })}
                      </dt>
                      <dd className="font-medium text-[var(--ink)]">
                        {pick({
                          en: 'Software Engineering · Telkom Univ.',
                          id: 'Rekayasa Perangkat Lunak · Telkom Univ.',
                        })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--ink-faint)]">
                        {pick({ en: 'Focusing on', id: 'Fokus saat ini' })}
                      </dt>
                      <dd className="font-medium text-[var(--ink)]">
                        {pick({
                          en: 'React, WebGIS & interactive pixel craft',
                          id: 'React, WebGIS & antarmuka piksel interaktif',
                        })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--ink-faint)]">
                        {pick({ en: 'Open for', id: 'Terbuka untuk' })}
                      </dt>
                      <dd className="font-medium text-[var(--ink)]">
                        {pick({
                          en: 'Web projects, internships & collabs',
                          id: 'Proyek web, magang & kolaborasi',
                        })}
                      </dd>
                    </div>
                  </dl>
                </div>

                <a
                  href={`mailto:${PROFILE.email}`}
                  className="launch-arrow-group mt-3 inline-flex w-full min-h-[38px] items-center justify-between rounded-full bg-[#0b0d10] px-4 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 transition-colors"
                >
                  <span>{pick({ en: 'Say hi via email', id: 'Sapa lewat email' })}</span>
                  <LaunchArrow className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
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
              className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/85 transition-colors"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="relative overflow-hidden rounded-xl bg-slate-950">
              <img
                src={activePhoto.src}
                alt={pick(activePhoto.alt)}
                className="max-h-[74vh] w-full object-contain"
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
                    className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 px-2 pt-2.5 pb-1">
              <p className="text-xs sm:text-sm text-[var(--ink-muted)]">{pick(lightbox.caption)}</p>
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
