import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import {
  useLocation,
  useNavigationType,
  type Location,
  type NavigationType,
} from 'react-router-dom';
import { usePageTransitionState } from '@/components/layout/PixelPageTransition';

// Exact Andreas.vision WAAPI choreography & curves:
// 1. Outgoing card shrinks in place scale(1) -> scale(0.8) over 380ms (ease-in-out cubic)
// 2. While outgoing shrinks on the GPU compositor, incoming route mounts off-bottom and at t=300ms
//    (80ms overlap) glides up translateY(100%) -> 0 at scale(0.8) over 460ms (strong ease-out)
// 3. Once both finish, incoming card grows scale(0.8) -> scale(1) over 420ms (ease-in-out cubic)
const EASE_SCALE = 'cubic-bezier(0.65, 0, 0.35, 1)';
const EASE_RISE = 'cubic-bezier(0.23, 1, 0.32, 1)';
const TIMING = {
  depth: 0.8,
  shrinkMs: 380,
  riseAtMs: 300,
  riseMs: 460,
  growMs: 420,
  reducedFadeMs: 200,
  safetyTimeoutMs: 1850,
} as const;

interface StageEntry {
  key: number;
  location: Location;
  navigationType: NavigationType;
  role: 'idle' | 'outgoing' | 'incoming';
  exitScrollY: number;
}

interface StageState {
  entries: StageEntry[];
  pendingIncoming: StageEntry | null;
  moving: boolean;
  runId: number;
}

