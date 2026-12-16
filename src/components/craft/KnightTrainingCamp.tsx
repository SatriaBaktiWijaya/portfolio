import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { useLang } from '@/context/LangContext';
import { emitKnightStrike } from '@/data/pixelWorld';

export interface KnightTrainingCampProps {
  currentStreak: number;
  sessionXp: number;
  onDummyStrike: (xp: number) => void;
}

interface PixelRect {
  x: number;
  y: number;
  w: number;
  fill: string;
}

function compilePixelRows(
  rows: readonly string[],
  palette: Record<string, string>,
  offsetX = 0,
  offsetY = 0,
): PixelRect[] {
  const rects: PixelRect[] = [];
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const fill = palette[ch];
      if (!fill) {
        x += 1;
        continue;
      }
      let end = x + 1;
      while (end < row.length && row[end] === ch) {
        end += 1;
      }
      rects.push({
        x: x + offsetX,
        y: y + offsetY,
        w: end - x,
        fill,
      });
      x = end;
    }
  }
  return rects;
}

function PixelLayer({ rects }: { rects: PixelRect[] }) {
  return (
    <>
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </>
  );
}

const PALETTE: Record<string, string> = {
  K: 'var(--ink)',
  M: 'var(--ink-muted)',
  F: 'var(--ink-faint)',
  D: 'var(--sky-deep)',
  S: 'var(--sky-mid)',
  P: 'var(--sky-pale)',
  W: '#ffffff',
  L: 'var(--bg-subtle)',
};

// Command Tent (28x20)
const TENT_BASE_ROWS = [
  '.............K..............',
  '.............K..............',
  '.............K..............',
  '.............K..............',
  '............KKK.............',
  '..........KKDDPKK...........',
  '........KKDDPPDDPKK.........',
  '.......KDDPPDDPPDDPK........',
  '.....KKDDPPDDPPDDPPDKK......',
  '....KDDPPDDPPDDPPDDPPDK.....',
  '...KKKKKKKKKKKKKKKKKKKKK....',
  '....KPPDDPPDDPPDDPPDDPK.....',
  '....KPPDDPKKKKKKKPPDDPK.....',
  '....KPPDDPKWWWWWKPPDDPK.....',
  '...FKPPDDPKWPPPWKPPDDPKF....',
  '..F.KPPDDPKWPPPWKPPDDPK.F...',
  '.F..KPPDDPKWPPPWKPPDDPK..F..',
  '.F..KPPDDPKWPPPWKPPDDPK..F..',
  'F...KPPDDPKWPPPWKPPDDPK...F.',
  'KKKKKKKKKKKKKKKKKKKKKKKKKKKK',
];

const TENT_FLAG_F1 = [
  '..............DDDDD.........',
  '..............DDSSDD........',
  '..............DDDD..........',
];

const TENT_FLAG_F2 = [
  '..............DDDD..........',
  '..............DDSSDDD.......',
  '..............DDDDD.........',
];

// Weapon Rack (14x16)
const WEAPON_RACK_ROWS = [
  '..D...........',
  '..DS....S.....',
  '..D.....S.....',
  '..K.....S.....',
  '..K.....S.....',
  '.KKKKKKKKKKKK.',
  '..K..K..S..K..',
  '..K.KPK.S..K..',
  '..K.KDKKSK.K..',
  '..K.KPK.K..K..',
  '..K..K..K..K..',
  '..K.....K..K..',
  '.KKKKKKKKKKKK.',
  '..K........K..',
  '..K........K..',
  '.KKK......KKK.',
];

// 4-Frame Sparring Pixel Squire (18x18)
const SQUIRE_F1 = [
  '.....DD...........',
  '....DDDD..........',
  '.....KKKK.........',
  '....KPPPK.........',
  '....KPKPK...S.....',
  '.....KKKK...S.....',
  '....KDDDK...S.....',
  '...KDDDDDK.KSK....',
  '...KDDKDDKK.K.....',
  '...KDDKDDK........',
  '....KDDDK.........',
  '....KKKKK.........',
  '....K...K.........',
  '....K...K.........',
  '...KK...KK........',
  '..................',
];

