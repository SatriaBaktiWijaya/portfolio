import { useEffect, useMemo, useRef, type RefObject } from 'react';

interface PixelRect {
  x: number;
  y: number;
  w: number;
  fill: string;
}

const PALETTE: Record<string, string> = {
  K: 'var(--ink)',
  D: 'var(--sky-deep)',
  M: 'var(--sky-mid)',
  P: 'var(--sky-pale)',
  F: 'var(--ink-faint)',
  L: 'var(--line-strong)',
  W: 'var(--bg-page)',
};

const BACKDROP_STYLE_ID = 'pixel-world-backdrop-styles';

const BACKDROP_KEYFRAMES_CSS = `
@keyframes pw-pennant {
  0%, 100% { transform: translate3d(0, 0, 0); }
  50% { transform: translate3d(1.5px, -0.5px, 0); }
}

@keyframes pw-firefly-a {
  0%, 100% { transform: translate3d(0, 0, 0); opacity: 0.35; }
  35% { transform: translate3d(6px, -10px, 0); opacity: 0.85; }
  70% { transform: translate3d(-4px, -16px, 0); opacity: 0.5; }
}

@keyframes pw-firefly-b {
  0%, 100% { transform: translate3d(0, 0, 0); opacity: 0.25; }
  45% { transform: translate3d(-7px, -12px, 0); opacity: 0.8; }
  80% { transform: translate3d(4px, -6px, 0); opacity: 0.4; }
}

@keyframes pw-beacon {
  0%, 100% { opacity: 0.24; }
  42% { opacity: 1; }
  58% { opacity: 0.92; }
}

@keyframes pw-wave-drift {
  0%, 100% { transform: translate3d(0, 0, 0); }
  50% { transform: translate3d(10px, 0, 0); }
}

@keyframes pw-sway-a {
  0%, 49.9% { opacity: 1; }
  50%, 100% { opacity: 0; }
}

@keyframes pw-sway-b {
  0%, 49.9% { opacity: 0; }
  50%, 100% { opacity: 1; }
}

@keyframes pw-sail-drift {
  0%, 100% { transform: translate3d(0, 0, 0); }
  25% { transform: translate3d(42px, -2px, 0); }
  50% { transform: translate3d(84px, 0, 0); }
  75% { transform: translate3d(42px, 2px, 0); }
}

.pw-pennant {
  animation: pw-pennant 2.4s steps(2, end) infinite;
}

.pw-firefly-a {
  animation: pw-firefly-a 7.2s ease-in-out infinite;
}

.pw-firefly-b {
  animation: pw-firefly-b 8.6s ease-in-out infinite;
}

.pw-beacon {
  animation: pw-beacon 3.6s ease-in-out infinite;
}

.pw-wave-drift {
  animation: pw-wave-drift 9s ease-in-out infinite;
}

.pw-sway-a {
  animation: pw-sway-a 840ms steps(1) infinite;
}

.pw-sway-b {
  animation: pw-sway-b 840ms steps(1) infinite;
}

.pw-sail-drift {
  animation: pw-sail-drift 16s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  .pw-pennant,
  .pw-firefly-a,
  .pw-firefly-b,
  .pw-beacon,
  .pw-wave-drift,
  .pw-sail-drift {
    animation: none !important;
  }
  .pw-sway-a { animation: none !important; opacity: 1; }
  .pw-sway-b { animation: none !important; opacity: 0; }
}
`;

function ensureBackdropStyles(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(BACKDROP_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = BACKDROP_STYLE_ID;
  style.textContent = BACKDROP_KEYFRAMES_CSS;
  document.head.appendChild(style);
}

function gridToRects(rows: readonly string[]): PixelRect[] {
  const rects: PixelRect[] = [];
  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const fill = PALETTE[ch];
      if (!fill) {
        x += 1;
        continue;
      }
      let end = x + 1;
      while (end < row.length && row[end] === ch) {
        end += 1;
      }
      rects.push({ x, y, w: end - x, fill });
      x = end;
    }
  }
  return rects;
}

function PixelGridSvg({
  rows,
  width,
  height,
  className,
}: {
  rows: readonly string[];
  width: number;
  height: number;
  className?: string;
}) {
  const rects = useMemo(() => gridToRects(rows), [rows]);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </svg>
  );
}

interface ParallaxLayerSpec {
  ref: RefObject<HTMLDivElement | null>;
  speed: number;
}

/**
 * IntersectionObserver-gated scroll parallax using translate3d.
 * Zero React re-renders per scroll frame; automatically disabled under prefers-reduced-motion.
 */
function useBackdropParallax(
  rootRef: RefObject<HTMLDivElement | null>,
  layers: ParallaxLayerSpec[],
): void {
  const layersRef = useRef(layers);
  layersRef.current = layers;

  useEffect(() => {
    ensureBackdropStyles();
    if (typeof window === 'undefined') return;
    const root = rootRef.current;
    if (!root) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mq.matches;
    let inView = false;
    let rafId = 0;

    const resetTransforms = () => {
      for (const layer of layersRef.current) {
        if (layer.ref.current) {
          layer.ref.current.style.transform = 'translate3d(0, 0, 0)';
        }
      }
    };

    const applyParallax = () => {
      rafId = 0;
      if (reducedMotion || !inView) return;
      const rect = root.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const centerOffset = rect.top + rect.height * 0.5 - vh * 0.5;
      const normalized = Math.max(-1, Math.min(1, centerOffset / vh));
      for (const layer of layersRef.current) {
        const el = layer.ref.current;
        if (!el) continue;
        const y = (normalized * layer.speed).toFixed(1);
        el.style.transform = `translate3d(0, ${y}px, 0)`;
      }
    };

    const schedule = () => {
      if (reducedMotion || !inView || rafId) return;
      rafId = window.requestAnimationFrame(applyParallax);
    };

    const onMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
      if (reducedMotion) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        resetTransforms();
      } else if (inView) {
        schedule();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        inView = entry.isIntersecting;
        if (inView && !reducedMotion) {
          schedule();
        }
      },
      { rootMargin: '200px 0px', threshold: 0 },
    );

    observer.observe(root);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    mq.addEventListener('change', onMotionChange);

    if (reducedMotion) {
      resetTransforms();
    }

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      mq.removeEventListener('change', onMotionChange);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [rootRef]);
}

/* -------------------------------------------------------------------------- */
/*  1. CASTLE FLANKS BACKDROP (#work)                                         */
/* -------------------------------------------------------------------------- */

