import { useCallback, useEffect, useState } from 'react';

export type HighlightPalette = 'fluorescent' | 'mild' | 'calm';

const HIGHLIGHT_NAMES: Record<HighlightPalette, string> = {
  fluorescent: 'satria-fluorescent',
  mild: 'satria-mild',
  calm: 'satria-calm',
};

export function useHighlighter() {
  const [supported] = useState(() => typeof CSS !== 'undefined' && 'highlights' in CSS);
  const [palette, setPalette] = useState<HighlightPalette>('mild');
  const [pendingRange, setPendingRange] = useState<Range | null>(null);
  const [markedCount, setMarkedCount] = useState(0);

  const syncHighlights = useCallback(
    (rangesByPalette: Record<HighlightPalette, Range[]>) => {
      if (!supported) return;
      const cssHighlights = (CSS as unknown as { highlights: Map<string, Highlight> }).highlights;
      (Object.keys(HIGHLIGHT_NAMES) as HighlightPalette[]).forEach((key) => {
        const list = rangesByPalette[key];
        if (list.length > 0 && typeof Highlight !== 'undefined') {
          cssHighlights.set(HIGHLIGHT_NAMES[key], new Highlight(...list));
        } else {
          cssHighlights.delete(HIGHLIGHT_NAMES[key]);
        }
      });
    },
    [supported],
  );

  const [, setStore] = useState<Record<HighlightPalette, Range[]>>({
    fluorescent: [],
    mild: [],
    calm: [],
  });

  useEffect(() => {
    if (!supported) return;

    const handleMouseUp = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setPendingRange(null);
        return;
      }
      const text = sel.toString().trim();
      if (text.length < 3) {
        setPendingRange(null);
        return;
      }
      const range = sel.getRangeAt(0);
      const containerEl =
        range.commonAncestorContainer instanceof Element
          ? range.commonAncestorContainer
          : range.commonAncestorContainer.parentElement;
      if (containerEl?.closest('input, textarea, button, a, nav')) {
        setPendingRange(null);
        return;
      }
      setPendingRange(range.cloneRange());
    };

    document.addEventListener('pointerup', handleMouseUp);
    return () => document.removeEventListener('pointerup', handleMouseUp);
  }, [supported]);

  const applyHighlight = useCallback(
    (chosenPalette: HighlightPalette = palette) => {
      if (!pendingRange || !supported) return;
      setPalette(chosenPalette);
      setStore((prev) => {
        const next: Record<HighlightPalette, Range[]> = {
          ...prev,
          [chosenPalette]: [...prev[chosenPalette], pendingRange],
        };
        syncHighlights(next);
        setMarkedCount(next.fluorescent.length + next.mild.length + next.calm.length);
        return next;
      });
      window.getSelection()?.removeAllRanges();
      setPendingRange(null);
    },
    [palette, pendingRange, supported, syncHighlights],
  );

  const clearHighlights = useCallback(() => {
    const empty: Record<HighlightPalette, Range[]> = {
      fluorescent: [],
      mild: [],
      calm: [],
    };
    setStore(empty);
    syncHighlights(empty);
    setMarkedCount(0);
    setPendingRange(null);
  }, [syncHighlights]);

  return {
    supported,
    palette,
    hasSelection: Boolean(pendingRange),
    markedCount,
    applyHighlight,
    clearHighlights,
    dismissSelection: () => setPendingRange(null),
  };
}
