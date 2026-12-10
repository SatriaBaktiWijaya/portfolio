import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type CSSProperties,
} from 'react';
import { KNIGHT_HELMET_PATH } from '@/components/craft/SatriaKnightMark';

export interface MindBloomHandle {
  updateScroll: (progress: number) => void;
  setOrigin: (x: number, y: number) => void;
}

interface MindBloomLayerProps {
  active: boolean;
  reducedMotion?: boolean;
}

interface MindPiece {
  id: string;
  posClass: string;
  fromX: string;
  fromY: string;
  rotate: string;
  delayMs: number;
  floatDelay: string;
}

const PIECES: MindPiece[] = [
  {
    id: 'knight',
    posClass: 'left-[3%] sm:left-[5%] top-[13%] sm:top-[15%] w-[108px] sm:w-[158px] lg:w-[180px]',
    fromX: '90px',
    fromY: '68px',
    rotate: '-4deg',
    delayMs: 0,
    floatDelay: '0s',
  },
  {
    id: 'antigravity',
    posClass: 'right-[3%] sm:right-[5%] top-[13%] sm:top-[15%] w-[100px] sm:w-[144px] lg:w-[164px]',
    fromX: '-90px',
    fromY: '64px',
    rotate: '5deg',
    delayMs: 28,
    floatDelay: '-1.2s',
  },
  {
    id: 'gdgoc',
    posClass: 'hidden sm:block left-[2%] lg:left-[6%] top-[44%] w-[126px] lg:w-[154px]',
    fromX: '110px',
    fromY: '8px',
    rotate: '-5deg',
    delayMs: 52,
    floatDelay: '-2.1s',
  },
  {
    id: 'barbell',
    posClass: 'hidden sm:block right-[2%] lg:right-[5%] top-[43%] w-[144px] lg:w-[180px]',
    fromX: '-110px',
    fromY: '12px',
    rotate: '-7deg',
    delayMs: 74,
    floatDelay: '-0.8s',
  },
  {
    id: 'coffee',
    posClass: 'left-[4%] sm:left-[5%] bottom-[8%] sm:bottom-[10%] w-[94px] sm:w-[132px] lg:w-[148px]',
    fromX: '85px',
    fromY: '-72px',
    rotate: '-6deg',
    delayMs: 96,
    floatDelay: '-3.0s',
  },
  {
    id: 'headphones',
    posClass: 'hidden md:block left-[20%] lg:left-[22%] bottom-[6%] w-[118px] lg:w-[138px]',
    fromX: '52px',
    fromY: '-84px',
    rotate: '6deg',
    delayMs: 116,
    floatDelay: '-1.7s',
  },
  {
    id: 'terminal',
    posClass: 'hidden md:block right-[20%] lg:right-[22%] bottom-[6%] w-[122px] lg:w-[144px]',
    fromX: '-52px',
    fromY: '-84px',
    rotate: '-4deg',
    delayMs: 134,
    floatDelay: '-2.6s',
  },
  {
    id: 'film',
    posClass: 'right-[4%] sm:right-[5%] bottom-[8%] sm:bottom-[10%] w-[104px] sm:w-[140px] lg:w-[160px]',
    fromX: '-85px',
    fromY: '-72px',
    rotate: '5deg',
    delayMs: 152,
    floatDelay: '-0.4s',
  },
];

interface SteppedTrack {
  /** Base horizontal position in 0..1000 SVG viewBox */
  baseX: number;
  /** Layer depth: 0 = slower far layer, 1 = faster near layer */
  depth: 0 | 1;
  strokeWidth: number;
  opacity: number;
  /** Segments: [yStart, length, horizontalOffsetPx] */
  segments: Array<[number, number, number]>;
}

/**
 * Stepped broken vertical lines on left & right flanks (center 260..740 stays clear for headline).
 * Hidden at scroll p = 0 so initial sky stays pure, then fades in and rushes upward as user falls.
 */