// 32 x 72 pixel grid: asymmetric left watchtower + stepped curtain wall
// Main battlement ledge at y = 12 (cols 3..19), lower bastion ledge at y = 44 (cols 16..29)
const CASTLE_LEFT_ROWS: readonly string[] = [
  '...........F....................',
  '...........F....................',
  '...........F....................',
  '...........F....................',
  '...........F....................',
  '...........F....................',
  '...........F....................',
  '...........F....................',
  '...........F....................',
  '...........F....................',
  '...........F....................',
  '...........F....................',
  '...FF..FFF..FFF..FF.............',
  '...FF..FFF..FFF..FF.............',
  '...PPFFFFFFFFFFFFFL.............',
  '...PFFFFFFFFFFFFFFL.............',
  '....PFFFFFFFFFFFFL..............',
  '....PFFFFFFFFFFFFL..............',
  '....PFFFFFWWFFFFFL..............',
  '....PFFFFFWWFFFFFL..............',
  '....PFFFFFWWFFFFFL..............',
  '....PFFFFFWWFFFFFL..............',
  '....PFFFFFFFFFFFFL..............',
  '....PFFLFFFFFFLFFL..............',
  '....PFFFFFFFFFFFFL..............',
  '....PFFFFFFFFFFFFL..............',
  '....PFFFFMFFFFFFFL..............',
  '....PFFFFFFFFFFFFL..............',
  '....PFFWWFFFFWWFFL..............',
  '....PFFWWFFFFWWFFL..............',
  '....PFFWWFFFFWWFFL..............',
  '....PFFFFFFFFFFFFL..............',
  '....PFFFFFFFFFFFFL..............',
  '....PFFFFLFFFFFFFL..............',
  '....PFFFFFFFFFFFFL..............',
  '....PFFFFFFFFFFFFL..............',
  '....PFFFFFFFFFFFFL..............',
  '....PFFLFFFFFFLFFL..............',
  '....PFFFFFFFFFFFFL..............',
  '....PFFFFFFFFFFFFL..............',
  '....PFFFFFWWFFFFFL..............',
  '....PFFFFFWWFFFFFL..............',
  '....PFFFFFWWFFFFFL..............',
  '....PFFFFFFFFFFFFL..............',
  '....PFFFFFFFFFFFFL.FF..FF..FF...',
  '....PFFFFFFFFFFFFL.FF..FF..FF...',
  '....PFFFFFFFFFFFFPPFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFWWFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFWWFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFWWFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFLFFFFFFLFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFMFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFLFFFFFFLFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
  '....PFFFFFFFFFFFFPFFFFFFFFFFFL..',
];

// 32 x 72 pixel grid: asymmetric right citadel spire + lower rampart
// Upper spire battlement ledge at y = 16 (cols 13..28), lower rampart ledge at y = 48 (cols 2..15)
const CASTLE_RIGHT_ROWS: readonly string[] = [
  '....................F...........',
  '....................F...........',
  '....................F...........',
  '....................F...........',
  '....................F...........',
  '....................F...........',
  '....................F...........',
  '....................F...........',
  '....................F...........',
  '....................F...........',
  '....................F...........',
  '....................F...........',
  '....................F...........',
  '....................F...........',
  '....................F...........',
  '....................F...........',
  '.............FF..FFF..FFF..FF...',
  '.............FF..FFF..FFF..FF...',
  '.............LFFFFFFFFFFFFFPP...',
  '.............LFFFFFFFFFFFFFFP...',
  '..............LFFFFFFFFFFFFP....',
  '..............LFFFFFFFFFFFFP....',
  '..............LFFFFWWFFFFFFP....',
  '..............LFFFFWWFFFFFFP....',
  '..............LFFFFWWFFFFFFP....',
  '..............LFFFFWWFFFFFFP....',
  '..............LFFFFFFFFFFFFP....',
  '..............LFFLFFFFFFLFFP....',
  '..............LFFFFFFFFFFFFP....',
  '..............LFFFFFFFFFFFFP....',
  '..............LFFFFFFMFFFFFP....',
  '..............LFFFFFFFFFFFFP....',
  '..............LFFWWFFFFWWFFP....',
  '..............LFFWWFFFFWWFFP....',
  '..............LFFWWFFFFWWFFP....',
  '..............LFFFFFFFFFFFFP....',
  '..............LFFFFFFFFFFFFP....',
  '..............LFFFFFFLFFFFFP....',
  '..............LFFFFFFFFFFFFP....',
  '..............LFFFFFFFFFFFFP....',
  '..............LFFFFFFFFFFFFP....',
  '..............LFFLFFFFFFLFFP....',
  '..............LFFFFFFFFFFFFP....',
  '..............LFFFFFFFFFFFFP....',
  '..............LFFFFWWFFFFFFP....',
  '..............LFFFFWWFFFFFFP....',
  '..............LFFFFWWFFFFFFP....',
  '..............LFFFFFFFFFFFFP....',
  '..FF..FF..FF..LFFFFFFFFFFFFP....',
  '..FF..FF..FF..LFFFFFFFFFFFFP....',
  '.LFFFFFFFFFFPPFFFFFFFFFFFFFP....',
  '.LFFFFFFFFFFFPFFFFFFFFFFFFFP....',
  '.LFFFFFFFFFFFPFFFFFFFFFFFFFP....',
  '.LFFFFWWFFFFFPFFFFFFFFFFFFFP....',
  '.LFFFFWWFFFFFPFFFFFFFFFFFFFP....',
  '.LFFFFWWFFFFFPFFFFFFFFFFFFFP....',
  '.LFFFFFFFFFFFPFFFFFFFFFFFFFP....',
  '.LFLFFFFFFLFFPFFFFFFFFFFFFFP....',
  '.LFFFFFFFFFFFPFFFFFFFFFFFFFP....',
  '.LFFFFFFFFFFFPFFFFFFFFFFFFFP....',
  '.LFFFFFFMFFFFPFFFFFFFFFFFFFP....',
  '.LFFFFFFFFFFFPFFFFFFFFFFFFFP....',
  '.LFFFFFFFFFFFPFFFFFFFFFFFFFP....',
  '.LFLFFFFFFLFFPFFFFFFFFFFFFFP....',
  '.LFFFFFFFFFFFPFFFFFFFFFFFFFP....',
  '.LFFFFFFFFFFFPFFFFFFFFFFFFFP....',
  '.LFFFFFFFFFFFPFFFFFFFFFFFFFP....',
  '.LFFFFFFFFFFFPFFFFFFFFFFFFFP....',
  '.LFFFFFFFFFFFPFFFFFFFFFFFFFP....',
  '.LFFFFFFFFFFFPFFFFFFFFFFFFFP....',
  '.LFFFFFFFFFFFPFFFFFFFFFFFFFP....',
  '.LFFFFFFFFFFFPFFFFFFFFFFFFFP....',
];

