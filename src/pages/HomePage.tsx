import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { PROFILE } from '@/data/profile';
import { PROJECTS } from '@/data/projects';
import { ScrollHero } from '@/components/craft/ScrollHero';
import { GitHubActivityCard } from '@/components/craft/GitHubActivityCard';
import { BeyondWorkSection } from '@/components/craft/BeyondWorkSection';
import { Recording } from '@/components/craft/Recording';
import { SkyKingdomTransition } from '@/components/craft/SkyKingdomTransition';
import { ForestHorizonTransition } from '@/components/craft/ForestHorizonTransition';
import { SeaHorizonTransition } from '@/components/craft/SeaHorizonTransition';
import { BeyondSnowLayer } from '@/components/craft/BeyondSnowLayer';
import { PageTransition } from '@/components/layout/PageTransition';

export function HomePage() {
  const { pick } = useLang();

  return (
    <PageTransition>
      <ScrollHero />

      {/* Seamless 3-layer pixel-art floating sky kingdom horizon transition */}
      <SkyKingdomTransition />

      {/* Selected Work Showcase: Clean pure-white margins so 16:10 project cards keep 100% focus */}
      <section id="work" data-biome="castle" className="relative scroll-mt-24 w-full bg-[var(--bg-page)] pt-2 sm:pt-4 lg:pt-6">
        <div className="mx-auto w-full max-w-[1380px] px-6 sm:px-10 lg:px-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
            <h2 className="font-display italic font-medium text-6xl leading-[1.02] tracking-tight text-[var(--ink)]">
              {pick({ en: 'Selected Work', id: 'Karya Pilihan' })}
            </h2>
            <span className="font-mono-tech text-xs text-[var(--ink-faint)]">
              {String(PROJECTS.length).padStart(2, '0')} {pick({ en: 'PROJECTS', id: 'PROYEK' })}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {PROJECTS.map((project) => (
              <Link
                key={project.slug}
                to={`/work/${project.slug}`}
                data-project-slug={project.slug}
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
        className="relative scroll-mt-24 overflow-x-clip w-full bg-[var(--bg-page)] pt-14 sm:pt-18 lg:pt-20 pb-2 sm:pb-4"
      >
        <div className="mx-auto max-w-[1360px] px-4 sm:px-8">
          <GitHubActivityCard />
        </div>
      </section>

      {/* Beyond Work + Misty Pine Forest wrapped in one continuous sky so snow falls seamlessly into the trees */}
      <div className="relative overflow-x-clip bg-[var(--bg-page)]">
        <BeyondWorkSection />
        <ForestHorizonTransition />
        <BeyondSnowLayer />
      </div>

      {/* Craft Principles: Editorial Typographic Ledger */}
      <section id="craft" data-biome="sea" className="relative scroll-mt-24 w-full bg-[var(--bg-page)] pt-4 sm:pt-6 lg:pt-8 pb-6 sm:pb-8">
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

      {/* Seamless 3-layer pixel-art sea, lighthouse & sailboat finale above Footer */}
      <SeaHorizonTransition />
    </PageTransition>
  );
}
