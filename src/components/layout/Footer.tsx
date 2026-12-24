import { ArrowUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLang } from '@/context/LangContext';

export function Footer() {
  const { pick } = useLang();

  return (
    <footer className="border-t border-[var(--line-faded)] bg-white px-4 sm:px-8 py-6 mt-6">
      <div className="mx-auto max-w-[1200px] flex items-center justify-end gap-2">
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
    </footer>
  );
}
