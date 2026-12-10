import { ArrowUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLang } from '@/context/LangContext';
import { INK_PALETTES, useInk } from '@/context/InkContext';

export function Footer() {
  const { pick } = useLang();
  const { ink, setInk } = useInk();

  return (
    <footer className="border-t border-[var(--line-faded)] bg-white px-4 sm:px-8 py-8 mt-16">
      <div className="mx-auto max-w-[1200px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs sm:text-base text-[var(--ink-muted)]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="font-medium text-[var(--ink)]">&copy; {new Date().getFullYear()} Satria</span>
          <span>{pick({ en: 'Built with React, TypeScript, and Canvas 2D.', id: 'Dibangun dengan React, TypeScript, dan Canvas 2D.' })}</span>
          <a
            href="/llms.txt"
            className="font-mono-tech text-xs underline underline-offset-4 hover:text-[var(--ink)]"
          >
            llms.txt
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Sky Ink Theme Switcher */}
          <div className="flex items-center gap-1.5" role="group" aria-label={pick({ en: 'Sky palette', id: 'Palet langit' })}>
            <span className="text-xs text-[var(--ink-faint)] mr-1">
              {pick({ en: 'Sky:', id: 'Langit:' })}
            </span>
            {INK_PALETTES.map((p) => {
              const active = ink === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setInk(p.id)}
                  aria-pressed={active}
                  aria-label={`${p.label} sky palette`}
                  className={`h-7 px-2.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 border transition-colors ${
                    active
                      ? 'border-[var(--ink)] bg-slate-100 text-[var(--ink)]'
                      : 'border-[var(--line-faded)] bg-white text-[var(--ink-muted)] hover:border-[var(--line-strong)]'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: p.swatch }}
                    aria-hidden="true"
                  />
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>

          <Link
            to="/about"
            className="rounded-full px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-slate-100 transition-colors"
          >
            {pick({ en: 'About', id: 'Tentang' })}
          </Link>

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label={pick({ en: 'Scroll back to top', id: 'Kembali ke atas' })}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--line-faded)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-slate-100 transition-colors"
          >
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{pick({ en: 'Top', id: 'Atas' })}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
