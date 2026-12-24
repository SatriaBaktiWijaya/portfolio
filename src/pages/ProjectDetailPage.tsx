import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { getProjectBySlug, PROJECTS, type ProjectGalleryImage } from '@/data/projects';
import { ProjectPreview } from '@/components/craft/ProjectPreviews';
import { SkyCanvas } from '@/components/craft/SkyCanvas';
import { TechIcon } from '@/components/craft/TechIcon';
import { LaunchArrow } from '@/components/craft/LaunchArrow';
import { PageTransition } from '@/components/layout/PageTransition';

function CollaboratorAvatar({ name, github }: { name: string; github?: string }) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  if (!github || failed) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 border border-[var(--line-faded)] text-[11px] font-semibold text-slate-700"
      >
        {initials}
      </span>
    );
  }

  return (
    <img
      src={`https://github.com/${github}.png?size=80`}
      alt=""
      width={32}
      height={32}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-8 w-8 shrink-0 rounded-full object-cover border border-[var(--line-faded)] bg-slate-100"
    />
  );
}

export function ProjectDetailPage() {
  const { slug } = useParams();
  const { pick } = useLang();
  const project = getProjectBySlug(slug);

  const [lightbox, setLightbox] = useState<{
    images: ProjectGalleryImage[];
    index: number;
  } | null>(null);

  useEffect(() => {
    setLightbox(null);
  }, [slug]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightbox(null);
      } else if (e.key === 'ArrowRight' && lightbox.images.length > 1) {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null,
        );
      } else if (e.key === 'ArrowLeft' && lightbox.images.length > 1) {
        setLightbox((prev) =>
          prev
            ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length }
            : null,
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  if (!project) {
    return (
      <PageTransition>
        <div className="mx-auto max-w-[820px] px-4 sm:px-8 pt-28 pb-20 text-center">
          <h1 className="font-display italic text-6xl text-[var(--ink)]">
            {pick({ en: 'Project not found', id: 'Proyek tidak ditemukan' })}
          </h1>
          <p className="mt-3 text-base text-[var(--ink-muted)]">
            {pick({
              en: 'The case study URL you opened is unavailable.',
              id: 'Tautan studi kasus yang Anda buka tidak tersedia.',
            })}
          </p>
          <Link
            to="/#work"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0b0d10] px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 transition-colors"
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
  const highlightList = pick({
    en: project.highlights.en.join('\n'),
    id: project.highlights.id.join('\n'),
  }).split('\n');

  const activeLightboxImage = lightbox ? lightbox.images[lightbox.index] : null;

  return (
    <PageTransition>
      {/* Framed pixel-blue drifting sky header banner */}
      <header className="relative overflow-hidden border-b border-[var(--line-faded)] bg-white pt-24 sm:pt-28 pb-8 sm:pb-10 px-4 sm:px-8">
        <div className="absolute inset-0 opacity-60">
          <SkyCanvas
            seed={currentIdx * 31 + 17}
            cell={18}
            drift={48}
            fps={8}
            revealMs={360}
            edgeOnly
          />
        </div>

        <div className="relative z-10 mx-auto max-w-[1000px]">
          <Link
            to="/#work"
            state={{ returnToSlug: project.slug }}
            className="group inline-flex min-h-[38px] items-center gap-2 rounded-full border border-[var(--line-faded)] bg-white/95 backdrop-blur-xs px-3.5 py-1.5 text-xs sm:text-sm font-medium text-[var(--ink)] hover:border-[var(--line-strong)] hover:bg-white transition-colors"
          >
            <ArrowLeft
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
            <span>{pick({ en: 'Back to Work', id: 'Kembali ke Karya' })}</span>
          </Link>

          <h1
            className="mt-5 sm:mt-6 font-display italic font-medium leading-[1.02] tracking-tight text-[var(--ink)]"
            style={{ fontSize: 'clamp(2.5rem, 5.2vw, 4.2rem)' }}
          >
            {project.title}
          </h1>

          <p className="mt-2 text-base sm:text-lg text-[var(--ink-muted)]">
            {pick(project.shortIntro)}
          </p>
        </div>
      </header>

      <article className="mx-auto max-w-[1000px] px-4 sm:px-8 pt-7 sm:pt-9 pb-16 sm:pb-24">
        {/* Immediate 16:10 Showcase Media right below header */}
        <div
          className="rounded-2xl sm:rounded-3xl border border-black/8 p-1.5 sm:p-2 shadow-[0_12px_36px_rgba(11,13,16,0.05)]"
          style={{ backgroundColor: project.accentTint }}
        >
          <div className="overflow-hidden rounded-xl sm:rounded-2xl" style={{ aspectRatio: '16 / 10' }}>
            <ProjectPreview project={project} interactive />
          </div>
        </div>

        {/* Main Narrative + Sticky Metadata Sidebar */}
        <div className="mt-10 sm:mt-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          <div className="lg:col-span-8 space-y-9">
            <section>
              <h2 className="text-base font-semibold tracking-tight text-[var(--ink)]">
                {pick({ en: 'The Problem', id: 'Latar Belakang Masalah' })}
              </h2>
              <p className="mt-2.5 text-base leading-relaxed text-[var(--ink-muted)]">
                {pick(project.challenge)}
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold tracking-tight text-[var(--ink)]">
                {pick({ en: 'Engineering Approach', id: 'Pendekatan Teknis' })}
              </h2>
              <p className="mt-2.5 text-base leading-relaxed text-[var(--ink-muted)]">
                {pick(project.solution)}
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold tracking-tight text-[var(--ink)]">
                {pick({ en: 'Key Capabilities', id: 'Kemampuan Utama' })}
              </h2>
              <ul className="mt-3 space-y-2.5 text-base leading-relaxed text-[var(--ink-muted)]">
                {highlightList.map((line) => (
                  <li key={line} className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-[10px] h-1.5 w-1.5 shrink-0 rounded-[2px] bg-[#0099ff]"
                    />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Additional Sections (Competitions, Awards, Field Photos, Extra Milestones) */}
            {project.additional && project.additional.length > 0 && (
              <div className="space-y-9 border-t border-[var(--line-faded)] pt-9">
                {project.additional.map((extra) => {
                  const extraPoints = extra.points
                    ? pick({
                        en: extra.points.en.join('\n'),
                        id: extra.points.id.join('\n'),
                      }).split('\n')
                    : [];
                  const extraImages = extra.images ?? [];

                  return (
                    <section key={extra.id}>
                      {extra.badge && (
                        <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50/80 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-sky-800">
                          {pick(extra.badge)}
                        </span>
                      )}

                      <h2 className="mt-2.5 text-base font-semibold tracking-tight text-[var(--ink)]">
                        {pick(extra.title)}
                      </h2>

                      <p className="mt-2 text-base leading-relaxed text-[var(--ink-muted)]">
                        {pick(extra.description)}
                      </p>

                      {extraPoints.length > 0 && (
                        <ul className="mt-3 space-y-2 text-base leading-relaxed text-[var(--ink-muted)]">
                          {extraPoints.map((pt) => (
                            <li key={pt} className="flex items-start gap-3">
                              <span
                                aria-hidden="true"
                                className="mt-[10px] h-1.5 w-1.5 shrink-0 rounded-[2px] bg-[#0099ff]"
                              />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {extraImages.length > 0 && (
                        <div
                          className={`mt-5 grid gap-3.5 ${
                            extraImages.length === 1
                              ? 'grid-cols-1'
                              : 'grid-cols-1 sm:grid-cols-2'
                          }`}
                        >
                          {extraImages.map((img, idx) => (
                            <figure
                              key={img.src}
                              className="overflow-hidden rounded-2xl border border-[var(--line-faded)] bg-[var(--bg-subtle)]"
                            >
                              <button
                                type="button"
                                onClick={() => setLightbox({ images: extraImages, index: idx })}
                                className="group relative block w-full overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                                aria-label={pick({
                                  en: `Inspect image: ${img.alt.en}`,
                                  id: `Perbesar gambar: ${img.alt.id}`,
                                })}
                              >
                                <img
                                  src={img.src}
                                  alt={pick(img.alt)}
                                  loading="lazy"
                                  className={`w-full transition-transform duration-300 ease-out group-hover:scale-[1.015] ${
                                    extraImages.length === 1
                                      ? 'h-auto object-contain bg-white'
                                      : 'aspect-[4/3] object-cover'
                                  }`}
                                />
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                                >
                                  <ZoomIn className="h-3.5 w-3.5" />
                                </span>
                              </button>
                              {img.caption && (
                                <figcaption className="px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                                  {pick(img.caption)}
                                </figcaption>
                              )}
                            </figure>
                          ))}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sticky Right Sidebar */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 lg:self-start space-y-5">
            {(project.links?.live || project.links?.repo) && (
              <div className="rounded-2xl border border-[var(--line-faded)] bg-white p-5 space-y-2.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-faint)]">
                  {pick({ en: 'Links', id: 'Tautan' })}
                </h2>
                <div className="flex flex-col gap-2">
                  {project.links.live && (
                    <a
                      href={project.links.live}
                      target="_blank"
                      rel="noreferrer"
                      className="launch-arrow-group inline-flex min-h-[42px] items-center justify-between rounded-full bg-[#0b0d10] px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800 transition-colors"
                    >
                      <span>{pick({ en: 'Live Demo', id: 'Demo Langsung' })}</span>
                      <LaunchArrow className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {project.links.repo && (
                    <a
                      href={project.links.repo}
                      target="_blank"
                      rel="noreferrer"
                      className="launch-arrow-group inline-flex min-h-[42px] items-center justify-between rounded-full border border-[var(--line-strong)] bg-white px-4 py-2 text-xs font-medium text-[var(--ink)] hover:bg-slate-50 transition-colors"
                    >
                      <span>{pick({ en: 'View Repository', id: 'Lihat Repositori' })}</span>
                      <LaunchArrow className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Technology Stack with crisp framework logos */}
            <div className="rounded-2xl border border-[var(--line-faded)] bg-[var(--bg-subtle)] p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-faint)]">
                {pick({ en: 'Technology Stack', id: 'Teknologi' })}
              </h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 border border-[var(--line-faded)] shadow-[0_1px_2px_rgba(11,13,16,0.03)]"
                  >
                    <TechIcon name={tech} />
                    <span>{tech}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Project Collaborators / Contributors with GitHub links */}
            {project.collaborators && project.collaborators.length > 0 && (
              <div className="rounded-2xl border border-[var(--line-faded)] bg-white p-5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-faint)]">
                  {project.collaborators.length > 1
                    ? pick({ en: 'Built Together', id: 'Tim Proyek' })
                    : pick({ en: 'Built By', id: 'Kontributor' })}
                </h2>
                <ul className="mt-3 space-y-2">
                  {project.collaborators.map((member) => (
                    <li key={member.github ?? member.name}>
                      {member.github ? (
                        <a
                          href={`https://github.com/${member.github}`}
                          target="_blank"
                          rel="noreferrer"
                          className="launch-arrow-group flex items-center justify-between gap-2.5 rounded-xl border border-transparent p-1.5 -mx-1.5 hover:border-[var(--line-faded)] hover:bg-slate-50/80 transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <CollaboratorAvatar name={member.name} github={member.github} />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[var(--ink)]">
                                {member.name}
                              </p>
                              <p className="truncate text-[11px] text-[var(--ink-faint)]">
                                {member.role ? `${pick(member.role)} · ` : ''}@{member.github}
                              </p>
                            </div>
                          </div>
                          <LaunchArrow className="h-3.5 w-3.5 shrink-0 text-[var(--ink-faint)]" />
                        </a>
                      ) : (
                        <div className="flex items-center gap-2.5 p-1.5 -mx-1.5 min-w-0">
                          <CollaboratorAvatar name={member.name} />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[var(--ink)]">
                              {member.name}
                            </p>
                            {member.role && (
                              <p className="truncate text-[11px] text-[var(--ink-faint)]">
                                {pick(member.role)}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Next Project */}
            <div className="rounded-2xl border border-[var(--line-faded)] bg-white p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-faint)]">
                {pick({ en: 'Next Project', id: 'Proyek Berikutnya' })}
              </h2>
              <p className="mt-2 text-base font-semibold text-[var(--ink)]">{nextProject.title}</p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">{pick(nextProject.shortIntro)}</p>
              <Link
                to={`/work/${nextProject.slug}`}
                className="group mt-3.5 inline-flex min-h-[38px] items-center gap-1.5 text-sm font-semibold text-[#0077e6] hover:underline underline-offset-4"
              >
                <span>{pick({ en: 'View case study', id: 'Lihat studi kasus' })}</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </aside>
        </div>
      </article>

      {/* Clean Gallery Lightbox */}
      {lightbox && activeLightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={pick(activeLightboxImage.alt)}
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[920px] rounded-2xl bg-white p-2 sm:p-3 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label={pick({ en: 'Close preview', id: 'Tutup pratinjau' })}
              className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/85 transition-colors"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="relative overflow-hidden rounded-xl bg-slate-100">
              <img
                src={activeLightboxImage.src}
                alt={pick(activeLightboxImage.alt)}
                className="max-h-[75vh] w-full object-contain bg-slate-950"
              />

              {lightbox.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev
                          ? {
                              ...prev,
                              index: (prev.index - 1 + prev.images.length) % prev.images.length,
                            }
                          : null,
                      )
                    }
                    aria-label={pick({ en: 'Previous image', id: 'Gambar sebelumnya' })}
                    className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null,
                      )
                    }
                    aria-label={pick({ en: 'Next image', id: 'Gambar berikutnya' })}
                    className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {activeLightboxImage.caption && (
              <p className="px-2 pt-2.5 pb-1 text-xs sm:text-sm text-[var(--ink-muted)]">
                {pick(activeLightboxImage.caption)}
              </p>
            )}
          </div>
        </div>
      )}
    </PageTransition>
  );
}