const STEPPED_TRACKS: SteppedTrack[] = [
  // Left flank (far & near depth)
  {
    baseX: 46,
    depth: 0,
    strokeWidth: 2,
    opacity: 0.38,
    segments: [
      [40, 88, 0],
      [158, 72, 16],
      [264, 96, 4],
      [396, 68, -12],
      [498, 108, 12],
      [642, 80, -4],
      [758, 92, 18],
      [888, 76, 2],
      [1002, 100, -10],
      [1140, 84, 14],
      [1262, 92, 0],
    ],
  },
  {
    baseX: 138,
    depth: 1,
    strokeWidth: 2.5,
    opacity: 0.5,
    segments: [
      [82, 64, 0],
      [176, 104, -18],
      [314, 72, 10],
      [422, 92, -6],
      [550, 74, 20],
      [660, 112, 4],
      [808, 70, -16],
      [914, 98, 8],
      [1048, 80, -12],
      [1168, 96, 16],
      [1300, 72, -4],
    ],
  },
  {
    baseX: 222,
    depth: 0,
    strokeWidth: 1.8,
    opacity: 0.28,
    segments: [
      [20, 70, 8],
      [126, 84, -10],
      [246, 60, 14],
      [344, 96, 0],
      [478, 72, -14],
      [588, 88, 10],
      [716, 68, -6],
      [822, 94, 16],
      [956, 78, -8],
      [1074, 86, 12],
      [1202, 74, -4],
    ],
  },
  // Right flank (mirrored asymmetry)
  {
    baseX: 778,
    depth: 0,
    strokeWidth: 1.8,
    opacity: 0.28,
    segments: [
      [60, 76, -8],
      [172, 66, 14],
      [274, 94, -4],
      [406, 72, 16],
      [514, 88, -12],
      [638, 74, 8],
      [748, 98, -14],
      [882, 66, 10],
      [984, 90, -6],
      [1112, 78, 14],
      [1226, 88, -2],
    ],
  },
  {
    baseX: 862,
    depth: 1,
    strokeWidth: 2.5,
    opacity: 0.5,
    segments: [
      [34, 94, 0],
      [162, 68, 18],
      [266, 104, -10],
      [408, 76, 12],
      [520, 92, -18],
      [650, 72, 6],
      [758, 108, -12],
      [902, 74, 16],
      [1014, 96, -8],
      [1146, 78, 14],
      [1260, 92, -6],
    ],
  },
  {
    baseX: 954,
    depth: 0,
    strokeWidth: 2,
    opacity: 0.38,
    segments: [
      [90, 82, 0],
      [206, 96, -16],
      [338, 66, 10],
      [440, 102, -6],
      [578, 74, -18],
      [688, 92, 12],
      [818, 70, -8],
      [924, 104, 14],
      [1064, 76, -12],
      [1178, 94, 8],
      [1308, 70, -4],
    ],
  },
];