const SQUIRE_F2 = [
  '....DD............',
  '...DDDD...........',
  '....KKKK..........',
  '...KPPPK..........',
  '...KPKPK..........',
  '....KKKK...S......',
  '...KDDDK..S.......',
  '..KDDDDDKS........',
  '..KDDKDDKK........',
  '..KDDKDDK.........',
  '...KDDDK..........',
  '...KKKKK..........',
  '...K...K..........',
  '...K...K..........',
  '..KK...KK.........',
  '..................',
];

const SQUIRE_F3 = [
  '......DD..........',
  '.....DDDD.........',
  '......KKKK........',
  '.....KPPPK........',
  '.....KPKPK........',
  '......KKKK.....PP.',
  '.....KDDDK......P.',
  '....KDDDDDKKSSSSW.',
  '....KDDKDDK....PP.',
  '....KDDKDDK.......',
  '.....KDDDK........',
  '.....KKKKK........',
  '....K....K........',
  '...K......K.......',
  '..KK......KK......',
  '..................',
];

const SQUIRE_F4 = [
  '.....DD...........',
  '....DDDD..........',
  '.....KKKK.........',
  '....KPPPK.........',
  '....KPKPK....S....',
  '.....KKKK...S.....',
  '....KDDDK..S......',
  '...KDDDDDKK.......',
  '...KDDKDDK........',
  '...KDDKDDK........',
  '....KDDDK.........',
  '....KKKKK.........',
  '....K...K.........',
  '....K...K.........',
  '...KK...KK........',
  '..................',
];

// Campfire Base (16x6)
const CAMPFIRE_BASE_ROWS = [
  '....KK....KK....',
  '...KFFK..KFFK...',
  '..KKFFKKKKFFKK..',
  '.KFFKKKKKKKKFFK.',
  'KKFFKFFKKFFKFFKK',
  '.KKKKKKKKKKKKKK.',
];

// Streak-tiered Flames (16x14)
const FLAME_T0_A = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '.......D........',
  '......DSD.......',
  '.....DSPSD......',
  '.....DWPWD......',
  '......DDD.......',
];

const FLAME_T0_B = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '........D.......',
  '......DSD.......',
  '.....DSPSD......',
  '.....DWPWD......',
  '......DDD.......',
];

const FLAME_T1_A = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '.......D........',
  '......DSD.......',
  '.....DSSSD......',
  '.....DSPSD......',
  '....DSPPSD......',
  '....DSWWSD......',
  '.....DWWWD......',
  '......DDD.......',
];

const FLAME_T1_B = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '........D.......',
  '.......DSD......',
  '.....DSSSD......',
  '.....DSPSD......',
  '....DSPPSD......',
  '....DSWWSD......',
  '.....DWWWD......',
  '......DDD.......',
];

const FLAME_T2_A = [
  '................',
  '................',
  '................',
  '.......D........',
  '......DSD.......',
  '.....DSSSD......',
  '....DDSSSDD.....',
  '....DSSPSSD.....',
  '...DSSPPSSD.....',
  '...DSPPWPSD.....',
  '...DSWWWWSD.....',
  '....DWWWWWD.....',
  '.....DWWWD......',
  '......DDD.......',
];

const FLAME_T2_B = [
  '................',
  '................',
  '................',
  '........D.......',
  '.......DSD......',
  '.....DSSSD......',
  '....DDSSSDD.....',
  '....DSSPSSD.....',
  '...DSSPPSSD.....',
  '...DSPPWPSD.....',
  '...DSWWWWSD.....',
  '....DWWWWWD.....',
  '.....DWWWD......',
  '......DDD.......',
];

const FLAME_T3_A = [
  '.......D........',
  '......DSD.......',
  '.....DSSSD......',
  '....DDSSSDD.....',
  '....DSSPSSD.....',
  '...DSSPPSSD.....',
  '..DDSSPPSSDD....',
  '..DSSPPPPSSD....',
  '..DSPPWWPPSD....',
  '..DSPPWWWPSD....',
  '...DSWWWWSD.....',
  '...DDWWWWDD.....',
  '....DDWWDD......',
  '......DD........',
];

