import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type InkId = 'azure' | 'cobalt' | 'teal';

export interface InkPalette {
  id: InkId;
  label: string;
  swatch: string;
}

export const INK_PALETTES: InkPalette[] = [
  { id: 'azure', label: 'Azure', swatch: '#0099ff' },
  { id: 'cobalt', label: 'Cobalt', swatch: '#2563eb' },
  { id: 'teal', label: 'Cerulean', swatch: '#0284c7' },
];

interface InkContextValue {
  ink: InkId;
  setInk: (next: InkId) => void;
}

const STORAGE_KEY = 'satria-ink';

const InkContext = createContext<InkContextValue | null>(null);

export function InkProvider({ children }: { children: ReactNode }) {
  const [ink, setInkState] = useState<InkId>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'cobalt' || saved === 'teal' || saved === 'azure') {
        return saved;
      }
      return 'azure';
    } catch {
      return 'azure';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.ink = ink;
    try {
      localStorage.setItem(STORAGE_KEY, ink);
    } catch {
      // Ignore storage errors
    }
  }, [ink]);

  return (
    <InkContext.Provider value={{ ink, setInk: setInkState }}>
      {children}
    </InkContext.Provider>
  );
}

export function useInk() {
  const ctx = useContext(InkContext);
  if (!ctx) {
    throw new Error('useInk must be used inside InkProvider');
  }
  return ctx;
}
