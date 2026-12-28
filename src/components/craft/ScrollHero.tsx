import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { PROFILE } from '@/data/profile';
import { SkyCanvas } from '@/components/craft/SkyCanvas';
import { AsciiPortrait } from '@/components/craft/AsciiPortrait';
import { MindBloomLayer, type MindBloomHandle } from '@/components/craft/MindBloomLayer';
import { hasCompletedBootPreload } from '@/utils/preloadAssets';

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface HeroBirdSpec {
  id: string;
  width: number;
  height: number;
  color: string;
  opacityClass: string;
  top: string;
  restLeft: string;
  glideDuration: string;
  glideDelay: string;
  bobDuration: string;
  bobDelay: string;
  flapDuration: string;
  flapDelay: string;
}

const HERO_BIRDS: readonly HeroBirdSpec[] = [
  {
    id: 'lead',
    width: 15,
    height: 12,
    color: 'var(--sky-deep)',
    opacityClass: 'opacity-75',
    top: '10px',
    restLeft: '16%',
    glideDuration: '44s',
    glideDelay: '-8s',
    bobDuration: '4.6s',
    bobDelay: '0s',
    flapDuration: '1.05s',
    flapDelay: '0s',
  },
  {
    id: 'wingmate',
    width: 10,
    height: 8,
    color: 'var(--sky-mid)',
    opacityClass: 'opacity-65',
    top: '30px',
    restLeft: '23%',
    glideDuration: '48s',
    glideDelay: '-12.5s',
    bobDuration: '5.3s',
    bobDelay: '-1.4s',
    flapDuration: '0.94s',
    flapDelay: '-0.38s',
  },
  {
    id: 'scout',
    width: 15,
    height: 12,
    color: 'var(--sky-mid)',
    opacityClass: 'opacity-60',
    top: '18px',
    restLeft: '76%',
    glideDuration: '54s',
    glideDelay: '-40s',
    bobDuration: '5.8s',
    bobDelay: '-2.6s',
    flapDuration: '1.16s',
    flapDelay: '-0.62s',
  },
];

