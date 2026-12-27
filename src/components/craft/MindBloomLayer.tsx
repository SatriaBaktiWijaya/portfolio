import { forwardRef, useImperativeHandle, useRef, type CSSProperties } from 'react';

export interface MindBloomHandle {
  updateScroll: (progress: number) => void;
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
    fromX: '12px',
    fromY: '10px',
    rotate: '-4deg',
    delayMs: 0,
    floatDelay: '0s',
  },
  {
    id: 'antigravity',
    posClass: 'right-[3%] sm:right-[5%] top-[13%] sm:top-[15%] w-[100px] sm:w-[144px] lg:w-[164px]',
    fromX: '-12px',
    fromY: '10px',
    rotate: '5deg',
    delayMs: 40,
    floatDelay: '-1.2s',
  },
  {
    id: 'gdgoc',
    posClass: 'hidden sm:block left-[2%] lg:left-[6%] top-[44%] w-[126px] lg:w-[154px]',
    fromX: '14px',
    fromY: '4px',
    rotate: '-5deg',
    delayMs: 75,
    floatDelay: '-2.1s',
  },
  {
    id: 'barbell',
    posClass: 'hidden sm:block right-[2%] lg:right-[5%] top-[43%] w-[144px] lg:w-[180px]',
    fromX: '-14px',
    fromY: '4px',
    rotate: '-7deg',
    delayMs: 105,
    floatDelay: '-0.8s',
  },
  {
    id: 'coffee',
    posClass: 'left-[4%] sm:left-[5%] bottom-[8%] sm:bottom-[10%] w-[94px] sm:w-[132px] lg:w-[148px]',
    fromX: '10px',
    fromY: '12px',
    rotate: '-6deg',
    delayMs: 135,
    floatDelay: '-3.0s',
  },
  {
    id: 'headphones',
    posClass: 'hidden md:block left-[20%] lg:left-[22%] bottom-[6%] w-[118px] lg:w-[138px]',
    fromX: '8px',
    fromY: '12px',
    rotate: '6deg',
    delayMs: 165,
    floatDelay: '-1.7s',
  },
  {
    id: 'terminal',
    posClass: 'hidden md:block right-[20%] lg:right-[22%] bottom-[6%] w-[122px] lg:w-[144px]',
    fromX: '-8px',
    fromY: '12px',
    rotate: '-4deg',
    delayMs: 190,
    floatDelay: '-2.6s',
  },
  {
    id: 'film',
    posClass: 'right-[4%] sm:right-[5%] bottom-[8%] sm:bottom-[10%] w-[104px] sm:w-[140px] lg:w-[160px]',
    fromX: '-10px',
    fromY: '12px',
    rotate: '5deg',
    delayMs: 215,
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

type PixelColorKey = 'D' | 'M' | 'P' | 'W';

const PIXEL_PALETTE: Record<PixelColorKey, string> = {
  D: 'var(--sky-deep)',
  M: 'var(--sky-mid)',
  P: 'var(--sky-pale)',
  W: '#ffffff',
};

interface PixelRun {
  x: number;
  y: number;
  w: number;
  fill: string;
}

interface PixelSprite {
  width: number;
  height: number;
  runs: PixelRun[];
}

function compilePixelGrid(rows: readonly string[]): PixelSprite {
  const height = rows.length;
  const width = rows[0]?.length ?? 0;
  const runs: PixelRun[] = [];

  for (let y = 0; y < height; y++) {
    const row = rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') {
        x++;
        continue;
      }
      const fill = PIXEL_PALETTE[ch as PixelColorKey];
      if (!fill) {
        x++;
        continue;
      }
      let end = x + 1;
      while (end < row.length && row[end] === ch) {
        end++;
      }
      runs.push({ x, y, w: end - x, fill });
      x = end;
    }
  }

  return { width, height, runs };
}

