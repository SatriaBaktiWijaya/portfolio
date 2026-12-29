import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { BlurText } from '@/components/reactbits/BlurText';
import { CountUp } from '@/components/reactbits/CountUp';
import {
  GITHUB_CONTRIBUTIONS_SNAPSHOT,
  GITHUB_USERNAME,
  type ContributionTuple,
} from '@/data/githubSnapshot';
import { emitKnightPatrol } from '@/data/pixelWorld';
import { KnightTrainingCamp } from './KnightTrainingCamp';
import { FloatingIslandCanvas } from './FloatingIslandUnderside';
import {
  generateIslandPlants,
  IslandFloraOverlay,
  type IslandPlant,
} from './IslandFloraOverlay';

interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

interface ContributionsApiResponse {
  contributions?: Array<{
    date: string;
    count: number;
    level: number;
  }>;
}

interface TooltipState {
  day: ContributionDay;
  x: number;
  y: number;
  isPeak: boolean;
}

// Harmonious 5-step Sky-to-Twilight Blue ramp (zero harsh solid black)
const LEVEL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: '#eef5fb',
  1: 'var(--sky-pale)',
  2: 'var(--sky-mid)',
  3: 'var(--sky-deep)',
  4: 'var(--sky-twilight)',
};

const TILE_LIFT: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: '0px',
  1: '-1px',
  2: '-2px',
  3: '-3px',
  4: '-4px',
};

const TILE_SHADOWS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'inset 0 0 0 1px rgba(11, 46, 89, 0.11)',
  1: '0 2px 0 var(--sky-mid), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
  2: '0 3px 0 var(--sky-deep), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
  3: '0 4px 0 var(--sky-twilight), inset 0 1px 0 rgba(188, 230, 255, 0.55)',
  4: '0 5px 0 color-mix(in srgb, var(--sky-twilight) 65%, #040c18), inset 0 1px 0 rgba(188, 230, 255, 0.35)',
};

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function parseUtcDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

function formatShortDate(iso: string, lang: 'en' | 'id'): string {
  const dt = parseUtcDate(iso);
  const months = lang === 'id' ? MONTHS_ID : MONTHS_EN;
  return lang === 'id'
    ? `${dt.getUTCDate()} ${months[dt.getUTCMonth()]}`
    : `${months[dt.getUTCMonth()]} ${dt.getUTCDate()}`;
}

function tuplesToDays(tuples: ContributionTuple[]): ContributionDay[] {
  return tuples.map(([date, count, level]) => ({ date, count, level }));
}

function clampLevel(lvl: number): 0 | 1 | 2 | 3 | 4 {
  if (lvl <= 0) return 0;
  if (lvl === 1) return 1;
  if (lvl === 2) return 2;
  if (lvl === 3) return 3;
  return 4;
}

