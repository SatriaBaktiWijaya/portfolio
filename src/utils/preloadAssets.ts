import { PROJECTS } from '@/data/projects';
import { BEYOND_PHOTOS } from '@/data/beyondWork';
import { PROFILE } from '@/data/profile';

export type PreloadStage = 'fonts' | 'media' | 'demos' | 'ready';

export interface PreloadProgress {
  percent: number;
  loadedCount: number;
  totalCount: number;
  stage: PreloadStage;
}

export interface PreloadOptions {
  onProgress?: (info: PreloadProgress) => void;
  maxTimeoutMs?: number;
}

const CERTIFICATE_IMAGES: readonly string[] = [
  '/media/nasa-galactic-certificate.webp',
  '/media/etape-krenova-certificate.webp',
  '/media/lks-juara1-certificate.webp',
];

const HERO_PORTRAIT_SRC = '/media/satria-portrait.png';

/**
 * Module-level singleton state so initial boot preloading runs strictly ONCE
 * per browser session (never re-runs on internal SPA route changes) and
 * deduplicates work cleanly under React 19 StrictMode double-mounts.
 */
let bootPreloadCompleted = false;
let activeRunPromise: Promise<void> | null = null;
let latestProgress: PreloadProgress = {
  percent: 0,
  loadedCount: 0,
  totalCount: 1,
  stage: 'fonts',
};
const progressListeners = new Set<(info: PreloadProgress) => void>();

/**
 * Short-lived decoded bitmap references kept alive during boot so the browser's
 * decoded image cache stays hot when Hero, Work, Beyond, and About mount.
 * Released automatically shortly after boot completes (zero memory leak).
 */
const warmDecodedRefs: HTMLImageElement[] = [];

export function hasCompletedBootPreload(): boolean {
  return bootPreloadCompleted;
}

export function markBootPreloadComplete(): void {
  bootPreloadCompleted = true;
}

function dedupeUrls(items: ReadonlyArray<string | undefined | null>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    if (!item || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
  }
  return out;
}

function collectAssetManifest() {
  const projectPosters = PROJECTS.map((p) => p.media?.poster);
  const projectExtraImages = PROJECTS.flatMap(
    (p) => p.additional?.flatMap((sec) => sec.images?.map((img) => img.src) ?? []) ?? [],
  );
  const beyondImages = BEYOND_PHOTOS.map((slot) => slot.src);
  const experienceLogos = PROFILE.about.experience.map((exp) => exp.logo);

  const criticalImages = dedupeUrls([HERO_PORTRAIT_SRC, ...projectPosters]);
  const criticalSet = new Set(criticalImages);

  const secondaryImages = dedupeUrls([
    ...beyondImages,
    ...experienceLogos,
    ...CERTIFICATE_IMAGES,
    ...projectExtraImages,
  ]).filter((url) => !criticalSet.has(url));

  const videos = dedupeUrls([
    ...PROJECTS.map((p) => p.media?.video),
    ...BEYOND_PHOTOS.map((slot) => slot.video),
  ]);

  return { criticalImages, secondaryImages, videos };
}

function preloadFonts(timeoutMs = 1800): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(finish, timeoutMs);

    const loads: Promise<unknown>[] = [document.fonts.ready];
    try {
      loads.push(document.fonts.load('italic 500 48px "Cormorant Garamond"'));
      loads.push(document.fonts.load('400 16px "Onest Variable"'));
    } catch {
      // Ignore FontFaceSet.load errors on environments with restricted font descriptors
    }

    Promise.allSettled(loads).finally(finish);
  });
}

function preloadAndDecodeImage(src: string, timeoutMs = 2400): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(finish, timeoutMs);

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(finish);
      } else {
        finish();
      }
    };
    img.onerror = finish;
    img.src = src;
    warmDecodedRefs.push(img);
  });
}

function warmVideoMetadata(src: string, timeoutMs = 1400): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();

  return new Promise((resolve) => {
    let settled = false;
    const video = document.createElement('video');

    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeEventListener('loadedmetadata', finish);
      video.removeEventListener('loadeddata', finish);
      video.removeEventListener('error', finish);
      resolve();
    };

    const timer = window.setTimeout(finish, timeoutMs);

    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.addEventListener('loadedmetadata', finish, { once: true });
    video.addEventListener('loadeddata', finish, { once: true });
    video.addEventListener('error', finish, { once: true });
    video.src = src;
    try {
      video.load();
    } catch {
      finish();
    }
  });
}

