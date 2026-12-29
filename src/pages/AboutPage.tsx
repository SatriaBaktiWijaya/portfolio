import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, FileText, FolderKanban, Mail, Wrench } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { PROFILE, type ExperienceItem } from '@/data/profile';
import { useContactModal } from '@/components/layout/ContactModal';
import { AboutBentoGrid } from '@/components/craft/AboutBentoGrid';
import { SkillsToolkitSection } from '@/components/craft/SkillsToolkitSection';
import { LaunchArrow } from '@/components/craft/LaunchArrow';
import { PageTransition } from '@/components/layout/PageTransition';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';
import { BlurText } from '@/components/reactbits/BlurText';
import { Magnet } from '@/components/reactbits/Magnet';
import { FadeContent } from '@/components/reactbits/FadeContent';
import { ClickSpark } from '@/components/reactbits/ClickSpark';

function ExperienceLogoTile({ logo, alt }: { logo: string; alt: string }) {
  return (
    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--line-faded)] bg-white p-1.5 shadow-[0_1px_3px_rgba(11,13,16,0.05)] overflow-hidden">
      <img
        src={logo}
        alt={alt}
        width={28}
        height={28}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-contain"
      />
    </span>
  );
}

function GitHubGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-[17px] w-[17px]" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.36-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.31.1-2.72 0 0 .84-.28 2.75 1.05A9.35 9.35 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.46.1 2.72.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.6.69.49A10.22 10.22 0 0 0 22 12.23C22 6.58 17.52 2 12 2Z" />
    </svg>
  );
}

function LinkedInGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-[17px] w-[17px]" aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  );
}

function WhatsAppGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-[17px] w-[17px]" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.78 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.2-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1-2.41.26-.29.57-.36.76-.36h.55c.18 0 .41-.07.64.49.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.2-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.28 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.64-.14.26.1 1.67.79 1.96.93.29.14.48.22.55.34.07.12.07.69-.17 1.37Z" />
    </svg>
  );
}