export function ScrollHero() {
  const { lang, pick } = useLang();

  const runwayRef = useRef<HTMLElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);
  const heroCopyRef = useRef<HTMLDivElement | null>(null);
  const h1BoxRef = useRef<HTMLHeadingElement | null>(null);
  const slotRef = useRef<HTMLSpanElement | null>(null);
  const portraitLayerRef = useRef<HTMLDivElement | null>(null);
  const birdsLayerRef = useRef<HTMLDivElement | null>(null);
  const mindBloomRef = useRef<MindBloomHandle | null>(null);

  const beforeWordRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const afterWordRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const skyDissolveRef = useRef<number>(0);
  const portraitRevealRef = useRef<number>(0);

  const [portraitVisible, setPortraitVisible] = useState(false);
  const [mindOpen, setMindOpen] = useState(false);
  const [heroEntered, setHeroEntered] = useState(() => hasCompletedBootPreload());
  const [scrolledPastTop, setScrolledPastTop] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  // Trigger opening Hero entrance right as InitialPreloader lifts (or immediately if already booted)
  useEffect(() => {
    if (heroEntered) return;
    const onReady = () => setHeroEntered(true);
    window.addEventListener('app:preloader-done', onReady, { once: true });
    // Safety fallback in case preloader already resolved before mount
    const fallback = window.setTimeout(() => setHeroEntered(true), 2600);
    return () => {
      window.removeEventListener('app:preloader-done', onReady);
      window.clearTimeout(fallback);
    };
  }, [heroEntered]);

  // Fade out bottom scroll cue as soon as user starts descending
  useEffect(() => {
    const onScroll = () => {
      setScrolledPastTop(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const beforeCopy = PROFILE.heroBefore[lang];
  const afterCopy = PROFILE.heroAfter[lang];

  const beforeLine1Words = beforeCopy.line1.split(' ');
  const beforeLine2Words = beforeCopy.line2.split(' ');
  const totalBeforeWords = beforeLine1Words.length + beforeLine2Words.length;

  const afterLeadWords = afterCopy.lead.split(' ');
  const afterTrailWords = afterCopy.trail.split(' ');
  const afterLine2Words = afterCopy.line2.split(' ');

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      skyDissolveRef.current = 0;
      portraitRevealRef.current = 1;
      if (birdsLayerRef.current) {
        birdsLayerRef.current.style.opacity = '1';
      }
      setPortraitVisible(true);
      return;
    }

    let disposed = false;
    let rafId = 0;
    let postMountRafA = 0;
    let postMountRafB = 0;
    let postMountTimer = 0;
    let boxesCache: { center: RectBox; slot: RectBox } | null = null;

    const measureBoxes = (): { center: RectBox; slot: RectBox } | null => {
      const sticky = stickyRef.current;
      const h1 = h1BoxRef.current;
      const slot = slotRef.current;
      if (!sticky || !h1 || !slot) return null;

      const layoutW = sticky.offsetWidth;
      const layoutH = sticky.offsetHeight;
      if (layoutW <= 0 || layoutH <= 0) return null;

      const sRect = sticky.getBoundingClientRect();
      const hRect = h1.getBoundingClientRect();
      const slRect = slot.getBoundingClientRect();
      if (sRect.width <= 0 || sRect.height <= 0) return null;

      // Normalize by active CSS transform scale so measurements stay accurate
      // even if queried transiently during a scaled route transition frame.
      const scaleX = sRect.width / layoutW;
      const scaleY = sRect.height / layoutH;

      const centerSize = layoutW < 640 ? 176 : 224;
      const hRelTop = (hRect.top - sRect.top) / scaleY;
      const hRelHeight = hRect.height / scaleY;

      const center: RectBox = {
        x: (layoutW - centerSize) / 2,
        y: hRelTop + (hRelHeight - centerSize) / 2,
        w: centerSize,
        h: centerSize,
      };

      const slotBox: RectBox = {
        x: (slRect.left - sRect.left) / scaleX,
        y: (slRect.top - sRect.top) / scaleY,
        w: slRect.width / scaleX,
        h: slRect.height / scaleY,
      };

      return { center, slot: slotBox };
    };

    const applyProgress = () => {
      const runway = runwayRef.current;
      const sticky = stickyRef.current;
      if (!runway || !sticky) return;

      const rect = runway.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > window.innerHeight + 120) return;
      const maxScroll = Math.max(1, runway.offsetHeight - sticky.offsetHeight);
      const p = clamp01(-rect.top / maxScroll);

      // 1. Sky radial dissolve (0 -> 1 across p in [0.01, 0.44]) + Freefall mind layer
      const skyDissolve = clamp01((p - 0.01) / 0.43);
      skyDissolveRef.current = skyDissolve;
      if (birdsLayerRef.current) {
        birdsLayerRef.current.style.opacity = String(clamp01(1 - skyDissolve * 1.45).toFixed(3));
      }
      mindBloomRef.current?.updateScroll(p);

      // 2. Before headline staggered word exit (p in [0.03, 0.34])
      for (let i = 0; i < totalBeforeWords; i++) {
        const el = beforeWordRefs.current[i];
        if (!el) continue;
        const start = 0.03 + i * 0.036;
        const u = clamp01((p - start) / 0.12);
        el.style.opacity = String(1 - u);
        el.style.transform = `translate3d(0, ${(-14 * u).toFixed(2)}px, 0)`;
      }

      // 4. After headline staggered word entry (p in [0.56, 0.84])
      const afterTotal = afterLeadWords.length + afterTrailWords.length + afterLine2Words.length;
      for (let i = 0; i < afterTotal; i++) {
        const el = afterWordRefs.current[i];
        if (!el) continue;
        const start = 0.56 + i * 0.032;
        const u = easeOutCubic(clamp01((p - start) / 0.12));
        el.style.opacity = String(u);
        el.style.transform = `translate3d(0, ${(14 * (1 - u)).toFixed(2)}px, 0)`;
      }

      // 5. Center ASCII Portrait reveal (p in [0.16, 0.46]) -> snappy dock into slot (p in [0.54, 0.82])
      portraitRevealRef.current = clamp01((p - 0.16) / 0.30);

      const isVis = p >= 0.15;
      setPortraitVisible((prev) => (prev === isVis ? prev : isVis));

      const layer = portraitLayerRef.current;
      if (layer) {
        if (!boxesCache) boxesCache = measureBoxes();
        if (boxesCache) {
          const morphT = easeOutCubic(clamp01((p - 0.54) / 0.28));
          const x = lerp(boxesCache.center.x, boxesCache.slot.x, morphT);
          const y = lerp(boxesCache.center.y, boxesCache.slot.y, morphT);
          const w = lerp(boxesCache.center.w, boxesCache.slot.w, morphT);
          const h = lerp(boxesCache.center.h, boxesCache.slot.h, morphT);
          const fadeIn = clamp01((p - 0.15) / 0.08);

          layer.style.opacity = String(fadeIn);
          layer.style.width = `${w.toFixed(1)}px`;
          layer.style.height = `${h.toFixed(1)}px`;
          layer.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          layer.style.pointerEvents = p >= 0.18 ? 'auto' : 'none';
          layer.style.visibility = p >= 0.15 ? 'visible' : 'hidden';
        }
      }
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        applyProgress();
      });
    };

    const handleResize = () => {
      boxesCache = null;
      scheduleUpdate();
    };

    const handlePageMounted = () => {
      cancelAnimationFrame(postMountRafA);
      cancelAnimationFrame(postMountRafB);
      window.clearTimeout(postMountTimer);

      boxesCache = null;
      applyProgress();

      // Re-measure after PageTransition releases fixed staging & resets transform: none
      postMountRafA = requestAnimationFrame(() => {
        if (disposed) return;
        boxesCache = null;
        applyProgress();
        postMountRafB = requestAnimationFrame(() => {
          if (disposed) return;
          boxesCache = null;
          applyProgress();
        });
      });

      postMountTimer = window.setTimeout(() => {
        if (disposed) return;
        boxesCache = null;
        applyProgress();
      }, 120);
    };

    // Wait a tick for fonts/layout, then measure and sync initial frame
    const initTimer = window.setTimeout(() => {
      if (disposed) return;
      boxesCache = measureBoxes();
      applyProgress();
    }, 30);

    document.fonts?.ready?.then(() => {
      if (disposed) return;
      boxesCache = null;
      scheduleUpdate();
    });

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', handleResize);
    window.addEventListener('app:page-mounted', handlePageMounted);

    const ro = new ResizeObserver(handleResize);
    if (stickyRef.current) ro.observe(stickyRef.current);
    if (h1BoxRef.current) ro.observe(h1BoxRef.current);

    return () => {
      disposed = true;
      window.clearTimeout(initTimer);
      window.clearTimeout(postMountTimer);
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(postMountRafA);
      cancelAnimationFrame(postMountRafB);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('app:page-mounted', handlePageMounted);
      ro.disconnect();
    };
  }, [
    lang,
    reducedMotion,
    totalBeforeWords,
    afterLeadWords.length,
    afterTrailWords.length,
    afterLine2Words.length,
  ]);

  let beforeIdx = 0;
  let afterIdx = 0;

  return (
    <section
      ref={runwayRef}
      id="hero"
      data-biome="sky"
      aria-label="Hero"
      className={reducedMotion ? 'relative min-h-[82vh] bg-white' : 'relative h-[168vh] sm:h-[180vh] bg-white'}
    >
      <div
        ref={stickyRef}
        className="sticky top-0 h-[100dvh] w-full overflow-hidden flex items-center justify-center px-4 sm:px-8 pt-20 pb-12"
      >
        {/* Sky Background (dissolves radially inward on scroll) */}
        <div className="absolute inset-0">
          <SkyCanvas
            seed={104}
            cell={18}
            drift={96}
            clearTargetRef={heroCopyRef}
            dissolveProgressRef={skyDissolveRef}
          />
        </div>

        {/* Freefall Mind-Bloom Layer (present from start, rises past you as you scroll) */}
        <MindBloomLayer ref={mindBloomRef} active={mindOpen} reducedMotion={reducedMotion} />

        {/* Calm minimalist Castle-style pixel V-silhouette birds gliding smoothly across the upper sky */}
        <div
          ref={birdsLayerRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[13%] sm:top-[14%] h-20 z-[6] overflow-hidden"
        >
          {HERO_BIRDS.map((bird) => (
            <div
              key={bird.id}
              className={reducedMotion ? 'absolute' : 'hero-bird-glide absolute left-0'}
              style={
                reducedMotion
                  ? { top: bird.top, left: bird.restLeft }
                  : {
                      top: bird.top,
                      animationDuration: bird.glideDuration,
                      animationDelay: bird.glideDelay,
                    }
              }
            >
              <div
                className={reducedMotion ? undefined : 'hero-bird-bob'}
                style={
                  reducedMotion
                    ? undefined
                    : { animationDuration: bird.bobDuration, animationDelay: bird.bobDelay }
                }
              >
                <svg
                  viewBox="0 0 5 4"
                  width={bird.width}
                  height={bird.height}
                  shapeRendering="crispEdges"
                  className={bird.opacityClass}
                >
                  <rect x="2" y="2" width="1" height="1" fill={bird.color} />
                  <g
                    className={reducedMotion ? undefined : 'hero-bird-wings-up'}
                    style={
                      reducedMotion
                        ? undefined
                        : { animationDuration: bird.flapDuration, animationDelay: bird.flapDelay }
                    }
                  >
                    <rect x="0" y="0" width="1" height="1" fill={bird.color} />
                    <rect x="1" y="1" width="1" height="1" fill={bird.color} />
                    <rect x="3" y="1" width="1" height="1" fill={bird.color} />
                    <rect x="4" y="0" width="1" height="1" fill={bird.color} />
                  </g>
                  {!reducedMotion && (
                    <g
                      className="hero-bird-wings-down"
                      style={{
                        animationDuration: bird.flapDuration,
                        animationDelay: bird.flapDelay,
                      }}
                    >
                      <rect x="1" y="2" width="1" height="1" fill={bird.color} />
                      <rect x="3" y="2" width="1" height="1" fill={bird.color} />
                      <rect x="0" y="3" width="1" height="1" fill={bird.color} />
                      <rect x="4" y="3" width="1" height="1" fill={bird.color} />
                    </g>
                  )}
                </svg>
              </div>
            </div>
          ))}
        </div>

        {/* Morphing Floating ASCII Portrait Layer (Frame 3 center -> Frame 5 inline dock) */}
        {!reducedMotion && (
          <div
            ref={portraitLayerRef}
            aria-hidden={!portraitVisible}
            className="absolute left-0 top-0 z-20 will-change-transform"
            style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
          >
            <AsciiPortrait
              revealProgressRef={portraitRevealRef}
              onActiveChange={setMindOpen}
            />
          </div>
        )}

        {/* Centered Hero Copy Block */}
        <div
          ref={heroCopyRef}
          className="relative z-10 mx-auto max-w-[1040px] text-center px-4 py-6 sm:px-10 sm:py-8 rounded-3xl"
        >
          <h1
            ref={h1BoxRef}
            aria-label={`${beforeCopy.line1} ${beforeCopy.line2}`}
            className="grid place-items-center font-display italic font-medium tracking-[-0.025em] text-[var(--ink)] leading-[0.96] transition-[opacity,transform,filter] duration-[680ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              fontSize: 'clamp(3.5rem, 8.6vw, 7.25rem)',
              opacity: heroEntered || reducedMotion ? 1 : 0,
              transform: heroEntered || reducedMotion ? 'translate3d(0, 0, 0) scale(1)' : 'translate3d(0, 18px, 0) scale(0.985)',
              filter: heroEntered || reducedMotion ? 'blur(0px)' : 'blur(6px)',
            }}
          >
            {/* BEFORE Headline (visible at p = 0, fades out word-by-word) */}
            {!reducedMotion && (
              <span
                aria-hidden="true"
                className="col-start-1 row-start-1 flex flex-col items-center pointer-events-none"
              >
                <span className="flex flex-wrap justify-center gap-x-[0.26em]">
                  {beforeLine1Words.map((word) => {
                    const idx = beforeIdx++;
                    return (
                      <span
                        key={`b1-${idx}`}
                        ref={(el) => {
                          beforeWordRefs.current[idx] = el;
                        }}
                        className="inline-block"
                      >
                        {word}
                      </span>
                    );
                  })}
                </span>
                <span className="flex flex-wrap justify-center gap-x-[0.26em]">
                  {beforeLine2Words.map((word) => {
                    const idx = beforeIdx++;
                    return (
                      <span
                        key={`b2-${idx}`}
                        ref={(el) => {
                          beforeWordRefs.current[idx] = el;
                        }}
                        className="inline-block"
                      >
                        {word}
                      </span>
                    );
                  })}
                </span>
              </span>
            )}

            {/* AFTER Headline (fades in word-by-word as portrait docks into inline slot) */}
            <span
              aria-hidden="true"
              className="col-start-1 row-start-1 flex flex-col items-center"
            >
              <span className="flex flex-wrap items-center justify-center gap-x-[0.26em]">
                {afterLeadWords.map((word) => {
                  const idx = afterIdx++;
                  return (
                    <span
                      key={`al-${idx}`}
                      ref={(el) => {
                        afterWordRefs.current[idx] = el;
                      }}
                      style={{ opacity: reducedMotion ? 1 : 0 }}
                      className="inline-block"
                    >
                      {word}
                    </span>
                  );
                })}

                {/* Inline docking slot between "Satria" and "builds" */}
                <span
                  ref={slotRef}
                  className="inline-block align-middle mx-1 sm:mx-2 shrink-0"
                  style={{
                    width: 'clamp(68px, 8.2vw, 114px)',
                    height: 'clamp(68px, 8.2vw, 114px)',
                  }}
                >
                  {reducedMotion && <AsciiPortrait onActiveChange={setMindOpen} />}
                </span>

                {afterTrailWords.map((word) => {
                  const idx = afterIdx++;
                  return (
                    <span
                      key={`at-${idx}`}
                      ref={(el) => {
                        afterWordRefs.current[idx] = el;
                      }}
                      style={{ opacity: reducedMotion ? 1 : 0 }}
                      className="inline-block"
                    >
                      {word}
                    </span>
                  );
                })}
              </span>

              <span className="flex flex-wrap justify-center gap-x-[0.26em]">
                {afterLine2Words.map((word) => {
                  const idx = afterIdx++;
                  return (
                    <span
                      key={`al2-${idx}`}
                      ref={(el) => {
                        afterWordRefs.current[idx] = el;
                      }}
                      style={{ opacity: reducedMotion ? 1 : 0 }}
                      className="inline-block"
                    >
                      {word}
                    </span>
                  );
                })}
              </span>
            </span>
          </h1>

          <p
            className="mx-auto mt-7 sm:mt-8 max-w-[540px] text-base leading-relaxed text-[var(--ink-muted)] transition-[opacity,transform] duration-[620ms] delay-[110ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              opacity: heroEntered || reducedMotion ? 1 : 0,
              transform: heroEntered || reducedMotion ? 'translate3d(0, 0, 0)' : 'translate3d(0, 14px, 0)',
            }}
          >
            {pick(PROFILE.heroSubtitle)}
          </p>
        </div>

        {/* Subtle bottom scroll invitation that fades out as soon as user starts descending */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-7 sm:bottom-9 z-20 flex justify-center transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            opacity: heroEntered && !scrolledPastTop ? 1 : 0,
            transform:
              heroEntered && !scrolledPastTop
                ? 'translate3d(0, 0, 0)'
                : 'translate3d(0, 10px, 0)',
          }}
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line-faded)] bg-white/90 px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-[var(--ink-muted)] shadow-[0_4px_16px_rgba(11,13,16,0.06)] backdrop-blur-xs">
            <span>{pick({ en: 'Scroll to explore', id: 'Gulir ke bawah' })}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[#0099ff] ${reducedMotion ? '' : 'animate-bounce'}`}
            />
          </span>
        </div>
      </div>
    </section>
  );
}
