import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Copy, Pause, Play } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { INK_PALETTES, useInk } from '@/context/InkContext';
import { PROFILE } from '@/data/profile';
import { PROJECTS } from '@/data/projects';
import { SkyCanvas } from '@/components/craft/SkyCanvas';
import { ProjectPreview } from '@/components/craft/ProjectPreviews';
import { AskPanel } from '@/components/craft/AskPanel';
import { VisitorPass } from '@/components/craft/VisitorPass';
import { PageTransition } from '@/components/layout/PageTransition';

export function HomePage() {
  const { pick } = useLang();
  const { ink, setInk } = useInk();
  const heroCopyRef = useRef<HTMLDivElement | null>(null);
  const [skyPaused, setSkyPaused] = useState(false);
  const [copied, setCopied] = useState(false);

  const flagship = PROJECTS[0];
  const restProjects = PROJECTS.slice(1);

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
      {/* Hero with live 24fps Pixel-Dithered Sky framing centered copy */}
      <section
        aria-label="Hero"
        className="relative flex min-h-[82vh] sm:min-h-[88vh] items-center justify-center overflow-hidden bg-white px-4 sm:px-8 pt-24 pb-16"
      >
        <div className="absolute inset-0">
          <SkyCanvas
            seed={104}
            cell={18}
            drift={96}
            paused={skyPaused}
            clearTargetRef={heroCopyRef}
          />
        </div>

        <div
          ref={heroCopyRef}
          className="relative z-10 mx-auto max-w-[780px] text-center px-5 py-8 sm:px-10 sm:py-10 rounded-3xl bg-white/90"
        >
          <h1
            className="font-display italic font-medium tracking-[-0.02em] text-[var(--ink)] leading-[1.02]"
            style={{ fontSize: 'clamp(2.85rem, 6.4vw, 5.25rem)' }}
          >
            {pick(PROFILE.heroTitle)}
          </h1>
          <p className="mx-auto mt-5 max-w-[540px] text-base sm:text-lg leading-relaxed text-[var(--ink-muted)]">
            {pick(PROFILE.heroSubtitle)}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#work"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0b0d10] px-6 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 transition-colors"
            >
              <span>{pick({ en: 'Explore selected work', id: 'Lihat karya pilihan' })}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <Link
              to="/about"
              className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--line-strong)] bg-white px-5 py-2.5 text-sm font-medium text-[var(--ink)] hover:bg-slate-50 transition-colors"
            >
              {pick({ en: 'About Satria', id: 'Tentang Satria' })}
            </Link>
          </div>
        </div>

        {/* Accessible motion & ink control bar for Hero Sky */}
        <div className="absolute bottom-5 right-5 z-20 flex items-center gap-2 rounded-full border border-[var(--line-faded)] bg-white/95 px-2.5 py-1.5 shadow-xs">
          <button
            type="button"
            onClick={() => setSkyPaused((p) => !p)}
            aria-pressed={skyPaused}
            aria-label={
              skyPaused
                ? pick({ en: 'Resume animated sky', id: 'Lanjutkan animasi langit' })
                : pick({ en: 'Pause animated sky', id: 'Jeda animasi langit' })
            }
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink)] hover:bg-slate-100 transition-colors"
          >
            {skyPaused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
          <span className="h-4 w-px bg-[var(--line-faded)]" aria-hidden="true" />
          <div className="flex items-center gap-1 pr-1" role="group" aria-label="Sky tone">
            {INK_PALETTES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setInk(p.id)}
                aria-pressed={ink === p.id}
                aria-label={`${p.label} sky color`}
                className={`h-5 w-5 rounded-full border transition-transform ${
                  ink === p.id ? 'scale-110 border-[#0b0d10]' : 'border-black/15 hover:scale-105'
                }`}
                style={{ backgroundColor: p.swatch }}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Selected Work Showcase */}
      <section id="work" className="mx-auto max-w-[1200px] px-4 sm:px-8 pt-16 sm:pt-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display italic font-medium text-4xl sm:text-5xl tracking-tight text-[var(--ink)]">
              {pick({ en: 'Selected Work', id: 'Karya Pilihan' })}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[var(--ink-muted)] max-w-[520px]">
              {pick({
                en: 'Five web products spanning geospatial analytics, NASA satellite decision tools, automated document pipelines, and commerce.',
                id: 'Lima proyek web mencakup analitik geospasial, alat bantu keputusan data satelit NASA, otomasi dokumen, dan platform niaga.',
              })}
            </p>
          </div>
          <span className="font-mono-tech text-xs text-[var(--ink-faint)]">
            05 {pick({ en: 'PROJECTS', id: 'PROYEK' })}
          </span>
        </div>

        {/* Flagship Wide Split Card: RiceGuard */}
        <article
          className="card-hover rounded-3xl p-5 sm:p-8 mb-8"
          style={{ ['--card-surface' as string]: flagship.accentTint }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-5 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tech text-[var(--ink-faint)]">
                  <span>{flagship.year}</span>
                  <span>/</span>
                  <span>{pick(flagship.category)}</span>
                </div>
                <h3 className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--ink)]">
                  {flagship.title}
                </h3>
                <p className="mt-3 text-sm sm:text-base leading-relaxed text-[var(--ink-muted)]">
                  {pick(flagship.tagline)}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-1.5">
                {flagship.stack.slice(0, 5).map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-slate-700 border border-[var(--line-faded)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="mt-6">
                <Link
                  to={`/work/${flagship.slug}`}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0b0d10] px-5 py-2 text-sm font-medium text-white hover:bg-neutral-800 transition-colors"
                >
                  <span>{pick({ en: 'Read case study', id: 'Baca studi kasus' })}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 overflow-hidden rounded-2xl" style={{ aspectRatio: '16 / 10' }}>
              <ProjectPreview project={flagship} interactive />
            </div>
          </div>
        </article>

        {/* Remaining 4 Projects in clean 2-column grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          {restProjects.map((project) => (
            <article
              key={project.slug}
              className="card-hover rounded-3xl p-5 sm:p-6 flex flex-col justify-between"
              style={{ ['--card-surface' as string]: project.accentTint }}
            >
              <div>
                <div className="overflow-hidden rounded-2xl mb-5" style={{ aspectRatio: '16 / 10' }}>
                  <ProjectPreview project={project} interactive />
                </div>

                <div className="flex items-center justify-between gap-2 text-xs font-mono-tech text-[var(--ink-faint)]">
                  <span>{pick(project.category)}</span>
                  <span>{project.year}</span>
                </div>

                <h3 className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight text-[var(--ink)]">
                  {project.title}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                  {pick(project.tagline)}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-[var(--line-faded)] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {project.stack.slice(0, 3).map((tech) => (
                    <span
                      key={tech}
                      className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 border border-[var(--line-faded)]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
                <Link
                  to={`/work/${project.slug}`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[var(--ink)] hover:text-[#0077e6] transition-colors"
                >
                  <span>{pick({ en: 'Case study', id: 'Studi kasus' })}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Craft Principles: Editorial Typographic Ledger (distinct rhythm from Work cards) */}
      <section id="craft" className="mx-auto max-w-[1200px] px-4 sm:px-8 pt-24 sm:pt-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          <div className="lg:col-span-4">
            <h2 className="font-display italic font-medium text-4xl sm:text-5xl tracking-tight text-[var(--ink)]">
              {pick({ en: 'How I Build', id: 'Prinsip Kerja' })}
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[var(--ink-muted)]">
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
                  <h3 className="text-lg font-semibold text-[var(--ink)]">
                    {pick(item.title)}
                  </h3>
                  <p className="mt-1.5 text-sm sm:text-base leading-relaxed text-[var(--ink-muted)]">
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
          <h2 className="font-display italic font-medium text-4xl sm:text-5xl tracking-tight text-[var(--ink)]">
            {pick({ en: 'Questions & Answers', id: 'Tanya & Jawab' })}
          </h2>
        </div>
        <AskPanel />
      </section>

      {/* Contact & Visitor Pass Printer */}
      <section id="contact" className="mx-auto max-w-[1200px] px-4 sm:px-8 pt-24 sm:pt-32 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-6">
            <h2 className="font-display italic font-medium text-4xl sm:text-5xl tracking-tight text-[var(--ink)]">
              {pick({ en: "Let's build something clear.", id: 'Mari bangun produk yang jelas.' })}
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[var(--ink-muted)] max-w-[460px]">
              {pick(PROFILE.availability)}. {pick(PROFILE.location)}.
            </p>

            {/* Primary Email Copy Control */}
            <div className="mt-6 rounded-2xl border border-[var(--line-faded)] bg-[var(--bg-subtle)] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--ink-faint)]">
                    Email
                  </span>
                  <span className="text-base font-semibold text-[var(--ink)]">
                    {PROFILE.email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0b0d10] px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 transition-colors"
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
                <div key={c.id} className="py-3.5 flex items-center justify-between gap-3 text-sm">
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