function renderArtwork(id: string) {
  switch (id) {
    case 'knight':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-auto overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id="clip-knight-mark">
              <path fillRule="evenodd" d={KNIGHT_HELMET_PATH} />
            </clipPath>
          </defs>
          <g clipPath="url(#clip-knight-mark)">
            {/* Diagonal hatching across helmet & cheek guard */}
            <rect x="0" y="0" width="100" height="100" fill="url(#mb-hatch)" />
            {/* Solid deep accent across 3-plume crown & brow */}
            <rect x="0" y="0" width="100" height="39" fill="var(--sky-deep)" />
            {/* Bayer pixel dither band across dome & visor transition */}
            <rect x="18" y="34" width="74" height="28" fill="url(#mb-dither-dense)" />
            <rect x="40" y="64" width="38" height="34" fill="url(#mb-dither-light)" />
            {/* Stepped pixel accents */}
            <rect x="52" y="24" width="12" height="10" fill="var(--sky-mid)" />
            <rect x="24" y="66" width="12" height="12" fill="var(--sky-deep)" />
          </g>
          {/* Friendly sky-deep circular eye */}
          <circle cx="70.64" cy="63.57" r="3.5" fill="var(--sky-deep)" />
        </svg>
      );

    case 'antigravity':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-auto overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id="clip-ag">
              <path d="M90 18C104 18 114 28 122 48L158 144C162 154 152 162 142 154L114 130C102 120 78 120 66 130L38 154C28 162 18 154 22 144L58 48C66 28 76 18 90 18ZM90 64L70 112C82 104 98 104 110 112L90 64Z" />
            </clipPath>
          </defs>
          <g clipPath="url(#clip-ag)">
            <rect x="0" y="0" width="180" height="180" fill="url(#mb-hatch)" />
            <rect x="0" y="14" width="180" height="68" fill="var(--sky-deep)" />
            <rect x="24" y="66" width="132" height="44" fill="url(#mb-dither-dense)" />
            <rect x="96" y="34" width="24" height="24" fill="var(--sky-mid)" />
            <rect x="52" y="84" width="18" height="18" fill="var(--sky-deep)" />
            <rect x="116" y="116" width="20" height="20" fill="var(--sky-mid)" />
          </g>
          <rect x="134" y="24" width="10" height="10" fill="var(--sky-deep)" />
          <rect x="146" y="34" width="6" height="6" fill="var(--sky-mid)" />
        </svg>
      );

    case 'gdgoc':
      return (
        <svg viewBox="0 0 180 140" className="w-full h-auto overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id="clip-gdgoc">
              <path d="M74 20L24 58C18 62.5 18 71.5 24 76L74 114C81 119 91 114 89 105L85 95L48 67L85 39L89 29C91 20 81 15 74 20Z" />
              <path d="M106 20L156 58C162 62.5 162 71.5 156 76L106 114C99 119 89 114 91 105L95 95L132 67L95 39L91 29C89 20 99 15 106 20Z" />
            </clipPath>
          </defs>
          <g clipPath="url(#clip-gdgoc)">
            <rect x="0" y="0" width="180" height="140" fill="url(#mb-hatch)" />
            <rect x="16" y="14" width="76" height="54" fill="var(--sky-deep)" />
            <rect x="88" y="66" width="78" height="58" fill="url(#mb-dither-dense)" />
            <rect x="102" y="22" width="38" height="32" fill="var(--sky-mid)" />
            <rect x="34" y="76" width="24" height="24" fill="url(#mb-dither-light)" />
            <rect x="128" y="54" width="18" height="18" fill="var(--sky-deep)" />
          </g>
        </svg>
      );

    case 'barbell':
      return (
        <svg viewBox="0 0 210 120" className="w-full h-auto overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id="clip-barbell">
              <rect x="10" y="53" width="190" height="14" rx="4" />
              <rect x="24" y="26" width="18" height="68" rx="5" />
              <rect x="46" y="16" width="22" height="88" rx="6" />
              <rect x="142" y="16" width="22" height="88" rx="6" />
              <rect x="168" y="26" width="18" height="68" rx="5" />
            </clipPath>
          </defs>
          <g clipPath="url(#clip-barbell)">
            <rect x="0" y="0" width="210" height="120" fill="url(#mb-hatch)" />
            <rect x="20" y="16" width="52" height="46" fill="var(--sky-deep)" />
            <rect x="140" y="58" width="52" height="48" fill="var(--sky-deep)" />
            <rect x="68" y="50" width="74" height="20" fill="url(#mb-dither-dense)" />
            <rect x="142" y="16" width="22" height="42" fill="url(#mb-dither-dense)" />
            <rect x="46" y="62" width="22" height="22" fill="var(--sky-mid)" />
          </g>
          <rect x="74" y="45" width="8" height="30" rx="2" fill="var(--sky-deep)" />
          <rect x="128" y="45" width="8" height="30" rx="2" fill="var(--sky-deep)" />
        </svg>
      );

    case 'coffee':
      return (
        <svg viewBox="0 0 160 180" className="w-full h-auto overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id="clip-coffee">
              <polygon points="88,12 100,12 90,62 78,62" />
              <path d="M36 62C36 38 56 26 80 26C104 26 124 38 124 62Z" />
              <rect x="28" y="58" width="104" height="14" rx="6" />
              <polygon points="36,74 124,74 110,164 50,164" />
            </clipPath>
          </defs>
          <g clipPath="url(#clip-coffee)">
            <rect x="0" y="0" width="160" height="180" fill="url(#mb-hatch)" />
            <rect x="34" y="112" width="92" height="56" fill="var(--sky-deep)" />
            <rect x="34" y="74" width="92" height="42" fill="url(#mb-dither-dense)" />
            <rect x="28" y="58" width="104" height="14" fill="var(--sky-deep)" />
            <rect x="76" y="10" width="28" height="52" fill="var(--sky-mid)" />
            <rect x="54" y="84" width="18" height="18" fill="#ffffff" />
            <rect x="86" y="92" width="16" height="16" fill="#ffffff" />
          </g>
        </svg>
      );

    case 'headphones':
      return (
        <svg viewBox="0 0 170 160" className="w-full h-auto overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id="clip-hp">
              <path d="M26 94V80C26 44 52 18 85 18C118 18 144 44 144 80V94H128V80C128 53 109 34 85 34C61 34 42 53 42 80V94H26Z" />
              <rect x="18" y="84" width="32" height="58" rx="14" />
              <rect x="120" y="84" width="32" height="58" rx="14" />
            </clipPath>
          </defs>
          <g clipPath="url(#clip-hp)">
            <rect x="0" y="0" width="170" height="160" fill="url(#mb-hatch)" />
            <rect x="22" y="16" width="126" height="44" fill="var(--sky-deep)" />
            <rect x="16" y="84" width="36" height="32" fill="url(#mb-dither-dense)" />
            <rect x="118" y="106" width="36" height="38" fill="var(--sky-deep)" />
            <rect x="118" y="82" width="36" height="24" fill="url(#mb-dither-light)" />
          </g>
          <rect x="72" y="94" width="6" height="24" rx="2" fill="var(--sky-mid)" />
          <rect x="82" y="84" width="6" height="44" rx="2" fill="var(--sky-deep)" />
          <rect x="92" y="98" width="6" height="16" rx="2" fill="var(--sky-mid)" />
        </svg>
      );

    case 'terminal':
      return (
        <svg viewBox="0 0 180 140" className="w-full h-auto overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id="clip-term">
              <rect x="14" y="16" width="152" height="108" rx="16" />
            </clipPath>
          </defs>
          <g clipPath="url(#clip-term)">
            <rect x="0" y="0" width="180" height="140" fill="url(#mb-hatch)" />
            <rect x="14" y="16" width="152" height="28" fill="var(--sky-deep)" />
            <rect x="96" y="44" width="70" height="80" fill="url(#mb-dither-light)" />
          </g>
          <rect x="14" y="16" width="152" height="108" rx="16" fill="none" stroke="var(--sky-deep)" strokeWidth="3" />
          <circle cx="32" cy="30" r="4" fill="#ffffff" />
          <circle cx="46" cy="30" r="4" fill="var(--sky-pale)" />
          <circle cx="60" cy="30" r="4" fill="var(--sky-mid)" />
          <path d="M62 66L42 84L62 102" fill="none" stroke="var(--sky-deep)" strokeWidth="8" strokeLinecap="square" />
          <path d="M118 66L138 84L118 102" fill="none" stroke="var(--sky-deep)" strokeWidth="8" strokeLinecap="square" />
          <path d="M98 60L82 108" fill="none" stroke="var(--sky-deep)" strokeWidth="8" strokeLinecap="square" />
        </svg>
      );

    case 'film':
      return (
        <svg viewBox="0 0 180 160" className="w-full h-auto overflow-visible" aria-hidden="true">
          <g transform="rotate(-14 26 56)">
            <rect x="22" y="28" width="134" height="24" rx="4" fill="var(--sky-deep)" />
            <polygon points="44,28 58,28 48,52 34,52" fill="#ffffff" />
            <polygon points="80,28 94,28 84,52 70,52" fill="#ffffff" />
            <polygon points="116,28 130,28 120,52 106,52" fill="#ffffff" />
          </g>
          <defs>
            <clipPath id="clip-slate">
              <rect x="22" y="56" width="136" height="88" rx="8" />
            </clipPath>
          </defs>
          <g clipPath="url(#clip-slate)">
            <rect x="0" y="0" width="180" height="160" fill="url(#mb-hatch)" />
            <rect x="22" y="56" width="136" height="22" fill="var(--sky-deep)" />
            <rect x="22" y="78" width="66" height="66" fill="url(#mb-dither-dense)" />
            <rect x="116" y="108" width="42" height="36" fill="var(--sky-mid)" />
          </g>
          <rect x="22" y="56" width="136" height="88" rx="8" fill="none" stroke="var(--sky-deep)" strokeWidth="3" />
          <polygon points="82,94 82,126 108,110" fill="var(--sky-deep)" />
        </svg>
      );

    default:
      return null;
  }
}