const FLAME_T3_B = [
  '........D.......',
  '.......DSD......',
  '.....DSSSD......',
  '....DDSSSDD.....',
  '....DSSPSSD.....',
  '...DSSPPSSD.....',
  '..DDSSPPSSDD....',
  '..DSSPPPPSSD....',
  '..DSPPWWPPSD....',
  '..DSPPWWWPSD....',
  '...DSWWWWSD.....',
  '...DDWWWWDD.....',
  '....DDWWDD......',
  '......DD........',
];

// Pixel Training Dummy (16x20)
const DUMMY_ROWS = [
  '.......KK.......',
  '......KPPK......',
  '.....KPPPPK.....',
  '.....KPKKPK.....',
  '......KPPK......',
  '.......KK.......',
  '..KKKKKKKKKKKK..',
  '.KFFKPPPPPPKFFK.',
  '..KKKPPDDPPKKK..',
  '....KPPDDPPK....',
  '....KPPWWPPK....',
  '....KPPDDPPK....',
  '....KPPPPPPK....',
  '.....KKKKKK.....',
  '.......KK.......',
  '.......KK.......',
  '.......KK.......',
  '......KKKK......',
  '....KKKKKKKK....',
  '................',
];

interface DummyHitState {
  hitKey: number;
  active: boolean;
}

