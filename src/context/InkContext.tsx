import { createContext, useContext, useEffect, type ReactNode } from 'react';

export type InkId = 'azure';

export interface InkPalette {
  id: InkId;
  label: string;
  swatch: string;
}

export const INK_PALETTES: InkPalette[] = [
  { id: 'azure', label: 'Azure', swatch: '#0099ff' },
];

interface InkContextValue {
  ink: InkId;
  setInk: (next: InkId) => void;
}

const STORAGE_KEY = 'satria-ink';

const InkContext = createContext<InkContextValue | null>(null);

export function InkProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.dataset.ink = 'azure';
    try {
      localStorage.setItem(STORAGE_KEY, 'azure');
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <InkContext.Provider value={{ ink: 'azure', setInk: () => {} }}>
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
