import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, FolderKanban, Mail } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { PROFILE, type ExperienceItem } from '@/data/profile';
import { BEYOND_LINKS } from '@/data/beyondWork';
import { AboutBentoGrid } from '@/components/craft/AboutBentoGrid';
import { TechIcon } from '@/components/craft/TechIcon';
import { LaunchArrow } from '@/components/craft/LaunchArrow';
import { PageTransition } from '@/components/layout/PageTransition';

function ExperienceLogoTile({ logo, alt }: { logo: string; alt: string }) {
  return (
    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--line-faded)] bg-white p-1.5 shadow-[0_1px_3px_rgba(11,13,16,0.05)] overflow-hidden">
      <img
        src={logo}
        alt={alt}
        width={28}
        height={28}
        loading="lazy"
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

function ExperienceCard({ item }: { item: ExperienceItem }) {
  const { pick } = useLang();
  const isInternal = item.href?.startsWith('/');

  const inner = item.roles && item.roles.length > 0 ? (
    <div className="flex items-start gap-3.5 w-full">
      <ExperienceLogoTile logo={item.logo} alt={item.logoAlt} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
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
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[13px] font-medium text-[var(--ink)]">{pick(step.role)}</p>
                <span className="shrink-0 text-xs font-medium text-[var(--ink-faint)]">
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
    <div className="flex items-start gap-3.5 w-full">
      <ExperienceLogoTile logo={item.logo} alt={item.logoAlt} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm leading-snug">
            <span className="font-semibold text-[var(--ink)]">{item.org}</span>
            {item.role && <span className="text-[var(--ink-faint)]"> / {pick(item.role)}</span>}
          </p>
          {item.period && (
            <span className="shrink-0 text-xs font-medium text-[var(--ink-faint)] pt-0.5">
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
    'group flex rounded-2xl border border-[var(--line-faded)] bg-[#f6f8fb] p-3.5 transition-colors hover:border-[var(--line-strong)] hover:bg-white';

  if (item.href) {
    return isInternal ? (
      <Link to={item.href} className={rowClass}>
        {inner}
      </Link>
    ) : (
      <a href={item.href} target="_blank" rel="noreferrer" className={rowClass}>
        {inner}
      </a>
    );
  }

  return <div className={rowClass}>{inner}</div>;
}

export function AboutPage() {
  const { pick } = useLang();
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = () => {
    void navigator.clipboard?.writeText(PROFILE.email).then(() => {
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    });
  };

  const outsideItems = pick({
    en: PROFILE.about.outsideBullets.en.join('\n'),
    id: PROFILE.about.outsideBullets.id.join('\n'),
  }).split('\n');

  return (
    <PageTransition>
      <div className="mx-auto max-w-[1120px] px-4 sm:px-8 pt-28 sm:pt-32 pb-20 sm:pb-24">
        {/* Section 1: Friendly Bio (Left) + Scannable Experience Cards with Official Logos (Right) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left: Friendly Intro */}
          <div className="lg:col-span-6 lg:sticky lg:top-28">
            <h1
              className="font-display italic font-medium leading-[1.06] tracking-tight text-[var(--ink)]"
              style={{ fontSize: 'clamp(2.35rem, 4.3vw, 3.35rem)' }}
            >
              {pick(PROFILE.about.title)}
            </h1>

            <p className="mt-5 text-[15px] sm:text-base leading-relaxed text-[var(--ink-muted)] max-w-[50ch]">
              {pick(PROFILE.about.introLead)}{' '}
              {pick({ en: 'Currently active with', id: 'Saat ini aktif di' })}{' '}
              <a
                href={BEYOND_LINKS.gdgoc.href}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[var(--ink)] underline decoration-[#57c1ff] decoration-2 underline-offset-3 hover:text-[#0077d4] transition-colors"
              >
                GDGoC TUP
              </a>
              ,{' '}
              <a
                href={BEYOND_LINKS.telkom.href}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[var(--ink)] underline decoration-[#57c1ff] decoration-2 underline-offset-3 hover:text-[#0077d4] transition-colors"
              >
                Telkom University
              </a>
              , {pick({ en: 'and', id: 'dan' })}{' '}
              <a
                href={BEYOND_LINKS.groupy.href}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[var(--ink)] underline decoration-[#57c1ff] decoration-2 underline-offset-3 hover:text-[#0077d4] transition-colors"
              >
                Groupy
              </a>
              .
            </p>

            <div className="mt-6">
              <p className="text-sm font-medium text-[var(--ink)]">
                {pick(PROFILE.about.outsideTitle)}
              </p>
              <ul className="mt-2.5 space-y-1.5 text-sm sm:text-[15px] text-[var(--ink-muted)]">
                {outsideItems.map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-[2px] bg-[#0099ff]"
                    />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="mt-6 text-sm text-[var(--ink-faint)]">
              {pick(PROFILE.about.locationLine)}
            </p>

            {/* Clean Square Icon Action Bar */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyEmail}
                title={pick({ en: 'Copy email address', id: 'Salin alamat email' })}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--line-faded)] bg-[#f6f8fb] px-3.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--line-strong)] hover:bg-white transition-colors"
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

              <a
                href={`mailto:${PROFILE.email}`}
                aria-label={pick({ en: 'Send email', id: 'Kirim email' })}
                title={PROFILE.email}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line-faded)] bg-[#f6f8fb] text-[var(--ink-muted)] hover:border-[var(--line-strong)] hover:bg-white hover:text-[var(--ink)] transition-colors"
              >
                <Mail className="h-[17px] w-[17px]" aria-hidden="true" />
              </a>

              <a
                href="https://github.com/SatriaBaktiWijaya"
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub"
                title="github.com/SatriaBaktiWijaya"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line-faded)] bg-[#f6f8fb] text-[var(--ink-muted)] hover:border-[var(--line-strong)] hover:bg-white hover:text-[var(--ink)] transition-colors"
              >
                <GitHubGlyph />
              </a>

              <Link
                to="/#work"
                aria-label={pick({ en: 'Browse selected work', id: 'Lihat karya pilihan' })}
                title={pick({ en: 'Selected Work', id: 'Karya Pilihan' })}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--line-faded)] bg-[#f6f8fb] px-3.5 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--line-strong)] hover:bg-white hover:text-[var(--ink)] transition-colors"
              >
                <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{pick({ en: 'See work', id: 'Lihat karya' })}</span>
              </Link>
            </div>
          </div>

          {/* Right: Immediately Scannable Experience List with Official Logos */}
          <div className="lg:col-span-6">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-faint)]">
                {pick({ en: 'Experience & Journey', id: 'Pengalaman & Perjalanan' })}
              </h2>
              <span className="text-xs text-[var(--ink-faint)]">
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

        {/* Section 3: Skills & Toolkit (Instant-scan 3-column cards with brand icons) */}
        <section className="mt-16 sm:mt-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
            <div>
              <h2 className="font-display italic font-medium text-4xl sm:text-5xl leading-[1.05] tracking-tight text-[var(--ink)]">
                {pick({ en: 'Skills & Toolkit', id: 'Keahlian & Teknologi' })}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[var(--ink-muted)]">
                {pick({
                  en: 'The stack I reach for daily to go from rough sketch to shipped software.',
                  id: 'Teknologi yang paling sering saya pakai dari sketsa awal sampai aplikasi siap rilis.',
                })}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PROFILE.about.toolkit.map((group) => (
              <div
                key={group.group.en}
                className="rounded-[22px] border border-[var(--line-faded)] bg-[#f6f8fb] p-5 sm:p-6 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-[var(--ink)]">
                    {pick(group.group)}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-[var(--ink-muted)]">
                    {pick(group.note)}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line-faded)] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 shadow-[0_1px_2px_rgba(11,13,16,0.03)]"
                    >
                      <TechIcon name={item} />
                      <span>{item}</span>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: Friendly Bottom CTA */}
        <section className="mt-14 sm:mt-16 rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <h2 className="font-display italic font-medium text-3xl sm:text-4xl text-[var(--ink)] leading-tight">
              {pick({ en: 'Want to build something together?', id: 'Mau bikin sesuatu bareng?' })}
            </h2>
            <p className="text-sm sm:text-base text-[var(--ink-muted)] mt-1.5">
              {pick(PROFILE.availability)}
            </p>
          </div>
          <a
            href={`mailto:${PROFILE.email}`}
            className="launch-arrow-group inline-flex min-h-[44px] items-center justify-center gap-2.5 rounded-full bg-[#0b0d10] px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 transition-colors shrink-0"
          >
            <span>{pick(PROFILE.nav.cta)}</span>
            <LaunchArrow className="h-4 w-4" />
          </a>
        </section>
      </div>
    </PageTransition>
  );
}
