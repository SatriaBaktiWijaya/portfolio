import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { PROFILE } from '@/data/profile';
import { PROJECTS } from '@/data/projects';
import { ScrollHero } from '@/components/craft/ScrollHero';
import { ParallaxMedia } from '@/components/craft/ParallaxMedia';
import { Recording } from '@/components/craft/Recording';
import { AskPanel } from '@/components/craft/AskPanel';
import { VisitorPass } from '@/components/craft/VisitorPass';
import { PageTransition } from '@/components/layout/PageTransition';

export function HomePage() {
  const { pick } = useLang();
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <PageTransition>
      <ScrollHero />

      {/* Selected Work Showcase: Screenshot-3 repeated left-card style with placeholder slots + Parallax */}
      <section id="work" className="mx-auto max-w-[1200px] px-4 sm:px-8 pt-16 sm:pt-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <h2 className="font-display italic font-medium text-6xl leading-[1.02] tracking-tight text-[var(--ink)]">
            {pick({ en: 'Selected Work', id: 'Karya Pilihan' })}
          </h2>
          <span className="font-mono-tech text-xs text-[var(--ink-faint)]">
            05 {pick({ en: 'PROJECTS', id: 'PROYEK' })}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-14">
          {PROJECTS.map((project, index) => (
            <Link
              key={project.slug}
              to={`/work/${project.slug}`}
              className={`group block ${index === 0 ? 'md:col-span-2' : ''}`}
            >
              {/* Rounded Media Box with Parallax + Top-Right Black Pill Arrow */}
              <div
                className={`relative overflow-hidden rounded-[24px] border border-black/8 ${
                  index === 0 ? 'aspect-[16/10] md:aspect-[2/1]' : 'aspect-[16/10]'
                }`}
                style={{ backgroundColor: project.accentTint }}
              >
                <ParallaxMedia range={10} className="h-full w-full">
                  {project.media?.video ? (
                    <Recording
                      src={project.media.video}
                      poster={project.media.poster}
                      playMode="viewport"
                      aspectRatio="16 / 10"
                      className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  ) : project.media?.poster ? (
                    <img
                      src={project.media.poster}
                      alt={project.title}
                      width={1280}
                      height={800}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="relative h-full w-full flex flex-col items-center justify-center p-6 transition-transform duration-500 ease-out group-hover:scale-[1.03]">
                      <div
                        aria-hidden="true"
                        className="absolute inset-6 rounded-2xl border border-dashed border-black/12"
                      />
                      <span className="font-display italic text-4xl text-[#0b0d10]/85">
                        {project.title}
                      </span>
                      <span className="mt-2 font-mono-tech text-xs uppercase tracking-wider text-[var(--ink-faint)]">
                        Placeholder · /media/{project.slug}.webp
                      </span>
                    </div>
                  )}
                </ParallaxMedia>

                <span
                  aria-hidden="true"
                  className="absolute top-4 right-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0b0d10] text-white shadow-sm transition-transform duration-300 group-hover:scale-105"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>

              {/* Minimal Editorial Copy Below Image (Tags -> Headline -> Subline) */}
              <div className="mt-4">
                <div className="flex flex-wrap gap-1.5">
                  {project.cardTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-[#f1f3f5] px-2.5 py-1 text-xs font-medium text-[#52525b]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <h3 className="mt-3 text-2xl font-semibold leading-[1.2] tracking-[-0.02em] text-[#0b0d10] group-hover:text-[#0077e6] transition-colors">
                  {pick(project.cardHeadline)}
                </h3>
                <p className="mt-1 text-base text-[#71717a]">
                  {pick(project.cardSubline)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Bambuk Studio Inspired Full-Bleed Editorial Parallax Band */}
      <section aria-label={pick({ en: 'Editorial statement', id: 'Pernyataan pendekatan' })} className="mx-auto max-w-[1280px] px-4 sm:px-8 pt-24 sm:pt-32">
        <div className="relative overflow-hidden rounded-[28px] min-h-[420px] sm:min-h-[540px] flex items-end p-7 sm:p-14 bg-[#0f172a]">
          <div className="absolute inset-0">
            <ParallaxMedia range={14} className="h-full w-full">
              {/* Atmospheric placeholder background ready to replace with /media/studio-banner.webp */}
              <div
                aria-hidden="true"
                className="h-full w-full bg-[radial-gradient(ellipse_at_top_right,_#1d4ed8_0%,_#0f172a_55%,_#090d16_100%)]"
              />
            </ParallaxMedia>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/15"
            />
          </div>

          <span
            aria-hidden="true"
            className="absolute top-5 right-6 z-10 rounded-full border border-white/20 bg-black/35 px-3 py-1 font-mono-tech text-xs text-white/80"
          >
            Placeholder · /media/studio-banner.webp
          </span>

          <div className="relative z-10 max-w-[680px]">
            <p className="text-xs sm:text-base font-medium text-sky-200 tracking-wide">
              {pick({ en: 'Why work together', id: 'Kenapa berkolaborasi' })}
            </p>
            <h2 className="mt-3 text-2xl sm:text-4xl font-medium leading-[1.18] tracking-[-0.02em] text-white">
              {pick({
                en: 'Craft that outlives launch.',
                id: 'Karya yang terus bernilai.',
              })}
            </h2>
            <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-white/80">
              {pick({
                en: 'Combining interface craft, spatial clarity, and full-stack systems built to stay clear long after launch.',
                id: 'Menggabungkan ketelitian antarmuka, kejelasan struktur data, dan sistem full-stack yang tetap solid setelah rilis.',
              })}
            </p>
          </div>
        </div>
      </section>

      {/* Craft Principles: Editorial Typographic Ledger (distinct rhythm from Work cards) */}
      <section id="craft" className="mx-auto max-w-[1200px] px-4 sm:px-8 pt-24 sm:pt-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          <div className="lg:col-span-4">
            <h2 className="font-display italic font-medium text-6xl leading-[1.02] tracking-tight text-[var(--ink)]">
              {pick({ en: 'How I Build', id: 'Prinsip Kerja' })}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[var(--ink-muted)]">
              {pick({
                en: 'Design clarity and solid systems belong together. Here is what guides every build.',
                id: 'Kejelasan desain dan sistem yang kokoh selalu berjalan beriringan. Ini standar yang saya pegang di setiap proyek.',
              })}
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-[var(--line-faded)] border-y border-[var(--line-faded)]">
            {PROFILE.principles.map((item) => (
              <div key={item.number} className="py-6 sm:py-7 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline">
                <span className="sm:col-span-2 font-mono-tech text-xs font-medium text-[var(--ink-faint)]">
                  {item.number}
                </span>
                <div className="sm:col-span-10">
                  <h3 className="text-base font-semibold text-[var(--ink)]">
                    {pick(item.title)}
                  </h3>
                  <p className="mt-1.5 text-base leading-relaxed text-[var(--ink-muted)]">
                    {pick(item.description)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive FAQ / Ask Panel */}
      <section id="faq" className="mx-auto max-w-[1200px] px-4 sm:px-8 pt-24 sm:pt-32">
        <div className="mb-8">
          <h2 className="font-display italic font-medium text-6xl leading-[1.02] tracking-tight text-[var(--ink)]">
            {pick({ en: 'Questions & Answers', id: 'Tanya & Jawab' })}
          </h2>
        </div>
        <AskPanel />
      </section>

      {/* Contact & Visitor Pass Printer */}
      <section id="contact" className="mx-auto max-w-[1200px] px-4 sm:px-8 pt-24 sm:pt-32 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-6">
            <h2 className="font-display italic font-medium text-6xl leading-[1.02] tracking-tight text-[var(--ink)]">
              {pick({ en: "Let's build something clear.", id: 'Mari bangun produk yang jelas.' })}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[var(--ink-muted)] max-w-[460px]">
              {pick(PROFILE.availability)}. {pick(PROFILE.location)}.
            </p>

            {/* Primary Email Copy Control */}
            <div className="mt-6 rounded-2xl border border-[var(--line-faded)] bg-[var(--bg-subtle)] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="block font-mono-tech text-xs uppercase tracking-wider text-[var(--ink-faint)]">
                    Email
                  </span>
                  <span className="text-base font-semibold text-[var(--ink)]">
                    {PROFILE.email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0b0d10] px-4 py-2 text-base font-medium text-white hover:bg-neutral-800 transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                      <span>{pick({ en: 'Copied', id: 'Tersalin' })}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>{pick({ en: 'Copy email', id: 'Salin email' })}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* External Profile Links */}
            <div className="mt-4 divide-y divide-[var(--line-faded)] rounded-2xl border border-[var(--line-faded)] bg-white px-4">
              {PROFILE.contacts.map((c) => (
                <div key={c.id} className="py-3.5 flex items-center justify-between gap-3 text-base">
                  <div>
                    <span className="font-medium text-[var(--ink)]">{pick(c.label)}</span>
                    <span className="block text-xs text-[var(--ink-faint)]">{c.handle}</span>
                  </div>
                  {c.href ? (
                    <a
                      href={c.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[36px] items-center rounded-full border border-[var(--line-strong)] px-3.5 text-xs font-medium text-[var(--ink)] hover:bg-slate-50"
                    >
                      {pick({ en: 'Open', id: 'Buka' })}
                    </a>
                  ) : (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                      {pick({ en: 'Coming soon', id: 'Segera' })}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <VisitorPass />
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
