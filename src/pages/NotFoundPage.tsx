import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { PageTransition } from '@/components/layout/PageTransition';

export function NotFoundPage() {
  const { pick } = useLang();

  return (
    <PageTransition>
      <div className="mx-auto max-w-[720px] px-4 sm:px-8 pt-36 pb-24 text-center">
        <p className="text-xs font-semibold tracking-wider text-[#0077d4] tabular-nums">404</p>
        <h1 className="mt-2 font-display italic text-6xl text-[var(--ink)]">
          {pick({ en: 'Page not found', id: 'Halaman tidak ditemukan' })}
        </h1>
        <p className="mt-3 text-base text-[var(--ink-muted)]">
          {pick({
            en: 'The page you requested does not exist or has moved.',
            id: 'Halaman yang Anda cari tidak tersedia atau telah dipindahkan.',
          })}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0b0d10] px-5 py-2.5 text-base font-medium text-white hover:bg-neutral-800 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{pick({ en: 'Return home', id: 'Kembali ke beranda' })}</span>
        </Link>
      </div>
    </PageTransition>
  );
}
