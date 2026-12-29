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

// Pure Hero Sky-Blue Aerial Perspective Palette (zero black outlines, zero muddy greys)
const PALETTE: Record<string, string> = {
  D: 'var(--sky-deep)',
  M: 'var(--sky-mid)',
  P: 'var(--sky-pale)',
  W: '#ffffff',
};

// Minimal Sky-Blue Command Tent Silhouette (28x20, 3px native dither unit)
const TENT_ROWS = [
  '.............DDDDDD.........',
  '.............DDMMDD.........',
  '.............DDDD...........',
  '.............D..............',
  '............PMD.............',
  '..........PMMMMDD...........',
  '........PMMMPMMDDMD.........',
  '.......PMMPMMMPMMDD.........',
  '.....PMMMPMMMPMMMDDDD.......',
  '....PMMPMMMPMMMPMMMDDD......',
  '...PMMMMMMMMMMMMMMMDDDD.....',
  '....PMMPMMMPMMMPMMMDDD......',
  '....PMMPMMDDDDDDMMMDDD......',
  '....PMMPMMDWWWWDDMMDDD......',
  '...PPMMPMMDWPPWDDMMDDDM.....',
  '..P.PMMPMMDWPPWDDMMDDD.M....',
  '.P..PMMPMMDWPPWDDMMDDD..M...',
  '.P..PMMPMMDWPPWDDMMDDD..M...',
  'P...PMMPMMDWPPWDDMMDDD...M..',
  'MMMMMMMMMMMMMMMMMMMMMMMMDDDD',
];

const CAMPFIRE_BASE_ROWS = [
  '....MM....DD....',
  '...PMMM..MDDD...',
  '..PMMMMDDMDDDD..',
  '.PMMMMMMMMMDDDD.',
  'MMMMMMMMDDDDDDDD',
  '.DDDDDDDDDDDDDD.',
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
  '.......M........',
  '......PMD.......',
  '.....PMPMD......',
  '.....MWWMD......',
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
  '........M.......',
  '......PMD.......',
  '.....PMPMD......',
  '.....MWWMD......',
  '......DDD.......',
];

const FLAME_ACTIVE_A = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '.......M........',
  '......PMD.......',
  '.....PMMMD......',
  '.....PMPMD......',
  '....PMPPMD......',
  '....PMWWMD......',
  '....PMWWMD......',
  '.....DWWWD......',
  '......DDD.......',
];

const FLAME_ACTIVE_B = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '........M.......',
  '.......PMD......',
  '.....PMMMD......',
  '.....PMPMD......',
  '....PMPPMD......',
  '....PMWWMD......',
  '....PMWWMD......',
  '.....DWWWD......',
  '......DDD.......',
];

const DUMMY_ROWS = [
  '.......PM.......',
  '......PMPD......',
  '.....PMMMMD.....',
  '.....PMDDMD.....',
  '......PMMD......',
  '.......MD.......',
  '..PMMMMMMMMMDD..',
  '.PMPPMMMMMMDMDD.',
  '..MMMMPDDPMDDD..',
  '....PMPDDPMD....',
  '....PMPWWPMD....',
  '....PMPDDPMD....',
  '....PMMMMMMD....',
  '.....DDDDDD.....',
  '.......MD.......',
  '.......MD.......',
  '.......MD.......',
  '......MMDD......',
  '....MMMMDDDD....',
  '................',
];

// Grounded Sky-Blue Silhouette Mounted Knight on Horseback (22x16, facing right)
const KNIGHT_TROT_A = [
  '......PPM.............',
  '.....PMMDDD...........',
  '......PDDPPD..........',
  '.....PMDPDWD..........',
  '....PMDDDDDD..........',
  '..PPMDDDMMPD....W.....',
  '.PMDDDDDDDDDDDWWP.....',
  '.PMDDDMMPPMDDPPD......',
  '..DDDDMMMMMDDDDD......',
  '....PMMMMMMMMDDMD.....',
  '....PMMMMMMMMMDDMD....',
  '....PMMDDDDDMMD.DD....',
  '....PMD.....PMD.......',
  '...PMD.......PMD......',
  '...DD.........DD......',
  '......................',
];

const KNIGHT_TROT_B = [
  '.....PPM..............',
  '....PMMDDD............',
  '.....PDDPPD...........',
  '....PMDPDWD...........',
  '...PMDDDDDD...........',
  '.PPMDDDMMPD.....W.....',
  'PMDDDDDDDDDDDWWP......',
  '.PMDDDMMPPMDDPPD......',
  '..DDDDMMMMMDDDDD......',
  '....PMMMMMMMMDDMD.....',
  '....PMMMMMMMMMDDMD....',
  '....PMMDDDDDMMD.DD....',
  '.....PMD...PMD........',
  '.....PMD...PMD........',
  '.....DD.....DD........',
  '......................',
];

