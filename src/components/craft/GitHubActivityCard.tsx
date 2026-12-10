import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, GitCommitHorizontal } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import {
  GITHUB_COMMITS_SNAPSHOT,
  GITHUB_CONTRIBUTIONS_SNAPSHOT,
  GITHUB_USERNAME,
  type CommitEntry,
  type ContributionTuple,
} from '@/data/githubSnapshot';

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

interface GitHubPushEvent {
  type: string;
  created_at: string;
  repo?: { name?: string };
  payload?: {
    commits?: Array<{
      sha?: string;
      message?: string;
    }>;
  };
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
  const [days, setDays] = useState<ContributionDay[]>(() =>
    tuplesToDays(GITHUB_CONTRIBUTIONS_SNAPSHOT),
  );
  const [commits, setCommits] = useState<CommitEntry[]>(GITHUB_COMMITS_SNAPSHOT);
  const [liveSynced, setLiveSynced] = useState(false);
  const [activeDay, setActiveDay] = useState<ContributionDay | null>(null);

  // Hydrate live contributions & recent public commits on mount (graceful fallback to snapshot)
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
        setLiveSynced(true);
      })
      .catch(() => {
        // Keep real snapshot silently when offline or unreachable
      });

    fetch(`https://api.github.com/users/${GITHUB_USERNAME}/events/public?per_page=20`, {
      signal: controller.signal,
      headers: { Accept: 'application/vnd.github+json' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((events: GitHubPushEvent[] | null) => {
        if (!Array.isArray(events)) return;
        const extracted: CommitEntry[] = [];
        for (const ev of events) {
          if (ev.type !== 'PushEvent' || !ev.payload?.commits?.length) continue;
          const fullRepo = ev.repo?.name || `${GITHUB_USERNAME}/portfolio`;
          const shortRepo = fullRepo.includes('/') ? fullRepo.split('/')[1] : fullRepo;
          const dayIso = (ev.created_at || '').slice(0, 10);
          for (let i = ev.payload.commits.length - 1; i >= 0; i--) {
            const c = ev.payload.commits[i];
            if (!c?.sha || !c?.message) continue;
            const firstLine = c.message.split('\n')[0].trim();
            if (!firstLine) continue;
            extracted.push({
              sha: c.sha.slice(0, 7),
              repo: shortRepo,
              message: firstLine,
              date: dayIso,
              url: `https://github.com/${fullRepo}/commit/${c.sha}`,
            });
            if (extracted.length >= 4) break;
          }
          if (extracted.length >= 4) break;
        }
        if (extracted.length > 0) {
          setCommits(extracted);
        }
      })
      .catch(() => {
        // Unauthenticated GitHub API may return 403 rate limit; keep snapshot cleanly
      });

    return () => controller.abort();
  }, []);

  // Build Sunday-aligned weekly columns + month header positions + telemetry stats
  const { weeks, monthLabels, totalCount, currentStreak, bestDay } = useMemo(() => {
    const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
    const total = sorted.reduce((acc, d) => acc + d.count, 0);

    let peak: ContributionDay | null = null;
    for (const d of sorted) {
      if (!peak || d.count > peak.count) peak = d;
    }

    // Trailing streak (if today has 0 so far, allow streak continuing from yesterday)
    let streak = 0;
    let idx = sorted.length - 1;
    if (idx >= 0 && sorted[idx].count === 0) {
      idx -= 1;
    }
    while (idx >= 0 && sorted[idx].count > 0) {
      streak += 1;
      idx -= 1;
    }

    // Pad front so column 0 starts cleanly on Sunday (UTC day 0)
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
        // Avoid crowded label right next to previous month on column 0/1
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
    <div className="relative overflow-hidden rounded-[28px] border border-[var(--line-faded)] bg-white p-6 sm:p-10 lg:p-12 shadow-[0_12px_40px_rgba(11,13,16,0.04)]">
      {/* Subtle theme-reactive sky ambient tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full opacity-55 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, var(--sky-pale) 0%, color-mix(in srgb, var(--sky-mid) 22%, transparent) 55%, transparent 75%)',
        }}
      />

      {/* Header row */}
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-wider text-[var(--ink-faint)]">
            <span
              aria-hidden="true"
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: 'var(--sky-deep)' }}
            />
            <span>
              {pick({ en: 'GitHub Activity', id: 'Aktivitas GitHub' })}
              {liveSynced ? ' · LIVE' : ''}
            </span>
          </div>
          <h2 className="mt-2 font-display italic font-medium text-4xl sm:text-6xl leading-[1.02] tracking-tight text-[var(--ink)]">
            {pick({ en: 'Shipping in public.', id: 'Konsisten menulis kode.' })}
          </h2>
        </div>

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
      <div className="relative z-10 mt-7">
        <div className="overflow-x-auto pb-2">
          <div className="min-w-[680px]">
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

              {/* Weekly columns grid */}
              <div
                className="grid flex-1 gap-[3px]"
                style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
                onMouseLeave={() => setActiveDay(null)}
              >
                {weeks.map((col, wIdx) => (
                  <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                    {col.map((cell, dIdx) => {
                      if (!cell) {
                        return <span key={dIdx} className="aspect-square w-full" aria-hidden="true" />;
                      }
                      const isFocused = activeDay?.date === cell.date;
                      const label = `${cell.count} ${pick({
                        en: cell.count === 1 ? 'contribution' : 'contributions',
                        id: 'kontribusi',
                      })} · ${formatDayLabel(cell.date, lang)}`;

                      return (
                        <button
                          key={cell.date}
                          type="button"
                          aria-label={label}
                          onMouseEnter={() => setActiveDay(cell)}
                          onFocus={() => setActiveDay(cell)}
                          onBlur={() => setActiveDay(null)}
                          className="aspect-square w-full rounded-[3px] transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--sky-deep)]"
                          style={{
                            backgroundColor: LEVEL_COLORS[cell.level],
                            boxShadow:
                              cell.level === 0
                                ? 'inset 0 0 0 1px rgba(11, 13, 16, 0.06)'
                                : isFocused
                                  ? '0 0 0 1.5px var(--ink)'
                                  : 'none',
                            transform: isFocused ? 'scale(1.25)' : 'scale(1)',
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

        {/* Interactive inspection bar + theme-adaptive legend */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 font-mono-tech text-xs">
          <p className="text-[var(--ink-muted)] tabular-nums" aria-live="polite">
            {activeDay ? (
              <>
                <span className="font-semibold text-[var(--ink)]">{activeDay.count}</span>{' '}
                {pick({
                  en: activeDay.count === 1 ? 'contribution on' : 'contributions on',
                  id: 'kontribusi pada',
                })}{' '}
                <span className="text-[var(--ink)]">{formatDayLabel(activeDay.date, lang)}</span>
              </>
            ) : (
              pick({
                en: 'Hover or focus any day square to inspect activity.',
                id: 'Arahkan kursor ke kotak harian untuk melihat detail kontribusi.',
              })
            )}
          </p>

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

      {/* Recent Commits Strip */}
      <div className="relative z-10 mt-8 pt-6 border-t border-[var(--line-faded)]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="font-mono-tech text-xs uppercase tracking-wider text-[var(--ink-faint)]">
            {pick({ en: 'Recent commits', id: 'Commit terbaru' })}
          </span>
          <a
            href={`https://github.com/${GITHUB_USERNAME}?tab=repositories`}
            target="_blank"
            rel="noreferrer"
            className="font-mono-tech text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors"
          >
            {pick({ en: 'View all repos', id: 'Lihat semua repo' })} &rarr;
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {commits.slice(0, 4).map((commit) => (
            <a
              key={`${commit.repo}-${commit.sha}-${commit.message}`}
              href={commit.url}
              target="_blank"
              rel="noreferrer"
              className="group flex flex-col justify-between gap-1.5 rounded-2xl border border-[var(--line-faded)] bg-[var(--bg-subtle)]/75 px-4 py-3 hover:border-[var(--line-strong)] hover:bg-white transition-colors"
            >
              <div className="flex items-center justify-between gap-2 font-mono-tech text-xs text-[var(--ink-faint)] tabular-nums">
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <GitCommitHorizontal
                    className="h-3.5 w-3.5 shrink-0 text-[var(--sky-deep)]"
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium text-[var(--ink-muted)]">
                    {commit.repo}
                  </span>
                  <span className="rounded bg-white px-1.5 py-0.5 text-[var(--ink-faint)] border border-[var(--line-faded)]">
                    {commit.sha}
                  </span>
                </span>
                <span className="shrink-0">{formatShortDate(commit.date, lang)}</span>
              </div>

              <p className="truncate text-base font-medium text-[var(--ink)] group-hover:text-[var(--sky-deep)] transition-colors">
                {commit.message}
              </p>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
