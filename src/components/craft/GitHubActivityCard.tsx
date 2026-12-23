import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import {
  GITHUB_CONTRIBUTIONS_SNAPSHOT,
  GITHUB_USERNAME,
  type ContributionTuple,
} from '@/data/githubSnapshot';
import { emitKnightPatrol } from '@/data/pixelWorld';
import { KnightTrainingCamp } from './KnightTrainingCamp';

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
}

const LEVEL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'var(--bg-subtle)',
  1: 'var(--sky-pale)',
  2: 'var(--sky-mid)',
  3: 'var(--sky-deep)',
  4: 'var(--ink)',
};

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function parseUtcDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

function formatDayLabel(iso: string, lang: 'en' | 'id'): string {
  const dt = parseUtcDate(iso);
  const months = lang === 'id' ? MONTHS_ID : MONTHS_EN;
  const day = dt.getUTCDate();
  const mon = months[dt.getUTCMonth()];
  const yr = dt.getUTCFullYear();
  return lang === 'id' ? `${day} ${mon} ${yr}` : `${mon} ${day}, ${yr}`;
}

function formatShortDate(iso: string, lang: 'en' | 'id'): string {
  const dt = parseUtcDate(iso);
  const months = lang === 'id' ? MONTHS_ID : MONTHS_EN;
  return `${months[dt.getUTCMonth()]} ${dt.getUTCDate()}`;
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
  const heatmapWrapRef = useRef<HTMLDivElement | null>(null);
  const [days, setDays] = useState<ContributionDay[]>(() =>
    tuplesToDays(GITHUB_CONTRIBUTIONS_SNAPSHOT),
  );
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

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

  const handleInspect = (cell: ContributionDay, target: HTMLButtonElement) => {
    const wrap = heatmapWrapRef.current;
    if (!wrap) return;
    const cellRect = target.getBoundingClientRect();
    const wrapRect = wrap.getBoundingClientRect();
    const rawX = cellRect.left - wrapRect.left + cellRect.width / 2;
    const clampedX = Math.min(Math.max(rawX, 92), Math.max(92, wrapRect.width - 92));
    const y = cellRect.top - wrapRect.top - 10;
    setTooltip({ day: cell, x: clampedX, y });
    setTooltipOpen(true);
  };

  const handleClearInspect = () => {
    setTooltipOpen(false);
  };

  const handleSelectCell = (
    cell: ContributionDay,
    target: HTMLButtonElement,
    weekIndex: number,
  ) => {
    setSelectedDate((prev) => (prev === cell.date ? null : cell.date));
    const cellRect = target.getBoundingClientRect();
    emitKnightPatrol({
      clientX: cellRect.left + cellRect.width / 2,
      clientY: cellRect.top,
      weekIndex,
    });
  };

  // Build Sunday-aligned weekly columns + month labels + telemetry stats
  const { weeks, monthLabels, totalCount, currentStreak, bestDay } = useMemo(() => {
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

    const months = lang === 'id' ? MONTHS_ID : MONTHS_EN;
    const labels: Array<{ colIndex: number; label: string }> = [];
    let lastMonth = -1;
    cols.forEach((col, colIndex) => {
      const firstValid = col.find((c): c is ContributionDay => c !== null);
      if (!firstValid) return;
      const m = parseUtcDate(firstValid.date).getUTCMonth();
      if (m !== lastMonth) {
        if (labels.length === 0 || colIndex - labels[labels.length - 1].colIndex >= 3) {
          labels.push({ colIndex, label: months[m] });
        }
        lastMonth = m;
      }
    });

    return {
      weeks: cols,
      monthLabels: labels,
      totalCount: total,
      currentStreak: streak,
      bestDay: peak,
    };
  }, [days, lang]);

  return (
    <div className="relative">
      <KnightTrainingCamp currentStreak={currentStreak} />

      <div className="relative overflow-hidden rounded-[28px] border border-[var(--line-faded)] bg-white p-6 sm:p-10 lg:p-12 shadow-[0_12px_40px_rgba(11,13,16,0.04)]">
        {/* Header row */}
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display italic font-medium text-4xl sm:text-6xl leading-[1.02] tracking-tight text-[var(--ink)]">
            {pick({ en: 'Shipping in public.', id: 'Konsisten menulis kode.' })}
          </h2>

          <a
            href={`https://github.com/${GITHUB_USERNAME}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--line-strong)] bg-white px-4 py-2 font-mono-tech text-xs font-medium text-[var(--ink)] hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <span>@{GITHUB_USERNAME}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        {/* Telemetry metrics row */}
        <div className="relative z-10 mt-7 grid grid-cols-3 gap-4 sm:gap-8 border-y border-[var(--line-faded)] py-5">
          <div>
            <span className="block font-mono-tech text-xs uppercase tracking-wider text-[var(--ink-faint)]">
              {pick({ en: 'Last 12 months', id: '12 bulan terakhir' })}
            </span>
            <span className="mt-1 block text-2xl sm:text-4xl font-semibold tracking-tight text-[var(--ink)] tabular-nums">
              {totalCount}
            </span>
          </div>

          <div>
            <span className="block font-mono-tech text-xs uppercase tracking-wider text-[var(--ink-faint)]">
              {pick({ en: 'Current streak', id: 'Streak aktif' })}
            </span>
            <span className="mt-1 block text-2xl sm:text-4xl font-semibold tracking-tight text-[var(--ink)] tabular-nums">
              {currentStreak}
              <span className="ml-1 font-mono-tech text-xs font-normal text-[var(--ink-muted)]">
                {pick({ en: 'days', id: 'hari' })}
              </span>
            </span>
          </div>

          <div>
            <span className="block font-mono-tech text-xs uppercase tracking-wider text-[var(--ink-faint)]">
              {pick({ en: 'Peak day', id: 'Hari terpadat' })}
            </span>
            <span className="mt-1 block text-2xl sm:text-4xl font-semibold tracking-tight text-[var(--ink)] tabular-nums">
              {bestDay ? bestDay.count : 0}
              {bestDay && bestDay.count > 0 && (
                <span className="ml-1.5 hidden sm:inline font-mono-tech text-xs font-normal text-[var(--ink-muted)]">
                  {formatShortDate(bestDay.date, lang)}
                </span>
              )}
            </span>
          </div>
        </div>

        {/* 52-Week Contribution Heatmap */}
        <div ref={heatmapWrapRef} className="relative z-10 mt-7">
          {tooltip && (
            <div
              role="tooltip"
              aria-hidden={!tooltipOpen}
              className="gh-tooltip absolute left-0 top-0 z-30 whitespace-nowrap rounded-lg bg-[#0b0d10] px-2.5 py-1.5 font-mono-tech text-xs text-white shadow-[0_8px_24px_rgba(11,13,16,0.18)] tabular-nums"
              style={{
                opacity: tooltipOpen ? 1 : 0,
                transform: tooltipOpen
                  ? `translate3d(${tooltip.x.toFixed(1)}px, ${tooltip.y.toFixed(1)}px, 0) translate(-50%, -100%)`
                  : `translate3d(${tooltip.x.toFixed(1)}px, ${(tooltip.y + 3).toFixed(1)}px, 0) translate(-50%, -100%)`,
              }}
            >
              <span className="font-semibold text-[var(--sky-pale)]">{tooltip.day.count}</span>{' '}
              {pick({
                en: tooltip.day.count === 1 ? 'contribution' : 'contributions',
                id: 'kontribusi',
              })}{' '}
              · {formatDayLabel(tooltip.day.date, lang)}
            </div>
          )}

          <div className="no-scrollbar overflow-x-auto px-1 py-1.5">
            <div className="min-w-[600px] md:min-w-0">
              {/* Month labels aligned to week columns */}
              <div className="relative mb-2 ml-8 h-4">
                {monthLabels.map((m) => (
                  <span
                    key={`${m.colIndex}-${m.label}`}
                    className="absolute top-0 font-mono-tech text-xs text-[var(--ink-faint)]"
                    style={{ left: `${(m.colIndex / Math.max(1, weeks.length)) * 100}%` }}
                  >
                    {m.label}
                  </span>
                ))}
              </div>

              <div className="flex items-stretch gap-2">
                {/* Day-of-week markers */}
                <div className="grid grid-rows-7 gap-[3px] w-6 shrink-0 font-mono-tech text-xs text-[var(--ink-faint)] leading-none">
                  <span />
                  <span className="self-center">{lang === 'id' ? 'Sen' : 'Mon'}</span>
                  <span />
                  <span className="self-center">{lang === 'id' ? 'Rab' : 'Wed'}</span>
                  <span />
                  <span className="self-center">{lang === 'id' ? 'Jum' : 'Fri'}</span>
                  <span />
                </div>

                {/* Clean 52-week grid */}
                <div
                  className="grid flex-1 gap-[3px]"
                  style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
                  onMouseLeave={handleClearInspect}
                >
                  {weeks.map((col, wIdx) => (
                    <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                      {col.map((cell, dIdx) => {
                        if (!cell) {
                          return (
                            <span key={dIdx} className="aspect-square w-full" aria-hidden="true" />
                          );
                        }
                        const isSelected = selectedDate === cell.date;
                        const label = `${cell.count} ${pick({
                          en: cell.count === 1 ? 'contribution' : 'contributions',
                          id: 'kontribusi',
                        })} · ${formatDayLabel(cell.date, lang)}`;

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
                            className={`gh-cell aspect-square w-full rounded-[3px] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--sky-deep)] ${
                              isSelected ? 'is-selected' : ''
                            }`}
                            style={{
                              backgroundColor: LEVEL_COLORS[cell.level],
                              boxShadow: isSelected
                                ? '0 0 0 1.5px var(--ink)'
                                : cell.level === 0
                                  ? 'inset 0 0 0 1px rgba(11, 13, 16, 0.06)'
                                  : 'none',
                            }}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Clean right-aligned legend */}
          <div className="mt-3 flex justify-end font-mono-tech text-xs">
            <div className="inline-flex items-center gap-1.5 text-[var(--ink-faint)]">
              <span>{pick({ en: 'Less', id: 'Sedikit' })}</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span
                  key={lvl}
                  aria-hidden="true"
                  className="inline-block h-3 w-3 rounded-[3px]"
                  style={{
                    backgroundColor: LEVEL_COLORS[lvl],
                    boxShadow: lvl === 0 ? 'inset 0 0 0 1px rgba(11, 13, 16, 0.08)' : 'none',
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