function emitProgress(next: PreloadProgress): void {
  latestProgress = next;
  for (const listener of progressListeners) {
    listener(next);
  }
}

/**
 * Preloads fonts, decodes Hero/Work/Beyond/About images into the browser image cache,
 * and lightly warms Selected Work video metadata with non-blocking per-asset timeouts
 * and a hard ceiling so slow connections never stall.
 */
export function preloadSiteResources(options: PreloadOptions = {}): Promise<void> {
  const { onProgress, maxTimeoutMs = 3600 } = options;

  if (bootPreloadCompleted) {
    const doneSnapshot: PreloadProgress = {
      percent: 100,
      loadedCount: latestProgress.totalCount,
      totalCount: latestProgress.totalCount,
      stage: 'ready',
    };
    onProgress?.(doneSnapshot);
    return Promise.resolve();
  }

  if (onProgress) {
    progressListeners.add(onProgress);
    onProgress(latestProgress);
  }

  if (activeRunPromise) {
    return activeRunPromise.finally(() => {
      if (onProgress) progressListeners.delete(onProgress);
    });
  }

  const { criticalImages, secondaryImages, videos } = collectAssetManifest();

  interface WeightedTask {
    weight: number;
    stage: PreloadStage;
    run: () => Promise<void>;
  }

  const tasks: WeightedTask[] = [
    {
      weight: 14,
      stage: 'fonts',
      run: () => preloadFonts(1800),
    },
    ...criticalImages.map((src) => ({
      weight: 42 / Math.max(1, criticalImages.length),
      stage: 'media' as const,
      run: () => preloadAndDecodeImage(src, 2500),
    })),
    ...secondaryImages.map((src) => ({
      weight: 34 / Math.max(1, secondaryImages.length),
      stage: 'media' as const,
      run: () => preloadAndDecodeImage(src, 2200),
    })),
    ...videos.map((src) => ({
      weight: 10 / Math.max(1, videos.length),
      stage: 'demos' as const,
      run: () => warmVideoMetadata(src, 1400),
    })),
  ];

  const totalCount = tasks.length;
  const totalWeight = tasks.reduce((acc, t) => acc + t.weight, 0) || 100;
  let completedWeight = 0;
  let loadedCount = 0;

  emitProgress({
    percent: 0,
    loadedCount: 0,
    totalCount,
    stage: 'fonts',
  });

  activeRunPromise = new Promise<void>((resolve) => {
    let finished = false;

    const finalize = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(hardTimer);
      emitProgress({
        percent: 100,
        loadedCount: totalCount,
        totalCount,
        stage: 'ready',
      });
      // Release warm bitmap refs a few seconds after boot so memory stays lean
      window.setTimeout(() => {
        warmDecodedRefs.length = 0;
      }, 6000);
      resolve();
    };

    const hardTimer = window.setTimeout(finalize, maxTimeoutMs);

    const runTask = (task: WeightedTask) =>
      task.run().finally(() => {
        if (finished) return;
        loadedCount += 1;
        completedWeight += task.weight;
        const pct = Math.min(99, Math.round((completedWeight / totalWeight) * 100));
        const stage: PreloadStage =
          loadedCount >= totalCount
            ? 'ready'
            : pct >= 76
              ? 'demos'
              : pct >= 14
                ? 'media'
                : 'fonts';
        emitProgress({
          percent: pct,
          loadedCount,
          totalCount,
          stage,
        });
      });

    // Launch fonts + critical images immediately; start secondary images + video metadata
    // right alongside with slight stagger for video warmers so critical bitmaps win bandwidth.
    const immediateTasks = tasks.filter((t) => t.stage !== 'demos');
    const demoTasks = tasks.filter((t) => t.stage === 'demos');

    const immediateAll = Promise.allSettled(immediateTasks.map(runTask));

    const demoAll = new Promise<void>((resolveDemos) => {
      window.setTimeout(() => {
        if (finished) {
          resolveDemos();
          return;
        }
        Promise.allSettled(demoTasks.map(runTask)).finally(() => resolveDemos());
      }, 120);
    });

    Promise.allSettled([immediateAll, demoAll]).finally(finalize);
  });

  return activeRunPromise.finally(() => {
    if (onProgress) progressListeners.delete(onProgress);
  });
}
