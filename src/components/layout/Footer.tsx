import { ArrowUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLang } from '@/context/LangContext';
import { PROFILE } from '@/data/profile';
import { useContactModal } from '@/components/layout/ContactModal';
import { SatriaKnightMark } from '@/components/craft/SatriaKnightMark';

export function Footer() {
  const { pick } = useLang();
  const { openContact } = useContactModal();

  return (
    <footer className="border-t border-[var(--line-faded)] bg-white px-4 sm:px-8 py-6 mt-6">
      <div className="mx-auto max-w-[1200px] flex flex-wrap items-center justify-between gap-3">
        {/* Left: Brand anchor + quick direct links (zero copyright clutter) */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <Link
            to="/"
            aria-label="Satria home"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink)] hover:bg-slate-100 transition-colors mr-1"
          >
            <SatriaKnightMark size={19} />
          </Link>

          <button
            type="button"
            onClick={openContact}
            className="rounded-full px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-slate-100 transition-colors"
          >
            Email
          </button>

          <a
            href={PROFILE.linkedin}
            target="_blank"
            rel="noreferrer"
            className="rounded-full px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-slate-100 transition-colors"
          >
            LinkedIn
          </a>

          <a
            href={PROFILE.github}
            target="_blank"
            rel="noreferrer"
            className="rounded-full px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-slate-100 transition-colors"
          >
            GitHub
          </a>

          {PROFILE.cvUrl && (
            <a
              href={PROFILE.cvUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-full px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-slate-100 transition-colors"
            >
              CV
            </a>
          )}

          <Link
            to="/about"
            className="rounded-full px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-slate-100 transition-colors"
          >
            {pick({ en: 'About', id: 'Tentang' })}
          </Link>
        </div>

        {/* Right: Smooth scroll back to top */}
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
