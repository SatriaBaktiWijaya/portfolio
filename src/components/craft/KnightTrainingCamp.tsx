import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { useLang } from '@/context/LangContext';
import {
  emitKnightStrike,
  KNIGHT_PATROL_EVENT,
  KNIGHT_STRIKE_EVENT,
  type KnightPatrolDetail,
} from '@/data/pixelWorld';

export interface KnightTrainingCampProps {
  currentStreak: number;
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
      rects.push({ x: x + offsetX, y: y + offsetY, w: end - x, fill });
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
  F: 'var(--ink-faint)',
  D: 'var(--sky-deep)',
  S: 'var(--sky-mid)',
  P: 'var(--sky-pale)',
  W: '#ffffff',
};

// Minimal Command Tent (28x20) with static pennant
const TENT_ROWS = [
  '.............KDDDDD.........',
  '.............KDDSSDD........',
  '.............KDDDD..........',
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

const CAMPFIRE_BASE_ROWS = [
  '....KK....KK....',
  '...KFFK..KFFK...',
  '..KKFFKKKKFFKK..',
  '.KFFKKKKKKKKFFK.',
  'KKFFKFFKKFFKFFKK',
  '.KKKKKKKKKKKKKK.',
];

const FLAME_LOW_A = [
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

const FLAME_LOW_B = [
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

const FLAME_ACTIVE_A = [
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
  '....DSWWSD......',
  '.....DWWWD......',
  '......DDD.......',
];

const FLAME_ACTIVE_B = [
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
  '....DSWWSD......',
  '.....DWWWD......',
  '......DDD.......',
];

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

// Grounded Mounted Knight on Horseback (22x16, facing right)
const KNIGHT_TROT_A = [
  '......DDS.............',
  '.....DDDDKK...........',
  '......KKKPPK..........',
  '.....KKKPKWK..........',
  '....KDDKKKKK..........',
  '..KKDDDKKPKK....W.....',
  '.KDDDDDKKKKKKKWWP.....',
  '.KDDDDKKFFKKKPPK......',
  '..KKKKKFFFFKKKKK......',
  '....KKFFFFFFFKKFK.....',
  '....KFFFFFFFFFKKFK....',
  '....KFFKKKKKFFK.KK....',
  '....KFK.....KFK.......',
  '...KFK.......KFK......',
  '...KK.........KK......',
  '......................',
];

const KNIGHT_TROT_B = [
  '.....DDS..............',
  '....DDDDKK............',
  '.....KKKPPK...........',
  '....KKKPKWK...........',
  '...KDDKKKKK...........',
  '.KKDDDKKPKK.....W.....',
  'KDDDDDKKKKKKKWWP......',
  '.KDDDDKKFFKKKPPK......',
  '..KKKKKFFFFKKKKK......',
  '....KKFFFFFFFKKFK.....',
  '....KFFFFFFFFFKKFK....',
  '....KFFKKKKKFFK.KK....',
  '.....KFK...KFK........',
  '.....KFK...KFK........',
  '.....KK.....KK........',
  '......................',
];

const KNIGHT_STRIKE = [
  '.....DDS..............',
  '....DDDDKK............',
  '.....KKKPPK...........',
  '....KKKPKWK...........',
  '...KDDKKKKK...........',
  '.KKDDDKKPKKKKKWWWWW...',
  'KDDDDDKKKKKKKKPPPPWW..',
  '.KDDDDKKFFKKKKKK......',
  '..KKKKKFFFFKKKKK......',
  '....KKFFFFFFFKKFK.....',
  '....KFFFFFFFFFKKFK....',
  '....KFFKKKKKFFK.KK....',
  '...KFK.......KFK......',
  '..KFK.........KFK.....',
  '..KK...........KK.....',
  '......................',
];

export function KnightTrainingCamp({ currentStreak }: KnightTrainingCampProps) {
  const { pick } = useLang();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const knightRef = useRef<HTMLDivElement | null>(null);

  const [tilted, setTilted] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const sprites = useMemo(() => {
    const isActiveStreak = currentStreak > 0;
    return {
      tent: compilePixelRows(TENT_ROWS, PALETTE),
      campfireBase: compilePixelRows(CAMPFIRE_BASE_ROWS, PALETTE, 0, 14),
      flameA: compilePixelRows(isActiveStreak ? FLAME_ACTIVE_A : FLAME_LOW_A, PALETTE),
      flameB: compilePixelRows(isActiveStreak ? FLAME_ACTIVE_B : FLAME_LOW_B, PALETTE),
      dummy: compilePixelRows(DUMMY_ROWS, PALETTE),
      knightA: compilePixelRows(KNIGHT_TROT_A, PALETTE),
      knightB: compilePixelRows(KNIGHT_TROT_B, PALETTE),
      knightStrike: compilePixelRows(KNIGHT_STRIKE, PALETTE),
    };
  }, [currentStreak]);

  // Grounded rooftop patrol directly on the stone ledge between Tent & Campfire/Dummy
  useEffect(() => {
    const root = rootRef.current;
    const track = trackRef.current;
    const knightEl = knightRef.current;
    if (!root || !track || !knightEl) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mq.matches;
    let inView = false;
    let rafId = 0;

    let minX = 76;
    let maxX = 240;
    let x = 110;
    let facing: 1 | -1 = 1;
    let mode: 'patrol' | 'inspect' | 'strike' = 'patrol';
    let targetX: number | null = null;
    let pauseUntil = 0;
    let strikeUntil = 0;
    let stepAccum = 0;
    let stepFrame: 'a' | 'b' | 'strike' = 'a';
    let lastTs = 0;

    const measureTrack = () => {
      const w = track.clientWidth || 320;
      const knightW = 48;
      // Keep knight cleanly between the left tent and right campfire/dummy
      const leftPad = w < 420 ? 16 : 78;
      const rightPad = w < 420 ? 96 : 138;
      minX = leftPad;
      maxX = Math.max(minX + 16, w - rightPad - knightW);
      x = Math.min(Math.max(x, minX), maxX);
      knightEl.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scaleX(${facing})`;
    };

    const setFrame = (next: 'a' | 'b' | 'strike') => {
      if (stepFrame !== next) {
        stepFrame = next;
        knightEl.dataset.frame = next;
      }
    };

    measureTrack();
    knightEl.dataset.frame = 'a';

    const tick = (now: number) => {
      rafId = 0;
      if (!inView || reduced) return;

      const dt = lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 0.016;
      lastTs = now;

      if (now < strikeUntil) {
        setFrame('strike');
        knightEl.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scaleX(${facing})`;
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (now < pauseUntil) {
        setFrame('a');
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (mode === 'inspect' || mode === 'strike') {
        const dest = targetX ?? maxX;
        const diff = dest - x;
        if (Math.abs(diff) <= 4) {
          x = dest;
          if (mode === 'strike') {
            facing = 1;
            strikeUntil = now + 260;
            pauseUntil = now + 900;
            setFrame('strike');
          } else {
            pauseUntil = now + 2400;
            setFrame('a');
          }
          mode = 'patrol';
          targetX = null;
        } else {
          // Strict monotonic direction (12px deadband prevents any left-right jitter)
          if (Math.abs(diff) > 12) {
            facing = diff > 0 ? 1 : -1;
          }
          const speed = mode === 'strike' ? 115 : 82;
          const step = Math.min(Math.abs(diff), speed * dt);
          x += Math.sign(diff) * step;
          stepAccum += dt * 1000;
          if (stepAccum >= 130) {
            stepAccum = 0;
            setFrame(stepFrame === 'a' ? 'b' : 'a');
          }
        }
      } else {
        // Calm steady rooftop patrol from minX to maxX and back
        const speed = 42;
        x += facing * speed * dt;
        if (x >= maxX) {
          x = maxX;
          facing = -1;
          pauseUntil = now + 650;
          setFrame('a');
        } else if (x <= minX) {
          x = minX;
          facing = 1;
          pauseUntil = now + 650;
          setFrame('a');
        } else {
          stepAccum += dt * 1000;
          if (stepAccum >= 180) {
            stepAccum = 0;
            setFrame(stepFrame === 'a' ? 'b' : 'a');
          }
        }
      }

      knightEl.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scaleX(${facing})`;
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!rafId && inView && !reduced) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    const onPatrol = (ev: Event) => {
      if (reduced) return;
      const detail = (ev as CustomEvent<KnightPatrolDetail>).detail;
      if (!detail) return;
      const rect = track.getBoundingClientRect();
      const localX = detail.clientX - rect.left - 24;
      targetX = Math.min(Math.max(localX, minX), maxX);
      mode = 'inspect';
      pauseUntil = 0;
      strikeUntil = 0;
      startLoop();
    };

    const onStrike = () => {
      if (reduced) return;
      targetX = maxX;
      mode = 'strike';
      pauseUntil = 0;
      strikeUntil = 0;
      startLoop();
    };

    const onReducedChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
      if (reduced) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        setFrame('a');
      } else {
        startLoop();
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
        if (inView) {
          startLoop();
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: '120px 0px' },
    );
    io.observe(root);

    const ro = new ResizeObserver(measureTrack);
    ro.observe(track);

    window.addEventListener(KNIGHT_PATROL_EVENT, onPatrol);
    window.addEventListener(KNIGHT_STRIKE_EVENT, onStrike);
    mq.addEventListener('change', onReducedChange);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener(KNIGHT_PATROL_EVENT, onPatrol);
      window.removeEventListener(KNIGHT_STRIKE_EVENT, onStrike);
      mq.removeEventListener('change', onReducedChange);
    };
  }, []);

  const handleDummyClick = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = e.clientX || rect.left + rect.width / 2;
    const clientY = e.clientY || rect.top + rect.height / 2;

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setTilted(true);
    timerRef.current = window.setTimeout(() => {
      setTilted(false);
      timerRef.current = null;
    }, 180);

    emitKnightStrike({
      clientX,
      clientY,
      xp: 1,
      source: 'dummy',
    });
  };

  return (
    <div
      ref={rootRef}
      className="relative mx-4 sm:mx-8 -mb-[1px] select-none"
      aria-label={pick({
        en: 'Knight training camp rooftop silhouette',
        id: 'Siluet kamp latihan ksatria',
      })}
    >
      <style>{`
        @keyframes ktc-calm-a { 0%, 49.9% { opacity: 1; } 50%, 100% { opacity: 0; } }
        @keyframes ktc-calm-b { 0%, 49.9% { opacity: 0; } 50%, 100% { opacity: 1; } }
        .ktc-flame-a { animation: ktc-calm-a 900ms steps(1) infinite; }
        .ktc-flame-b { animation: ktc-calm-b 900ms steps(1) infinite; }
        .ktc-knight [data-pose] { display: none; }
        .ktc-knight[data-frame="a"] [data-pose="a"],
        .ktc-knight[data-frame="b"] [data-pose="b"],
        .ktc-knight[data-frame="strike"] [data-pose="strike"] { display: inline; }
        @media (prefers-reduced-motion: reduce) {
          .ktc-flame-a { animation: none; opacity: 1; }
          .ktc-flame-b { animation: none; opacity: 0; }
        }
      `}</style>

      {/* Rooftop scaffolding track */}
      <div
        ref={trackRef}
        className="relative z-10 flex items-end justify-between px-3 sm:px-6 pt-2"
      >
        {/* Left: Quiet Command Tent (hidden on ultra-narrow <420px so horse has clean room) */}
        <svg
          viewBox="0 0 28 20"
          width={56}
          height={40}
          shapeRendering="crispEdges"
          aria-hidden="true"
          className="hidden min-[420px]:block shrink-0 opacity-85"
        >
          <PixelLayer rects={sprites.tent} />
        </svg>

        {/* Grounded Mounted Knight patrolling along the rooftop scaffolding above commits */}
        <div
          ref={knightRef}
          aria-hidden="true"
          data-frame="a"
          className="ktc-knight pointer-events-none absolute bottom-0 left-0 z-20"
          style={{ transformOrigin: 'center bottom' }}
        >
          <svg
            viewBox="0 0 22 16"
            width={48}
            height={35}
            shapeRendering="crispEdges"
            className="block"
          >
            <g data-pose="a">
              <PixelLayer rects={sprites.knightA} />
            </g>
            <g data-pose="b">
              <PixelLayer rects={sprites.knightB} />
            </g>
            <g data-pose="strike">
              <PixelLayer rects={sprites.knightStrike} />
            </g>
          </svg>
        </div>

        {/* Right: Quiet Campfire + 1 Clickable Training Dummy */}
        <div className="ml-auto flex items-end gap-4 opacity-90">
          <svg
            viewBox="0 0 16 20"
            width={32}
            height={40}
            shapeRendering="crispEdges"
            aria-hidden="true"
            className="shrink-0"
          >
            <g className="ktc-flame-a">
              <PixelLayer rects={sprites.flameA} />
            </g>
            <g className="ktc-flame-b">
              <PixelLayer rects={sprites.flameB} />
            </g>
            <PixelLayer rects={sprites.campfireBase} />
          </svg>

          <button
            type="button"
            data-perch="camp"
            onClick={handleDummyClick}
            aria-label={pick({
              en: 'Tap knight training dummy',
              id: 'Ketuk boneka latihan ksatria',
            })}
            className="rounded px-0.5 pt-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sky-deep)]"
          >
            <svg
              viewBox="0 0 16 20"
              width={32}
              height={40}
              shapeRendering="crispEdges"
              aria-hidden="true"
              className="origin-bottom transition-transform duration-150 ease-out"
              style={{
                transform: tilted ? 'translate3d(2px, 0, 0) rotate(7deg)' : 'translate3d(0, 0, 0)',
              }}
            >
              <PixelLayer rects={sprites.dummy} />
            </svg>
          </button>
        </div>
      </div>

      {/* Stepped pixel stone scaffolding ledge bridging onto GitHubActivityCard */}
      <div
        aria-hidden="true"
        className="relative z-10 h-[5px] w-full overflow-hidden rounded-t-[2px] border-x border-t border-[var(--line-faded)] bg-[var(--bg-subtle)]"
      />
    </div>
  );
}