const PIXEL_SPRITES: Record<string, PixelSprite> = {
  // Logo Variant 2: right-facing rounded knight helmet, circular hinge gap,
  // visor with bright sky eye pixel, stair-stepped pixel-dissolve plume & detached pixels on left
  knight: compilePixelGrid([
    '............................',
    '.........DDDDDDDD...........',
    '........DDDDDDDDDD..........',
    '.......DDDDDDDDDDDD.........',
    '......DDDDDWWDDDDDD.........',
    '.....DDDDDWWDDMMMDDD........',
    '...DDDDDD..D.DDMMMDDDD......',
    '...DDDDD..DD.DDDDDDDDDD.....',
    '........DD..DDDDDDDDDDW.....',
    '.....DD.DD..DDDDDDDDWWDD....',
    '.....DD.DD.DDDDDDWWDDDMMD...',
    '..DD...DD..DDDDWWDDDDDDMD...',
    '..DD...DD..DWWWWDDWWWWWWD...',
    '......DD...DWDDWWDDDDDDDD...',
    '.....DD....DWDDWDDDDPPDDD...',
    '.....DD....DWWWWDDDDPPDDDD..',
    '..DD.......DDDDWDDWWWWWWWW..',
    '..DD....DDDDDDDWDDDDDDDDMD..',
    '.......DDDDDDDDWDDDDDDDDMD..',
    '.......DDDDDDDDWDDDDDDDMMD..',
    '......DDDDDDDDDWDDDDDDMMD...',
    '.......DDDDDDDD.DDDDDDDD....',
    '.................DDDDDD.....',
    '............................',
  ]),

  // Antigravity: floating upward A-chevron with crisp highlight & pixel sparks
  antigravity: compilePixelGrid([
    '........................',
    '..........DDDD..........',
    '.........DDWWDD.........',
    '........DDWPPDDD...DD...',
    '........DDPPDDDD...DD...',
    '.......DDPPDDMMDD.......',
    '.......DDDDDDMMDD....M..',
    '......DDDDDDMMDDDD......',
    '......DDDDD..MMDDD......',
    '.....DDDDD....MMDDD.....',
    '.....DDDD......MMDDD....',
    '....DDDDD......MMMDD....',
    '....DDDDD......MMMDD....',
    '...DDDDDD.WWWW.MMMMDD...',
    '...DDDDDDPPPPPPMMMMDD...',
    '..DDDDDDDDDDDDDDMMMMDD..',
    '..DDDDDDDD....DDMMMMDD..',
    '..DDDDDD........MMMMDD..',
    '..DDDDD..........MMMMD..',
    '..DDDD............MMMD..',
    '...DD..............DD...',
    '........................',
    '........................',
    '........................',
  ]),

  // GDG on Campus: opposing two-tone pixel brackets < >
  gdgoc: compilePixelGrid([
    '............................',
    '............................',
    '.........DDD....DDD.........',
    '........DDWDD..DDMDD........',
    '.......DDWDDD..DDPMDD.......',
    '......DDDDDD....DDPMDD......',
    '.....DDDDDD......DDPMDD.....',
    '....DDDDDD........DDPMDD....',
    '...DDDDDD..........DDPMDD...',
    '..DDDDDD............DDPMDD..',
    '.DDDDDD..............DDPMDD.',
    '.DDPMDD..............DDDDDD.',
    '..DDPMDD............DDDDDD..',
    '...DDPMDD..........DDDDDD...',
    '....DDPMDD........DDDDDD....',
    '.....DDPMDD......DDDDDD.....',
    '......DDPMDD....DDDDDD......',
    '.......DDPMDD..DDDWWDD......',
    '........DDMDD..DDWDD........',
    '.........DDD....DDD.........',
    '............................',
    '............................',
  ]),

  // Barbell: crisp horizontal bar, collars, and dual weight plates on each side
  barbell: compilePixelGrid([
    '..............................',
    '.......DDDD........DDDD.......',
    '.......DWWD........DWWD.......',
    '...DDD.DPPD........DPPD.DDD...',
    '...DWD.DMDD........DMDD.DWD...',
    '...DPD.DMDD........DMDD.DPD...',
    '...DMD.DMDD.D....D.DMDD.DMD...',
    '.DDDDDDDMDDDDDDDDDDDDMDDDDDDD.',
    '.DWPDDDDMDDWPPPPPPWDDMDDDDPWD.',
    '.DMMDDDDMDDMMMMMMMMDDMDDDDMMD.',
    '.DDDDDDDMDDDDDDDDDDDDMDDDDDDD.',
    '...DMD.DMDD.D....D.DMDD.DMD...',
    '...DMD.DMDD........DMDD.DMD...',
    '...DMD.DMDD........DMDD.DMD...',
    '...DDD.DMDD........DMDD.DDD...',
    '.......DMDD........DMDD.......',
    '.......DDDD........DDDD.......',
    '..............................',
  ]),

  // Iced coffee: tilted straw, domed lid, tapered cup, ice cubes & espresso layer
  coffee: compilePixelGrid([
    '........................',
    '.............DDD........',
    '.............DWD........',
    '............DWD.........',
    '............DWD.........',
    '.......DDDDDDDDDD.......',
    '......DDWWPPDWDMMD......',
    '.....DDWWPPPDWDMMMD.....',
    '....DDWPPPPPDWDMMMMD....',
    '...DDDDDDDDDDDDDDDDDD...',
    '...DWWWWPPPPPPPPPMMMD...',
    '...DDDDDDDDDDDDDDDDDD...',
    '....DDMMMMMMMMMMMMDD....',
    '....DDMMWWWMMMWWMMDD....',
    '....DDMMWPPDMMWPMMDD....',
    '.....DDMWPPDMMWPMDD.....',
    '.....DDMMMMMMMWPMDD.....',
    '.....DDMMMMMMMMMMDD.....',
    '.....DDMMDDDDDDMMDD.....',
    '......DDDDDDDDDDDD......',
    '......DDPDDDDDDMDD......',
    '......DDPDDDDDDMDD......',
    '......DDDDDDDDDDDD......',
    '.......DDDDDDDDDD.......',
    '.......DDDDDDDDDD.......',
    '........DDDDDDDD........',
    '........................',
    '........................',
  ]),

  // Headphones: curved over-ear band, cushioned earcups & floating EQ bars
  headphones: compilePixelGrid([
    '........................',
    '........DDDDDDDD........',
    '......DDDDWWPPDDDD......',
    '.....DDWWPDDDDPMMDD.....',
    '....DDWPDD....DDMMDD....',
    '...DDWPDD......DDMMDD...',
    '...DDPDD........DDMMD...',
    '..DDPDD..........DDMMD..',
    '..DDDD............DDDD..',
    '..DDDD............DDDD..',
    '..DDDD............DDDD..',
    '.DDDDD.....DD.....DDDDD.',
    '.DWPPD.....DW.....DPPWD.',
    '.DWPPD..D..DD..D..DPPWD.',
    '.DMPPD..W..DD..W..DPPMD.',
    '.DMPPD..M..DD..M..DPPMD.',
    '.DMPPD..M..DD..M..DPPMD.',
    '.DMPPD..M..DD..M..DPPMD.',
    '.DMMDD..M..DD..M..DDMMD.',
    '.DDDDD.....DD.....DDDDD.',
    '..DDD..............DDD..',
    '........................',
    '........................',
    '........................',
  ]),

  // Code terminal: pixel window frame, title bar dots & crisp </> glyphs
  terminal: compilePixelGrid([
    '..........................',
    '..DDDDDDDDDDDDDDDDDDDDDD..',
    '.DDDDDDDDDDDDDDDDDDDDDDDD.',
    '.DDWWDDPPDDMMDDDDDDDDDDDD.',
    '.DDWWDDPPDDMMDDDDDDDDDDDD.',
    '.DDDDDDDDDDDDDDDDDDDDDDDD.',
    '.DWWWWWWWWWWWWWWWWPPPPPPD.',
    '.DWWWWWWWWWWWWWWWWPPPPPPD.',
    '.DWWWWWWWWWWWDDWWWPPPPPPD.',
    '.DWWWWWDDWWWWDDWWDDPPPPPD.',
    '.DWWWWDDWWWWDDWWWWDDPPPPD.',
    '.DWWWDDWWWWWDDWWWWWDDPPPD.',
    '.DWWDDWWWWWWDDWWWWWWDDPPD.',
    '.DWWWDDWWWWDDWWWWWWDDPPPD.',
    '.DWWWWDDWWWDDWWWWWDDPPPPD.',
    '.DWWWWWDDWDDWWWWWDDPPPPPD.',
    '.DWWWWWWWWDDWWWWWWPPPPPPD.',
    '.DPPPPPPPPPPPPPPPPPPPPPPD.',
    '.DDDDDDDDDDDDDDDDDDDDDDDD.',
    '..DDDDDDDDDDDDDDDDDDDDDD..',
    '..........................',
    '..........................',
  ]),

  // Film clapperboard: angled striped clapper top, slate header & play triangle
  film: compilePixelGrid([
    '..........................',
    '....................DDDD..',
    '...............DDDDDWWDD..',
    '..........DDDDDWWDDDWWDD..',
    '.....DDDDDWWDDDWWDDDDDD...',
    '..DDDDWWDDWWDDDDDDWWDD....',
    '..DDWDDWDDDDDDWWDDWWDD....',
    '..DDDDDDDDWWDDWWDDDD......',
    '..DDDDDDDDWWDDDD..........',
    '..DDDDDDDDDDDDDDDDDDDDDD..',
    '..DDWWDDPPDDWWDDPPDDWWDD..',
    '..DDDDDDDDDDDDDDDDDDDDDD..',
    '..DWWWWWWWWWWWWWWPPPPPPD..',
    '..DWWWWWWWWDDWWWWPPPPPPD..',
    '..DWWWWWWWWDDDDWWPPPPPPD..',
    '..DWWWWWWWWDDDDDDPPPPPPD..',
    '..DWWWWWWWWDDDDWWPPPPPPD..',
    '..DWWWWWWWWDDWWWWPPPPPPD..',
    '..DWWWWWWWWWWWWWWPPPPPPD..',
    '..DPPPPPPPPPPPPPPPPPPPPD..',
    '..DDDDDDDDDDDDDDDDDDDDDD..',
    '...DDDDDDDDDDDDDDDDDDDD...',
    '..........................',
    '..........................',
  ]),
};