function ExperienceCard({ item }: { item: ExperienceItem }) {
  const { pick } = useLang();
  const isInternal = item.href?.startsWith('/');

  const inner = item.roles && item.roles.length > 0 ? (
    <div className="flex items-start gap-3 sm:gap-3.5 w-full">
      <ExperienceLogoTile logo={item.logo} alt={item.logoAlt} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
          <p className="truncate text-sm font-semibold text-[var(--ink)]">{item.org}</p>
          <span className="shrink-0 text-[11px] font-medium text-[#0077d4] bg-[#e8f6ff] border border-[#bce6ff] rounded-full px-2 py-0.5">
            {pick({ en: `${item.roles.length} roles`, id: `${item.roles.length} peran` })}
          </span>
        </div>

        {/* Clean vertical 2-step progression timeline */}
        <ol className="mt-2.5 space-y-2.5 border-l border-[#bce6ff] pl-3 ml-1">
          {item.roles.map((step, idx) => (
            <li key={step.role.en} className="relative">
              <span
                aria-hidden="true"
                className={`absolute -left-[15.5px] top-[6px] h-1.5 w-1.5 rounded-full ${
                  idx === 0 ? 'bg-[#0099ff] ring-2 ring-[#bce6ff]' : 'bg-slate-300'
                }`}
              />
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                <p className="text-[13px] font-medium text-[var(--ink)]">{pick(step.role)}</p>
                <span className="shrink-0 text-xs font-medium text-[var(--ink-faint)] tabular-nums">
                  {pick(step.period)}
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-snug text-[var(--ink-muted)]">
                {pick(step.summary)}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  ) : (
    <div className="flex items-start gap-3 sm:gap-3.5 w-full">
      <ExperienceLogoTile logo={item.logo} alt={item.logoAlt} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 text-sm leading-snug">
            <span className="font-semibold text-[var(--ink)]">{item.org}</span>
            {item.role && <span className="text-[var(--ink-faint)]"> / {pick(item.role)}</span>}
          </p>
          {item.period && (
            <span className="shrink-0 text-xs font-medium text-[var(--ink-faint)] pt-0.5 tabular-nums">
              {pick(item.period)}
            </span>
          )}
        </div>
        {item.summary && (
          <p className="mt-0.5 text-xs sm:text-[13px] leading-snug text-[var(--ink-muted)]">
            {pick(item.summary)}
          </p>
        )}
      </div>
    </div>
  );

  const rowClass =
    'group block rounded-2xl border border-[var(--line-faded)] bg-[#f6f8fb] transition-colors hover:border-[var(--line-strong)] hover:bg-white';

  const cardInner = (
    <SpotlightCard className="rounded-2xl p-3.5">
      {inner}
    </SpotlightCard>
  );

  if (item.href) {
    return isInternal ? (
      <Link to={item.href} className={rowClass}>
        {cardInner}
      </Link>
    ) : (
      <a href={item.href} target="_blank" rel="noreferrer" className={rowClass}>
        {cardInner}
      </a>
    );
  }

  return <div className={rowClass}>{cardInner}</div>;
}

export function AboutPage() {
  const { lang, pick } = useLang();
  const { openContact } = useContactModal();
  const [copiedEmail, setCopiedEmail] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyEmail = () => {
    void navigator.clipboard?.writeText(PROFILE.email).then(() => {
      setCopiedEmail(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedEmail(false);
        copyTimerRef.current = null;
      }, 1800);
    });
  };

  const outsideItems = PROFILE.about.outsideBullets[lang];

  return (
    <PageTransition>
      <ClickSpark sparkColor="#0099ff" sparkCount={8} sparkRadius={20}>
        <div className="overflow-x-clip mx-auto max-w-[1120px] px-4 sm:px-8 pt-24 sm:pt-32 pb-16 sm:pb-24">
          {/* Section 1: Friendly Bio (Left) + Scannable Experience Cards with Official Logos (Right) */}
          {/* Rendered immediately visible (opacity: 1) so the rising /about card is crisp during page transitions */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-start">
            {/* Left: Friendly Intro */}
            <div className="lg:col-span-6 lg:sticky lg:top-28">
              <h1
                className="font-display italic font-medium leading-[1.06] tracking-tight text-[var(--ink)]"
                style={{ fontSize: 'clamp(2.2rem, 4.3vw, 3.35rem)' }}
              >
                {pick(PROFILE.about.title)}
              </h1>

              <p className="mt-4 sm:mt-5 text-[15px] sm:text-base leading-relaxed text-[var(--ink-muted)] max-w-[46ch]">
                {pick(PROFILE.about.introLead)}
              </p>

              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-faint)]">
                  {pick(PROFILE.about.outsideTitle)}
                </p>
                <ul className="mt-2 space-y-1.5 text-sm sm:text-[15px] text-[var(--ink-muted)]">
                  {outsideItems.map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-[2px] bg-[#0099ff]"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Clean Square Icon Action Bar */}
              <div className="mt-6 flex flex-wrap items-center gap-2 sm:gap-2.5">
                  <Magnet magnetStrength={6}>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      title={pick({ en: 'Copy email address', id: 'Salin alamat email' })}
                      className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--line-faded)] bg-[#f6f8fb] px-3.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--line-strong)] hover:bg-white active:scale-[0.97] touch-manipulation select-none transition-[border-color,background-color,transform]"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                          <span className="text-emerald-700">
                            {pick({ en: 'Email copied!', id: 'Email disalin!' })}
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
                          <span>{pick({ en: 'Copy email', id: 'Salin email' })}</span>
                        </>
                      )}
                    </button>
                  </Magnet>

                  <Magnet magnetStrength={6}>
                    <a
                      href={PROFILE.whatsapp}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="WhatsApp"
                      title={`WhatsApp · ${PROFILE.whatsappDisplay}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line-faded)] bg-[#f6f8fb] text-[var(--ink-muted)] hover:border-emerald-400/70 hover:bg-white hover:text-emerald-600 active:scale-[0.97] touch-manipulation select-none transition-[border-color,background-color,color,transform]"
                    >
                      <WhatsAppGlyph />
                    </a>
                  </Magnet>

                  <Magnet magnetStrength={6}>
                    <a
                      href={`mailto:${PROFILE.email}`}
                      aria-label={pick({ en: 'Send email', id: 'Kirim email' })}
                      title={PROFILE.email}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line-faded)] bg-[#f6f8fb] text-[var(--ink-muted)] hover:border-[var(--line-strong)] hover:bg-white hover:text-[var(--ink)] active:scale-[0.97] touch-manipulation select-none transition-[border-color,background-color,color,transform]"
                    >
                      <Mail className="h-[17px] w-[17px]" aria-hidden="true" />
                    </a>
                  </Magnet>

                  <Magnet magnetStrength={6}>
                    <a
                      href={PROFILE.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="LinkedIn"
                      title="LinkedIn · Satria Bakti Wijaya"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line-faded)] bg-[#f6f8fb] text-[var(--ink-muted)] hover:border-[var(--line-strong)] hover:bg-white hover:text-[#0a66c2] active:scale-[0.97] touch-manipulation select-none transition-[border-color,background-color,color,transform]"
                    >
                      <LinkedInGlyph />
                    </a>
                  </Magnet>

                  <Magnet magnetStrength={6}>
                    <a
                      href={PROFILE.github}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="GitHub"
                      title="github.com/SatriaBaktiWijaya"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line-faded)] bg-[#f6f8fb] text-[var(--ink-muted)] hover:border-[var(--line-strong)] hover:bg-white hover:text-[var(--ink)] active:scale-[0.97] touch-manipulation select-none transition-[border-color,background-color,color,transform]"
                    >
                      <GitHubGlyph />
                    </a>
                  </Magnet>

                  {PROFILE.cvUrl && (
                    <Magnet magnetStrength={6}>
                      <a
                        href={PROFILE.cvUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--line-faded)] bg-[#f6f8fb] px-3.5 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--line-strong)] hover:bg-white hover:text-[var(--ink)] active:scale-[0.97] touch-manipulation select-none transition-[border-color,background-color,color,transform]"
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>CV</span>
                      </a>
                    </Magnet>
                  )}

                  <Magnet magnetStrength={6}>
                    <Link
                      to="/#work"
                      aria-label={pick({ en: 'Browse selected work', id: 'Lihat karya pilihan' })}
                      title={pick({ en: 'Selected Work', id: 'Karya Pilihan' })}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--line-faded)] bg-[#f6f8fb] px-3.5 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--line-strong)] hover:bg-white hover:text-[var(--ink)] active:scale-[0.97] touch-manipulation select-none transition-[border-color,background-color,color,transform]"
                    >
                      <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{pick({ en: 'See work', id: 'Lihat karya' })}</span>
                    </Link>
                  </Magnet>

                  <Magnet magnetStrength={6}>
                    <button
                      type="button"
                      onClick={() =>
                        window.dispatchEvent(
                          new CustomEvent('app:smooth-scroll', {
                            detail: { target: 'skills-toolkit', offset: -92 },
                          }),
                        )
                      }
                      aria-label={pick({
                        en: 'Jump to skills and toolkit',
                        id: 'Lompat ke keahlian dan teknologi',
                      })}
                      title={pick({ en: 'Skills & Toolkit', id: 'Keahlian & Teknologi' })}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--line-faded)] bg-[#f6f8fb] px-3.5 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--line-strong)] hover:bg-white hover:text-[var(--ink)] active:scale-[0.97] touch-manipulation select-none transition-[border-color,background-color,color,transform]"
                    >
                      <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{pick({ en: 'Skills', id: 'Keahlian' })}</span>
                    </button>
                  </Magnet>
              </div>
            </div>

            {/* Right: Immediately Scannable Experience List with Official Logos */}
            <div className="lg:col-span-6">
              <div className="flex items-center justify-between mb-3.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-faint)]">
                  {pick({ en: 'Experience & Journey', id: 'Pengalaman & Perjalanan' })}
                </h2>
                <span className="text-xs text-[var(--ink-faint)] tabular-nums">
                  {String(PROFILE.about.experience.length).padStart(2, '0')}
                </span>
              </div>

              <ul className="space-y-2.5">
                {PROFILE.about.experience.map((item) => (
                  <li key={item.id}>
                    <ExperienceCard item={item} />
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Section 2: 3x3 Interactive Photo & Story Bento Grid */}
          <div className="mt-14 sm:mt-16">
            <AboutBentoGrid />
          </div>

          {/* Section 3: Interactive Skills & Toolkit Studio Grid */}
          <SkillsToolkitSection />

          {/* Section 4: Friendly Bottom CTA */}
          <FadeContent y={22}>
            <SpotlightCard className="mt-12 sm:mt-16 rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-5 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div>
                  <h2 className="font-display italic font-medium text-3xl sm:text-4xl text-[var(--ink)] leading-tight">
                    <BlurText
                      text={pick({ en: 'Want to build something together?', id: 'Mau bikin sesuatu bareng?' })}
                    />
                  </h2>
                  <p className="text-sm sm:text-base text-[var(--ink-muted)] mt-1.5">
                    {pick(PROFILE.availability)}
                  </p>
                </div>
                <Magnet magnetStrength={5} className="w-full sm:w-auto shrink-0">
                  <button
                    type="button"
                    onClick={openContact}
                    className="launch-arrow-group inline-flex w-full sm:w-auto min-h-[44px] items-center justify-center gap-2.5 rounded-full bg-[#0b0d10] px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 active:scale-[0.98] touch-manipulation select-none transition-[background-color,transform] shrink-0"
                  >
                    <span>{pick(PROFILE.nav.cta)}</span>
                    <LaunchArrow className="h-4 w-4" />
                  </button>
                </Magnet>
              </div>
            </SpotlightCard>
          </FadeContent>
        </div>
      </ClickSpark>
    </PageTransition>
  );
}