interface RouteLocationState {
  returnToSlug?: string;
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

function cancelCardAnimations(el: HTMLElement | null) {
  if (!el) return;
  for (const anim of el.getAnimations()) {
    anim.cancel();
  }
  el.style.transform = '';
  el.style.opacity = '';
}

/**
 * Computes exact unscaled landing scroll offset inside the staged incoming card
 * for hash links (e.g. "Back to Work" -> /#work + returnToSlug) or browser POP.
 */
function measureIncomingScrollOffset(
  cardEl: HTMLElement,
  location: Location,
  navigationType: NavigationType,
  savedScroll: number | undefined,
): number {
  const maxScroll = Math.max(0, cardEl.scrollHeight - cardEl.clientHeight);
  if (maxScroll === 0) return 0;

  if (location.hash) {
    const id = location.hash.slice(1);
    const section = cardEl.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    if (section) {
      const cardRect = cardEl.getBoundingClientRect();
      const scaleY =
        cardRect.height > 0 && cardEl.clientHeight > 0
          ? cardRect.height / cardEl.clientHeight
          : 1;

      let target: HTMLElement = section;
      let offset = 92;
      const state = (location.state as RouteLocationState | null) ?? null;

      if (id === 'work' && state?.returnToSlug) {
        const projectCard = cardEl.querySelector<HTMLElement>(
          `[data-project-slug="${CSS.escape(state.returnToSlug)}"]`,
        );
        if (projectCard) {
          const deltaFromSectionTop =
            (projectCard.getBoundingClientRect().top - section.getBoundingClientRect().top) /
            scaleY;
          if (deltaFromSectionTop > 360) {
            target = projectCard;
            offset = 116;
          }
        }
      }

      const targetTopUnscaled =
        (target.getBoundingClientRect().top - cardRect.top) / scaleY + cardEl.scrollTop;
      return Math.min(maxScroll, Math.max(0, Math.round(targetTopUnscaled - offset)));
    }
  }

  if (navigationType === 'POP' && typeof savedScroll === 'number' && savedScroll > 0) {
    return Math.min(maxScroll, Math.max(0, Math.round(savedScroll)));
  }

  return 0;
}

interface PageTransitionStageProps {
  renderRoute: (location: Location) => ReactNode;
}

/**
 * Andreas.vision-faithful Dual-Card WAAPI Route Transition Stage:
 * - Frame 0: Outgoing page freezes at its exact scrollTop (preserving sticky elements & footer)
 *   and immediately begins shrinking 1 -> 0.8 on the GPU compositor over the Azure pixel sky.
 * - While outgoing shrinks, incoming route mounts off-bottom, pre-scrolls to its exact target
 *   (#work / returnToSlug / POP / top), glides smoothly upward directly over the shrunk outgoing
 *   card (ZERO blank void / ZERO blink), expands smoothly to scale(1), and deterministically
 *   releases fixed staging so clicks & position:sticky never break.
 */
export function PageTransitionStage({ renderRoute }: PageTransitionStageProps) {
  const location = useLocation();
  const navigationType = useNavigationType();
  const { setTransitioning, saveScrollForPath, getSavedScrollForPath } = usePageTransitionState();

  const keySeqRef = useRef(0);
  const runIdRef = useRef(0);
  const cardRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const safetyTimerRef = useRef<number | null>(null);

  const [stage, setStage] = useState<StageState>(() => ({
    entries: [
      {
        key: 0,
        location,
        navigationType,
        role: 'idle',
        exitScrollY: 0,
      },
    ],
    pendingIncoming: null,
    moving: false,
    runId: 0,
  }));

  const stageRef = useRef(stage);
  stageRef.current = stage;

  // Detect pathname changes synchronously before paint so the outgoing page never flashes
  useLayoutEffect(() => {
    const current = stageRef.current;
    const latestEntry =
      current.pendingIncoming ?? current.entries[current.entries.length - 1];

    // Same pathname (e.g. "/" -> "/#work"): update location in-place without remounting
    if (latestEntry && latestEntry.location.pathname === location.pathname) {
      if (
        latestEntry.location.hash !== location.hash ||
        latestEntry.location.search !== location.search ||
        latestEntry.location.key !== location.key
      ) {
        setStage((prev) => ({
          ...prev,
          entries: prev.entries.map((entry, idx) =>
            idx === prev.entries.length - 1 && !prev.pendingIncoming
              ? { ...entry, location, navigationType }
              : entry,
          ),
          pendingIncoming: prev.pendingIncoming
            ? { ...prev.pendingIncoming, location, navigationType }
            : null,
        }));
      }
      return;
    }

    // Pathname changed: initiate dual-card transition
    const nextRunId = ++runIdRef.current;
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }

    // Pick whichever mounted card is currently visible as the outgoing card
    let outgoingSource = current.entries[0];
    if (current.moving && current.entries.length > 1) {
      const prevIncoming = current.entries[current.entries.length - 1];
      const prevIncomingEl = cardRefs.current.get(prevIncoming.key);
      if (prevIncomingEl && getComputedStyle(prevIncomingEl).opacity !== '0') {
        outgoingSource = prevIncoming;
      }
    }

    // Cancel any prior in-flight animations cleanly on interruption
    for (const entry of current.entries) {
      cancelCardAnimations(cardRefs.current.get(entry.key) ?? null);
    }

    const outgoingEl = outgoingSource ? cardRefs.current.get(outgoingSource.key) ?? null : null;
    const currentScrollY = current.moving
      ? (outgoingEl?.scrollTop ?? outgoingSource?.exitScrollY ?? 0)
      : window.scrollY;

    if (outgoingSource) {
      saveScrollForPath(outgoingSource.location.pathname, currentScrollY);
    }

    window.dispatchEvent(new Event('app:transition-start'));
    setTransitioning(true);

    const nextEntry: StageEntry = {
      key: ++keySeqRef.current,
      location,
      navigationType,
      role: 'incoming',
      exitScrollY: 0,
    };

    const nextOutgoing: StageEntry | null = outgoingSource
      ? {
          ...outgoingSource,
          role: 'outgoing',
          exitScrollY: currentScrollY,
        }
      : null;

    // Frame 0: lock ONLY outgoing card + backdrop first so shrinkAnim kicks off at 0ms
    // before React mounts the heavier incoming route tree on the next frame.
    setStage({
      entries: nextOutgoing ? [nextOutgoing] : [nextEntry],
      pendingIncoming: nextOutgoing ? nextEntry : null,
      moving: true,
      runId: nextRunId,
    });
  }, [
    location,
    location.pathname,
    location.hash,
    location.search,
    location.key,
    navigationType,
    saveScrollForPath,
    setTransitioning,
  ]);