// Distant faint tower silhouette for subtle depth parallax
const CASTLE_DISTANT_ROWS: readonly string[] = [
  '..LL..LL..LL..',
  '..LL..LL..LL..',
  '..LLLLLLLLLL..',
  '...LLLLLLLL...',
  '...LLLWWLLL...',
  '...LLLWWLLL...',
  '...LLLLLLLL...',
  '...LLLLLLLL...',
  '...LLLLLLLL...',
  '...LLLLLLLL...',
  '...LLLLLLLL...',
  '...LLLLLLLL...',
  '...LLLLLLLL...',
  '...LLLLLLLL...',
  '...LLLLLLLL...',
  '...LLLLLLLL...',
  '...LLLLLLLL...',
  '...LLLLLLLL...',
  '...LLLLLLLL...',
  '...LLLLLLLL...',
];

// Grounded perched pixel monkey (16x14, 2-frame gentle tail sway)
const MONKEY_PERCH_A_ROWS: readonly string[] = [
  '......KKKK......',
  '.....KPPPPK.....',
  '....KKPWPWPK....',
  '....KPKPPPPK....',
  '.....KKPPPK.....',
  '.KK...KDDDK.....',
  'K..K.KDDDDDK....',
  'K.KK.KKKPKKK....',
  '.KK..KKKKKKK....',
  '....KKKKKKKK....',
  '....KKKPPKKK....',
  '...KKKK..KKKK...',
  '...KKK....KKK...',
  '................',
];

const MONKEY_PERCH_B_ROWS: readonly string[] = [
  '......KKKK......',
  '.....KPPPPK.....',
  '....KKPWPWPK....',
  '....KPKPPPPK....',
  '.....KKPPPK.....',
  '..KK..KDDDK.....',
  '.K..KKDDDDDK....',
  '.K...KKKPKKK....',
  '..KK.KKKKKKK....',
  '....KKKKKKKK....',
  '....KKKPPKKK....',
  '...KKKK..KKKK...',
  '...KKK....KKK...',
  '................',
];

// Grounded Mini Knight Pixel Sailboat (20x16)
const SAILBOAT_ROWS: readonly string[] = [
  '........KDD.........',
  '........KDDD........',
  '........KWK.........',
  '.......KWWPK........',
  '......KWWWPPK.......',
  '.....KWWWWPPPK......',
  '....KWWWWMPPPPK.....',
  '....KWWWWMPPPPK.....',
  '....KKKKKKKKKKK.....',
  '........K..DD.......',
  '........K.KKPK......',
  '.KKKKKKKKKKKWKKKKKK.',
  '..KDDDDDDDDDDDDDDK..',
  '...KFFFFFFFFFFFFK...',
  '....KKKKKKKKKKKK....',
  '....................',
];

function PerchedPixelMonkey({ className = '', flip = false }: { className?: string; flip?: boolean }) {
  const rectsA = useMemo(() => gridToRects(MONKEY_PERCH_A_ROWS), []);
  const rectsB = useMemo(() => gridToRects(MONKEY_PERCH_B_ROWS), []);
  return (
    <svg
      viewBox="0 0 16 14"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
    >
      <g className="pw-sway-a">
        {rectsA.map((r, i) => (
          <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
        ))}
      </g>
      <g className="pw-sway-b">
        {rectsB.map((r, i) => (
          <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
        ))}
      </g>
    </svg>
  );
}

