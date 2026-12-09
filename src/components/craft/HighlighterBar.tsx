import { useEffect } from 'react';
import { Eraser, Highlighter } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { useHighlighter, type HighlightPalette } from '@/hooks/useHighlighter';

const SWATCHES: Array<{ id: HighlightPalette; color: string; label: string }> = [
  { id: 'mild', color: '#bce6ff', label: 'Sky' },
  { id: 'fluorescent', color: '#fff14d', label: 'Marker' },
  { id: 'calm', color: '#d9f99d', label: 'Mint' },
];

export function HighlighterBar() {
  const { pick } = useLang();
  const {
    supported,
    hasSelection,
    markedCount,
    applyHighlight,
    clearHighlights,
    dismissSelection,
  } = useHighlighter();

  useEffect(() => {
    if (!hasSelection) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissSelection();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hasSelection, dismissSelection]);

  if (!supported || (!hasSelection && markedCount === 0)) return null;

  return (
    <div
      role="region"
      aria-label={pick({ en: 'Text highlighter controls', id: 'Kontrol penstabilo teks' })}
      className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full border border-[var(--line-strong)] bg-white/95 px-3 py-1.5 shadow-md"
    >
      <Highlighter className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
      {hasSelection ? (
        <>
          <span className="text-xs font-medium text-[var(--ink)]">
            {pick({ en: 'Highlight:', id: 'Tandai:' })}
          </span>
          {SWATCHES.map((sw) => (
            <button
              key={sw.id}
              type="button"
              onClick={() => applyHighlight(sw.id)}
              aria-label={pick({
                en: `Highlight selection in ${sw.label}`,
                id: `Tandai teks dengan warna ${sw.label}`,
              })}
              className="h-6 w-6 rounded-full border border-black/15 transition-transform hover:scale-110"
              style={{ backgroundColor: sw.color }}
            />
          ))}
        </>
      ) : (
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          {markedCount} {pick({ en: 'marked', id: 'ditandai' })}
        </span>
      )}
      {markedCount > 0 && (
        <button
          type="button"
          onClick={clearHighlights}
          aria-label={pick({ en: 'Clear text highlights', id: 'Hapus semua tanda stabilo' })}
          className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-[var(--ink)] hover:bg-slate-200 transition-colors"
        >
          <Eraser className="h-3 w-3" aria-hidden="true" />
          <span>{pick({ en: 'Clear', id: 'Hapus' })}</span>
        </button>
      )}
    </div>
  );
}