export function GitHubActivityCard() {
  const { lang, pick } = useLang();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const plateauRef = useRef<HTMLDivElement | null>(null);
  const scrollWrapRef = useRef<HTMLDivElement | null>(null);

  const [days, setDays] = useState<ContributionDay[]>(() =>
    tuplesToDays(GITHUB_CONTRIBUTIONS_SNAPSHOT),
  );
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [plants, setPlants] = useState<IslandPlant[]>([]);
  const [settleRev, setSettleRev] = useState(0);
  const [isCompact, setIsCompact] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false,
  );
  const floraWaveRef = useRef(0);
  const floraTimerRef = useRef<number | null>(null);
  const plantCountRef = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = (e: MediaQueryListEvent) => setIsCompact(e.matches);
    setIsCompact(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onSettle = () => setSettleRev((n) => n + 1);
    window.addEventListener('app:page-mounted', onSettle);
    window.addEventListener('app:preloader-done', onSettle);
    return () => {
      window.removeEventListener('app:page-mounted', onSettle);
      window.removeEventListener('app:preloader-done', onSettle);
      if (floraTimerRef.current !== null) window.clearTimeout(floraTimerRef.current);
    };
  }, []);

  // Hydrate live contributions on mount (graceful fallback to real snapshot)
  useEffect(() => {
    const controller = new AbortController();

    fetch(`https://github-contributions-api.jogruber.de/v4/${GITHUB_USERNAME}?y=last`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ContributionsApiResponse | null) => {
        if (!data?.contributions?.length) return;
        const parsed: ContributionDay[] = data.contributions.map((item) => ({
          date: item.date,
          count: item.count,
          level: clampLevel(item.level),
        }));
        setDays(parsed);
      })
      .catch(() => {
        // Keep snapshot silently when offline or unreachable
      });

    return () => controller.abort();
  }, []);

  // Build Sunday-aligned weekly columns + telemetry stats
  const { weeks, totalCount, currentStreak, bestDay } = useMemo(() => {
    const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
    const total = sorted.reduce((acc, d) => acc + d.count, 0);

    let peak: ContributionDay | null = null;
    for (const d of sorted) {
      if (!peak || d.count > peak.count) peak = d;
    }

    let streak = 0;
    let idx = sorted.length - 1;
    if (idx >= 0 && sorted[idx].count === 0) {
      idx -= 1;
    }
    while (idx >= 0 && sorted[idx].count > 0) {
      streak += 1;
      idx -= 1;
    }

    const padded: Array<ContributionDay | null> = [];
    if (sorted.length > 0) {
      const startDow = parseUtcDate(sorted[0].date).getUTCDay();
      for (let i = 0; i < startDow; i++) padded.push(null);
      for (const d of sorted) padded.push(d);
    }

    const cols: Array<Array<ContributionDay | null>> = [];
    for (let i = 0; i < padded.length; i += 7) {
      const slice = padded.slice(i, i + 7);
      while (slice.length < 7) slice.push(null);
      cols.push(slice);
    }

    return {
      weeks: cols,
      totalCount: total,
      currentStreak: streak,
      bestDay: peak,
    };
  }, [days]);

  // Mobile displays the most recent 18 weeks (~4 months) cleanly with zero horizontal scrollbar
  const { displayWeeks, displayMonthLabels } = useMemo(() => {
    const sliced = isCompact ? weeks.slice(-18) : weeks;
    const months = lang === 'id' ? MONTHS_ID : MONTHS_EN;
    const labels: Array<{ colIndex: number; label: string }> = [];
    const minColGap = isCompact ? 3 : 2;
    const rightGuard = isCompact ? 2 : 1;

    sliced.forEach((col, colIndex) => {
      if (colIndex === 0) {
        const firstOfMonth = col.find(
          (c): c is ContributionDay => c !== null && parseUtcDate(c.date).getUTCDate() === 1,
        );
        const firstValid = firstOfMonth ?? col.find((c): c is ContributionDay => c !== null);
        if (firstValid) {
          const m = parseUtcDate(firstValid.date).getUTCMonth();
          labels.push({ colIndex: 0, label: months[m] });
        }
        return;
      }

      if (colIndex > sliced.length - rightGuard) return;

      const firstOfMonth = col.find(
        (c): c is ContributionDay => c !== null && parseUtcDate(c.date).getUTCDate() === 1,
      );
      if (!firstOfMonth) return;

      const m = parseUtcDate(firstOfMonth.date).getUTCMonth();
      const prev = labels[labels.length - 1];
      if (!prev) {
        labels.push({ colIndex, label: months[m] });
      } else if (colIndex - prev.colIndex >= minColGap) {
        labels.push({ colIndex, label: months[m] });
      } else if (prev.colIndex === 0) {
        labels[0] = { colIndex, label: months[m] };
      }
    });

    return { displayWeeks: sliced, displayMonthLabels: labels };
  }, [weeks, isCompact, lang]);

  // On narrow tablet viewports where 52 weeks scroll horizontally, start on recent months (Oct-Dec)
  useEffect(() => {
    const el = scrollWrapRef.current;
    if (!el) return;
    if (!isCompact && el.scrollWidth > el.clientWidth) {
      el.scrollLeft = el.scrollWidth - el.clientWidth;
    } else {
      el.scrollLeft = 0;
    }
  }, [displayWeeks.length, isCompact]);

  const handleInspect = (cell: ContributionDay, target: HTMLButtonElement) => {
    const wrap = plateauRef.current;
    if (!wrap) return;
    const cellRect = target.getBoundingClientRect();
    const wrapRect = wrap.getBoundingClientRect();
    const scaleX = wrap.clientWidth > 0 && wrapRect.width > 0.01 ? wrapRect.width / wrap.clientWidth : 1;
    const scaleY = wrap.clientHeight > 0 && wrapRect.height > 0.01 ? wrapRect.height / wrap.clientHeight : 1;
    const safeScaleX = scaleX > 0.01 ? scaleX : 1;
    const safeScaleY = scaleY > 0.01 ? scaleY : 1;
    const wrapW = wrap.clientWidth || wrapRect.width;
    const rawX = (cellRect.left - wrapRect.left + cellRect.width / 2) / safeScaleX;
    const clampedX = Math.min(Math.max(rawX, 100), Math.max(100, wrapW - 100));
    const y = (cellRect.top - wrapRect.top) / safeScaleY - 10;
    const isPeak = Boolean(bestDay && bestDay.count > 0 && cell.date === bestDay.date);
    setTooltip({ day: cell, x: clampedX, y, isPeak });
    setTooltipOpen(true);
  };

  const handleClearInspect = () => {
    setTooltipOpen(false);
  };

  const syncGardenCount = (targetCount: number, seedBase: number) => {
    if (floraTimerRef.current !== null) {
      window.clearTimeout(floraTimerRef.current);
      floraTimerRef.current = null;
    }

    const nextCount = Math.max(0, Math.min(120, Math.round(targetCount)));
    const prevCount = plantCountRef.current;
    plantCountRef.current = nextCount;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Target is 0: retract every active plant cleanly
    if (nextCount === 0) {
      if (prevCount === 0 || prefersReduced) {
        setPlants([]);
        return;
      }
      setPlants((prev) =>
        prev.map((p, i) => ({
          ...p,
          exiting: true,
          delayMs: Math.min((prev.length - 1 - i) * 5, 110),
        })),
      );
      floraTimerRef.current = window.setTimeout(() => {
        setPlants([]);
        floraTimerRef.current = null;
      }, 360);
      return;
    }

    // 2. Going DOWN (e.g. 49 -> 15): only retract the excess plants, keeping the rest standing
    if (nextCount < prevCount) {
      if (prefersReduced) {
        setPlants((prev) => prev.filter((p) => !p.exiting).slice(0, nextCount));
        return;
      }
      setPlants((prev) => {
        const active = prev.filter((p) => !p.exiting);
        return active.map((p, idx) =>
          idx >= nextCount
            ? {
                ...p,
                exiting: true,
                delayMs: Math.min((active.length - 1 - idx) * 6, 120),
              }
            : p,
        );
      });
      floraTimerRef.current = window.setTimeout(() => {
        setPlants((prev) => prev.filter((p) => !p.exiting));
        floraTimerRef.current = null;
      }, 380);
      return;
    }

    // 3. Going UP (e.g. 0 -> 39, or 39 -> 49):
    //    If plants are already up, quickly dip them down and grow a fresh wave of `nextCount` random plants
    floraWaveRef.current += 1;
    const wave = floraWaveRef.current;
    const nextBatch = generateIslandPlants(nextCount, seedBase + wave * 131, wave);

    if (prevCount === 0 || prefersReduced) {
      setPlants(nextBatch);
      return;
    }

    setPlants((prev) =>
      prev.map((p, i) => ({
        ...p,
        exiting: true,
        delayMs: Math.min((prev.length - 1 - i) * 4, 80),
      })),
    );
    floraTimerRef.current = window.setTimeout(() => {
      setPlants(nextBatch);
      floraTimerRef.current = null;
    }, 240);
  };

  const handleSelectCell = (
    cell: ContributionDay,
    target: HTMLButtonElement,
    weekIndex: number,
  ) => {
    const isDeselect = selectedDate === cell.date;
    setSelectedDate(isDeselect ? null : cell.date);

    const cellRect = target.getBoundingClientRect();
    const normalizedWeekIndex = Math.round(
      (weekIndex / Math.max(1, displayWeeks.length - 1)) * Math.max(1, weeks.length - 1),
    );
    emitKnightPatrol({
      clientX: cellRect.left + cellRect.width / 2,
      clientY: cellRect.top,
      weekIndex: normalizedWeekIndex,
    });

    const dateNum = Number(cell.date.replace(/-/g, '')) || 1;
    syncGardenCount(isDeselect ? 0 : cell.count, dateNum);
  };

  return (
    <div className="relative">
      {/* Clean Editorial Header & Telemetry Stats aligned above the Floating Island */}
      <div className="relative z-10 mx-auto max-w-[1160px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display italic font-medium text-4xl sm:text-6xl leading-[1.02] tracking-tight text-[var(--ink)]">
            <BlurText text={pick({ en: 'Shipping in public.', id: 'Konsisten menulis kode.' })} />
          </h2>

          <a
            href={`https://github.com/${GITHUB_USERNAME}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--line-strong)] bg-white px-4 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <span>@{GITHUB_USERNAME}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-5 sm:mt-6 grid grid-cols-3 gap-2 sm:gap-10 sm:border-y sm:border-[var(--line-faded)] py-1 sm:py-5">
          <div className="flex flex-col rounded-2xl border border-[var(--line-faded)] bg-[#f6f8fb] px-2.5 py-2.5 sm:block sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
            <span className="block whitespace-nowrap text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.06em] sm:tracking-[0.08em] text-[var(--ink-faint)]">
              <span className="sm:hidden">{pick({ en: '12M TOTAL', id: '12B TOTAL' })}</span>
              <span className="hidden sm:inline">
                {pick({ en: 'Last 12 months', id: '12 bulan terakhir' })}
              </span>
            </span>
            <span className="mt-1 block text-xl sm:text-4xl font-semibold tracking-tight text-[var(--ink)] tabular-nums leading-tight">
              <CountUp to={totalCount} />
            </span>
          </div>

          <div className="flex flex-col rounded-2xl border border-[var(--line-faded)] bg-[#f6f8fb] px-2.5 py-2.5 sm:block sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
            <span className="block whitespace-nowrap text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.06em] sm:tracking-[0.08em] text-[var(--ink-faint)]">
              <span className="sm:hidden">STREAK</span>
              <span className="hidden sm:inline">
                {pick({ en: 'Current streak', id: 'Streak aktif' })}
              </span>
            </span>
            <span className="mt-1 block text-xl sm:text-4xl font-semibold tracking-tight text-[var(--ink)] tabular-nums leading-tight">
              <CountUp to={currentStreak} />
              <span className="ml-1 sm:ml-1.5 text-xs sm:text-base font-medium tracking-normal text-[var(--ink-muted)]">
                {pick({ en: 'days', id: 'hari' })}
              </span>
            </span>
          </div>

          <div className="flex flex-col rounded-2xl border border-[var(--line-faded)] bg-[#f6f8fb] px-2.5 py-2.5 sm:block sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
            <span className="block whitespace-nowrap text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.06em] sm:tracking-[0.08em] text-[var(--ink-faint)]">
              <span className="sm:hidden">{pick({ en: 'PEAK DAY', id: 'TERPADAT' })}</span>
              <span className="hidden sm:inline">
                {pick({ en: 'Peak day', id: 'Hari terpadat' })}
              </span>
            </span>
            <span className="mt-1 block text-xl sm:text-4xl font-semibold tracking-tight text-[var(--ink)] tabular-nums leading-tight">
              {bestDay ? bestDay.count : 0}
              {bestDay && bestDay.count > 0 && (
                <span className="mt-0.5 sm:mt-0 block sm:inline sm:ml-1.5 text-[11px] sm:text-base font-medium tracking-normal text-[var(--ink-muted)]">
                  {formatShortDate(bestDay.date, lang)}
                </span>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* 3D Perspective Floating Sky Island Stage + Sleek Sculpted Cliff Bottom */}
      <div
        ref={stageRef}
        className="relative mt-5 sm:mt-6 w-full pt-2 pb-[98px] sm:pb-[146px] lg:pb-[162px]"
      >
        {/* 3-Layer Pixel Floating Island: 3D Plateau + Organic Cliff + Detached Fragments + Cloud Wisps */}
        <FloatingIslandCanvas stageRef={stageRef} plateauRef={plateauRef} />

        {/* Pixel plants blooming around the floating island rim matching clicked day count */}
        <IslandFloraOverlay key={settleRev} stageRef={stageRef} plateauRef={plateauRef} plants={plants} />

        {/* Grounded Sky-Blue Knight Training Camp patrolling on the island's back ridge */}
        <KnightTrainingCamp currentStreak={currentStreak} />

        {/* 3D Perspective Contribution Ground inlaid onto the island's clean white plateau */}
        <div
          ref={plateauRef}
          className="relative z-20 mx-auto w-[94%] sm:w-[86%] lg:w-[80%] pt-2.5 sm:pt-3 pb-2.5 sm:pb-3 px-2 sm:px-5"
        >
          {/* Upright 2D Tooltip (kept outside rotated 3D plane so text stays razor sharp) */}
          {tooltip && (
            <div
              role="tooltip"
              aria-hidden={!tooltipOpen}
              className="gh-tooltip absolute left-0 top-0 z-30 whitespace-nowrap rounded-md bg-[var(--sky-twilight)] px-3 py-1.5 text-xs text-white shadow-[0_6px_18px_rgba(11,46,89,0.22)] tabular-nums"
              style={{
                opacity: tooltipOpen ? 1 : 0,
                transform: tooltipOpen
                  ? `translate3d(${tooltip.x.toFixed(1)}px, ${tooltip.y.toFixed(1)}px, 0) translate(-50%, -100%)`
                  : `translate3d(${tooltip.x.toFixed(1)}px, ${(tooltip.y + 3).toFixed(1)}px, 0) translate(-50%, -100%)`,
              }}
            >
              <span className="font-medium text-[var(--sky-pale)]">
                {formatShortDate(tooltip.day.date, lang)}
              </span>{' '}
              ·{' '}
              <span className="font-semibold text-white">{tooltip.day.count}</span>{' '}
              {pick({
                en: tooltip.day.count === 1 ? 'contribution' : 'contributions',
                id: 'kontribusi',
              })}
              {tooltip.isPeak && (
                <span className="ml-2 rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-medium text-[var(--sky-pale)]">
                  ★ {pick({ en: 'Peak day', id: 'Hari terpadat' })}
                </span>
              )}
            </div>
          )}

          <div ref={scrollWrapRef} className="no-scrollbar overflow-x-auto lg:overflow-visible pt-1 pb-2">
            <div className="gh-island-perspective min-w-0 sm:min-w-[680px] lg:min-w-0 px-3 sm:px-7">
              <div className="gh-island-plane">
                {/* Month labels aligned accurately over the visible week columns */}
                <div className="flex items-center gap-1.5 sm:gap-2 mb-1.5 sm:mb-2">
                  <div className="w-7 sm:w-9 shrink-0" aria-hidden="true" />
                  <div className="relative flex-1 h-4">
                    {displayMonthLabels.map((m) => (
                      <span
                        key={`${m.colIndex}-${m.label}`}
                        className="absolute top-0 text-[10px] sm:text-[11px] font-medium text-[var(--ink-muted)] whitespace-nowrap"
                        style={{
                          left: `${(m.colIndex / Math.max(1, displayWeeks.length)) * 100}%`,
                        }}
                      >
                        {m.label}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-stretch gap-1.5 sm:gap-2 py-1 px-0.5">
                  {/* Day-of-week markers with generous left room & crisp contrast */}
                  <div className="grid grid-rows-7 gap-[3px] sm:gap-[4px] w-7 sm:w-9 pr-1.5 sm:pr-2 shrink-0 text-right text-[10px] sm:text-[11px] font-medium text-[var(--ink-muted)] leading-none">
                    <span />
                    <span className="self-center">{lang === 'id' ? 'Sen' : 'Mon'}</span>
                    <span />
                    <span className="self-center">{lang === 'id' ? 'Rab' : 'Wed'}</span>
                    <span />
                    <span className="self-center">{lang === 'id' ? 'Jum' : 'Fri'}</span>
                    <span />
                  </div>

                  {/* 3D extruded pixel terrain tiles (18 recent weeks on phones, 52 weeks on tablet/desktop) */}
                  <div
                    className="grid flex-1 gap-[3px] sm:gap-[4px]"
                    style={{ gridTemplateColumns: `repeat(${displayWeeks.length}, minmax(0, 1fr))` }}
                    onMouseLeave={handleClearInspect}
                  >
                    {displayWeeks.map((col, wIdx) => (
                      <div key={wIdx} className="grid grid-rows-7 gap-[3px] sm:gap-[4px]">
                        {col.map((cell, dIdx) => {
                          if (!cell) {
                            return (
                              <span key={dIdx} className="aspect-square w-full" aria-hidden="true" />
                            );
                          }

                          const isSelected = selectedDate === cell.date;
                          const isPeakDay = Boolean(
                            bestDay && bestDay.count > 0 && cell.date === bestDay.date,
                          );
                          const label = `${formatShortDate(cell.date, lang)} · ${cell.count} ${pick({
                            en: cell.count === 1 ? 'contribution' : 'contributions',
                            id: 'kontribusi',
                          })}${isPeakDay ? ` (${pick({ en: 'Peak day', id: 'Hari terpadat' })})` : ''}`;

                          const baseShadow = TILE_SHADOWS[cell.level];
                          const boxShadow = isSelected
                            ? `0 0 0 1.5px var(--sky-twilight), ${baseShadow}`
                            : isPeakDay
                              ? `0 0 0 1.5px #ffffff, 0 0 0 3px var(--sky-deep), ${baseShadow}`
                              : baseShadow;

                          const tileStyle = {
                            '--tile-lift': TILE_LIFT[cell.level],
                            backgroundColor: LEVEL_COLORS[cell.level],
                            boxShadow,
                          } as CSSProperties;

                          return (
                            <button
                              key={cell.date}
                              type="button"
                              aria-label={label}
                              aria-pressed={isSelected}
                              onMouseEnter={(e) => handleInspect(cell, e.currentTarget)}
                              onFocus={(e) => handleInspect(cell, e.currentTarget)}
                              onBlur={handleClearInspect}
                              onClick={(e) => handleSelectCell(cell, e.currentTarget, wIdx)}
                              className={`gh-cell aspect-square w-full rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--sky-deep)] ${
                                isSelected ? 'is-selected' : ''
                              }`}
                              style={tileStyle}
                            >
                              {isPeakDay && (
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute -top-[6px] left-1/2 h-[3px] w-[3px] -translate-x-1/2 bg-[var(--sky-deep)]"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3D Legend strictly synced with grid colors + subtle mobile range hint */}
          <div className="mt-1.5 px-3 sm:px-0 sm:pr-7 flex items-center justify-between sm:justify-end gap-2 text-xs">
            <span className="sm:hidden text-[11px] font-medium text-[var(--ink-faint)]">
              {pick({ en: 'Last 4 months', id: '4 bulan terakhir' })}
            </span>
            <div className="inline-flex items-center gap-1.5 text-[var(--ink-muted)]">
              <span>{pick({ en: 'Less', id: 'Sedikit' })}</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span
                  key={lvl}
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-[2px]"
                  style={{
                    backgroundColor: LEVEL_COLORS[lvl],
                    boxShadow: TILE_SHADOWS[lvl],
                  }}
                />
              ))}
              <span>{pick({ en: 'More', id: 'Ramai' })}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