  // Run the WAAPI choreography synchronously before first paint when a new runId begins
  useLayoutEffect(() => {
    if (!stage.moving) return;

    const currentRunId = stage.runId;
    const outgoingEntry = stage.entries.find((e) => e.role === 'outgoing') ?? null;
    const incomingEntry =
      stage.pendingIncoming ?? stage.entries.find((e) => e.role === 'incoming') ?? null;

    if (!incomingEntry) return;

    const outgoingEl = outgoingEntry ? cardRefs.current.get(outgoingEntry.key) ?? null : null;

    // Lock outgoing card's exact scrollTop synchronously before paint (ZERO shift, preserves sticky!)
    if (outgoingEl && outgoingEntry) {
      const maxOutgoing = Math.max(0, outgoingEl.scrollHeight - outgoingEl.clientHeight);
      outgoingEl.scrollTop = Math.min(maxOutgoing, Math.max(0, outgoingEntry.exitScrollY));
      outgoingEl.inert = true;
    }

    let settled = false;
    let landingScrollY = 0;

    const settle = () => {
      if (settled || currentRunId !== runIdRef.current) return;
      settled = true;

      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = null;
      }

      const liveIncomingEl = cardRefs.current.get(incomingEntry.key) ?? null;

      if (outgoingEl) {
        outgoingEl.inert = false;
        cancelCardAnimations(outgoingEl);
      }
      if (liveIncomingEl) {
        liveIncomingEl.inert = false;
        cancelCardAnimations(liveIncomingEl);
        liveIncomingEl.scrollTop = 0;
      }

      const commitSettle = () => {
        setTransitioning(false);
        setStage({
          entries: [
            {
              ...incomingEntry,
              role: 'idle',
              exitScrollY: 0,
            },
          ],
          pendingIncoming: null,
          moving: false,
          runId: currentRunId,
        });
      };

      // flushSync commits normal document flow before synchronous scroll handoff (zero jump frame)
      try {
        flushSync(commitSettle);
      } catch {
        commitSettle();
      }

      try {
        window.scrollTo({ top: landingScrollY, behavior: 'instant' as ScrollBehavior });
      } catch {
        window.scrollTo(0, landingScrollY);
      }
      window.dispatchEvent(
        new CustomEvent('app:page-mounted', { detail: { scrollY: landingScrollY } }),
      );
    };

    const mountIncomingCard = async (): Promise<HTMLDivElement | null> => {
      let el = cardRefs.current.get(incomingEntry.key) ?? null;
      if (!el) {
        flushSync(() => {
          setStage((prev) => {
            if (prev.runId !== currentRunId || !prev.pendingIncoming) return prev;
            return {
              ...prev,
              entries: [...prev.entries, prev.pendingIncoming],
              pendingIncoming: null,
            };
          });
        });
        el = cardRefs.current.get(incomingEntry.key) ?? null;
      }
      if (!el) return null;

      // Mirror Andreas's 2-rAF staging barrier so incoming route layout & ids settle cleanly
      await nextFrame();
      await nextFrame();
      return el;
    };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const savedPopScroll = getSavedScrollForPath(incomingEntry.location.pathname);

    // Deterministic failsafe so a backgrounded tab can never trap the fixed stage
    safetyTimerRef.current = window.setTimeout(() => {
      settle();
    }, TIMING.safetyTimeoutMs);

    if (reducedMotion || !outgoingEl) {
      void (async () => {
        await nextFrame();
        if (currentRunId !== runIdRef.current) return;

        const incomingEl = await mountIncomingCard();
        if (currentRunId !== runIdRef.current || !incomingEl) {
          if (currentRunId === runIdRef.current) settle();
          return;
        }

        incomingEl.style.transform = 'none';
        landingScrollY = measureIncomingScrollOffset(
          incomingEl,
          incomingEntry.location,
          incomingEntry.navigationType,
          savedPopScroll,
        );
        incomingEl.scrollTop = landingScrollY;

        try {
          const fadeAnim = incomingEl.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: TIMING.reducedFadeMs,
            easing: 'ease-out',
            fill: 'forwards',
          });
          await fadeAnim.finished;
        } catch {
          // Aborted by a subsequent navigation
        }
        settle();
      })();
      return;
    }

    // Phase 1 (0ms latency, GPU compositor thread): outgoing card shrinks 1 -> 0.8 in place!
    const shrinkStart = performance.now();
    const shrinkAnim = outgoingEl.animate(
      [{ transform: 'scale(1)' }, { transform: `scale(${TIMING.depth})` }],
      {
        duration: TIMING.shrinkMs,
        easing: EASE_SCALE,
        fill: 'forwards',
      },
    );

    void (async () => {
      try {
        // Yield 1 frame so Phase 1 shrink paints immediately, then mount incoming while GPU animates
        await nextFrame();
        if (currentRunId !== runIdRef.current) return;

        const incomingEl = await mountIncomingCard();
        if (currentRunId !== runIdRef.current || !incomingEl) {
          if (currentRunId === runIdRef.current) settle();
          return;
        }

        landingScrollY = measureIncomingScrollOffset(
          incomingEl,
          incomingEntry.location,
          incomingEntry.navigationType,
          savedPopScroll,
        );
        incomingEl.scrollTop = landingScrollY;

        // Phase 2: incoming card glides up from bottom at scale(0.8) directly over shrunk outgoing card
        const riseDelay = Math.max(0, TIMING.riseAtMs - (performance.now() - shrinkStart));
        const riseAnim = incomingEl.animate(
          [
            { transform: `translateY(100%) scale(${TIMING.depth})`, opacity: 1 },
            { transform: `translateY(0) scale(${TIMING.depth})`, opacity: 1 },
          ],
          {
            duration: TIMING.riseMs,
            delay: riseDelay,
            easing: EASE_RISE,
            fill: 'both',
          },
        );

        await Promise.all([riseAnim.finished, shrinkAnim.finished]);
        if (currentRunId !== runIdRef.current) return;

        // Phase 3: incoming card expands smoothly scale(0.8) -> scale(1) to fill the viewport
        const growAnim = incomingEl.animate(
          [
            { transform: `scale(${TIMING.depth})`, opacity: 1 },
            { transform: 'scale(1)', opacity: 1 },
          ],
          {
            duration: TIMING.growMs,
            easing: EASE_SCALE,
            fill: 'forwards',
          },
        );

        await growAnim.finished;
        if (currentRunId !== runIdRef.current) return;

        settle();
      } catch {
        // Animation was cancelled by a newer navigation; only settle if still active run
        if (currentRunId === runIdRef.current) {
          settle();
        }
      }
    })();
    // Only re-trigger when a new transition runId starts (not when pendingIncoming appends to entries)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage.runId]);

  // Clean up safety timer on unmount
  useEffect(() => {
    return () => {
      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
      }
    };
  }, []);

  return (
    <>
      {stage.entries.map((entry) => {
        const isStaged = stage.moving;
        const isOutgoing = isStaged && entry.role === 'outgoing';
        const isIncoming = isStaged && entry.role === 'incoming';

        return (
          <div
            key={entry.key}
            data-page-card={entry.key}
            data-transition-role={entry.role}
            ref={(el) => {
              if (el) {
                cardRefs.current.set(entry.key, el);
              } else {
                cardRefs.current.delete(entry.key);
              }
            }}
            aria-hidden={isOutgoing ? true : undefined}
            style={
              isStaged
                ? isIncoming
                  ? {
                      transformOrigin: 'center center',
                      opacity: 0,
                      transform: `translateY(100%) scale(${TIMING.depth})`,
                    }
                  : { transformOrigin: 'center center' }
                : undefined
            }
            className={
              isStaged
                ? `fixed inset-0 overflow-hidden bg-[var(--bg-page)] pointer-events-none will-change-transform ${
                    isIncoming ? 'z-[51]' : 'z-[50]'
                  }`
                : 'min-h-screen flex flex-col flex-1 bg-[var(--bg-page)]'
            }
          >
            {renderRoute(entry.location)}
          </div>
        );
      })}
    </>
  );
}

/**
 * Clean page root wrapper consumed by route views (HomePage, AboutPage, ProjectDetailPage, NotFoundPage).
 * Route-level choreography is handled by PageTransitionStage so sticky positioning & clicks stay 100% native.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-[var(--bg-page)]">{children}</div>;
}