const KNIGHT_STRIKE = [
  '.....PPM..............',
  '....PMMDDD............',
  '.....PDDPPD...........',
  '....PMDPDWD...........',
  '...PMDDDDDD...........',
  '.PPMDDDMMPDDDDWWWWW...',
  'PMDDDDDDDDDDDDPPPPWW..',
  '.PMDDDMMPPMDDDDD......',
  '..DDDDMMMMMDDDDD......',
  '....PMMMMMMMMDDMD.....',
  '....PMMMMMMMMMDDMD....',
  '....PMMDDDDDMMD.DD....',
  '...PMD.......PMD......',
  '..PMD.........PMD.....',
  '..DD...........DD.....',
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

  // Grounded rooftop patrol directly on the floating island's upper plateau
  useEffect(() => {
    const root = rootRef.current;
    const track = trackRef.current;
    const knightEl = knightRef.current;
    if (!root || !track || !knightEl) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mq.matches;
    let inView = false;
    let rafId = 0;

    let minX = 96;
    let maxX = 240;
    let x = 132;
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
      const isCompactTrack = window.innerWidth < 640 || w < 440;
      const knightW = knightEl.offsetWidth || (isCompactTrack ? 44 : 66);
      const leftPad = isCompactTrack ? 68 : 106;
      const rightPad = isCompactTrack ? 90 : 156;
      minX = leftPad;
      maxX = Math.max(minX + 12, w - rightPad - knightW);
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
      const knightHalfW = (knightEl.offsetWidth || 44) / 2;
      const localX = detail.clientX - rect.left - knightHalfW;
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
    ro.observe(knightEl);

    window.addEventListener(KNIGHT_PATROL_EVENT, onPatrol);
    window.addEventListener(KNIGHT_STRIKE_EVENT, onStrike);
    window.addEventListener('app:page-mounted', measureTrack);
    window.addEventListener('app:preloader-done', measureTrack);
    mq.addEventListener('change', onReducedChange);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener(KNIGHT_PATROL_EVENT, onPatrol);
      window.removeEventListener(KNIGHT_STRIKE_EVENT, onStrike);
      window.removeEventListener('app:page-mounted', measureTrack);
      window.removeEventListener('app:preloader-done', measureTrack);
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
      className="pointer-events-none relative z-20 mx-auto w-[88%] sm:w-[70%] lg:w-[62%] -mb-[8px] sm:-mb-[12px] select-none"
      aria-label={pick({
        en: 'Floating island knight training camp',
        id: 'Kamp latihan ksatria di atas pulau terbang',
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

      {/* Island Back Ridge Track (scaled cleanly for phones, 3px native pixel scale on sm+) */}
      <div
        ref={trackRef}
        className="relative z-10 flex items-end justify-between px-2 sm:px-6 pt-1"
      >
        {/* Left: Sky-Blue Command Tent */}
        <svg
          viewBox="0 0 28 21"
          width={84}
          height={63}
          shapeRendering="crispEdges"
          aria-hidden="true"
          className="block shrink-0 w-[56px] h-[42px] sm:w-[84px] sm:h-[63px]"
        >
          <rect x={1} y={20} width={26} height={1} fill="var(--sky-mid)" fillOpacity={0.34} />
          <PixelLayer rects={sprites.tent} />
        </svg>

        {/* Grounded Mounted Knight patrolling along the island ridge above commits */}
        <div
          ref={knightRef}
          aria-hidden="true"
          data-frame="a"
          className="ktc-knight pointer-events-none absolute bottom-0 left-0 z-20"
          style={{ transformOrigin: 'center bottom' }}
        >
          <svg
            viewBox="0 0 22 17"
            width={66}
            height={51}
            shapeRendering="crispEdges"
            className="block w-[44px] h-[34px] sm:w-[66px] sm:h-[51px]"
          >
            <rect x={3} y={15} width={14} height={1} fill="var(--sky-mid)" fillOpacity={0.36} />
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

        {/* Right: Quiet Sky-Blue Campfire + 1 Clickable Training Dummy */}
        <div className="ml-auto flex items-end gap-2 sm:gap-4">
          <svg
            viewBox="0 0 16 21"
            width={48}
            height={63}
            shapeRendering="crispEdges"
            aria-hidden="true"
            className="shrink-0 w-[32px] h-[42px] sm:w-[48px] sm:h-[63px]"
          >
            <rect x={1} y={20} width={14} height={1} fill="var(--sky-mid)" fillOpacity={0.34} />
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
            className="pointer-events-auto rounded px-0.5 pt-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sky-deep)]"
          >
            <svg
              viewBox="0 0 16 21"
              width={48}
              height={63}
              shapeRendering="crispEdges"
              aria-hidden="true"
              className="origin-bottom transition-transform duration-150 ease-out w-[32px] h-[42px] sm:w-[48px] sm:h-[63px]"
              style={{
                transform: tilted ? 'translate3d(2px, 0, 0) rotate(7deg)' : 'translate3d(0, 0, 0)',
              }}
            >
              <rect x={3} y={19} width={10} height={1} fill="var(--sky-mid)" fillOpacity={0.34} />
              <PixelLayer rects={sprites.dummy} />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
