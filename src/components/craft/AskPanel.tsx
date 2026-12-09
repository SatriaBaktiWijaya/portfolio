import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { FAQ_ITEMS, type FaqEntry } from '@/data/faq';

export function AskPanel() {
  const { pick } = useLang();
  const [selected, setSelected] = useState<FaqEntry>(FAQ_ITEMS[0]);
  const [status, setStatus] = useState<'ready' | 'thinking'>('ready');

  useEffect(() => {
    if (status !== 'thinking') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay = reduced ? 0 : 280;
    const timer = window.setTimeout(() => {
      setStatus('ready');
    }, delay);
    return () => window.clearTimeout(timer);
  }, [status]);

  const handleSelect = (item: FaqEntry) => {
    if (item.id === selected.id && status === 'ready') return;
    setSelected(item);
    setStatus('thinking');
  };

  return (
    <div className="rounded-2xl border border-[var(--line-faded)] bg-[var(--bg-subtle)] p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="text-base font-semibold text-[var(--ink)]">
            {pick({ en: 'Ask about my work', id: 'Tanya seputar cara kerja saya' })}
          </h3>
          <p className="text-sm text-[var(--ink-muted)] mt-0.5">
            {pick({
              en: 'Pick a question below to explore stack choices, workflow, and availability.',
              id: 'Pilih salah satu pertanyaan di bawah untuk melihat stack, alur kerja, dan ketersediaan.',
            })}
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleSelect(FAQ_ITEMS[0])}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line-faded)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--line-strong)] transition-colors min-h-[36px]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{pick({ en: 'Reset', id: 'Ulang' })}</span>
        </button>
      </div>

      {/* Staggered question pills */}
      <ul className="flex flex-wrap gap-2 list-none p-0 m-0" aria-label="Questions">
        {FAQ_ITEMS.map((item, idx) => {
          const isActive = selected.id === item.id;
          return (
            <li
              key={item.id}
              className="ask-pill-item"
              style={{ ['--i' as string]: idx }}
            >
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelect(item)}
                className={`min-h-[40px] rounded-full px-4 py-2 text-left text-xs sm:text-sm font-medium transition-all active:scale-[0.98] ${
                  isActive
                    ? 'bg-[#0b0d10] text-white shadow-xs'
                    : 'bg-white text-[var(--ink-muted)] border border-[var(--line-faded)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]'
                }`}
              >
                {pick(item.question)}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Response surface */}
      <div
        aria-live="polite"
        className="mt-6 rounded-xl border border-[var(--line-faded)] bg-white p-5 sm:p-6 min-h-[140px] flex flex-col justify-between"
      >
        {status === 'thinking' ? (
          <div className="flex items-center gap-2 text-sm text-[var(--ink-muted)] my-auto">
            <span className="inline-block h-2 w-2 rounded-full bg-[var(--sky-deep)] animate-pulse" aria-hidden="true" />
            <span>{pick({ en: 'Fetching note...', id: 'Menyiapkan jawaban...' })}</span>
          </div>
        ) : (
          <>
            <div>
              <p className="text-xs font-mono-tech uppercase tracking-wider text-[var(--ink-faint)] mb-2">
                {pick(selected.question)}
              </p>
              <p className="text-sm sm:text-base leading-relaxed text-[var(--ink)]">
                {pick(selected.answer)}
              </p>
            </div>
            {selected.actionTo && selected.actionLabel && (
              <div className="mt-4 pt-3 border-t border-[var(--line-faded)]">
                <Link
                  to={selected.actionTo}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0077e6] hover:underline underline-offset-4"
                >
                  <span>{pick(selected.actionLabel)}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