export function KnightTrainingCamp({
  currentStreak,
  sessionXp,
  onDummyStrike,
}: KnightTrainingCampProps) {
  const { pick } = useLang();
  const [dummyHits, setDummyHits] = useState<[DummyHitState, DummyHitState]>([
    { hitKey: 0, active: false },
    { hitKey: 0, active: false },
  ]);
  const timersRef = useRef<Array<number | null>>([null, null]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => {
        if (id !== null) window.clearTimeout(id);
      });
    };
  }, []);

  const streakTier = useMemo(() => {
    if (currentStreak >= 21) return 3;
    if (currentStreak >= 7) return 2;
    if (currentStreak >= 1) return 1;
    return 0;
  }, [currentStreak]);

  const sprites = useMemo(() => {
    const flamePair =
      streakTier === 3
        ? [FLAME_T3_A, FLAME_T3_B]
        : streakTier === 2
          ? [FLAME_T2_A, FLAME_T2_B]
          : streakTier === 1
            ? [FLAME_T1_A, FLAME_T1_B]
            : [FLAME_T0_A, FLAME_T0_B];

    return {
      tentBase: compilePixelRows(TENT_BASE_ROWS, PALETTE),
      tentFlag1: compilePixelRows(TENT_FLAG_F1, PALETTE),
      tentFlag2: compilePixelRows(TENT_FLAG_F2, PALETTE),
      weaponRack: compilePixelRows(WEAPON_RACK_ROWS, PALETTE),
      squire1: compilePixelRows(SQUIRE_F1, PALETTE),
      squire2: compilePixelRows(SQUIRE_F2, PALETTE),
      squire3: compilePixelRows(SQUIRE_F3, PALETTE),
      squire4: compilePixelRows(SQUIRE_F4, PALETTE),
      campfireBase: compilePixelRows(CAMPFIRE_BASE_ROWS, PALETTE, 0, 14),
      flameA: compilePixelRows(flamePair[0], PALETTE),
      flameB: compilePixelRows(flamePair[1], PALETTE),
      dummy: compilePixelRows(DUMMY_ROWS, PALETTE),
    };
  }, [streakTier]);

  const handleDummyClick = (index: 0 | 1, e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = e.clientX || rect.left + rect.width / 2;
    const clientY = e.clientY || rect.top + rect.height / 2;

    if (timersRef.current[index] !== null) {
      window.clearTimeout(timersRef.current[index]!);
    }

    setDummyHits((prev) => {
      const next: [DummyHitState, DummyHitState] = [...prev] as [DummyHitState, DummyHitState];
      next[index] = { hitKey: prev[index].hitKey + 1, active: true };
      return next;
    });

    timersRef.current[index] = window.setTimeout(() => {
      setDummyHits((prev) => {
        const next: [DummyHitState, DummyHitState] = [...prev] as [DummyHitState, DummyHitState];
        next[index] = { ...prev[index], active: false };
        return next;
      });
      timersRef.current[index] = null;
    }, 520);

    onDummyStrike(1);
    emitKnightStrike({
      clientX,
      clientY,
      xp: 1,
      source: 'dummy',
    });
  };

  const sparkCount = streakTier + 1;

  return (
    <div
      className="ktc-root relative mx-4 sm:mx-8 -mb-[1px] select-none"
      aria-label={pick({
        en: 'Knight training camp rooftop courtyard',
        id: 'Halaman atap kamp latihan ksatria',
      })}
    >
      <style>{`
        @keyframes ktc-step-2a { 0%, 49.9% { opacity: 1; } 50%, 100% { opacity: 0; } }
        @keyframes ktc-step-2b { 0%, 49.9% { opacity: 0; } 50%, 100% { opacity: 1; } }
        @keyframes ktc-step-4a { 0%, 24.9% { opacity: 1; } 25%, 100% { opacity: 0; } }
        @keyframes ktc-step-4b { 0%, 24.9% { opacity: 0; } 25%, 49.9% { opacity: 1; } 50%, 100% { opacity: 0; } }
        @keyframes ktc-step-4c { 0%, 49.9% { opacity: 0; } 50%, 74.9% { opacity: 1; } 75%, 100% { opacity: 0; } }
        @keyframes ktc-step-4d { 0%, 74.9% { opacity: 0; } 75%, 100% { opacity: 1; } }
        @keyframes ktc-spark-rise {
          0% { transform: translate3d(0, 0, 0); opacity: 0; }
          18% { opacity: 0.95; }
          100% { transform: translate3d(var(--sx, 2px), -14px, 0); opacity: 0; }
        }
        @keyframes ktc-dummy-wobble {
          0% { transform: rotate(0deg); }
          20% { transform: rotate(11deg); }
          45% { transform: rotate(-8deg); }
          70% { transform: rotate(4deg); }
          100% { transform: rotate(0deg); }
        }
        @keyframes ktc-hit-spark {
          0% { transform: translate3d(0, 0, 0) scale(1); opacity: 1; }
          100% { transform: translate3d(var(--dx, 10px), var(--dy, -12px), 0) scale(0.6); opacity: 0; }
        }
        @keyframes ktc-xp-pop {
          0% { transform: translate3d(-50%, 2px, 0); opacity: 0; }
          18% { transform: translate3d(-50%, -6px, 0); opacity: 1; }
          100% { transform: translate3d(-50%, -22px, 0); opacity: 0; }
        }
        .ktc-flag-1 { animation: ktc-step-2a 900ms steps(1) infinite; }
        .ktc-flag-2 { animation: ktc-step-2b 900ms steps(1) infinite; }
        .ktc-flame-1 { animation: ktc-step-2a 420ms steps(1) infinite; }
        .ktc-flame-2 { animation: ktc-step-2b 420ms steps(1) infinite; }
        .ktc-sq-1 { animation: ktc-step-4a 1280ms steps(1) infinite; }
        .ktc-sq-2 { animation: ktc-step-4b 1280ms steps(1) infinite; }
        .ktc-sq-3 { animation: ktc-step-4c 1280ms steps(1) infinite; }
        .ktc-sq-4 { animation: ktc-step-4d 1280ms steps(1) infinite; }
        .ktc-spark { animation: ktc-spark-rise 1.5s linear infinite; }
        .ktc-dummy-wobble {
          transform-origin: 50% 92%;
          animation: ktc-dummy-wobble 340ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .ktc-hit-spark { animation: ktc-hit-spark 380ms cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .ktc-xp-pop { animation: ktc-xp-pop 520ms cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        @media (prefers-reduced-motion: reduce) {
          .ktc-flag-1, .ktc-flame-1, .ktc-sq-1 { animation: none; opacity: 1; }
          .ktc-flag-2, .ktc-flame-2, .ktc-sq-2, .ktc-sq-3, .ktc-sq-4 { animation: none; opacity: 0; }
          .ktc-spark, .ktc-dummy-wobble, .ktc-hit-spark, .ktc-xp-pop { animation: none; }
        }
      `}</style>

      {/* Subtle panoramic distant battlement silhouette behind courtyard */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-14 overflow-hidden opacity-35"
      >
        <svg
          viewBox="0 0 240 28"
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
          className="h-full w-full"
        >
          <rect x="0" y="24" width="240" height="4" fill="var(--sky-pale)" />
          <rect x="4" y="20" width="8" height="4" fill="var(--sky-pale)" />
          <rect x="20" y="20" width="8" height="4" fill="var(--sky-pale)" />
          <rect x="36" y="20" width="8" height="4" fill="var(--sky-pale)" />
          <rect x="188" y="20" width="8" height="4" fill="var(--sky-pale)" />
          <rect x="204" y="20" width="8" height="4" fill="var(--sky-pale)" />
          <rect x="220" y="20" width="8" height="4" fill="var(--sky-pale)" />
        </svg>
      </div>

      {/* Main Courtyard Stage */}
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-3 px-2 sm:px-5 pt-2">
        {/* (a) Command Tent + Live HUD Banner */}
        <div className="flex items-end gap-3">
          <svg
            viewBox="0 0 28 20"
            width={70}
            height={50}
            shapeRendering="crispEdges"
            aria-hidden="true"
            className="shrink-0"
          >
            <PixelLayer rects={sprites.tentBase} />
            <g className="ktc-flag-1">
              <PixelLayer rects={sprites.tentFlag1} />
            </g>
            <g className="ktc-flag-2">
              <PixelLayer rects={sprites.tentFlag2} />
            </g>
          </svg>

          <div className="mb-1.5 flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--line-faded)] bg-white/95 px-2.5 py-1.5 shadow-[0_2px_10px_rgba(11,13,16,0.04)]">
            <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] font-medium uppercase tracking-wider text-[var(--ink)]">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 bg-[var(--sky-deep)]"
              />
              {pick({ en: 'TRAINING CAMP', id: 'KAMP LATIHAN' })}
            </span>

            <span aria-hidden="true" className="text-[var(--line-strong)]">
              /
            </span>

            <span className="font-mono-tech text-[11px] text-[var(--ink-muted)] tabular-nums">
              {currentStreak} {pick({ en: 'd streak', id: 'h streak' })}
            </span>

            <span
              className="ml-0.5 rounded bg-[var(--sky-pale)]/65 px-1.5 py-0.5 font-mono-tech text-[11px] font-medium text-[var(--ink)] tabular-nums"
              aria-live="polite"
            >
              +{sessionXp} XP
            </span>
          </div>
        </div>

        {/* (b) Weapon Rack + Animated 4-Frame Sparring Pixel Squire */}
        <div
          aria-hidden="true"
          className="hidden md:flex items-end gap-2.5"
        >
          <svg
            viewBox="0 0 14 16"
            width={35}
            height={40}
            shapeRendering="crispEdges"
            className="shrink-0"
          >
            <PixelLayer rects={sprites.weaponRack} />
          </svg>

          <svg
            viewBox="0 0 18 16"
            width={45}
            height={40}
            shapeRendering="crispEdges"
            className="shrink-0"
          >
            <g className="ktc-sq-1">
              <PixelLayer rects={sprites.squire1} />
            </g>
            <g className="ktc-sq-2">
              <PixelLayer rects={sprites.squire2} />
            </g>
            <g className="ktc-sq-3">
              <PixelLayer rects={sprites.squire3} />
            </g>
            <g className="ktc-sq-4">
              <PixelLayer rects={sprites.squire4} />
            </g>
          </svg>
        </div>

        {/* (c) Streak-Reactive Pixel Campfire + (d) 2 Clickable Training Dummies */}
        <div className="flex items-end gap-4 sm:gap-5">
          {/* Streak-Reactive Campfire */}
          <div
            className="relative flex flex-col items-center"
            title={pick({
              en: `Campfire intensity: ${currentStreak}-day streak`,
              id: `Api unggun: streak ${currentStreak} hari`,
            })}
          >
            {/* Rising pixel sparks scaled by streak tier */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-2 h-6">
              {Array.from({ length: sparkCount }).map((_, idx) => (
                <span
                  key={idx}
                  className="ktc-spark absolute bottom-1 h-[3px] w-[3px]"
                  style={{
                    left: `${36 + idx * 10}%`,
                    backgroundColor: idx % 2 === 0 ? 'var(--sky-deep)' : 'var(--sky-mid)',
                    animationDelay: `${idx * 340}ms`,
                    ['--sx' as string]: idx % 2 === 0 ? '4px' : '-4px',
                  }}
                />
              ))}
            </div>

            <svg
              viewBox="0 0 16 20"
              width={40}
              height={50}
              shapeRendering="crispEdges"
              aria-hidden="true"
              className="shrink-0"
            >
              <g className="ktc-flame-1">
                <PixelLayer rects={sprites.flameA} />
              </g>
              <g className="ktc-flame-2">
                <PixelLayer rects={sprites.flameB} />
              </g>
              <PixelLayer rects={sprites.campfireBase} />
            </svg>
          </div>

          {/* 2 Clickable Pixel Training Dummies */}
          <div className="flex items-end gap-2 sm:gap-3">
            {([0, 1] as const).map((idx) => {
              const hit = dummyHits[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  data-perch="camp"
                  onClick={(e) => handleDummyClick(idx, e)}
                  aria-label={pick({
                    en: `Strike pixel training dummy ${idx + 1} (+1 XP)`,
                    id: `Latih boneka kayu pixel ${idx + 1} (+1 XP)`,
                  })}
                  className="group relative flex items-end justify-center rounded-md px-1 pt-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sky-deep)]"
                >
                  {/* Floating +1 XP & pixel sparks on strike */}
                  {hit.active && (
                    <span
                      key={hit.hitKey}
                      aria-hidden="true"
                      className="ktc-xp-pop pointer-events-none absolute -top-2 left-1/2 z-20 whitespace-nowrap rounded bg-[var(--ink)] px-1.5 py-0.5 font-mono-tech text-[10px] font-medium text-[var(--sky-pale)] shadow-sm"
                    >
                      +1 XP
                    </span>
                  )}

                  {hit.active && (
                    <span
                      key={`sparks-${hit.hitKey}`}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-4 z-20"
                    >
                      <span
                        className="ktc-hit-spark absolute h-[4px] w-[4px] bg-[var(--sky-deep)]"
                        style={{ ['--dx' as string]: '-12px', ['--dy' as string]: '-10px' }}
                      />
                      <span
                        className="ktc-hit-spark absolute h-[4px] w-[4px] bg-[var(--sky-mid)]"
                        style={{ ['--dx' as string]: '12px', ['--dy' as string]: '-12px' }}
                      />
                      <span
                        className="ktc-hit-spark absolute h-[3px] w-[3px] bg-[var(--ink)]"
                        style={{ ['--dx' as string]: '10px', ['--dy' as string]: '4px' }}
                      />
                      <span
                        className="ktc-hit-spark absolute h-[3px] w-[3px] bg-[var(--sky-pale)]"
                        style={{ ['--dx' as string]: '-10px', ['--dy' as string]: '3px' }}
                      />
                    </span>
                  )}

                  <svg
                    key={hit.active ? `wobble-${hit.hitKey}` : 'rest'}
                    viewBox="0 0 16 20"
                    width={40}
                    height={50}
                    shapeRendering="crispEdges"
                    aria-hidden="true"
                    className={`transition-transform duration-150 group-hover:-translate-y-0.5 ${
                      hit.active ? 'ktc-dummy-wobble' : ''
                    }`}
                  >
                    <PixelLayer rects={sprites.dummy} />
                  </svg>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Stepped pixel stone courtyard ledge bridging directly onto GitHubActivityCard roof */}
      <div
        aria-hidden="true"
        className="relative z-10 h-[6px] w-full overflow-hidden rounded-t-[2px] border-x border-t border-[var(--line-faded)] bg-[var(--bg-subtle)]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, var(--line-faded) 0px, var(--line-faded) 1px, transparent 1px, transparent 16px)',
        }}
      />
    </div>
  );
}
