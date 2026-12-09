import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { PROFILE } from '@/data/profile';
import { SkyCanvas } from '@/components/craft/SkyCanvas';
import { PageTransition } from '@/components/layout/PageTransition';

export function AboutPage() {
  const { pick } = useLang();

  return (
    <PageTransition>
      <div className="relative overflow-hidden border-b border-[var(--line-faded)] bg-white pt-28 pb-14 px-4 sm:px-8">
        <div className="absolute inset-x-0 top-0 h-44 opacity-50">
          <SkyCanvas seed={88} cell={18} drift={0} edgeOnly />
        </div>

        <div className="relative z-10 mx-auto max-w-[920px]">
          <span className="font-mono-tech text-xs uppercase tracking-wider text-[var(--ink-faint)]">
            {PROFILE.name} · {pick(PROFILE.role)}
          </span>
          <h1
            className="mt-3 font-display italic font-medium tracking-tight text-[var(--ink)]"
            style={{ fontSize: 'clamp(2.5rem, 5.2vw, 4.2rem)' }}
          >
            {pick(PROFILE.about.title)}
          </h1>
        </div>
      </div>

      <div className="mx-auto max-w-[920px] px-4 sm:px-8 py-12 sm:py-16 space-y-14">
        <div className="space-y-5 max-w-[700px]">
          {PROFILE.about.paragraphs.map((p, idx) => (
            <p key={idx} className="text-base sm:text-lg leading-relaxed text-[var(--ink-muted)]">
              {pick(p)}
            </p>
          ))}
        </div>

        <section>
          <h2 className="font-display italic text-3xl text-[var(--ink)] mb-6">
            {pick({ en: 'Core Stack & Capabilities', id: 'Keahlian & Teknologi Inti' })}
          </h2>
          <div className="divide-y divide-[var(--line-faded)] border-y border-[var(--line-faded)]">
            {PROFILE.about.toolkit.map((group) => (
              <div key={group.group.en} className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <h3 className="sm:col-span-4 text-sm font-semibold text-[var(--ink)]">
                  {pick(group.group)}
                </h3>
                <div className="sm:col-span-8 flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <span
                      key={item}
                      className="rounded-md border border-[var(--line-faded)] bg-[var(--bg-subtle)] px-3 py-1 text-xs sm:text-sm font-medium text-[var(--ink)]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="rounded-2xl border border-[var(--line-faded)] bg-[var(--bg-subtle)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--ink)]">
              {pick({ en: 'Want to work together?', id: 'Tertarik berkolaborasi?' })}
            </h2>
            <p className="text-sm text-[var(--ink-muted)] mt-1">
              {pick(PROFILE.availability)}
            </p>
          </div>
          <Link
            to="/#contact"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0b0d10] px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 transition-colors shrink-0"
          >
            <span>{pick(PROFILE.nav.cta)}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </PageTransition>
  );
}
