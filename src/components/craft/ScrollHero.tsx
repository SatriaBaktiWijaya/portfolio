import { useEffect, useRef, useState } from 'react';
import { useLang } from '@/context/LangContext';
import { PROFILE } from '@/data/profile';
import { SkyCanvas } from '@/components/craft/SkyCanvas';
import { AsciiPortrait } from '@/components/craft/AsciiPortrait';
import { MindBloomLayer, type MindBloomHandle } from '@/components/craft/MindBloomLayer';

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

export function ScrollHero() {
  const { lang, pick } = useLang();

  const runwayRef = useRef<HTMLElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);
  const heroCopyRef = useRef<HTMLDivElement | null>(null);
  const h1BoxRef = useRef<HTMLHeadingElement | null>(null);
  const slotRef = useRef<HTMLSpanElement | null>(null);
  const portraitLayerRef = useRef<HTMLDivElement | null>(null);
  const mindBloomRef = useRef<MindBloomHandle | null>(null);

  const beforeWordRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const afterWordRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const skyDissolveRef = useRef<number>(0);
  const portraitRevealRef = useRef<number>(0);

  const [portraitVisible, setPortraitVisible] = useState(false);
  const [mindOpen, setMindOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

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
      setPortraitVisible(true);
      return;
    }

    let rafId = 0;
    let boxesCache: { center: RectBox; slot: RectBox } | null = null;

    const measureBoxes = (): { center: RectBox; slot: RectBox } | null => {
      const sticky = stickyRef.current;
      const h1 = h1BoxRef.current;
      const slot = slotRef.current;
      if (!sticky || !h1 || !slot) return null;

      const sRect = sticky.getBoundingClientRect();
      const hRect = h1.getBoundingClientRect();
      const slRect = slot.getBoundingClientRect();

      const centerSize = sRect.width < 640 ? 176 : 224;
      const center: RectBox = {
        x: (sRect.width - centerSize) / 2,
        y: hRect.top - sRect.top + (hRect.height - centerSize) / 2,
        w: centerSize,
        h: centerSize,
      };

      const slotBox: RectBox = {
        x: slRect.left - sRect.left,
        y: slRect.top - sRect.top,
        w: slRect.width,
        h: slRect.height,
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

      // 1. Sky radial dissolve (0 -> 1 across p in [0.02, 0.58]) + Freefall mind layer
      skyDissolveRef.current = clamp01((p - 0.02) / 0.56);
      mindBloomRef.current?.updateScroll(p);

      // 2. Before headline staggered word exit (p in [0.04, 0.42])
      for (let i = 0; i < totalBeforeWords; i++) {
        const el = beforeWordRefs.current[i];
        if (!el) continue;
        const start = 0.04 + i * 0.045;
        const u = clamp01((p - start) / 0.14);
        el.style.opacity = String(1 - u);
        el.style.transform = `translate3d(0, ${(-12 * u).toFixed(2)}px, 0)`;
      }

      // 4. After headline staggered word entry (p in [0.70, 0.96])
      const afterTotal = afterLeadWords.length + afterTrailWords.length + afterLine2Words.length;
      for (let i = 0; i < afterTotal; i++) {
        const el = afterWordRefs.current[i];
        if (!el) continue;
        const start = 0.70 + i * 0.036;
        const u = easeOutCubic(clamp01((p - start) / 0.13));
        el.style.opacity = String(u);
        el.style.transform = `translate3d(0, ${(12 * (1 - u)).toFixed(2)}px, 0)`;
      }

      // 5. Center ASCII Portrait reveal (p in [0.22, 0.58]) -> hold -> dock into slot (p in [0.68, 0.94])
      portraitRevealRef.current = clamp01((p - 0.22) / 0.36);

      const isVis = p >= 0.21;
      setPortraitVisible((prev) => (prev === isVis ? prev : isVis));

      const layer = portraitLayerRef.current;
      if (layer) {
        if (!boxesCache) boxesCache = measureBoxes();
        if (boxesCache) {
          const morphT = easeOutCubic(clamp01((p - 0.68) / 0.26));
          const x = lerp(boxesCache.center.x, boxesCache.slot.x, morphT);
          const y = lerp(boxesCache.center.y, boxesCache.slot.y, morphT);
          const w = lerp(boxesCache.center.w, boxesCache.slot.w, morphT);
          const h = lerp(boxesCache.center.h, boxesCache.slot.h, morphT);
          const fadeIn = clamp01((p - 0.21) / 0.09);

          layer.style.opacity = String(fadeIn);
          layer.style.width = `${w.toFixed(1)}px`;
          layer.style.height = `${h.toFixed(1)}px`;
          layer.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          layer.style.pointerEvents = p >= 0.24 ? 'auto' : 'none';
          layer.style.visibility = p >= 0.21 ? 'visible' : 'hidden';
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

    // Wait a tick for fonts/layout, then measure and sync initial frame
    const initTimer = window.setTimeout(() => {
      boxesCache = measureBoxes();
      applyProgress();
    }, 30);

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', handleResize);

    const ro = new ResizeObserver(handleResize);
    if (stickyRef.current) ro.observe(stickyRef.current);
    if (h1BoxRef.current) ro.observe(h1BoxRef.current);

    return () => {
      window.clearTimeout(initTimer);
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', handleResize);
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
      className={reducedMotion ? 'relative min-h-[82vh] bg-white' : 'relative h-[260vh] sm:h-[280vh] bg-white'}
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

        {/* Grounded ambient Pixel Bird gliding quietly across upper sky margin */}
        {!reducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[14%] left-0 right-0 z-[6] overflow-hidden"
          >
            <style>{`
              @keyframes hero-bird-glide {
                0% { transform: translate3d(10vw, 0, 0); }
                50% { transform: translate3d(78vw, -10px, 0); }
                100% { transform: translate3d(10vw, 0, 0); }
              }
              @keyframes hero-bird-flap-a { 0%, 49.9% { opacity: 1; } 50%, 100% { opacity: 0; } }
              @keyframes hero-bird-flap-b { 0%, 49.9% { opacity: 0; } 50%, 100% { opacity: 1; } }
              .hero-bird-track { animation: hero-bird-glide 24s ease-in-out infinite; }
              .hero-bird-a { animation: hero-bird-flap-a 380ms steps(1) infinite; }
              .hero-bird-b { animation: hero-bird-flap-b 380ms steps(1) infinite; }
            `}</style>
            <div className="hero-bird-track inline-block opacity-75">
              <svg viewBox="0 0 16 10" width={30} height={19} shapeRendering="crispEdges">
                <g className="hero-bird-a">
                  <rect x="5" y="0" width="2" height="1" fill="var(--ink)" />
                  <rect x="4" y="1" width="1" height="1" fill="var(--ink)" />
                  <rect x="5" y="1" width="2" height="1" fill="var(--sky-deep)" />
                  <rect x="7" y="1" width="1" height="1" fill="var(--ink)" />
                  <rect x="5" y="2" width="3" height="1" fill="var(--sky-mid)" />
                  <rect x="12" y="3" width="2" height="1" fill="var(--ink)" />
                  <rect x="1" y="5" width="2" height="1" fill="var(--ink)" />
                  <rect x="6" y="5" width="6" height="1" fill="var(--sky-mid)" />
                  <rect x="12" y="5" width="3" height="1" fill="var(--ink)" />
                  <rect x="0" y="6" width="1" height="1" fill="var(--ink)" />
                  <rect x="1" y="6" width="2" height="1" fill="var(--sky-deep)" />
                  <rect x="3" y="6" width="12" height="1" fill="var(--sky-mid)" />
                  <rect x="15" y="6" width="1" height="1" fill="var(--sky-deep)" />
                  <rect x="3" y="7" width="10" height="1" fill="var(--sky-pale)" />
                  <rect x="5" y="8" width="6" height="1" fill="var(--ink)" />
                </g>
                <g className="hero-bird-b">
                  <rect x="12" y="2" width="2" height="1" fill="var(--ink)" />
                  <rect x="1" y="4" width="2" height="1" fill="var(--ink)" />
                  <rect x="6" y="4" width="6" height="1" fill="var(--ink)" />
                  <rect x="12" y="4" width="3" height="1" fill="var(--ink)" />
                  <rect x="0" y="5" width="1" height="1" fill="var(--ink)" />
                  <rect x="1" y="5" width="2" height="1" fill="var(--sky-deep)" />
                  <rect x="3" y="5" width="12" height="1" fill="var(--sky-mid)" />
                  <rect x="15" y="5" width="1" height="1" fill="var(--sky-deep)" />
                  <rect x="3" y="6" width="10" height="1" fill="var(--sky-pale)" />
                  <rect x="4" y="7" width="5" height="1" fill="var(--sky-deep)" />
                  <rect x="5" y="8" width="3" height="1" fill="var(--ink)" />
                </g>
              </svg>
            </div>
          </div>
        )}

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
            className="grid place-items-center font-display italic font-medium tracking-[-0.025em] text-[var(--ink)] leading-[0.96]"
            style={{ fontSize: 'clamp(3.5rem, 8.6vw, 7.25rem)' }}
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

          <p className="mx-auto mt-7 sm:mt-8 max-w-[540px] text-base leading-relaxed text-[var(--ink-muted)]">
            {pick(PROFILE.heroSubtitle)}
          </p>
        </div>
      </div>
    </section>
  );
}
