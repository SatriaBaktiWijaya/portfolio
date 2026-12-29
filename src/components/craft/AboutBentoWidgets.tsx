import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react';
import { ChevronLeft, ChevronRight, Moon, Pause, Play, Sparkles, Sun } from 'lucide-react';
import { useLang, type LocalizedText } from '@/context/LangContext';
import { readSkyPalette, type SkyPalette } from '@/components/craft/pixelSkyEngine';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';
import { CountUp } from '@/components/reactbits/CountUp';

/* ============================================================================
 * Card 4: Live Purwokerto Map + Real-Time WIB Clock
 * ============================================================================ */

const WIB_TIME_FMT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

function getPurwokertoTime() {
  const timeText = WIB_TIME_FMT.format(new Date());
  const hour = Number.parseInt(timeText.slice(0, 2), 10);
  return {
    timeText,
    isDay: hour >= 6 && hour < 18,
  };
}

export function PurwokertoMapCard() {
  const { pick } = useLang();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [clock, setClock] = useState(getPurwokertoTime);

  useEffect(() => {
    const el = rootRef.current;
    let inView = true;
    let timerId: number | null = null;

    const stop = () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    };

    const sync = () => {
      if (inView && !document.hidden) {
        setClock(getPurwokertoTime());
        if (timerId === null) {
          timerId = window.setInterval(() => {
            setClock(getPurwokertoTime());
          }, 1000);
        }
      } else {
        stop();
      }
    };

    const io =
      el && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              inView = entry?.isIntersecting ?? true;
              sync();
            },
            { threshold: 0.05 },
          )
        : null;
    if (el && io) io.observe(el);

    document.addEventListener('visibilitychange', sync);
    sync();

    return () => {
      stop();
      io?.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  return (
    <SpotlightCard className="group grid sm:block w-full flex-1 min-h-[340px] sm:flex-none sm:min-h-0 sm:aspect-square rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-4 sm:p-5 lg:p-6 transition-colors hover:border-[var(--line-strong)]">
      {/* Map Frame */}
      <div
        ref={rootRef}
        className="relative flex-1 w-full rounded-[16px] overflow-hidden border border-[#bce6ff] bg-[#e8f6ff]"
      >
        {/* Crisp stylized Central Java pixel-topography SVG */}
        <svg
          viewBox="0 0 180 140"
          preserveAspectRatio="xMidYMid slice"
          shapeRendering="crispEdges"
          aria-hidden="true"
          className="h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
        >
          {/* Sea background */}
          <rect width="180" height="140" fill="#dff2ff" />

          {/* Subtle pixel ocean coordinate grid */}
          <g fill="#cce8ff">
            <rect x="0" y="28" width="180" height="1" />
            <rect x="0" y="56" width="180" height="1" />
            <rect x="0" y="84" width="180" height="1" />
            <rect x="0" y="112" width="180" height="1" />
            <rect x="36" y="0" width="1" height="140" />
            <rect x="72" y="0" width="1" height="140" />
            <rect x="108" y="0" width="1" height="140" />
            <rect x="144" y="0" width="1" height="140" />
          </g>

          {/* Java coastline outer shallow shelf (#bce6ff) */}
          <path
            d="M0 44 H22 V40 H46 V36 H74 V34 H102 V30 H128 V28 H152 V34 H180 V120 H156 V116 H128 V112 H102 V108 H78 V106 H54 V102 H26 V98 H0 Z"
            fill="#bce6ff"
          />

          {/* Central Java main landmass (#ffffff) */}
          <path
            d="M0 48 H24 V44 H50 V40 H78 V38 H106 V34 H132 V32 H154 V38 H180 V114 H154 V110 H126 V106 H100 V102 H74 V100 H50 V96 H24 V92 H0 Z"
            fill="#ffffff"
          />

          {/* Highland contour belt (Banyumas / Slamet / Dieng ridge) */}
          <path
            d="M44 54 H66 V50 H92 V54 H114 V64 H104 V72 H82 V76 H58 V70 H44 Z"
            fill="#eef8ff"
          />
          <path
            d="M58 56 H84 V60 H92 V68 H74 V70 H58 Z"
            fill="#dff2ff"
          />

          {/* Serayu River pixel path curving past Purwokerto */}
          <g fill="#57c1ff">
            <rect x="104" y="64" width="8" height="2" />
            <rect x="96" y="66" width="10" height="2" />
            <rect x="86" y="68" width="12" height="2" />
            <rect x="76" y="72" width="12" height="2" />
            <rect x="66" y="76" width="12" height="2" />
            <rect x="58" y="80" width="10" height="2" />
            <rect x="52" y="84" width="8" height="2" />
            <rect x="46" y="88" width="8" height="2" />
            <rect x="42" y="92" width="6" height="4" />
          </g>

          {/* Subtle arterial highway dashes connecting cities */}
          <g fill="#bce6ff">
            <rect x="76" y="74" width="4" height="1" />
            <rect x="84" y="76" width="4" height="1" />
            <rect x="92" y="78" width="4" height="1" />
            <rect x="100" y="82" width="4" height="1" />
            <rect x="108" y="86" width="4" height="1" />
            <rect x="116" y="89" width="4" height="1" />
            <rect x="124" y="92" width="4" height="1" />
            {/* North route toward Tegal / Semarang */}
            <rect x="74" y="62" width="1" height="4" />
            <rect x="74" y="54" width="1" height="4" />
            <rect x="76" y="48" width="4" height="1" />
            <rect x="86" y="46" width="4" height="1" />
            <rect x="98" y="44" width="4" height="1" />
            <rect x="110" y="42" width="4" height="1" />
            <rect x="122" y="41" width="4" height="1" />
          </g>

          {/* Pixel Mt. Slamet icon (just north of Purwokerto) */}
          <g>
            <rect x="73" y="55" width="2" height="2" fill="#0099ff" />
            <rect x="71" y="57" width="6" height="2" fill="#57c1ff" />
            <rect x="69" y="59" width="10" height="2" fill="#57c1ff" />
            <rect x="67" y="61" width="14" height="2" fill="#bce6ff" />
            <rect x="73" y="55" width="2" height="2" fill="#ffffff" />
          </g>

          {/* Reference neighbor city dots: Semarang (NE) & Yogyakarta (SE) */}
          <rect x="129" y="41" width="3" height="3" fill="#57c1ff" />
          <rect x="131" y="93" width="3" height="3" fill="#57c1ff" />
        </svg>

        {/* Subtle geographic reference tags */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[23%] right-[16%] text-[9px] font-medium text-[#57a2d4] select-none"
        >
          Semarang
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[22%] right-[12%] text-[9px] font-medium text-[#57a2d4] select-none"
        >
          Yogyakarta
        </span>

        {/* Live WIB Clock & Day/Night HUD top bar */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 sm:gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/92 backdrop-blur-xs border border-[#bce6ff] px-2.5 py-1 shadow-[0_2px_8px_rgba(0,119,212,0.08)] whitespace-nowrap">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
            <span className="text-[11px] font-semibold tracking-tight text-[var(--ink)] tabular-nums">
              {clock.timeText}
            </span>
            <span className="text-[10px] font-medium text-[var(--ink-faint)]">WIB</span>
          </div>

          <span
            aria-label={
              clock.isDay
                ? pick({ en: 'Daytime in Purwokerto', id: 'Siang di Purwokerto' })
                : pick({ en: 'Nighttime in Purwokerto', id: 'Malam di Purwokerto' })
            }
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/92 backdrop-blur-xs border border-[#bce6ff] text-[#0077d4] shadow-[0_2px_8px_rgba(0,119,212,0.08)]"
          >
            {clock.isDay ? (
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </span>
        </div>

        {/* Hero Purwokerto Pulsing Beacon Pin */}
        <div
          style={{ left: '41%', top: '53%' }}
          className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
        >
          <span className="relative flex h-4 w-4 items-center justify-center">
            <span className="map-beacon-ping absolute inline-flex h-full w-full rounded-full bg-[#0099ff]/55" />
            <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-white bg-[#0099ff] shadow-[0_2px_8px_rgba(0,153,255,0.55)]" />
          </span>
          <span className="mt-1.5 rounded-full bg-[#0b0d10] px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-[0_4px_12px_rgba(11,13,16,0.2)] whitespace-nowrap">
            Purwokerto
          </span>
        </div>

        {/* Coordinates pill bottom-left */}
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-full bg-white/88 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-medium text-[#0077d4] tabular-nums whitespace-nowrap">
          7.43°S · 109.25°E
        </div>
      </div>
    </SpotlightCard>
  );
}

/* ============================================================================
 * Card 5: Impact "By the Numbers"
 * ============================================================================ */

interface MetricTile {
  value: number;
  padZero?: number;
  unit?: string;
  suffix?: string;
  label: LocalizedText;
}

const IMPACT_METRICS: MetricTile[] = [
  {
    value: 3000,
    suffix: '+',
    label: {
      en: 'People reached via GDGoC',
      id: 'Orang terjangkau GDGoC',
    },
  },
  {
    value: 10,
    unit: 'K',
    suffix: '+',
    label: {
      en: 'Views on Groupy videos',
      id: 'Views video Groupy',
    },
  },
  {
    value: 6,
    padZero: 2,
    label: {
      en: 'Shipped web apps',
      id: 'Aplikasi web rilis',
    },
  },
  {
    value: 835,
    label: {
      en: 'TOEIC score',
      id: 'Skor TOEIC',
    },
  },
];

export function ImpactNumbersCard() {
  const { pick } = useLang();

  return (
    <SpotlightCard className="grid sm:block w-full flex-1 min-h-[340px] sm:flex-none sm:min-h-0 sm:aspect-square rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-3.5 sm:p-5 lg:p-6 transition-colors hover:border-[var(--line-strong)]">
      {/* Header row */}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0077d4]">
          <span className="h-1.5 w-1.5 rounded-[1px] bg-[#0099ff]" aria-hidden="true" />
          {pick({ en: 'By the numbers', id: 'Dalam angka' })}
        </span>
        <span className="text-[11px] font-medium text-[var(--ink-faint)] tabular-nums shrink-0">
          2024–2026
        </span>
      </div>

      {/* 2x2 Metric Grid */}
      <div className="mt-3 flex-1 grid grid-cols-2 grid-rows-2 gap-2.5">
        {IMPACT_METRICS.map((item) => (
          <div
            key={item.label.en}
            className="group/stat min-w-0 rounded-[14px] border border-[var(--line-faded)] bg-white p-2.5 sm:p-3.5 flex flex-col justify-between transition-all duration-200 hover:border-[#57c1ff] hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(0,153,255,0.08)]"
          >
            <p className="font-bold text-[22px] sm:text-[26px] md:text-[30px] lg:text-[32px] leading-none tracking-tight text-[var(--ink)] tabular-nums whitespace-nowrap">
              <CountUp to={item.value} padZero={item.padZero} />
              {item.unit}
              {item.suffix && <span className="text-[#0099ff]">{item.suffix}</span>}
            </p>
            <p className="mt-1.5 text-[11px] sm:text-xs leading-snug font-medium text-[var(--ink-muted)] break-words">
              {pick(item.label)}
            </p>
          </div>
        ))}
      </div>
    </SpotlightCard>
  );
}

/* ============================================================================
 * Card 6: Pocket Kingdom — Mini Interactive 4-Color Azure Pixel Toy
 * ============================================================================ */

const PK_W = 84;
const PK_H = 62;
const DECK_Y = 39;
const MAX_FLOWERS = 7;

const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

interface PixelSparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  bright: boolean;
}

interface PixelFlower {
  x: number;
  stemH: number;
  variant: 0 | 1 | 2;
  bornTick: number;
}

interface PocketKingdomState {
  tick: number;
  knightX: number;
  knightY: number;
  knightVy: number;
  knightTargetX: number | null;
  knightDir: 1 | -1;
  flowers: PixelFlower[];
  sparkles: PixelSparkle[];
}

function drawDitherBand(
  ctx: CanvasRenderingContext2D,
  yStart: number,
  height: number,
  colorA: string,
  colorB: string,
  ratio: number,
) {
  ctx.fillStyle = colorA;
  ctx.fillRect(0, yStart, PK_W, height);
  ctx.fillStyle = colorB;
  const threshold = Math.round(ratio * 16);
  for (let y = yStart; y < yStart + height; y++) {
    for (let x = 0; x < PK_W; x++) {
      if (BAYER_4X4[(y & 3) * 4 + (x & 3)] < threshold) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

function drawPixelCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: 'sm' | 'md',
  white: string,
  pale: string,
) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  if (size === 'md') {
    ctx.fillStyle = pale;
    ctx.fillRect(x - 6, y + 2, 14, 2);
    ctx.fillStyle = white;
    ctx.fillRect(x - 7, y, 15, 2);
    ctx.fillRect(x - 4, y - 2, 9, 2);
    ctx.fillRect(x - 2, y - 3, 4, 1);
  } else {
    ctx.fillStyle = pale;
    ctx.fillRect(x - 3, y + 1, 8, 1);
    ctx.fillStyle = white;
    ctx.fillRect(x - 4, y, 9, 1);
    ctx.fillRect(x - 2, y - 1, 5, 1);
  }
}

export function PocketKingdomCard() {
  const { pick } = useLang();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paletteRef = useRef<SkyPalette | null>(null);
  const skyBgRef = useRef<HTMLCanvasElement | null>(null);
  const [bloomCount, setBloomCount] = useState(2);

  const stateRef = useRef<PocketKingdomState>({
    tick: 0,
    knightX: 46,
    knightY: DECK_Y,
    knightVy: 0,
    knightTargetX: null,
    knightDir: 1,
    flowers: [
      { x: 35, stemH: 3, variant: 0, bornTick: 0 },
      { x: 61, stemH: 4, variant: 1, bornTick: 0 },
    ],
    sparkles: [],
  });

  const paintScene = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pal = paletteRef.current ?? (paletteRef.current = readSkyPalette());
    if (!skyBgRef.current) {
      const bg = document.createElement('canvas');
      bg.width = PK_W;
      bg.height = PK_H;
      const bctx = bg.getContext('2d');
      if (bctx) {
        bctx.fillStyle = pal.deep;
        bctx.fillRect(0, 0, PK_W, 9);
        drawDitherBand(bctx, 9, 5, pal.deep, pal.mid, 0.5);
        bctx.fillStyle = pal.mid;
        bctx.fillRect(0, 14, PK_W, 13);
        drawDitherBand(bctx, 27, 6, pal.mid, pal.pale, 0.5);
        bctx.fillStyle = pal.pale;
        bctx.fillRect(0, 33, PK_W, 15);
        drawDitherBand(bctx, 48, 6, pal.pale, pal.bgPage, 0.5);
        bctx.fillStyle = pal.bgPage;
        bctx.fillRect(0, 54, PK_W, PK_H - 54);
      }
      skyBgRef.current = bg;
    }

    const s = stateRef.current;
    const t = s.tick;
    const bob = Math.round(Math.sin(t * 0.12) * 1);

    // 1. Strict 4-color Azure Bayer sky backdrop (pre-rendered offscreen)
    ctx.drawImage(skyBgRef.current, 0, 0);

    // 2. Drifting pixel clouds
    const c1 = ((t * 0.28 + 14) % (PK_W + 24)) - 12;
    const c2 = ((t * 0.16 + 58) % (PK_W + 24)) - 12;
    const c3 = ((t * 0.22 + 34) % (PK_W + 24)) - 12;
    drawPixelCloud(ctx, c1, 10, 'md', pal.bgPage, pal.pale);
    drawPixelCloud(ctx, c2, 18, 'sm', pal.bgPage, pal.pale);
    drawPixelCloud(ctx, c3, 25, 'sm', pal.bgPage, pal.pale);

    // 3. Distant floating mini islets in pale/mid Azure
    const farBob = Math.round(Math.sin(t * 0.09 + 1.5));
    ctx.fillStyle = pal.pale;
    ctx.fillRect(5, 29 + farBob, 7, 2);
    ctx.fillRect(7, 31 + farBob, 3, 2);
    ctx.fillRect(73, 26 - farBob, 6, 2);
    ctx.fillRect(75, 28 - farBob, 2, 2);

    // 4. Main Floating Sky Island (asymmetrical chunky pixel rock)
    const iy = DECK_Y + bob;
    // Top snow/sky rim
    ctx.fillStyle = pal.bgPage;
    ctx.fillRect(14, iy, 56, 2);
    // Mid-blue upper terrace
    ctx.fillStyle = pal.mid;
    ctx.fillRect(13, iy + 2, 58, 3);
    // Deep-blue cliff strata with Bayer edge highlight
    const rockRows: Array<[number, number]> = [
      [15, 54],
      [17, 50],
      [20, 44],
      [23, 38],
      [27, 30],
      [31, 22],
      [34, 15],
      [37, 9],
      [39, 5],
      [41, 2],
    ];
    rockRows.forEach(([rx, rw], idx) => {
      const ry = iy + 5 + idx;
      ctx.fillStyle = pal.deep;
      ctx.fillRect(rx, ry, rw, 1);
      // Light-catching left facet using Bayer dithering
      ctx.fillStyle = pal.mid;
      const litW = Math.max(2, Math.floor(rw * 0.38));
      for (let px = rx; px < rx + litW; px++) {
        if (BAYER_4X4[(ry & 3) * 4 + (px & 3)] < (idx < 3 ? 10 : 6)) {
          ctx.fillRect(px, ry, 1, 1);
        }
      }
    });

    // Detached floating pebbles underneath
    const pebBob = Math.round(Math.sin(t * 0.14 + 2.1));
    ctx.fillStyle = pal.mid;
    ctx.fillRect(21, iy + 13 + pebBob, 4, 2);
    ctx.fillStyle = pal.deep;
    ctx.fillRect(22, iy + 15 + pebBob, 2, 1);

    ctx.fillStyle = pal.mid;
    ctx.fillRect(60, iy + 11 - pebBob, 3, 2);
    ctx.fillStyle = pal.deep;
    ctx.fillRect(61, iy + 13 - pebBob, 1, 1);

    // 5. Mini Sky Citadel Turret on left deck + fluttering pennant flag
    const tx = 16;
    const ty = iy - 12;
    ctx.fillStyle = pal.deep;
    ctx.fillRect(tx, ty + 2, 10, 10);
    // Battlements
    ctx.fillRect(tx - 1, ty, 3, 3);
    ctx.fillRect(tx + 4, ty, 3, 3);
    ctx.fillRect(tx + 8, ty, 3, 3);
    // Crisp top-left highlight & window slit
    ctx.fillStyle = pal.mid;
    ctx.fillRect(tx, ty + 2, 2, 10);
    ctx.fillRect(tx - 1, ty, 1, 2);
    ctx.fillStyle = pal.bgPage;
    ctx.fillRect(tx + 4, ty + 5, 2, 3);
    // Flagpole + 4-frame waving Azure pennant
    ctx.fillStyle = pal.bgPage;
    ctx.fillRect(tx + 5, ty - 7, 1, 7);
    const wave = Math.floor(t / 2) % 4;
    ctx.fillStyle = pal.deep;
    ctx.fillRect(tx + 6, ty - 7, 3, 2);
    ctx.fillRect(tx + 9, ty - 7 + (wave === 1 || wave === 2 ? 1 : 0), 3, 2);
    ctx.fillStyle = pal.bgPage;
    ctx.fillRect(tx + 6, ty - 7, 1, 1);

    // 6. Sprouted Pixel Flowers on the island deck
    for (const fl of s.flowers) {
      const sway = (Math.floor((t + fl.x) / 6) % 2) === 0 ? 0 : 1;
      const growAge = Math.min(fl.stemH, Math.max(1, Math.floor((t - fl.bornTick) * 0.8) + 1));
      const fy = iy - growAge;
      // Stem
      ctx.fillStyle = pal.deep;
      ctx.fillRect(fl.x, fy, 1, growAge);
      // Leaf
      if (growAge >= 2) {
        ctx.fillStyle = pal.mid;
        ctx.fillRect(fl.x + (fl.variant === 1 ? -1 : 1), iy - 1, 1, 1);
      }
      // Crisp 4-color pixel blossom
      const bx = fl.x + (growAge >= 3 ? sway : 0);
      ctx.fillStyle = pal.bgPage;
      ctx.fillRect(bx - 1, fy - 1, 3, 2);
      ctx.fillRect(bx, fy - 2, 1, 3);
      ctx.fillStyle = fl.variant === 2 ? pal.deep : pal.mid;
      ctx.fillRect(bx, fy - 1, 1, 1);
    }

    // 7. Tiny Animated Pixel Knight
    const kx = Math.round(s.knightX);
    const ky = Math.round(s.knightY) + bob;
    const isAirborne = s.knightY < DECK_Y - 0.4;
    const stride = isAirborne ? 1 : Math.floor(t / 3) % 2;
    const d = s.knightDir;

    // Ground shadow
    ctx.fillStyle = pal.pale;
    ctx.fillRect(kx - 2, iy, 5, 1);

    // Feet
    ctx.fillStyle = pal.deep;
    ctx.fillRect(kx - 1, ky - 1 - (stride === 0 ? 0 : 1), 1, 1);
    ctx.fillRect(kx + 1, ky - 1 - (stride === 1 ? 0 : 1), 1, 1);
    // Tunic / Cape
    ctx.fillStyle = pal.mid;
    ctx.fillRect(kx - 2, ky - 4, 5, 3);
    ctx.fillStyle = pal.deep;
    ctx.fillRect(kx - d * 2, ky - 3, 2, 2);
    // Helmet dome
    ctx.fillStyle = pal.deep;
    ctx.fillRect(kx - 2, ky - 8, 5, 4);
    // Crisp visor eye gleam
    ctx.fillStyle = pal.bgPage;
    ctx.fillRect(kx + (d > 0 ? 1 : -1), ky - 6, 2, 1);
    // Plume crest bouncing softly
    const plumeBob = isAirborne ? -1 : stride;
    ctx.fillStyle = pal.bgPage;
    ctx.fillRect(kx - 1, ky - 10 + plumeBob, 3, 2);
    ctx.fillRect(kx - d * 2, ky - 9 + plumeBob, 1, 1);

    // 8. Pixel Sparkles & Starbursts
    for (const sp of s.sparkles) {
      const sx = Math.round(sp.x);
      const sy = Math.round(sp.y);
      ctx.fillStyle = sp.bright ? pal.bgPage : pal.deep;
      ctx.fillRect(sx, sy, 1, 1);
      if (sp.life > sp.maxLife * 0.45) {
        ctx.fillStyle = pal.pale;
        ctx.fillRect(sx - 1, sy, 1, 1);
        ctx.fillRect(sx + 1, sy, 1, 1);
      }
    }
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mq.matches;
    let inView = false;
    let rafId = 0;
    let lastStep = 0;
    const STEP_MS = 95; // crisp ~10.5 FPS retro pixel cadence

    paintScene();

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const loop = (now: number) => {
      rafId = 0;
      if (!inView || document.hidden || reduced) return;

      if (now - lastStep >= STEP_MS) {
        lastStep = now;
        const s = stateRef.current;
        s.tick += 1;

        // Knight horizontal movement (patrol or move toward clicked target)
        if (s.knightTargetX !== null) {
          const diff = s.knightTargetX - s.knightX;
          if (Math.abs(diff) <= 1.2) {
            s.knightX = s.knightTargetX;
            s.knightTargetX = null;
          } else {
            s.knightDir = diff > 0 ? 1 : -1;
            s.knightX += s.knightDir * 1.45;
          }
        } else {
          s.knightX += s.knightDir * 0.48;
          if (s.knightX > 64) s.knightDir = -1;
          if (s.knightX < 31) s.knightDir = 1;
        }

        // Knight jump gravity
        if (s.knightY < DECK_Y || s.knightVy < 0) {
          s.knightY += s.knightVy;
          s.knightVy += 0.48;
          if (s.knightY >= DECK_Y) {
            s.knightY = DECK_Y;
            s.knightVy = 0;
          }
        }

        // Compact sparkles in-place (zero allocation when idle)
        if (s.sparkles.length > 0) {
          let writeIdx = 0;
          for (let i = 0; i < s.sparkles.length; i++) {
            const sp = s.sparkles[i];
            sp.x += sp.vx;
            sp.y += sp.vy;
            sp.vy += 0.12;
            sp.life -= 1;
            if (sp.life > 0) {
              s.sparkles[writeIdx++] = sp;
            }
          }
          s.sparkles.length = writeIdx;
        }

        paintScene();
      }

      rafId = window.requestAnimationFrame(loop);
    };

    const syncLoop = () => {
      if (inView && !document.hidden && !reduced) {
        if (!rafId) {
          lastStep = 0;
          rafId = window.requestAnimationFrame(loop);
        }
      } else {
        stopLoop();
      }
    };

    const io =
      el && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              inView = entry?.isIntersecting ?? false;
              syncLoop();
            },
            { threshold: 0.1 },
          )
        : null;
    if (el && io) {
      io.observe(el);
    } else {
      inView = true;
      syncLoop();
    }

    const onMotionChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
      syncLoop();
    };

    document.addEventListener('visibilitychange', syncLoop);
    mq.addEventListener('change', onMotionChange);

    return () => {
      stopLoop();
      io?.disconnect();
      document.removeEventListener('visibilitychange', syncLoop);
      mq.removeEventListener('change', onMotionChange);
    };
  }, [paintScene]);

  const triggerPlayAction = (clickRatioX?: number) => {
    const s = stateRef.current;
    const targetX =
      clickRatioX !== undefined
        ? Math.max(30, Math.min(65, Math.round(clickRatioX * PK_W)))
        : Math.max(32, Math.min(64, Math.round(32 + Math.random() * 32)));

    s.knightTargetX = targetX;
    s.knightDir = targetX >= s.knightX ? 1 : -1;
    s.knightVy = -3.1;

    // Spawn pixel sparkles around knight
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      s.sparkles.push({
        x: s.knightX,
        y: s.knightY - 6,
        vx: Math.cos(angle) * (0.8 + Math.random() * 1.1),
        vy: Math.sin(angle) * (0.7 + Math.random() * 1.0) - 0.9,
        life: 10 + Math.floor(Math.random() * 6),
        maxLife: 16,
        bright: i % 2 === 0,
      });
    }

    // Bloom flower or celebrate full garden reset
    if (s.flowers.length >= MAX_FLOWERS) {
      // Celebratory sky starburst across the deck
      for (let i = 0; i < 14; i++) {
        s.sparkles.push({
          x: 28 + Math.random() * 40,
          y: DECK_Y - 4 - Math.random() * 14,
          vx: (Math.random() - 0.5) * 2.2,
          vy: -1.4 - Math.random() * 1.4,
          life: 14 + Math.floor(Math.random() * 8),
          maxLife: 22,
          bright: i % 2 === 0,
        });
      }
      s.flowers = [
        {
          x: targetX,
          stemH: 3,
          variant: (s.tick % 3) as 0 | 1 | 2,
          bornTick: s.tick,
        },
      ];
      setBloomCount(1);
    } else {
      // Find a clean spot near click/knight that isn't directly stacked
      let fx = targetX;
      for (let attempt = 0; attempt < 6; attempt++) {
        if (!s.flowers.some((f) => Math.abs(f.x - fx) < 4)) break;
        fx = 30 + ((fx - 30 + 7) % 36);
      }
      s.flowers.push({
        x: fx,
        stemH: (3 + (s.flowers.length % 2)) as number,
        variant: (s.flowers.length % 3) as 0 | 1 | 2,
        bornTick: s.tick,
      });
      setBloomCount(s.flowers.length);
    }

    paintScene();
  };

  const handleCanvasClick = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratioX = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
    triggerPlayAction(ratioX);
  };

  return (
    <SpotlightCard className="group grid sm:block w-full flex-1 min-h-[340px] sm:flex-none sm:min-h-0 sm:aspect-square rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-4 sm:p-5 lg:p-6 transition-colors hover:border-[var(--line-strong)]">
      <div ref={containerRef} className="flex h-full w-full flex-col justify-between">
      {/* Interactive Pixel Canvas Stage */}
      <button
        type="button"
        onClick={handleCanvasClick}
        aria-label={pick({
          en: `Pocket Kingdom pixel toy: click to jump and bloom flowers (${bloomCount} of ${MAX_FLOWERS})`,
          id: `Mainan piksel Pocket Kingdom: klik untuk melompat dan menumbuhkan bunga (${bloomCount} dari ${MAX_FLOWERS})`,
        })}
        className="relative flex-1 w-full rounded-[16px] overflow-hidden border border-[#bce6ff] bg-[#57c1ff] cursor-pointer touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] active:scale-[0.99] transition-transform"
      >
        <canvas
          ref={canvasRef}
          width={PK_W}
          height={PK_H}
          style={{ imageRendering: 'pixelated' }}
          className="block h-full w-full"
        />

        {/* Crisp tiny HUD badges */}
        <span className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-white/90 backdrop-blur-xs border border-[#bce6ff] px-2.5 py-0.5 text-[10px] font-semibold text-[#0077d4]">
          <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
          <span>Pocket Kingdom</span>
        </span>

        <span className="pointer-events-none absolute top-2.5 right-2.5 rounded-full bg-[#0b0d10]/80 backdrop-blur-xs px-2 py-0.5 text-[10px] font-semibold text-white tabular-nums">
          {bloomCount}/{MAX_FLOWERS}
        </span>

        <span className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-full bg-white/88 backdrop-blur-xs border border-[#bce6ff] px-2.5 py-0.5 text-[10px] font-medium text-[#0077d4]">
          {pick({ en: "Tap, he's friendly", id: 'Klik, dia ramah' })}
        </span>
      </button>
      </div>
    </SpotlightCard>
  );
}

/* ============================================================================
 * Card 7: On Repeat / Mini Vinyl Player (3 Coding Vibe Tracks + Web Audio)
 * ============================================================================ */

interface VinylTrack {
  id: string;
  title: string;
  vibe: LocalizedText;
  bpm: number;
  labelBg: string;
  labelRing: string;
  labelInk: string;
  /** 4-chord warm lo-fi frequency sets (Hz) */
  chords: number[][];
}

const VINYL_TRACKS: VinylTrack[] = [
  {
    id: 'azure-drift',
    title: 'Azure Drift',
    vibe: { en: 'Lo-fi Rhodes · 78 BPM', id: 'Lo-fi Rhodes · 78 BPM' },
    bpm: 78,
    labelBg: '#0099ff',
    labelRing: '#bce6ff',
    labelInk: '#ffffff',
    // Fmaj7 -> Em7 -> Dm7 -> Cmaj7
    chords: [
      [174.61, 220.0, 261.63, 329.63],
      [164.81, 196.0, 246.94, 293.66],
      [146.83, 174.61, 220.0, 261.63],
      [130.81, 196.0, 246.94, 329.63],
    ],
  },
  {
    id: 'midnight-commit',
    title: 'Midnight Commit',
    vibe: { en: 'Chill Synth · 86 BPM', id: 'Chill Synth · 86 BPM' },
    bpm: 86,
    labelBg: '#1d4ed8',
    labelRing: '#93c5fd',
    labelInk: '#ffffff',
    // Am9 -> Fmaj7 -> Dm9 -> Em7
    chords: [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 329.63],
      [164.81, 246.94, 293.66, 392.0],
    ],
  },
  {
    id: 'purwokerto-rain',
    title: 'Purwokerto Rain',
    vibe: { en: 'Warm Keys · 72 BPM', id: 'Warm Keys · 72 BPM' },
    bpm: 72,
    labelBg: '#f59e0b',
    labelRing: '#fef3c7',
    labelInk: '#1c1917',
    // Dmaj7 -> Bm7 -> Gmaj7 -> A6
    chords: [
      [146.83, 220.0, 277.18, 369.99],
      [123.47, 185.0, 220.0, 293.66],
      [196.0, 246.94, 293.66, 369.99],
      [164.81, 220.0, 277.18, 329.63],
    ],
  },
];

interface ActiveVoice {
  stopImmediately: () => void;
}

function playWarmChord(
  ctx: AudioContext,
  bus: GainNode,
  freqs: number[],
  durationSec: number,
  activeVoices: Set<ActiveVoice>,
) {
  const now = ctx.currentTime;
  const endTime = now + durationSec;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(920, now);
  filter.Q.setValueAtTime(0.7, now);

  const chordGain = ctx.createGain();
  chordGain.gain.setValueAtTime(0.0001, now);
  chordGain.gain.exponentialRampToValueAtTime(0.075, now + 0.14);
  chordGain.gain.exponentialRampToValueAtTime(0.045, now + durationSec * 0.65);
  chordGain.gain.exponentialRampToValueAtTime(0.0001, endTime);
  chordGain.gain.linearRampToValueAtTime(0, endTime + 0.02);

  filter.connect(chordGain);
  chordGain.connect(bus);

  const nodes: AudioNode[] = [filter, chordGain];
  const oscs: OscillatorNode[] = [];
  let cleaned = false;

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    activeVoices.delete(voice);
    for (const node of nodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore already-disconnected nodes
      }
    }
  };

  const voice: ActiveVoice = {
    stopImmediately: () => {
      for (const osc of oscs) {
        try {
          osc.stop();
        } catch {
          // Ignore already-stopped oscillators
        }
      }
      cleanup();
    },
  };
  activeVoices.add(voice);

  freqs.forEach((hz, idx) => {
    const osc = ctx.createOscillator();
    osc.type = idx === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(hz, now);
    // Subtle lo-fi tape warmth detune
    osc.detune.setValueAtTime((idx - 1.5) * 3.5, now);

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(idx === 0 ? 0.34 : 0.22, now);

    osc.connect(voiceGain);
    voiceGain.connect(filter);
    nodes.push(osc, voiceGain);
    oscs.push(osc);

    if (idx === freqs.length - 1) {
      osc.onended = cleanup;
    }

    osc.start(now + idx * 0.025);
    osc.stop(endTime + 0.03);
  });
}

export function MiniVinylPlayerCard() {
  const { pick } = useLang();
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterBusRef = useRef<GainNode | null>(null);
  const activeVoicesRef = useRef<Set<ActiveVoice>>(new Set());
  const timerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const chordStepRef = useRef(0);

  const track = VINYL_TRACKS[trackIndex];

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  const silenceVoices = useCallback(
    (suspendAfter: boolean) => {
      clearTimers();
      const ctx = audioCtxRef.current;
      const bus = masterBusRef.current;

      if (!ctx || ctx.state === 'closed') {
        activeVoicesRef.current.forEach((v) => v.stopImmediately());
        activeVoicesRef.current.clear();
        return;
      }

      if (bus) {
        const now = ctx.currentTime;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
        bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
      }

      fadeTimerRef.current = window.setTimeout(() => {
        fadeTimerRef.current = null;
        activeVoicesRef.current.forEach((v) => v.stopImmediately());
        activeVoicesRef.current.clear();
        if (suspendAfter && audioCtxRef.current && audioCtxRef.current.state === 'running') {
          void audioCtxRef.current.suspend().catch(() => {});
        }
      }, 42);
    },
    [clearTimers],
  );

  // Stop gracefully when navigating away so transitions never clip audio
  useEffect(() => {
    const onTransitionStart = () => setIsPlaying(false);
    window.addEventListener('app:transition-start', onTransitionStart);
    return () => window.removeEventListener('app:transition-start', onTransitionStart);
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      silenceVoices(true);
      return;
    }

    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;

    let cancelled = false;

    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      const created = new AudioCtor();
      const bus = created.createGain();
      bus.gain.setValueAtTime(1, created.currentTime);
      bus.connect(created.destination);
      audioCtxRef.current = created;
      masterBusRef.current = bus;
    }

    const ctx = audioCtxRef.current;
    const bus = masterBusRef.current;
    if (!ctx || !bus) return;

    const barSec = (60 / track.bpm) * 2.8;
    chordStepRef.current = 0;

    const triggerNext = () => {
      if (cancelled || document.hidden || ctx.state !== 'running') return;
      const chord = track.chords[chordStepRef.current % track.chords.length];
      chordStepRef.current += 1;
      playWarmChord(ctx, bus, chord, barSec * 0.96, activeVoicesRef.current);
    };

    const startScheduler = async () => {
      clearTimers();
      // Silence any lingering voices from a previous track before switching
      activeVoicesRef.current.forEach((v) => v.stopImmediately());
      activeVoicesRef.current.clear();

      if (ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch {
          return;
        }
      }
      if (cancelled || document.hidden || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(0.0001, now);
      bus.gain.exponentialRampToValueAtTime(1, now + 0.04);

      triggerNext();
      timerRef.current = window.setInterval(triggerNext, Math.round(barSec * 1000));
    };

    const onVisibilityChange = () => {
      if (cancelled) return;
      if (document.hidden) {
        silenceVoices(true);
      } else {
        void startScheduler();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    void startScheduler();

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      clearTimers();
      activeVoicesRef.current.forEach((v) => v.stopImmediately());
      activeVoicesRef.current.clear();
    };
  }, [isPlaying, track, clearTimers, silenceVoices]);

  useEffect(() => {
    return () => {
      clearTimers();
      activeVoicesRef.current.forEach((v) => v.stopImmediately());
      activeVoicesRef.current.clear();
      if (masterBusRef.current) {
        try {
          masterBusRef.current.disconnect();
        } catch {
          // Ignore disconnect errors on teardown
        }
        masterBusRef.current = null;
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
      }
      audioCtxRef.current = null;
    };
  }, [clearTimers]);

  const cycleTrack = (delta: number) => {
    setTrackIndex((prev) => (prev + delta + VINYL_TRACKS.length) % VINYL_TRACKS.length);
  };

  return (
    <SpotlightCard className="grid sm:block w-full flex-1 min-h-[340px] sm:flex-none sm:min-h-0 sm:aspect-square rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-4 sm:p-5 lg:p-6 transition-colors hover:border-[var(--line-strong)]">
      {/* Top Status & Track Switcher */}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line-faded)] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink)] whitespace-nowrap">
          {isPlaying ? (
            <span className="inline-flex items-end gap-[2px] h-2.5 w-3" aria-hidden="true">
              <span
                className="vinyl-eq-bar w-[2.5px] h-full rounded-full bg-[#0099ff]"
                style={{ '--eq-delay': '0ms' } as CSSProperties}
              />
              <span
                className="vinyl-eq-bar w-[2.5px] h-full rounded-full bg-[#0099ff]"
                style={{ '--eq-delay': '180ms' } as CSSProperties}
              />
              <span
                className="vinyl-eq-bar w-[2.5px] h-full rounded-full bg-[#0099ff]"
                style={{ '--eq-delay': '340ms' } as CSSProperties}
              />
            </span>
          ) : (
            <span className="h-1.5 w-1.5 rounded-full bg-[#0099ff]" aria-hidden="true" />
          )}
          <span>
            {isPlaying
              ? pick({ en: 'Playing', id: 'Memutar' })
              : pick({ en: 'On repeat', id: 'Lagi diputar' })}
          </span>
        </span>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => cycleTrack(-1)}
            aria-label={pick({ en: 'Previous coding track', id: 'Lagu sebelumnya' })}
            className="inline-flex h-8 w-8 sm:h-7 sm:w-7 items-center justify-center rounded-full border border-[var(--line-faded)] bg-white text-[var(--ink-muted)] hover:border-[var(--line-strong)] hover:text-[var(--ink)] active:scale-95 touch-manipulation transition-[border-color,color,transform]"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => cycleTrack(1)}
            aria-label={pick({ en: 'Next coding track', id: 'Lagu berikutnya' })}
            className="inline-flex h-8 w-8 sm:h-7 sm:w-7 items-center justify-center rounded-full border border-[var(--line-faded)] bg-white text-[var(--ink-muted)] hover:border-[var(--line-strong)] hover:text-[var(--ink)] active:scale-95 touch-manipulation transition-[border-color,color,transform]"
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Center Interactive Mini Turntable + Pivoting Tonearm (pr-6 keeps tonearm strictly inside card bounds) */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center my-1">
        <div className="relative flex items-center justify-center pr-6 sm:pr-5">
          {/* Clickable Spinning Vinyl Disc */}
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            aria-label={
              isPlaying
                ? pick({ en: `Pause ${track.title}`, id: `Jeda ${track.title}` })
                : pick({ en: `Play ${track.title}`, id: `Putar ${track.title}` })
            }
            className="group/disc relative h-[132px] w-[132px] sm:h-[120px] sm:w-[120px] md:h-[138px] md:w-[138px] lg:h-[144px] lg:w-[144px] rounded-full p-0.5 shadow-[0_14px_30px_rgba(11,13,16,0.18)] active:scale-[0.98] touch-manipulation select-none transition-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-ring)] cursor-pointer"
          >
            <div
              className={`vinyl-disc-spin ${isPlaying ? 'is-playing' : ''} relative h-full w-full rounded-full overflow-hidden`}
            >
              <svg viewBox="0 0 160 160" className="h-full w-full block" aria-hidden="true">
                {/* Matte black vinyl body */}
                <circle cx="80" cy="80" r="79" fill="#12161f" />
                {/* Subtle studio sheen */}
                <path
                  d="M80 80 L24 22 A79 79 0 0 1 68 3 Z"
                  fill="rgba(255,255,255,0.06)"
                />
                <path
                  d="M80 80 L136 138 A79 79 0 0 1 92 157 Z"
                  fill="rgba(255,255,255,0.05)"
                />
                {/* Concentric micro-grooves */}
                <circle cx="80" cy="80" r="72" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.9" />
                <circle cx="80" cy="80" r="65" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="0.8" />
                <circle cx="80" cy="80" r="58" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
                <circle cx="80" cy="80" r="51" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="0.8" />
                <circle cx="80" cy="80" r="44" fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="0.8" />
                <circle cx="80" cy="80" r="37" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.8" />

                {/* Track-colored center label */}
                <circle cx="80" cy="80" r="29" fill={track.labelBg} />
                <circle
                  cx="80"
                  cy="80"
                  r="24"
                  fill="none"
                  stroke={track.labelRing}
                  strokeWidth="1.4"
                  strokeDasharray="3 2.5"
                />
                {/* Tiny label index marker so spin is immediately legible */}
                <text
                  x="80"
                  y="66"
                  textAnchor="middle"
                  fill={track.labelInk}
                  fontSize="8.5"
                  fontWeight="700"
                  letterSpacing="0.8"
                >
                  0{trackIndex + 1}
                </text>
                <circle cx="80" cy="96" r="2" fill={track.labelRing} />

                {/* Metallic center spindle */}
                <circle cx="80" cy="80" r="6" fill="#f6f8fb" stroke="rgba(11,13,16,0.28)" strokeWidth="1.5" />
                <circle cx="80" cy="80" r="2.2" fill="#0b0d10" />
              </svg>
            </div>
          </button>

          {/* Pivoting Turntable Tonearm (swings onto grooves when playing, stays cleanly inside card on 375px+) */}
          <div
            aria-hidden="true"
            style={{
              transform: isPlaying ? 'rotate(20deg)' : 'rotate(-10deg)',
              transformOrigin: '16px 14px',
            }}
            className="pointer-events-none absolute -top-1 right-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          >
            <svg width="38" height="84" viewBox="0 0 38 84" fill="none">
              {/* Pivot mount */}
              <circle cx="16" cy="14" r="10" fill="#ffffff" stroke="#d9e2ec" strokeWidth="1.5" />
              <circle cx="16" cy="14" r="4.5" fill="#94a3b8" />
              {/* Slender tonearm rod */}
              <path
                d="M16 18 L15 58 L8 71"
                stroke="#64748b"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Cartridge headshell */}
              <rect
                x="2"
                y="67"
                width="9"
                height="13"
                rx="2.5"
                transform="rotate(24 6.5 73.5)"
                fill="#0b0d10"
              />
              <circle cx="5" cy="77" r="1.4" fill="#0099ff" />
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom Compact Track Dock */}
      <div className="flex items-center gap-2 rounded-full border border-[var(--line-faded)] bg-white p-1.5 pr-2.5 sm:pr-3 shadow-[0_4px_12px_rgba(11,13,16,0.04)]">
        <button
          type="button"
          onClick={() => setIsPlaying((prev) => !prev)}
          aria-label={
            isPlaying
              ? pick({ en: 'Pause music', id: 'Jeda musik' })
              : pick({ en: 'Play coding beat', id: 'Putar musik ngoding' })
          }
          className={`inline-flex h-9 w-9 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full text-white active:scale-95 touch-manipulation transition-[background-color,transform] cursor-pointer ${
            isPlaying ? 'bg-[#0099ff] hover:bg-[#0077d4]' : 'bg-[#0b0d10] hover:bg-neutral-800'
          }`}
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5 fill-current translate-x-[1px]" aria-hidden="true" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-[var(--ink)] leading-tight">
            {track.title}
          </p>
          <p className="truncate text-[10.5px] text-[var(--ink-faint)] leading-tight mt-0.5 tabular-nums">
            {pick(track.vibe)}
          </p>
        </div>

        {/* Clickable 3-track indicator dots with comfortable touch hitbox */}
        <div className="flex items-center shrink-0">
          {VINYL_TRACKS.map((t, idx) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTrackIndex(idx)}
              aria-label={pick({
                en: `Switch to ${t.title}`,
                id: `Ganti ke ${t.title}`,
              })}
              className="inline-flex items-center justify-center py-2 px-0.5 touch-manipulation cursor-pointer"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-200 ${
                  idx === trackIndex
                    ? 'w-4 bg-[#0099ff]'
                    : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </SpotlightCard>
  );
}
