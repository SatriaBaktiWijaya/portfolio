import { useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { useLang } from '@/context/LangContext';
import { PROJECTS } from '@/data/projects';
import { ScrollHero } from '@/components/craft/ScrollHero';
import { GitHubActivityCard } from '@/components/craft/GitHubActivityCard';
import { BeyondWorkSection } from '@/components/craft/BeyondWorkSection';
import { HowIBuildSection } from '@/components/craft/HowIBuildSection';
import { Recording } from '@/components/craft/Recording';
import { SkyKingdomTransition } from '@/components/craft/SkyKingdomTransition';
import { ForestHorizonTransition } from '@/components/craft/ForestHorizonTransition';
import { SeaHorizonTransition } from '@/components/craft/SeaHorizonTransition';
import { BeyondSnowLayer } from '@/components/craft/BeyondSnowLayer';
import { PageTransition } from '@/components/layout/PageTransition';
import { TiltGlareCard } from '@/components/reactbits/TiltGlareCard';
import { BlurText } from '@/components/reactbits/BlurText';

/** Hairline GPU-accelerated scroll progress indicator across the entire landing page. */
function ScrollProgressBar() {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  if (reduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[65] h-[2px] origin-left bg-[#0099ff]"
      style={{ scaleX }}
    />
  );
}

/** Scroll-scrubbed card entrance: glides up, scales in, and clarifies tied directly to scroll position. */
function ScrollRevealCard({
  index,
  children,
}: {
  index: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const isRightCol = index % 2 === 1;

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'start 0.78'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [isRightCol ? 44 : 28, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.96, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.85, 1], [0.32, 0.96, 1]);

  if (reduced) {
    return <div>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      style={{ y, scale, opacity }}
      className="will-change-transform"
    >
      {children}
    </motion.div>
  );
}

/** Scroll-scrubbed buoyant rise for full-width showcase sections (e.g. Floating Sky Island). */
function ScrollRiseSection({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'start 0.72'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [32, 0]);
  const opacity = useTransform(scrollYProgress, [0, 0.8, 1], [0.38, 0.95, 1]);

  if (reduced) {
    return <div>{children}</div>;
  }

  return (
    <motion.div ref={ref} style={{ y, opacity }} className="will-change-transform">
      {children}
    </motion.div>
  );
}

export function HomePage() {
  const { pick } = useLang();

  return (
    <PageTransition>
      <ScrollProgressBar />
      <ScrollHero />

      {/* Seamless 3-layer pixel-art floating sky kingdom horizon transition */}
      <SkyKingdomTransition />

      {/* Selected Work Showcase: Clean pure-white margins so 16:10 project cards keep 100% focus */}
      <section id="work" className="relative scroll-mt-24 overflow-x-clip w-full bg-[var(--bg-page)] pt-2 sm:pt-4 lg:pt-6">
        <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-10 lg:px-14">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5 mb-4 sm:mb-5">
            <h2 className="font-display italic font-medium text-[2.65rem] sm:text-5xl lg:text-6xl leading-[1.02] tracking-tight text-[var(--ink)]">
              <BlurText text={pick({ en: 'Selected Work', id: 'Karya Pilihan' })} />
            </h2>
            <span className="text-xs font-medium tracking-wider text-[var(--ink-faint)] tabular-nums shrink-0">
              {String(PROJECTS.length).padStart(2, '0')} {pick({ en: 'PROJECTS', id: 'PROYEK' })}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-4">
            {PROJECTS.map((project, idx) => (
              <ScrollRevealCard key={project.slug} index={idx}>
                <TiltGlareCard className="md:rounded-[20px]">
                  <Link
                    to={`/work/${project.slug}`}
                    data-project-slug={project.slug}
                    className="work-card group block rounded-[18px] touch-manipulation active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] md:relative md:overflow-hidden md:rounded-[20px] md:border md:border-black/8 md:aspect-[16/10]"
                  >
                    {/* Clean 16:10 Media Frame (unobstructed on mobile; full-bleed inside card on md+) */}
                    <div
                      className="relative overflow-hidden rounded-[18px] border border-black/8 aspect-[16/10] md:h-full md:w-full md:aspect-auto md:rounded-none md:border-0"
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
                            decoding="async"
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

                      {/* Desktop Hover Scrim + Staggered Motion Overlay Inside Card */}
                      <div
                        aria-hidden="true"
                        className="work-card-scrim hidden md:block pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
                      />

                      <span
                        aria-hidden="true"
                        className="work-card-arrow hidden md:inline-flex pointer-events-none absolute top-4 right-4 z-20 h-10 w-10 items-center justify-center rounded-full bg-white text-[#0b0d10] shadow-md"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </span>

                      <div className="hidden md:block pointer-events-none absolute inset-x-0 bottom-0 z-20 p-6">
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
                        <p className="work-card-reveal work-card-reveal-3 mt-1 text-xs text-white/85 line-clamp-1">
                          {pick(project.cardSubline)}
                        </p>
                      </div>
                    </div>

                    {/* Minimal Mobile Caption Row beneath unobstructed 16:10 artwork */}
                    <div className="flex md:hidden items-center justify-between gap-3 px-1 pt-2.5 pb-1">
                      <div className="min-w-0">
                        <h3 className="truncate text-[15px] font-semibold tracking-tight text-[var(--ink)] leading-snug">
                          {project.title}
                        </h3>
                        <p className="truncate text-xs text-[var(--ink-faint)] leading-snug mt-0.5">
                          {project.cardTags.slice(0, 2).join(' · ')}
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--line-faded)] bg-[#f6f8fb] text-[var(--ink)]"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                </TiltGlareCard>
              </ScrollRevealCard>
            ))}
          </div>
        </div>
      </section>

      {/* Floating Sky Island: Live GitHub Contributions & Sky-Kingdom Outpost */}
      <section
        id="github"
        aria-label={pick({ en: 'GitHub commits and contributions', id: 'Commit dan kontribusi GitHub' })}
        className="relative scroll-mt-24 overflow-x-clip w-full bg-[var(--bg-page)] pt-12 sm:pt-18 lg:pt-20 pb-2 sm:pb-4"
      >
        <div className="mx-auto max-w-[1360px] px-4 sm:px-8">
          <ScrollRiseSection>
            <GitHubActivityCard />
          </ScrollRiseSection>
        </div>
      </section>

      {/* Beyond Work + Misty Pine Forest wrapped in one continuous sky so snow falls seamlessly into the trees */}
      <div className="relative overflow-x-clip bg-[var(--bg-page)]">
        <BeyondWorkSection />
        <ForestHorizonTransition />
        <BeyondSnowLayer />
      </div>

      {/* How I Build: Single Highlighted Editorial Manifesto with Micro-Animations */}
      <HowIBuildSection />

      {/* Seamless 3-layer pixel-art sea, lighthouse & sailboat finale above Footer */}
      <SeaHorizonTransition />
    </PageTransition>
  );
}
