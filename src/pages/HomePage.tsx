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
import { TiltGlareCard } from '@/components/reactbits/TiltGlareCard';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';
import { BlurText } from '@/components/reactbits/BlurText';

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
              <BlurText text={pick({ en: 'Selected Work', id: 'Karya Pilihan' })} />
            </h2>
            <span className="text-xs font-medium tracking-wider text-[var(--ink-faint)] tabular-nums">
              {String(PROJECTS.length).padStart(2, '0')} {pick({ en: 'PROJECTS', id: 'PROYEK' })}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {PROJECTS.map((project) => (
              <TiltGlareCard key={project.slug} className="rounded-[20px]">
                <Link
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
                      <span className="mt-2 text-xs uppercase tracking-wider text-[var(--ink-faint)] tabular-nums">
                        Placeholder · /media/{project.slug}.webp
                      </span>
                    </div>
                  )}
                </div>

                {/* Hover Scrim + Staggered Motion Overlay Inside Card (always legible on touch screens) */}
                <div
                  aria-hidden="true"
                  className="work-card-scrim pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/80 via-black/26 to-transparent"
                />

                <span
                  aria-hidden="true"
                  className="work-card-arrow pointer-events-none absolute top-3 right-3 sm:top-4 sm:right-4 z-20 inline-flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white text-[#0b0d10] shadow-md"
                >
                  <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>

                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-4 sm:p-6">
                  <div className="work-card-reveal work-card-reveal-1 flex flex-wrap gap-1 sm:gap-1.5">
                    {project.cardTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-white/18 backdrop-blur-md border border-white/20 px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-medium text-white"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <h3 className="work-card-reveal work-card-reveal-2 mt-2 sm:mt-2.5 text-lg sm:text-2xl font-semibold leading-[1.15] tracking-[-0.02em] text-white">
                    {pick(project.cardHeadline)}
                  </h3>
                  <p className="work-card-reveal work-card-reveal-3 mt-0.5 sm:mt-1 text-[11px] sm:text-xs text-white/85">
                    {pick(project.cardSubline)}
                  </p>
                </div>
              </Link>
              </TiltGlareCard>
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

      {/* Craft Principles: Compact 2x2 Studio Grid */}
      <section id="craft" data-biome="sea" className="relative scroll-mt-24 w-full bg-[var(--bg-page)] pt-4 sm:pt-6 lg:pt-8 pb-6 sm:pb-8">
        <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <h2 className="font-display italic font-medium text-5xl sm:text-6xl leading-[1.02] tracking-tight text-[var(--ink)]">
              <BlurText text={pick({ en: 'How I Build', id: 'Prinsip Kerja' })} />
            </h2>
            <span className="text-xs font-medium tracking-wider text-[var(--ink-faint)] tabular-nums">
              04 {pick({ en: 'PRINCIPLES', id: 'PRINSIP' })}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {PROFILE.principles.map((item) => (
              <SpotlightCard
                key={item.number}
                className="rounded-[22px] border border-[var(--line-faded)] bg-[#f6f8fb] p-5 sm:p-6 transition-colors hover:border-[var(--line-strong)]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-5 items-center justify-center rounded-md bg-[#e8f6ff] border border-[#bce6ff] px-1.5 text-[10px] font-semibold text-[#0077d4] tabular-nums">
                    {item.number}
                  </span>
                  <h3 className="text-sm sm:text-[15px] font-semibold text-[var(--ink)]">
                    {pick(item.title)}
                  </h3>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                  {pick(item.description)}
                </p>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      {/* Seamless 3-layer pixel-art sea, lighthouse & sailboat finale above Footer */}
      <SeaHorizonTransition />
    </PageTransition>
  );
}
