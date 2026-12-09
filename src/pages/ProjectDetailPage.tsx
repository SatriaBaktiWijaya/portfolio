import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { getProjectBySlug, PROJECTS } from '@/data/projects';
import { SkyCanvas } from '@/components/craft/SkyCanvas';
import { ProjectPreview } from '@/components/craft/ProjectPreviews';
import { PageTransition } from '@/components/layout/PageTransition';

export function ProjectDetailPage() {
  const { slug } = useParams();
  const { pick } = useLang();
  const project = getProjectBySlug(slug);

  if (!project) {
    return (
      <PageTransition>
        <div className="mx-auto max-w-[820px] px-4 sm:px-8 pt-32 pb-20 text-center">
          <h1 className="font-display italic text-5xl text-[var(--ink)]">
            {pick({ en: 'Project not found', id: 'Proyek tidak ditemukan' })}
          </h1>
          <p className="mt-3 text-sm text-[var(--ink-muted)]">
            {pick({
              en: 'The case study URL you opened is unavailable.',
              id: 'Tautan studi kasus yang Anda buka tidak tersedia.',
            })}
          </p>
          <Link
            to="/#work"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0b0d10] px-5 py-2.5 text-sm font-medium text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{pick({ en: 'Back to all projects', id: 'Kembali ke semua proyek' })}</span>
          </Link>
        </div>
      </PageTransition>
    );
  }

  const currentIdx = PROJECTS.findIndex((p) => p.slug === project.slug);
  const nextProject = PROJECTS[(currentIdx + 1) % PROJECTS.length];

  return (
    <PageTransition>
      {/* Subtle framed sky banner */}
      <div className="relative overflow-hidden border-b border-[var(--line-faded)] bg-white pt-28 pb-14 px-4 sm:px-8">
        <div className="absolute inset-x-0 top-0 h-44 opacity-55">
          <SkyCanvas seed={currentIdx * 31 + 17} cell={18} drift={0} edgeOnly />
        </div>

        <div className="relative z-10 mx-auto max-w-[960px]">
          <Link
            to="/#work"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[var(--line-faded)] bg-white px-4 py-1.5 text-xs sm:text-sm font-medium text-[var(--ink)] hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{pick({ en: 'Back to Work', id: 'Kembali ke Karya' })}</span>
          </Link>

          <div className="mt-7 flex flex-wrap items-center gap-2.5 text-xs font-mono-tech text-[var(--ink-faint)]">
            <span>{project.year}</span>
            <span>/</span>
            <span>{pick(project.category)}</span>
            <span>/</span>
            <span>{pick(project.role)}</span>
          </div>

          <h1
            className="mt-3 font-display italic font-medium tracking-tight text-[var(--ink)]"
            style={{ fontSize: 'clamp(2.6rem, 5.5vw, 4.4rem)' }}
          >
            {project.title}
          </h1>

          <p className="mt-4 max-w-[680px] text-base sm:text-lg leading-relaxed text-[var(--ink-muted)]">
            {pick(project.summary)}
          </p>
        </div>
      </div>

      {/* Interactive Showcase & Narrative */}
      <div className="mx-auto max-w-[960px] px-4 sm:px-8 py-12 sm:py-16">
        <div
          className="rounded-3xl border border-[var(--line-faded)] p-4 sm:p-6 mb-12"
          style={{ backgroundColor: project.accentTint }}
        >
          <div className="overflow-hidden rounded-2xl" style={{ aspectRatio: '16 / 9' }}>
            <ProjectPreview project={project} interactive />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-8 space-y-8">
            <section>
              <h2 className="text-lg font-semibold text-[var(--ink)]">
                {pick({ en: 'The Problem', id: 'Latar Belakang Masalah' })}
              </h2>
              <p className="mt-2 text-sm sm:text-base leading-relaxed text-[var(--ink-muted)]">
                {pick(project.challenge)}
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[var(--ink)]">
                {pick({ en: 'Engineering Approach', id: 'Pendekatan Teknis' })}
              </h2>
              <p className="mt-2 text-sm sm:text-base leading-relaxed text-[var(--ink-muted)]">
                {pick(project.solution)}
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[var(--ink)]">
                {pick({ en: 'Key Capabilities', id: 'Kemampuan Utama' })}
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm sm:text-base text-[var(--ink-muted)] list-disc pl-5">
                {pick({ en: project.highlights.en.join('\n'), id: project.highlights.id.join('\n') })
                  .split('\n')
                  .map((line) => (
                    <li key={line}>{line}</li>
                  ))}
              </ul>
            </section>
          </div>

          <aside className="md:col-span-4 space-y-6">
            {(project.links?.live || project.links?.repo) && (
              <div className="rounded-2xl border border-[var(--line-faded)] bg-white p-5 space-y-2.5">
                <h2 className="font-mono-tech text-xs uppercase tracking-wider text-[var(--ink-faint)]">
                  {pick({ en: 'Links', id: 'Tautan' })}
                </h2>
                <div className="flex flex-col gap-2">
                  {project.links.live && (
                    <a
                      href={project.links.live}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[40px] items-center justify-between rounded-full bg-[#0b0d10] px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800 transition-colors"
                    >
                      <span>{pick({ en: 'Live Demo', id: 'Demo Langsung' })}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  {project.links.repo && (
                    <a
                      href={project.links.repo}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[40px] items-center justify-between rounded-full border border-[var(--line-strong)] bg-white px-4 py-2 text-xs font-medium text-[var(--ink)] hover:bg-slate-50 transition-colors"
                    >
                      <span>{pick({ en: 'View Repository', id: 'Lihat Repositori' })}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-[var(--line-faded)] bg-[var(--bg-subtle)] p-5">
              <h2 className="font-mono-tech text-xs uppercase tracking-wider text-[var(--ink-faint)]">
                {pick({ en: 'Technology Stack', id: 'Teknologi' })}
              </h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-slate-800 border border-[var(--line-faded)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--line-faded)] bg-white p-5">
              <h2 className="font-mono-tech text-xs uppercase tracking-wider text-[var(--ink-faint)]">
                {pick({ en: 'Next Project', id: 'Proyek Berikutnya' })}
              </h2>
              <p className="mt-2 text-lg font-semibold text-[var(--ink)]">{nextProject.title}</p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">{pick(nextProject.category)}</p>
              <Link
                to={`/work/${nextProject.slug}`}
                className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#0077e6] hover:underline underline-offset-4"
              >
                <span>{pick({ en: 'View case study', id: 'Lihat studi kasus' })}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </PageTransition>
  );
}