export function CastleFlanksBackdrop() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const farLayerRef = useRef<HTMLDivElement | null>(null);
  const nearLayerRef = useRef<HTMLDivElement | null>(null);

  useBackdropParallax(rootRef, [
    { ref: farLayerRef, speed: 10 },
    { ref: nearLayerRef, speed: 22 },
  ]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Distant faint castle silhouettes */}
      <div
        ref={farLayerRef}
        className="pointer-events-none absolute inset-0 opacity-[0.28] will-change-transform"
      >
        <div className="absolute top-[14%] left-[4%] w-[44px] sm:w-[68px] lg:w-[88px] aspect-[14/20]">
          <PixelGridSvg rows={CASTLE_DISTANT_ROWS} width={14} height={20} className="h-full w-full" />
        </div>
        <div className="absolute top-[24%] right-[4%] w-[44px] sm:w-[68px] lg:w-[88px] aspect-[14/20]">
          <PixelGridSvg rows={CASTLE_DISTANT_ROWS} width={14} height={20} className="h-full w-full" />
        </div>
      </div>

      {/* Primary outer-flank watchtowers + battlements + fluttering --sky-deep pennants */}
      <div
        ref={nearLayerRef}
        className="pointer-events-none absolute inset-0 opacity-[0.34] sm:opacity-[0.42] lg:opacity-[0.46] will-change-transform"
      >
        {/* Left Keep Watchtower */}
        <div className="absolute top-[10%] -left-2 sm:left-0 w-[64px] sm:w-[98px] lg:w-[132px] xl:w-[158px] aspect-[32/72]">
          <PixelGridSvg rows={CASTLE_LEFT_ROWS} width={32} height={72} className="h-full w-full" />
          {/* Fluttering Sky-Deep Pennant Flag */}
          <svg
            viewBox="0 0 12 6"
            shapeRendering="crispEdges"
            className="pw-pennant pointer-events-none absolute top-[1.5%] left-[37.5%] w-[36%] h-auto"
          >
            <rect x="0" y="0" width="9" height="1" fill="var(--sky-deep)" />
            <rect x="0" y="1" width="11" height="1" fill="var(--sky-deep)" />
            <rect x="0" y="2" width="10" height="1" fill="var(--sky-mid)" />
            <rect x="0" y="3" width="7" height="1" fill="var(--sky-deep)" />
            <rect x="0" y="4" width="4" height="1" fill="var(--sky-deep)" />
          </svg>
          {/* Grounded Pixel Monkey perched directly on left tower battlement */}
          <PerchedPixelMonkey className="pointer-events-none absolute top-[9.5%] left-[12%] w-[24%] h-auto opacity-95" />
          {/* Perch anchors aligned to left tower battlements */}
          <div
            data-perch="castle"
            className="pointer-events-none absolute top-[16.5%] left-[9%] h-2 w-[52%]"
          />
          <div
            data-perch="castle"
            className="pointer-events-none absolute top-[61%] left-[52%] h-2 w-[42%]"
          />
        </div>

        {/* Right Citadel Gatehouse & Spire */}
        <div className="absolute top-[18%] -right-2 sm:right-0 w-[64px] sm:w-[98px] lg:w-[132px] xl:w-[158px] aspect-[32/72]">
          <PixelGridSvg rows={CASTLE_RIGHT_ROWS} width={32} height={72} className="h-full w-full" />
          {/* Fluttering Sky-Deep Swallowtail Banner */}
          <svg
            viewBox="0 0 12 6"
            shapeRendering="crispEdges"
            className="pw-pennant pointer-events-none absolute top-[2.5%] right-[37.5%] w-[36%] h-auto"
            style={{ animationDelay: '0.9s' }}
          >
            <rect x="3" y="0" width="9" height="1" fill="var(--sky-deep)" />
            <rect x="1" y="1" width="11" height="1" fill="var(--sky-deep)" />
            <rect x="2" y="2" width="10" height="1" fill="var(--sky-mid)" />
            <rect x="5" y="3" width="7" height="1" fill="var(--sky-deep)" />
            <rect x="8" y="4" width="4" height="1" fill="var(--sky-deep)" />
          </svg>
          {/* Perch anchors aligned to right spire & rampart battlements */}
          <div
            data-perch="castle"
            className="pointer-events-none absolute top-[22%] right-[10%] h-2 w-[50%]"
          />
          <div
            data-perch="castle"
            className="pointer-events-none absolute top-[66.5%] left-[6%] h-2 w-[42%]"
          />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  2. FOREST FLANKS BACKDROP (#beyond)                                       */
/* -------------------------------------------------------------------------- */

// 38 x 72 pixel grid: left layered pine/fir tree + stepped trunk + overhanging right-reaching branches
// Upper overhanging branch top at y = 27 (cols 18..36), lower overhanging branch top at y = 48 (cols 16..33)
const FOREST_LEFT_ROWS: readonly string[] = [
  '.........P............................',
  '........PMF...........................',
  '........PFF...........................',
  '.......PMFFF..........................',
  '.......PFFFFL.........................',
  '......PMFFFFFL........................',
  '......PFFFFFFFL.......................',
  '.....PMFFFFFFFFL......................',
  '....PFFFFFFFFFFFL.....................',
  '.......PFFFFFL........................',
  '......PMFFFFFFL.......................',
  '.....PMFFFFFFFFL......................',
  '....PFFFFFFFFFFFL.....................',
  '...PMFFFFFFFFFFFFL....................',
  '..PFFFFFFFFFFFFFFFL...................',
  '.....PFFFFFFFFFL......................',
  '....PMFFFFFFFFFFL.....................',
  '...PMFFFFFFFFFFFFL....................',
  '..PFFFFFFFFFFFFFFFL...................',
  '.PMFFFFFFFFFFFFFFFFL..................',
  'PFFFFFFFFFFFFFFFFFFFL.................',
  '....PFFFFFFFFFFFL.....................',
  '...PMFFFFFFFFFFFFL....................',
  '..PFFFFFFFFFFFFFFFL...................',
  '.PMFFFFFFFFFFFFFFFFL..................',
  'PFFFFFFFFFFFFFFFFFFFL.................',
  '........FFL...........................',
  '........FFL.....PMMFFFFFFFFFPP........',
  '........FFL.PFFFFFFFFFFMFFFFFFL.......',
  '........FFLFFFFFFFFFFL....LFFFL.......',
  '........FFLLFFFFL.....................',
  '........FFL...........................',
  '.......PFFL...........................',
  '.......PFFL...........................',
  '.......PFFL...........................',
  '.......PFFL...........................',
  '.......PFFL...........................',
  '......PMFFFL..........................',
  '.....PFFFFFFL.........................',
  '....PMFFFFFFFL........................',
  '...PFFFFFFFFFFL.......................',
  '..PMFFFFFFFFFFFL......................',
  '.PFFFFFFFFFFFFFFL.....................',
  '....PFFFFFFFFL........................',
  '...PMFFFFFFFFFL.......................',
  '..PFFFFFFFFFFFFL......................',
  '.......PFFL...........................',
  '.......PFFL...........................',
  '.......PFFL.....PMMFFFFFFPP...........',
  '.......PFFL.PFFFFFFFFMFFFFL...........',
  '.......PFFLFFFFFFFFL...LFFL...........',
  '.......PFFLLFFFL......................',
  '.......PFFL...........................',
  '.......PFFL...........................',
  '.......PFFL...........................',
  '......PPFFLL..........................',
  '......PPFFLL..........................',
  '......PPFFLL..........................',
  '......PPFFLL..........................',
  '.....PPPFFLLL.........................',
  '.....PPPFFLLL.........................',
  '....PPPPFFLLLL........................',
  '....PPPPFFLLLL........................',
  '....PPPPFFLLLL........................',
  '....PPPPFFLLLL........................',
  '....PPPPFFLLLL........................',
  '....PPPPFFLLLL........................',
  '....PPPPFFLLLL........................',
  '....PPPPFFLLLL........................',
  '....PPPPFFLLLL........................',
  '....PPPPFFLLLL........................',
  '....PPPPFFLLLL........................',
];

// 38 x 72 pixel grid: right sentinel fir + stepped trunk + overhanging left-reaching branches
// Upper overhanging branch top at y = 23 (cols 2..20), lower overhanging branch top at y = 46 (cols 5..22)
const FOREST_RIGHT_ROWS: readonly string[] = [
  '............................P.........',
  '...........................FMP........',
  '...........................FFP........',
  '..........................FFFMP.......',
  '.........................LFFFFP.......',
  '........................LFFFFFMP......',
  '.......................LFFFFFFFP......',
  '......................LFFFFFFFFMP.....',
  '.....................LFFFFFFFFFFFP....',
  '........................LFFFFFP.......',
  '.......................LFFFFFFMP......',
  '......................LFFFFFFFFMP.....',
  '.....................LFFFFFFFFFFFP....',
  '....................LFFFFFFFFFFFFMP...',
  '...................LFFFFFFFFFFFFFFFP..',
  '......................LFFFFFFFFFP.....',
  '.....................LFFFFFFFFFFMP....',
  '....................LFFFFFFFFFFFFMP...',
  '...................LFFFFFFFFFFFFFFFP..',
  '..................LFFFFFFFFFFFFFFFFMP.',
  '.................LFFFFFFFFFFFFFFFFFFFP',
  '.....................LFFFFFFFFFFFP....',
  '...........................LFF........',
  '..PPFFFFFFFFFMMMPPPP.......LFF........',
  '.LFFFFFMFFFFFFFFFFPPFFFFFFFLFF........',
  '....LFFFL....LFFFFFFFFFFFFFLFF........',
  '................LFFFFFFFFFFLFF........',
  '...........................LFF........',
  '...........................LFFP.......',
  '...........................LFFP.......',
  '...........................LFFP.......',
  '...........................LFFP.......',
  '..........................LFFFMP......',
  '.........................LFFFFFFP.....',
  '........................LFFFFFFFMP....',
  '.......................LFFFFFFFFFFP...',
  '......................LFFFFFFFFFFFMP..',
  '.....................LFFFFFFFFFFFFFFP.',
  '........................LFFFFFFFFP....',
  '.......................LFFFFFFFFFMP...',
  '......................LFFFFFFFFFFFFP..',
  '...........................LFFP.......',
  '...........................LFFP.......',
  '...........................LFFP.......',
  '...........................LFFP.......',
  '...........................LFFP.......',
  '.....PPFFFFFFFMMMPPP.......LFFP.......',
  '....LFFFFMFFFFFFFFFFPFFFFFFLFFP.......',
  '.......LFFL....LFFFFFFFFFFFLFFP.......',
  '..................LFFFFFFFFLFFP.......',
  '...........................LFFP.......',
  '...........................LFFP.......',
  '...........................LFFP.......',
  '..........................LLFFPP......',
  '..........................LLFFPP......',
  '..........................LLFFPP......',
  '..........................LLFFPP......',
  '.........................LLLFFPPP.....',
  '.........................LLLFFPPP.....',
  '........................LLLLFFPPPP....',
  '........................LLLLFFPPPP....',
  '........................LLLLFFPPPP....',
  '........................LLLLFFPPPP....',
  '........................LLLLFFPPPP....',
  '........................LLLLFFPPPP....',
  '........................LLLLFFPPPP....',
  '........................LLLLFFPPPP....',
  '........................LLLLFFPPPP....',
  '........................LLLLFFPPPP....',
  '........................LLLLFFPPPP....',
  '........................LLLLFFPPPP....',
  '........................LLLLFFPPPP....',
];

const FOREST_DISTANT_PINE_ROWS: readonly string[] = [
  '.....P.....',
  '....PPP....',
  '...PPLPP...',
  '..PPLLLPP..',
  '....LLL....',
  '...PLLLP...',
  '..PPLLLPP..',
  '.PPLLLLLPP.',
  '...LLLLL...',
  '..PLLLLLP..',
  '.PPLLLLLPP.',
  'PPLLLLLLLPP',
  '....LLL....',
  '....LLL....',
  '....LLL....',
  '....LLL....',
  '....LLL....',
  '....LLL....',
];

const FIREFLIES: ReadonlyArray<{
  id: string;
  top: string;
  side: 'left' | 'right';
  offset: string;
  size: number;
  color: string;
  variant: 'a' | 'b';
  delay: string;
}> = [
  { id: 'ff-1', top: '18%', side: 'left', offset: '7%', size: 4, color: 'var(--sky-mid)', variant: 'a', delay: '0s' },
  { id: 'ff-2', top: '34%', side: 'left', offset: '13%', size: 3, color: 'var(--sky-pale)', variant: 'b', delay: '1.4s' },
  { id: 'ff-3', top: '56%', side: 'left', offset: '9%', size: 4, color: 'var(--sky-deep)', variant: 'a', delay: '2.6s' },
  { id: 'ff-4', top: '74%', side: 'left', offset: '5%', size: 3, color: 'var(--sky-mid)', variant: 'b', delay: '0.8s' },
  { id: 'ff-5', top: '22%', side: 'right', offset: '8%', size: 4, color: 'var(--sky-mid)', variant: 'b', delay: '0.5s' },
  { id: 'ff-6', top: '42%', side: 'right', offset: '14%', size: 3, color: 'var(--sky-pale)', variant: 'a', delay: '2.1s' },
  { id: 'ff-7', top: '61%', side: 'right', offset: '10%', size: 4, color: 'var(--sky-deep)', variant: 'b', delay: '3.2s' },
  { id: 'ff-8', top: '79%', side: 'right', offset: '6%', size: 3, color: 'var(--sky-mid)', variant: 'a', delay: '1.7s' },
];

export function ForestFlanksBackdrop() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const farLayerRef = useRef<HTMLDivElement | null>(null);
  const nearLayerRef = useRef<HTMLDivElement | null>(null);

  useBackdropParallax(rootRef, [
    { ref: farLayerRef, speed: 10 },
    { ref: nearLayerRef, speed: 22 },
  ]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Distant minimalist pixel pine silhouettes */}
      <div
        ref={farLayerRef}
        className="pointer-events-none absolute inset-0 opacity-[0.26] will-change-transform"
      >
        <div className="absolute top-[16%] left-[5%] w-[40px] sm:w-[62px] lg:w-[82px] aspect-[11/18]">
          <PixelGridSvg rows={FOREST_DISTANT_PINE_ROWS} width={11} height={18} className="h-full w-full" />
        </div>
        <div className="absolute top-[52%] left-[2%] w-[34px] sm:w-[54px] lg:w-[70px] aspect-[11/18]">
          <PixelGridSvg rows={FOREST_DISTANT_PINE_ROWS} width={11} height={18} className="h-full w-full" />
        </div>
        <div className="absolute top-[12%] right-[6%] w-[42px] sm:w-[64px] lg:w-[84px] aspect-[11/18]">
          <PixelGridSvg rows={FOREST_DISTANT_PINE_ROWS} width={11} height={18} className="h-full w-full" />
        </div>
        <div className="absolute top-[58%] right-[3%] w-[36px] sm:w-[56px] lg:w-[72px] aspect-[11/18]">
          <PixelGridSvg rows={FOREST_DISTANT_PINE_ROWS} width={11} height={18} className="h-full w-full" />
        </div>
      </div>

      {/* Primary layered pixel pines + overhanging perch branches */}
      <div
        ref={nearLayerRef}
        className="pointer-events-none absolute inset-0 opacity-[0.34] sm:opacity-[0.42] lg:opacity-[0.46] will-change-transform"
      >
        {/* Left Pine Flank */}
        <div className="absolute top-[8%] -left-2 sm:left-0 w-[76px] sm:w-[116px] lg:w-[154px] xl:w-[184px] aspect-[38/72]">
          <PixelGridSvg rows={FOREST_LEFT_ROWS} width={38} height={72} className="h-full w-full" />
          <div
            data-perch="tree"
            className="pointer-events-none absolute top-[37.5%] left-[47%] h-2 w-[48%]"
          />
          <div
            data-perch="tree"
            className="pointer-events-none absolute top-[66.5%] left-[42%] h-2 w-[44%]"
          />
        </div>

        {/* Right Pine Flank */}
        <div className="absolute top-[14%] -right-2 sm:right-0 w-[76px] sm:w-[116px] lg:w-[154px] xl:w-[184px] aspect-[38/72]">
          <PixelGridSvg rows={FOREST_RIGHT_ROWS} width={38} height={72} className="h-full w-full" />
          {/* Grounded Pixel Monkey perched directly on right pine upper branch */}
          <PerchedPixelMonkey
            flip
            className="pointer-events-none absolute top-[24.5%] left-[14%] w-[21%] h-auto opacity-95"
          />
          <div
            data-perch="tree"
            className="pointer-events-none absolute top-[32%] left-[5%] h-2 w-[48%]"
          />
          <div
            data-perch="tree"
            className="pointer-events-none absolute top-[64%] left-[13%] h-2 w-[44%]"
          />
        </div>
      </div>

      {/* Drifting pixel fireflies */}
      <div className="pointer-events-none absolute inset-0">
        {FIREFLIES.map((fly) => (
          <span
            key={fly.id}
            className={`pointer-events-none absolute block ${
              fly.variant === 'a' ? 'pw-firefly-a' : 'pw-firefly-b'
            }`}
            style={{
              top: fly.top,
              [fly.side]: fly.offset,
              width: `${fly.size}px`,
              height: `${fly.size}px`,
              backgroundColor: fly.color,
              animationDelay: fly.delay,
            }}
          />
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  3. COAST TO SEA BACKDROP (#craft -> #faq -> #contact)                     */
/* -------------------------------------------------------------------------- */

// 32 x 52 pixel grid: descending stepped coastal cliff ledges on left flank
const CLIFF_LEFT_ROWS: readonly string[] = [
  'PPPPPPPPP.......................',
  'FFFFFFFFFL......................',
  'FFFFFLFFFFL.....................',
  'FFFFFFFFFFL.....................',
  'FFFFFFFFFFPPPP..................',
  'FFFFFFFFFFFFFFL.................',
  'FFFFFLFFFFFFFFL.................',
  'FFFFFFFFFFFFFFL.................',
  'FFFFFFFFFFFFFFFPPP..............',
  'FFFFFFFFFFFFFFFFFFL.............',
  'FFFFFFLFFFFFFFFFFFL.............',
  'FFFFFFFFFFFFFFFFFFL.............',
  'FFFFFFFFFFFFFFFFFFL.............',
  'FFFFFFFFFFFFFFFFFFFPPPP.........',
  'FFFFFFFFFFFFFFFFFFFFFFFL........',
  'FFFFFFFFLFFFFFFFFFFFFFFL........',
  'FFFFFFFFFFFFFFFFFFFFFFFL........',
  'FFFFFFFFFFFFFFFFFFFFFFFL........',
  'FFFFFFFFFFFFFFFFFFFFFFFL........',
  'FFFFFFFFFFFFFFFFFFFFFFFFPPP.....',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFL....',
  'FFFFFFFFFFLFFFFFFFFFFFFFFFFL....',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFL....',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFL....',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFL....',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFL....',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFL....',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFPP..',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFLFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL.',
  'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMP',
  '................................',
  '....PPPP....MMMM....PPPP........',
];

// 32 x 52 pixel grid: descending stepped coastal cliff ledges on right flank
const CLIFF_RIGHT_ROWS: readonly string[] = [
  '.......................PPPPPPPPP',
  '......................LFFFFFFFFF',
  '.....................LFFFFLFFFFF',
  '.....................LFFFFFFFFFF',
  '..................PPPPFFFFFFFFFF',
  '.................LFFFFFFFFFFFFFF',
  '.................LFFFFFFFFLFFFFF',
  '.................LFFFFFFFFFFFFFF',
  '..............PPPFFFFFFFFFFFFFFF',
  '.............LFFFFFFFFFFFFFFFFFF',
  '.............LFFFFFFFFFFFLFFFFFF',
  '.............LFFFFFFFFFFFFFFFFFF',
  '.............LFFFFFFFFFFFFFFFFFF',
  '.........PPPPFFFFFFFFFFFFFFFFFFF',
  '........LFFFFFFFFFFFFFFFFFFFFFFF',
  '........LFFFFFFFFFFFFFFLFFFFFFFF',
  '........LFFFFFFFFFFFFFFFFFFFFFFF',
  '........LFFFFFFFFFFFFFFFFFFFFFFF',
  '........LFFFFFFFFFFFFFFFFFFFFFFF',
  '.....PPPFFFFFFFFFFFFFFFFFFFFFFFF',
  '....LFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '....LFFFFFFFFFFFFFFFFLFFFFFFFFFF',
  '....LFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '....LFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '....LFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '....LFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '....LFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '..PPFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFLFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  '.LFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
  'MPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP',
  'PMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM',
  '................................',
  '........PPPP....MMMM....PPPP....',
];

// Tiny distant pixel sea islets for #faq ('waves')
const ISLET_LEFT_ROWS: readonly string[] = [
  '........PP............',
  '.......PFFL...........',
  '.....PPFFFFLL.........',
  '....PFFFFFFFFLL.......',
  '..PPFFFFFFFFFFFLL.....',
  '.PFFFFFFFFFFFFFFFLL...',
  'PPPPPPPPPPPPPPPPPPPPPP',
  '..MMMM....PPPP...MMM..',
];

const ISLET_RIGHT_ROWS: readonly string[] = [
  '...........PP.........',
  '..........PFFL........',
  '........PPFFFFL.......',
  '......PPFFFFFFFLL.....',
  '....PPFFFFFFFFFFFLL...',
  '..PPFFFFFFFFFFFFFFFL..',
  'PPPPPPPPPPPPPPPPPPPPPP',
  '...PPP...MMMM....PPP..',
];

// Minimalist pixel lighthouse on rocky headland for #contact ('harbor')
// 36 x 52 grid
const LIGHTHOUSE_ROWS: readonly string[] = [
  '.............FF.....................',
  '............PFFL....................',
  '...........PFFFFL...................',
  '..........PFFFFFFL..................',
  '..........LMMMMMML..................',
  '..........LMWWWWML..................',
  '..........LMWWWWML..................',
  '..........LMMMMMML..................',
  '.........PFFFFFFFFL.................',
  '..........PFFFFFFL..................',
  '..........PFFFFFFL..................',
  '..........PPPPPPPL..................',
  '..........PPPPPPPL..................',
  '..........PFFFFFFL..................',
  '..........PFFFFFFL..................',
  '..........PFFWWFFL..................',
  '..........PFFWWFFL..................',
  '.........PFFFFFFFFL.................',
  '.........PPPPPPPPPL.................',
  '.........PPPPPPPPPL.................',
  '.........PFFFFFFFFL.................',
  '.........PFFFFFFFFL.................',
  '.........PFFFFFFFFL.................',
  '.........PFFFWWFFFL.................',
  '.........PFFFWWFFFL.................',
  '........PFFFFFFFFFFL................',
  '........PPPPPPPPPPPL................',
  '........PPPPPPPPPPPL................',
  '........PFFFFFFFFFFL................',
  '........PFFFFFFFFFFL................',
  '........PFFFFFFFFFFL................',
  '........PFFFFFFFFFFL................',
  '........PFFFFFFFFFFL................',
  '.......PFFFFFFFFFFFFL...............',
  '.......PPPPPPPPPPPPPL...............',
  '.......PPPPPPPPPPPPPL...............',
  '.......PFFFFFFFFFFFFL...............',
  '.......PFFFFFFFFFFFFL...............',
  '......PPFFFFFFFFFFFFLL..............',
  '....PPFFFFFFFFFFFFFFFFLL............',
  '..PPFFFFFFFFFFFFFFFFFFFFLL..........',
  '.PFFFFFFFFFFFFFFFFFFFFFFFFLL........',
  'PFFFFFFFFFFFFFFFFFFFFFFFFFFFLL......',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFLL....',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL...',
  'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFL..',
  'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPM',
  'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMP',
  '....................................',
  '..PPPP....MMMMM.....PPPP....MMM.....',
  '....................................',
  '.....MMMM.......PPPP.....MMMM.......',
];

// Stepped pixel wooden pier for #contact ('harbor')
// 56 x 28 grid; pier deck top surface at y = 11 (cols 2..46)
const WOODEN_PIER_ROWS: readonly string[] = [
  '........................................................',
  '........................................................',
  '........................................................',
  '........................................................',
  '........................................................',
  '........................................................',
  '........................................................',
  '........................................................',
  '......FF............FF............FF..........FF........',
  '......FF............FF............FF..........FF........',
  '.....PFFL..........PFFL..........PFFL........PFFL.......',
  '..PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP........',
  '..FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFPP......',
  '..LLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL......',
  '......FF............FF............FF..........FF........',
  '......FF............FF............FF..........FF........',
  '......FF............FF............FF..........FF........',
  '......FF............FF............FF..........FF........',
  '......FF............FF............FF..........FF........',
  '......FF............FF............FF..........FF........',
  '....PPFFPP........PPFFPP........PPFFPP......PPFFPP......',
  '..MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM....',
  '....PPPP....MMMM....PPPP....MMMM....PPPP....MMMM........',
  '........................................................',
  '......MMMM......PPPP......MMMM......PPPP......MMMM......',
  '........................................................',
  '..PPPP......MMMM......PPPP......MMMM......PPPP..........',
  '........................................................',
];

function CliffBackdrop() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const farLayerRef = useRef<HTMLDivElement | null>(null);
  const nearLayerRef = useRef<HTMLDivElement | null>(null);

  useBackdropParallax(rootRef, [
    { ref: farLayerRef, speed: 10 },
    { ref: nearLayerRef, speed: 20 },
  ]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Subtle misty sea horizon band at lower edge */}
      <div
        ref={farLayerRef}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 opacity-[0.28] will-change-transform"
      >
        <svg
          viewBox="0 0 120 12"
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
          className="h-full w-full"
        >
          <rect x="0" y="6" width="120" height="1" fill="var(--sky-pale)" />
          <rect x="10" y="8" width="24" height="1" fill="var(--sky-mid)" />
          <rect x="52" y="9" width="30" height="1" fill="var(--sky-pale)" />
          <rect x="92" y="8" width="18" height="1" fill="var(--sky-mid)" />
          <rect x="0" y="11" width="120" height="1" fill="var(--line-strong)" />
        </svg>
      </div>

      {/* Stepped coastal cliff ledges descending on left & right flanks */}
      <div
        ref={nearLayerRef}
        className="pointer-events-none absolute inset-0 opacity-[0.32] sm:opacity-[0.4] lg:opacity-[0.44] will-change-transform"
      >
        <div className="absolute bottom-2 -left-2 sm:left-0 w-[64px] sm:w-[96px] lg:w-[132px] xl:w-[156px] aspect-[32/52]">
          <PixelGridSvg rows={CLIFF_LEFT_ROWS} width={32} height={52} className="h-full w-full" />
        </div>
        <div className="absolute bottom-2 -right-2 sm:right-0 w-[64px] sm:w-[96px] lg:w-[132px] xl:w-[156px] aspect-[32/52]">
          <PixelGridSvg rows={CLIFF_RIGHT_ROWS} width={32} height={52} className="h-full w-full" />
        </div>
      </div>
    </div>
  );
}

function WavesBackdrop() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const farLayerRef = useRef<HTMLDivElement | null>(null);
  const nearLayerRef = useRef<HTMLDivElement | null>(null);

  useBackdropParallax(rootRef, [
    { ref: farLayerRef, speed: 8 },
    { ref: nearLayerRef, speed: 16 },
  ]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Distant tiny stepped pixel islets on left & right outer horizon */}
      <div
        ref={farLayerRef}
        className="pointer-events-none absolute inset-x-0 bottom-10 opacity-[0.34] will-change-transform"
      >
        <div className="absolute bottom-4 left-[3%] sm:left-[4%] w-[64px] sm:w-[88px] lg:w-[112px] aspect-[22/8]">
          <PixelGridSvg rows={ISLET_LEFT_ROWS} width={22} height={8} className="h-full w-full" />
        </div>
        <div className="absolute bottom-6 right-[3%] sm:right-[4%] w-[64px] sm:w-[88px] lg:w-[112px] aspect-[22/8]">
          <PixelGridSvg rows={ISLET_RIGHT_ROWS} width={22} height={8} className="h-full w-full" />
        </div>
      </div>

      {/* Calm horizontal stepped pixel sea wave bands */}
      <div
        ref={nearLayerRef}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 opacity-[0.36] will-change-transform"
      >
        <svg
          viewBox="0 0 160 20"
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
          className="pw-wave-drift h-full w-[104%] -ml-[2%]"
        >
          {/* Horizon mist line */}
          <rect x="0" y="3" width="160" height="1" fill="var(--sky-pale)" />
          {/* Upper gentle wave crests */}
          <rect x="8" y="6" width="16" height="1" fill="var(--sky-mid)" />
          <rect x="38" y="7" width="22" height="1" fill="var(--sky-pale)" />
          <rect x="74" y="6" width="18" height="1" fill="var(--sky-mid)" />
          <rect x="112" y="7" width="24" height="1" fill="var(--sky-pale)" />
          <rect x="144" y="6" width="12" height="1" fill="var(--sky-mid)" />
          {/* Mid stepped wave band */}
          <rect x="0" y="11" width="44" height="1" fill="var(--sky-pale)" />
          <rect x="52" y="10" width="28" height="1" fill="var(--line-strong)" />
          <rect x="88" y="11" width="34" height="1" fill="var(--sky-pale)" />
          <rect x="128" y="10" width="26" height="1" fill="var(--line-strong)" />
          {/* Foreground calm ripple band */}
          <rect x="14" y="15" width="26" height="1" fill="var(--sky-mid)" />
          <rect x="58" y="16" width="32" height="1" fill="var(--sky-pale)" />
          <rect x="104" y="15" width="28" height="1" fill="var(--sky-mid)" />
          <rect x="0" y="19" width="160" height="1" fill="var(--line-strong)" />
        </svg>
      </div>
    </div>
  );
}

function HarborBackdrop() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const farLayerRef = useRef<HTMLDivElement | null>(null);
  const nearLayerRef = useRef<HTMLDivElement | null>(null);

  useBackdropParallax(rootRef, [
    { ref: farLayerRef, speed: 8 },
    { ref: nearLayerRef, speed: 16 },
  ]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Panoramic calm pixel sea horizon */}
      <div
        ref={farLayerRef}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 opacity-[0.38] will-change-transform"
      >
        <svg
          viewBox="0 0 180 24"
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
          className="h-full w-full"
        >
          <rect x="0" y="8" width="180" height="1" fill="var(--line-strong)" />
          <rect x="0" y="9" width="180" height="3" fill="var(--sky-pale)" opacity="0.55" />
          <rect x="18" y="12" width="22" height="1" fill="var(--sky-mid)" />
          <rect x="64" y="13" width="28" height="1" fill="var(--sky-pale)" />
          <rect x="114" y="12" width="24" height="1" fill="var(--sky-mid)" />
          <rect x="150" y="13" width="18" height="1" fill="var(--sky-pale)" />
          <rect x="0" y="16" width="180" height="1" fill="var(--sky-pale)" />
          <rect x="34" y="19" width="30" height="1" fill="var(--sky-mid)" />
          <rect x="96" y="19" width="34" height="1" fill="var(--sky-pale)" />
          <rect x="0" y="23" width="180" height="1" fill="var(--line-strong)" />
        </svg>
      </div>

      {/* Foreground harbor landmarks: Pixel Lighthouse (left) + Stepped Wooden Pier (right) */}
      <div
        ref={nearLayerRef}
        className="pointer-events-none absolute inset-0 opacity-[0.38] sm:opacity-[0.46] will-change-transform"
      >
        {/* Minimalist Pixel Lighthouse with slow-blinking var(--sky-deep) beacon */}
        <div className="absolute bottom-1 left-1 sm:left-3 lg:left-6 w-[76px] sm:w-[108px] lg:w-[136px] aspect-[36/52]">
          <PixelGridSvg rows={LIGHTHOUSE_ROWS} width={36} height={52} className="h-full w-full" />
          {/* Slow-blinking Sky-Deep Lantern Beacon + Stepped Light Beam */}
          <svg
            viewBox="0 0 36 12"
            shapeRendering="crispEdges"
            className="pw-beacon pointer-events-none absolute top-[6%] left-[28%] w-[96%] h-auto"
          >
            {/* Core lantern lamp */}
            <rect x="1" y="4" width="4" height="3" fill="var(--sky-deep)" />
            {/* Stepped pixel beam projecting out over the harbor */}
            <rect x="6" y="3" width="4" height="5" fill="var(--sky-mid)" opacity="0.7" />
            <rect x="10" y="2" width="6" height="7" fill="var(--sky-pale)" opacity="0.65" />
            <rect x="16" y="1" width="8" height="9" fill="var(--sky-pale)" opacity="0.4" />
            <rect x="24" y="0" width="10" height="11" fill="var(--sky-pale)" opacity="0.2" />
          </svg>
        </div>

        {/* Grounded Mini Knight Pixel Sailboat gliding calmly on harbor waves */}
        <div className="pw-sail-drift pointer-events-none absolute bottom-4 left-[22%] sm:left-[26%] w-[36px] sm:w-[44px] aspect-[20/16] opacity-90">
          <PixelGridSvg rows={SAILBOAT_ROWS} width={20} height={16} className="h-full w-full" />
        </div>

        {/* Stepped Pixel Wooden Pier exposing data-perch="dock" for the Pixel Sailboat */}
        <div className="absolute bottom-1 right-1 sm:right-4 lg:right-8 w-[124px] sm:w-[168px] lg:w-[216px] aspect-[56/28]">
          <PixelGridSvg rows={WOODEN_PIER_ROWS} width={56} height={28} className="h-full w-full" />
          <div
            data-perch="dock"
            className="pointer-events-none absolute top-[39%] left-[4%] h-2 w-[78%]"
          />
        </div>
      </div>
    </div>
  );
}

export interface CoastToSeaBackdropProps {
  variant: 'cliff' | 'waves' | 'harbor';
}

export function CoastToSeaBackdrop({ variant }: CoastToSeaBackdropProps) {
  switch (variant) {
    case 'cliff':
      return <CliffBackdrop />;
    case 'waves':
      return <WavesBackdrop />;
    case 'harbor':
      return <HarborBackdrop />;
  }
}
