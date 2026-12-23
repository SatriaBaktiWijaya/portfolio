import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { PROFILE } from '@/data/profile';
import { PROJECTS } from '@/data/projects';
import { ScrollHero } from '@/components/craft/ScrollHero';
import { GitHubActivityCard } from '@/components/craft/GitHubActivityCard';
import { BeyondWorkSection } from '@/components/craft/BeyondWorkSection';
import { Recording } from '@/components/craft/Recording';
import { AskPanel } from '@/components/craft/AskPanel';
import { VisitorPass } from '@/components/craft/VisitorPass';
import { SkyKingdomTransition } from '@/components/craft/SkyKingdomTransition';
import { ForestHorizonTransition } from '@/components/craft/ForestHorizonTransition';
import { SeaHorizonTransition } from '@/components/craft/SeaHorizonTransition';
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

      {/* Seamless 3-layer pixel-art floating sky kingdom horizon transition */}
      <SkyKingdomTransition />

      {/* Selected Work Showcase: Clean pure-white margins so 16:10 project cards keep 100% focus */}
      <section id="work" data-biome="castle" className="relative w-full bg-[var(--bg-page)] pt-2 sm:pt-4 lg:pt-6">
        <div className="mx-auto w-full max-w-[1380px] px-6 sm:px-10 lg:px-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
            <h2 className="font-display italic font-medium text-6xl leading-[1.02] tracking-tight text-[var(--ink)]">
              {pick({ en: 'Selected Work', id: 'Karya Pilihan' })}
            </h2>
            <span className="font-mono-tech text-xs text-[var(--ink-faint)]">
              05 {pick({ en: 'PROJECTS', id: 'PROYEK' })}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {PROJECTS.map((project) => (
              <Link
                key={project.slug}
                to={`/work/${project.slug}`}
                data-perch="card"
                className="work-card group relative block overflow-hidden rounded-[20px] border border-black/8 aspect-[16/10] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              style={{ backgroundColor: project.accentTint }}
            >
              {/* Uncropped 16:10 Video Surface matching exact 1600x1000 render ratio */}
              <div className="work-card-media h-full w-full">
                {project.media?.video ? (
                  <Recording
                    src={project.media.video}
                    poster={project.media.poster}
                    playMode="hover"
                    aspectRatio="16 / 10"
                    className="h-full w-full"
                  />
                ) : project.media?.poster ? (
                  <img
                    src={project.media.poster}
                    alt={project.title}
                    width={1600}
                    height={1000}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="relative h-full w-full flex flex-col items-center justify-center p-6">
                    <div
                      aria-hidden="true"
                      className="absolute inset-5 rounded-2xl border border-dashed border-black/12"
                    />
                    <span className="font-display italic text-4xl text-[#0b0d10]/85">
                      {project.title}
                    </span>
                    <span className="mt-2 font-mono-tech text-xs uppercase tracking-wider text-[var(--ink-faint)]">
                      Placeholder · /media/{project.slug}.webp
                    </span>
                  </div>
                )}
              </div>

              {/* Hover Scrim + Staggered Motion Overlay Inside Card */}
              <div
                aria-hidden="true"
                className="work-card-scrim pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/82 via-black/38 to-black/10"
              />

              <span
                aria-hidden="true"
                className="work-card-arrow pointer-events-none absolute top-4 right-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0b0d10] shadow-md"
              >
                <ArrowUpRight className="h-4 w-4" />
              </span>

              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-5 sm:p-6">
                <div className="work-card-reveal work-card-reveal-1 flex flex-wrap gap-1.5">
                  {project.cardTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-white/18 backdrop-blur-md border border-white/20 px-2.5 py-1 text-xs font-medium text-white"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <h3 className="work-card-reveal work-card-reveal-2 mt-2.5 text-2xl font-semibold leading-[1.15] tracking-[-0.02em] text-white">
                  {pick(project.cardHeadline)}
                </h3>
                <p className="work-card-reveal work-card-reveal-3 mt-1 text-xs text-white/80">
                  {pick(project.cardSubline)}
                </p>
              </div>
            </Link>
          ))}
          </div>
        </div>
      </section>

      {/* Floating Sky Island: Live GitHub Contributions & Sky-Kingdom Outpost */}
      <section
        id="github"
        data-biome="camp"
        aria-label={pick({ en: 'GitHub commits and contributions', id: 'Commit dan kontribusi GitHub' })}
        className="relative overflow-x-clip w-full bg-[var(--bg-page)] pt-14 sm:pt-18 lg:pt-20 pb-4 sm:pb-6"
      >
        <div className="mx-auto max-w-[1360px] px-4 sm:px-8">
          <GitHubActivityCard />
        </div>
      </section>

      {/* Seamless 3-layer pixel-art misty sky forest horizon transition */}
      <ForestHorizonTransition />

      {/* Beyond Work: Depth-layered collage & inline branded community/campus/video links */}
      <BeyondWorkSection />

      {/* Craft Principles: Editorial Typographic Ledger (distinct rhythm from Work cards) */}
      <section id="craft" data-biome="sea" className="relative w-full bg-[var(--bg-page)] pt-12 sm:pt-16 lg:pt-20">
        <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-8">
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
        </div>
      </section>

      {/* Interactive FAQ / Ask Panel */}
      <section id="faq" data-biome="sea" className="relative w-full bg-[var(--bg-page)] pt-14 sm:pt-18 lg:pt-20">
        <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-8">
          <div className="mb-6">
            <h2 className="font-display italic font-medium text-6xl leading-[1.02] tracking-tight text-[var(--ink)]">
              {pick({ en: 'Questions & Answers', id: 'Tanya & Jawab' })}
            </h2>
          </div>
          <AskPanel />
        </div>
      </section>

      {/* Contact & Visitor Pass Printer */}
      <section id="contact" data-biome="sea" className="relative w-full bg-[var(--bg-page)] pt-14 sm:pt-18 lg:pt-20 pb-6 sm:pb-8">
        <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-8">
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
        </div>
      </section>

      {/* Seamless 3-layer pixel-art sea, lighthouse & sailboat finale above Footer */}
      <SeaHorizonTransition />
    </PageTransition>
  );
}