function renderArtwork(id: string) {
  const sprite = PIXEL_SPRITES[id];
  if (!sprite) return null;

  return (
    <svg
      viewBox={`0 0 ${sprite.width} ${sprite.height}`}
      shapeRendering="crispEdges"
      className="w-full h-auto overflow-visible"
      aria-hidden="true"
    >
      {sprite.runs.map((run, idx) => (
        <rect
          key={idx}
          x={run.x}
          y={run.y}
          width={run.w}
          height={1}
          fill={run.fill}
        />
      ))}
    </svg>
  );
}

/**
 * 3-State Hero Background Layer:
 * 1. Initial rest (p = 0): completely hidden so only pure sky & clouds show.
 * 2. On scroll (p > 0.05): stepped broken vertical fall-lines fade in & rush upward (freefall), props stay hidden.
 * 3. On portrait hover/focus/tap (active = true): 8 pure visual Mind-Bloom props (no text labels) bloom outward.
 */
export const MindBloomLayer = forwardRef<MindBloomHandle, MindBloomLayerProps>(
  function MindBloomLayer({ active, reducedMotion = false }, ref) {
    const linesWrapRef = useRef<HTMLDivElement | null>(null);
    const farLinesRef = useRef<HTMLDivElement | null>(null);
    const nearLinesRef = useRef<HTMLDivElement | null>(null);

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
            farLinesRef.current.style.transform = `translate3d(0, ${(-70 * p).toFixed(1)}px, 0)`;
          }
          if (nearLinesRef.current) {
            nearLinesRef.current.style.transform = `translate3d(0, ${(-140 * p).toFixed(1)}px, 0)`;
          }
        },
      }),
      [reducedMotion],
    );

    const renderTrackLayer = (depth: 0 | 1) => (
      <svg
        viewBox="0 0 1000 1400"
        preserveAspectRatio="none"
        className="h-full w-full block"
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
        aria-hidden="true"
        className={`mind-bloom-root pointer-events-none absolute inset-0 z-[5] overflow-hidden ${
          active ? 'is-active' : ''
        }`}
      >
        {/* Soft perimeter sky-dither halo wash (surfaces calmly on portrait hover) */}
        <div className="mind-bloom-wash absolute inset-0" />

        {/* Stepped Broken Vertical Freefall Rain Lines (fades in on scroll + continuously falls/glides smoothly) */}
        <div
          ref={linesWrapRef}
          className="absolute inset-0"
          style={{ opacity: 0 }}
        >
          <div
            ref={farLinesRef}
            className="absolute inset-x-0 -top-[5%] h-[135%] will-change-transform"
          >
            <div className="hero-rain-track hero-rain-far h-[200%] w-full">
              <div className="h-1/2 w-full">{renderTrackLayer(0)}</div>
              <div className="h-1/2 w-full">{renderTrackLayer(0)}</div>
            </div>
          </div>
          <div
            ref={nearLinesRef}
            className="absolute inset-x-0 -top-[5%] h-[135%] will-change-transform"
          >
            <div className="hero-rain-track hero-rain-near h-[200%] w-full">
              <div className="h-1/2 w-full">{renderTrackLayer(1)}</div>
              <div className="h-1/2 w-full">{renderTrackLayer(1)}</div>
            </div>
          </div>
        </div>

        {/* 8 Pure Visual Mind-Bloom Props (surface softly in place with subtle drift) */}
        {PIECES.map((piece) => (
          <div
            key={piece.id}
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