/**
 * 3-State Hero Background Layer:
 * 1. Initial rest (p = 0): completely hidden so only pure sky & clouds show.
 * 2. On scroll (p > 0.05): stepped broken vertical fall-lines fade in & rush upward (freefall), props stay hidden.
 * 3. On portrait hover/focus/tap (active = true): 8 pure visual Mind-Bloom props (no text labels) bloom outward.
 */
export const MindBloomLayer = forwardRef<MindBloomHandle, MindBloomLayerProps>(
  function MindBloomLayer({ active, reducedMotion = false }, ref) {
    const rootRef = useRef<HTMLDivElement | null>(null);
    const washRef = useRef<HTMLDivElement | null>(null);
    const linesWrapRef = useRef<HTMLDivElement | null>(null);
    const farLinesRef = useRef<HTMLDivElement | null>(null);
    const nearLinesRef = useRef<HTMLDivElement | null>(null);
    const pieceRefs = useRef<(HTMLDivElement | null)[]>([]);
    const originRef = useRef<{ x: number; y: number } | null>(null);

    // Compute exact per-piece launch vector from Satria's live portrait center
    // using offsetLeft/offsetTop (layout coords unaffected by CSS transforms).
    const syncOrigin = useCallback(() => {
      const root = rootRef.current;
      if (!root) return;

      const ox = originRef.current ? originRef.current.x : root.clientWidth / 2;
      const oy = originRef.current ? originRef.current.y : root.clientHeight / 2;

      if (washRef.current) {
        washRef.current.style.setProperty('--origin-x', `${ox.toFixed(1)}px`);
        washRef.current.style.setProperty('--origin-y', `${oy.toFixed(1)}px`);
      }

      for (let i = 0; i < PIECES.length; i++) {
        const el = pieceRefs.current[i];
        if (!el || el.offsetWidth === 0) continue;
        const restCx = el.offsetLeft + el.offsetWidth / 2;
        const restCy = el.offsetTop + el.offsetHeight / 2;
        const dx = ox - restCx;
        const dy = oy - restCy;
        el.style.setProperty('--from-x', `${dx.toFixed(1)}px`);
        el.style.setProperty('--from-y', `${dy.toFixed(1)}px`);
      }
    }, []);

    useEffect(() => {
      syncOrigin();
      const root = rootRef.current;
      if (!root) return;
      const ro = new ResizeObserver(syncOrigin);
      ro.observe(root);
      return () => ro.disconnect();
    }, [syncOrigin]);

    useEffect(() => {
      syncOrigin();
    }, [active, syncOrigin]);

    useImperativeHandle(
      ref,
      () => ({
        updateScroll(progress: number) {
          if (reducedMotion) return;
          const p = Math.min(1, Math.max(0, progress));
          const lineAlpha = Math.min(1, Math.max(0, (p - 0.05) / 0.2));

          if (linesWrapRef.current) {
            linesWrapRef.current.style.opacity = lineAlpha.toFixed(3);
          }
          if (farLinesRef.current) {
            farLinesRef.current.style.transform = `translate3d(0, ${(-220 * p).toFixed(1)}px, 0)`;
          }
          if (nearLinesRef.current) {
            nearLinesRef.current.style.transform = `translate3d(0, ${(-420 * p).toFixed(1)}px, 0)`;
          }
        },
        setOrigin(x: number, y: number) {
          const prev = originRef.current;
          if (prev && Math.abs(prev.x - x) < 0.5 && Math.abs(prev.y - y) < 0.5) {
            return;
          }
          originRef.current = { x, y };
          syncOrigin();
        },
      }),
      [reducedMotion, syncOrigin],
    );

    const renderTrackLayer = (depth: 0 | 1) => (
      <svg
        viewBox="0 0 1000 1400"
        preserveAspectRatio="none"
        className="h-[155%] w-full"
        aria-hidden="true"
      >
        {STEPPED_TRACKS.filter((t) => t.depth === depth).map((track, ti) => (
          <g key={`${depth}-${ti}`} opacity={track.opacity}>
            {track.segments.map(([y, len, dx], si) => {
              const x = track.baseX + dx;
              return (
                <g key={si}>
                  <line
                    x1={x}
                    y1={y}
                    x2={x}
                    y2={y + len}
                    stroke={depth === 1 ? 'var(--sky-deep)' : 'var(--sky-mid)'}
                    strokeWidth={track.strokeWidth}
                    strokeLinecap="square"
                  />
                  <rect
                    x={x - track.strokeWidth * 0.9}
                    y={y - 3}
                    width={track.strokeWidth * 1.8}
                    height={3}
                    fill="var(--sky-deep)"
                    opacity={0.75}
                  />
                </g>
              );
            })}
          </g>
        ))}
      </svg>
    );

    return (
      <div
        ref={rootRef}
        aria-hidden="true"
        className={`mind-bloom-root pointer-events-none absolute inset-0 z-[5] overflow-hidden ${
          active ? 'is-active' : ''
        }`}
      >
        {/* Shared SVG texture patterns (45-deg diagonal hatching + Bayer pixel dithers) */}
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <defs>
            <pattern
              id="mb-hatch"
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="7"
                stroke="var(--sky-deep)"
                strokeWidth="2.6"
              />
            </pattern>
            <pattern id="mb-dither-dense" width="6" height="6" patternUnits="userSpaceOnUse">
              <rect x="0" y="0" width="3" height="3" fill="var(--sky-deep)" />
              <rect x="3" y="3" width="3" height="3" fill="var(--sky-deep)" />
              <rect x="3" y="0" width="3" height="3" fill="var(--sky-pale)" />
            </pattern>
            <pattern id="mb-dither-light" width="8" height="8" patternUnits="userSpaceOnUse">
              <rect x="0" y="0" width="4" height="4" fill="var(--sky-mid)" />
              <rect x="4" y="4" width="4" height="4" fill="var(--sky-pale)" />
            </pattern>
          </defs>
        </svg>

        {/* Soft perimeter sky-dither halo wash (expands outward from portrait head on hover) */}
        <div ref={washRef} className="mind-bloom-wash absolute inset-0" />

        {/* Stepped Broken Vertical Freefall Lines (0 opacity at top, fades in & rushes upward on scroll) */}
        <div
          ref={linesWrapRef}
          className="absolute inset-0"
          style={{ opacity: 0 }}
        >
          <div
            ref={farLinesRef}
            className="absolute inset-x-0 -top-[6%] h-[112%] will-change-transform"
          >
            {renderTrackLayer(0)}
          </div>
          <div
            ref={nearLinesRef}
            className="absolute inset-x-0 -top-[6%] h-[112%] will-change-transform"
          >
            {renderTrackLayer(1)}
          </div>
        </div>

        {/* 8 Pure Visual Mind-Bloom Props (no text labels; launch directly out of portrait head) */}
        {PIECES.map((piece, index) => (
          <div
            key={piece.id}
            ref={(el) => {
              pieceRefs.current[index] = el;
            }}
            className={`mind-bloom-item absolute select-none ${piece.posClass}`}
            style={
              {
                '--from-x': piece.fromX,
                '--from-y': piece.fromY,
                '--rest-rot': piece.rotate,
                '--bloom-delay': `${piece.delayMs}ms`,
                '--float-delay': piece.floatDelay,
              } as CSSProperties
            }
          >
            <div className="mind-bloom-float">
              {renderArtwork(piece.id)}
            </div>
          </div>
        ))}
      </div>
    );
  },
);
