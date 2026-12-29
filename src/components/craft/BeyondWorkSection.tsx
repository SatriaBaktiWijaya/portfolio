import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import {
  BEYOND_LINKS,
  BEYOND_PHOTOS,
  type BeyondLinkItem,
  type BeyondPhotoSlot,
} from '@/data/beyondWork';
import { emitSnowBurst } from '@/data/pixelWorld';
import { DITHER, fillBayerRect, readSkyPalette } from './pixelSkyEngine';
import { LaunchArrow } from './LaunchArrow';
import { Magnet } from '@/components/reactbits/Magnet';
import { BlurText } from '@/components/reactbits/BlurText';
import { FadeContent } from '@/components/reactbits/FadeContent';

const CARD_COUNT = BEYOND_PHOTOS.length;
const IDLE_SPEED = 0.11; // rad/s (~57s per full orbit)
const TWO_PI = Math.PI * 2;
const MOBILE_TOP_PHOTOS = BEYOND_PHOTOS.slice(0, 5);
const MOBILE_BOTTOM_PHOTOS = BEYOND_PHOTOS.slice(5, 10);

const RIBBON_STYLES = `
@keyframes beyond-ribbon-left {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(-50%, 0, 0); }
}
@keyframes beyond-ribbon-right {
  0% { transform: translate3d(-50%, 0, 0); }
  100% { transform: translate3d(0, 0, 0); }
}
.beyond-ribbon-track-left {
  animation: beyond-ribbon-left 32s linear infinite;
  will-change: transform;
}
.beyond-ribbon-track-right {
  animation: beyond-ribbon-right 36s linear infinite;
  will-change: transform;
}
.beyond-ribbon-wrap:active .beyond-ribbon-track-left,
.beyond-ribbon-wrap:active .beyond-ribbon-track-right {
  animation-play-state: paused;
}
@media (prefers-reduced-motion: reduce) {
  .beyond-ribbon-track-left,
  .beyond-ribbon-track-right {
    animation: none;
  }
}
`;

function PhotoFrostLip() {
  return (
    <svg
      viewBox="0 0 36 6"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-[14px] w-full"
    >
      <path
        d="M0 3h3v1h4v-1h5v1h6v-2h4v1h5v-1h4v1h5v3H0z"
        fill="var(--sky-pale)"
        fillOpacity={0.78}
      />
      <path
        d="M0 4h4v1h3v-1h6v1h5v-1h6v1h5v-1h7v2H0z"
        fill="#ffffff"
        fillOpacity={0.94}
      />
      <rect x="6" y="4" width="2" height="1" fill="var(--sky-mid)" fillOpacity={0.45} />
      <rect x="15" y="3" width="2" height="1" fill="var(--sky-mid)" fillOpacity={0.4} />
      <rect x="27" y="4" width="2" height="1" fill="var(--sky-mid)" fillOpacity={0.45} />
    </svg>
  );
}

function MobilePhotoRibbon({
  photos,
  startIndex,
  direction,
  cardSizeClass,
  onSelect,
}: {
  photos: BeyondPhotoSlot[];
  startIndex: number;
  direction: 'left' | 'right';
  cardSizeClass: string;
  onSelect: (index: number, el: HTMLButtonElement) => void;
}) {
  const { pick } = useLang();
  const trackClass =
    direction === 'left' ? 'beyond-ribbon-track-left' : 'beyond-ribbon-track-right';

  const renderGroup = (isClone: boolean) => (
    <div
      aria-hidden={isClone || undefined}
      className="flex shrink-0 items-center gap-3 pr-3"
    >
      {photos.map((slot, localIdx) => {
        const origIdx = startIndex + localIdx;
        const tiltClass = localIdx % 2 === 0 ? '-rotate-[1.5deg]' : 'rotate-[1.5deg]';
        return (
          <button
            key={`${slot.id}-${isClone ? 'dup' : 'src'}`}
            type="button"
            tabIndex={isClone ? -1 : undefined}
            data-snow-card="true"
            onClick={(e) => onSelect(origIdx, e.currentTarget)}
            aria-label={isClone ? undefined : `${slot.tag}: ${pick(slot.caption)}`}
            className={`relative shrink-0 overflow-hidden rounded-[18px] border border-black/10 text-left shadow-[0_8px_18px_rgba(11,13,16,0.1)] touch-manipulation select-none active:scale-[0.97] transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sky-deep)] ${cardSizeClass} ${tiltClass}`}
            style={{ background: slot.tint }}
          >
            {slot.src ? (
              <>
                <img
                  src={slot.src}
                  alt={isClone ? '' : slot.tag}
                  draggable={false}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover pointer-events-none"
                />
                {slot.video && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-3.5 right-2 z-10 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/72 text-white border border-white/20"
                  >
                    <Play className="h-2.5 w-2.5 fill-current translate-x-[0.5px]" />
                  </span>
                )}
                <PhotoFrostLip />
              </>
            ) : (
              <div className="relative flex h-full w-full flex-col justify-between p-2.5 pointer-events-none">
                <div
                  aria-hidden="true"
                  className="absolute inset-2 rounded-[12px] border border-dashed border-black/10"
                />
                <span className="relative z-10 text-[10px] text-[var(--ink-faint)] tabular-nums">
                  {slot.label}
                </span>
                <span className="relative z-10 inline-flex w-fit rounded-full bg-white/85 px-2 py-0.5 text-[10px] text-[var(--ink-muted)]">
                  {slot.tag}
                </span>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="beyond-ribbon-wrap md:hidden relative z-10 w-full overflow-hidden py-2.5 select-none">
      <div className={`flex w-max ${trackClass}`}>
        {renderGroup(false)}
        {renderGroup(true)}
      </div>
    </div>
  );
}

function BrandGlyph({ id }: { id: BeyondLinkItem['id'] }) {
  switch (id) {
    case 'gdgoc':
      return (
        <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden="true">
          <path
            d="M6 4.2L2.4 8L6 11.8M10 4.2L13.6 8L10 11.8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'telkom':
      return (
        <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden="true">
          <path d="M8 2.4L14 5.5L8 8.6L2 5.5L8 2.4Z" fill="currentColor" />
          <path
            d="M4.2 7.4V10.8C4.2 11.8 5.9 12.8 8 12.8C10.1 12.8 11.8 11.8 11.8 10.8V7.4"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'groupy':
      return (
        <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden="true">
          <path d="M5.2 3.8L12.4 8L5.2 12.2V3.8Z" fill="currentColor" />
        </svg>
      );
  }
}

function InlineBrandLink({ item }: { item: BeyondLinkItem }) {
  return (
    <a
      href={item.href}
      target="_blank"
      rel="noreferrer"
      className="group pointer-events-auto inline-flex items-baseline gap-1 font-semibold text-[var(--ink)] transition-colors hover:text-[var(--sky-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] rounded"
    >
      <span
        aria-hidden="true"
        className="inline-flex h-[1.16em] w-[1.16em] shrink-0 translate-y-[0.14em] items-center justify-center rounded-[5px] bg-[#0b0d10] text-white transition-all duration-200 group-hover:bg-[var(--sky-deep)] group-hover:-translate-y-[0.02em]"
      >
        <BrandGlyph id={item.id} />
      </span>
      <span className="underline decoration-[var(--line-strong)] underline-offset-[3px] transition-colors group-hover:decoration-[var(--sky-deep)]">
        {item.label}
      </span>
    </a>
  );
}

function normalizeDeltaAngle(diff: number): number {
  let d = diff % TWO_PI;
  if (d > Math.PI) d -= TWO_PI;
  if (d < -Math.PI) d += TWO_PI;
  return d;
}

/**
 * Full-height continuous Bayer pixel sky behind Beyond Work:
 * Starts pure white at the top (seamless with #github), then steps organically via
 * transparent ordered 4x4 Bayer dithering down into solid --sky-pale right where
 * ForestHorizonTransition's swaying pines begin — zero horizontal cut or seam!
 */
function BeyondMistTransition() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) return;
      canvas.width = w;
      canvas.height = h;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);

      const pal = readSkyPalette();
      // Keep the upper ~58% pure white so the centered heading, paragraph, and CTA
      // sit with crisp contrast on both desktop and mobile, then build ordered Bayer
      // sky density organically down into ForestHorizonTransition's solid --sky-pale.
      const bands: ReadonlyArray<{ start: number; end: number; ratio: number; alpha: number }> = [
        { start: 0.58, end: 0.67, ratio: 0.125, alpha: 0.42 },
        { start: 0.67, end: 0.76, ratio: 0.25, alpha: 0.62 },
        { start: 0.76, end: 0.84, ratio: 0.5, alpha: 0.82 },
        { start: 0.84, end: 0.91, ratio: 0.75, alpha: 0.95 },
        { start: 0.91, end: 1.0, ratio: 1.0, alpha: 1.0 },
      ];

      for (const b of bands) {
        const y0 = Math.floor((h * b.start) / DITHER) * DITHER;
        const y1 = Math.ceil((h * b.end) / DITHER) * DITHER;
        if (y1 <= y0) continue;
        ctx.globalAlpha = b.alpha;
        fillBayerRect(ctx, 0, y0, w, y1 - y0, null, pal.pale, b.ratio, DITHER);
      }
      ctx.globalAlpha = 1;
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full select-none"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

export function BeyondWorkSection() {
  const { lang, pick } = useLang();
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const ctaWrapRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Imperative animation state (zero React re-renders per frame)
  const angleRef = useRef<number>(0.22);
  const velRef = useRef<number>(IDLE_SPEED);
  const targetAngleRef = useRef<number | null>(null);
  const hoveredIdxRef = useRef<number>(-1);
  const ctaHoveredRef = useRef<boolean>(false);
  const partProgressRef = useRef<number>(0);
  const hoverBoostRef = useRef<number[]>(Array(CARD_COUNT).fill(0));
  const depthListRef = useRef<number[]>(Array(CARD_COUNT).fill(0.5));
  const tiltRef = useRef<{ x: number; y: number; tx: number; ty: number }>({
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
  });
  const dragRef = useRef<{
    active: boolean;
    captured: boolean;
    pointerId: number;
    lastX: number;
    moved: number;
    lastTime: number;
  }>({
    active: false,
    captured: false,
    pointerId: -1,
    lastX: 0,
    moved: 0,
    lastTime: 0,
  });
  const inViewRef = useRef<boolean>(false);
  const lightboxOpenRef = useRef<boolean>(false);

  const [dragging, setDragging] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  useEffect(() => {
    lightboxOpenRef.current = selectedIdx !== null;
  }, [selectedIdx]);

  // Close lightbox on Escape / step with Left/Right arrows
  useEffect(() => {
    if (selectedIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIdx(null);
      else if (e.key === 'ArrowRight') {
        setSelectedIdx((prev) => (prev === null ? null : (prev + 1) % CARD_COUNT));
      } else if (e.key === 'ArrowLeft') {
        setSelectedIdx((prev) =>
          prev === null ? null : (prev - 1 + CARD_COUNT) % CARD_COUNT,
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedIdx]);

  // 60fps imperative 3D elliptical orbit engine (desktop md+ only; pauses automatically offscreen & on mobile)
  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastTs = 0;

    let stageW = stage.clientWidth;
    let stageH = stage.clientHeight;

    const syncCardSizes = () => {
      stageW = stage.clientWidth;
      stageH = stage.clientHeight;
      if (stageW < 768 || stageH === 0) return;
      const baseCardScale = stageW < 1024 ? 0.82 : 1;
      for (let i = 0; i < CARD_COUNT; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const slot = BEYOND_PHOTOS[i];
        el.style.width = `${(slot.width * baseCardScale).toFixed(1)}px`;
        el.style.height = `${(slot.height * baseCardScale).toFixed(1)}px`;
      }
    };

    const layoutFrame = (dt: number) => {
      const w = stageW;
      const h = stageH;
      if (w < 768 || h === 0) return;

      // Desktop 3D orbit geometry surrounding centered copy
      const cx = w / 2;
      const cy = h * 0.5;
      const rx = Math.min(w * 0.41, 495);
      const ry = h * 0.3;
      const baseCardScale = w < 1024 ? 0.82 : 1;

      // Update orbit angle (drag -> target glide -> smooth momentum -> calm idle drift)
      if (!dragRef.current.active) {
        if (targetAngleRef.current !== null) {
          const diff = normalizeDeltaAngle(targetAngleRef.current - angleRef.current);
          if (Math.abs(diff) < 0.004) {
            angleRef.current = targetAngleRef.current;
            targetAngleRef.current = null;
            velRef.current = prefersReduced ? 0 : IDLE_SPEED * 0.4;
          } else {
            angleRef.current += diff * Math.min(1, dt * 6.5);
          }
        } else {
          const targetVel =
            prefersReduced ||
            hoveredIdxRef.current !== -1 ||
            ctaHoveredRef.current ||
            lightboxOpenRef.current
              ? 0
              : IDLE_SPEED;
          const damp = Math.pow(0.06, dt);
          velRef.current = targetVel + (velRef.current - targetVel) * damp;
          angleRef.current += velRef.current * dt;
        }
      }

      // Smooth curtain-part progress when hovering / focusing "More about me"
      const targetPart = ctaHoveredRef.current && !dragRef.current.active ? 1 : 0;
      const partRate = targetPart ? 8.5 : 6.0;
      partProgressRef.current +=
        (targetPart - partProgressRef.current) * Math.min(1, dt * partRate);
      if (Math.abs(targetPart - partProgressRef.current) < 0.002) {
        partProgressRef.current = targetPart;
      }
      const part = partProgressRef.current;

      // Smooth pointer parallax tilt
      const tilt = tiltRef.current;
      const tiltLerp = Math.min(1, dt * 5.5);
      tilt.x += (tilt.tx - tilt.x) * tiltLerp;
      tilt.y += (tilt.ty - tilt.y) * tiltLerp;

      const baseAngle = angleRef.current;
      const clearHalfW = Math.min(230, w * 0.22);

      for (let i = 0; i < CARD_COUNT; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        const slot = BEYOND_PHOTOS[i];
        const theta = baseAngle + (i / CARD_COUNT) * TWO_PI;
        const cos = Math.cos(theta);
        const sin = Math.sin(theta);

        // depth: 0 = farthest back behind headline, 1 = closest foreground at bottom arc
        const depth = (sin + 1) / 2;
        depthListRef.current[i] = depth;

        // Smooth per-card hover lift & boost
        const targetBoost =
          hoveredIdxRef.current === i && !dragRef.current.active && !ctaHoveredRef.current
            ? 1
            : 0;
        const curBoost = hoverBoostRef.current[i];
        const boost = curBoost + (targetBoost - curBoost) * Math.min(1, dt * 11);
        hoverBoostRef.current[i] = boost;

        const cardW = slot.width * baseCardScale;
        const cardH = slot.height * baseCardScale;

        const parallaxX = tilt.x * (0.25 + depth * 0.9);
        const parallaxY = tilt.y * (0.2 + depth * 0.75);

        // Raw horizontal position relative to center
        const rawRelX = cos * rx + parallaxX;
        const frontWeight =
          depth <= 0.32 ? 0 : depth >= 0.52 ? 1 : (depth - 0.32) / 0.2;

        // Monotonic curtain-part mapping: center cards open symmetrically outward past clearHalfW
        // while keeping neighbors neatly compacted side-by-side without overlapping the CTA button.
        let partShiftX = 0;
        if (part > 0.001 && frontWeight > 0) {
          const absX = Math.abs(rawRelX);
          const dir = rawRelX >= 0 ? 1 : -1;
          const packedAbsX = clearHalfW + absX * 0.42;
          if (packedAbsX > absX) {
            partShiftX = dir * (packedAbsX - absX) * part * frontWeight;
          }
        }

        const depthScale = 0.6 + depth * 0.42;
        const compactScale = 1 - part * frontWeight * 0.08;
        const finalScale = depthScale * compactScale * (1 + boost * 0.09);

        const px = cx + rawRelX + partShiftX - cardW / 2;
        const py =
          cy +
          sin * ry +
          slot.yJitter * baseCardScale * (0.5 + depth * 0.5) -
          cardH / 2 +
          parallaxY -
          boost * 10;

        // Back half sits cleanly behind center copy (z=15); front half sweeps above (z=17..28)
        const z =
          boost > 0.35
            ? 29
            : depth < 0.46
              ? Math.round(2 + depth * 18)
              : Math.round(17 + (depth - 0.46) * 20);

        // Soft atmospheric depth-of-field via opacity & scale (composite-only, zero blur repaint)
        const baseOpacity =
          depth < 0.46 ? 0.24 + (depth / 0.46) * 0.62 : 0.86 + ((depth - 0.46) / 0.54) * 0.14;
        const opacity = Math.min(1, baseOpacity + boost * 0.25);

        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(${finalScale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(z);
      }
    };

    const tick = (ts: number) => {
      rafId = 0;
      if (!inViewRef.current || stageW < 768 || stageH === 0) return;
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;
      layoutFrame(dt);
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!rafId && inViewRef.current && stageW >= 768 && stageH > 0) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    // Paint initial static frame immediately on desktop
    syncCardSizes();
    if (stageW >= 768 && stageH > 0) {
      layoutFrame(0);
    }

    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.some((e) => e.isIntersecting);
        inViewRef.current = vis;
        if (vis) {
          startLoop();
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: '140px 0px' },
    );
    io.observe(section);

    const ro = new ResizeObserver(() => {
      syncCardSizes();
      if (stageW >= 768 && stageH > 0) {
        layoutFrame(0);
        startLoop();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });
    ro.observe(stage);

    return () => {
      io.disconnect();
      ro.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('a')) return;

    targetAngleRef.current = null;
    dragRef.current = {
      active: true,
      captured: false,
      pointerId: e.pointerId,
      lastX: e.clientX,
      moved: 0,
      lastTime: performance.now(),
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (stage && e.pointerType === 'mouse') {
      const rect = stage.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      tiltRef.current.tx = -nx * 14;
      tiltRef.current.ty = -ny * 10;
    }

    // Detect pointer hovering over the "More about me" CTA zone even when a front card sweeps across it
    const ctaEl = ctaWrapRef.current;
    if (ctaEl && e.pointerType === 'mouse' && !dragRef.current.active) {
      const cr = ctaEl.getBoundingClientRect();
      const pad = 16;
      const overCta =
        e.clientX >= cr.left - pad &&
        e.clientX <= cr.right + pad &&
        e.clientY >= cr.top - pad &&
        e.clientY <= cr.bottom + pad;
      ctaHoveredRef.current = overCta;
      if (overCta) hoveredIdxRef.current = -1;
    }

    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    const now = performance.now();
    const dx = e.clientX - dragRef.current.lastX;
    const dt = Math.max(0.008, (now - dragRef.current.lastTime) / 1000);
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastTime = now;
    dragRef.current.moved += Math.abs(dx);

    // Capture pointer only once drag threshold is crossed so simple card clicks always fire cleanly
    if (!dragRef.current.captured && dragRef.current.moved > 5) {
      dragRef.current.captured = true;
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }

    if (!dragRef.current.captured) return;

    const deltaAngle = dx * 0.0046;
    angleRef.current += deltaAngle;
    const rawVel = deltaAngle / dt;
    velRef.current = Math.max(-3.2, Math.min(3.2, rawVel * 0.65));
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    const wasCaptured = dragRef.current.captured;
    dragRef.current.active = false;
    dragRef.current.captured = false;
    if (wasCaptured) {
      setDragging(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleStagePointerLeave = () => {
    tiltRef.current.tx = 0;
    tiltRef.current.ty = 0;
    hoveredIdxRef.current = -1;
    ctaHoveredRef.current = false;
  };

  const handleCardClick = (index: number) => {
    // Ignore click if user was dragging the orbit
    if (dragRef.current.moved > 6) return;

    // Emit fluttering physics snow burst dropping from this photo card's frosted bottom edge
    const el = cardRefs.current[index];
    if (el) {
      const r = el.getBoundingClientRect();
      emitSnowBurst({
        clientX: r.left + r.width / 2,
        clientY: r.bottom - 2,
        width: r.width,
        count: 18,
      });
    }

    const depth = depthListRef.current[index] ?? 0.5;
    if (depth < 0.45) {
      // Smoothly bring distant back-arc card to the front spotlight
      targetAngleRef.current = Math.PI / 2 - (index / CARD_COUNT) * TWO_PI;
    } else {
      setSelectedIdx(index);
    }
  };

  const handleMobileRibbonSelect = (index: number, el: HTMLButtonElement) => {
    const r = el.getBoundingClientRect();
    emitSnowBurst({
      clientX: r.left + r.width / 2,
      clientY: r.bottom - 2,
      width: r.width,
      count: 14,
    });
    setSelectedIdx(index);
  };

  const selectedSlot = selectedIdx !== null ? BEYOND_PHOTOS[selectedIdx] : null;

  return (
      <section
      ref={sectionRef}
      id="beyond"
      data-biome="forest"
      aria-label={pick({ en: 'Beyond work', id: 'Di luar proyek' })}
      className="relative w-full bg-transparent pt-2 sm:pt-3 pb-0"
    >
      {/* Scoped keyframes for mobile counter-drifting floating photo ribbons */}
      <style>{RIBBON_STYLES}</style>

      {/* Continuous full-height Bayer pixel sky fading seamlessly down into ForestHorizonTransition */}
      <BeyondMistTransition />

      {/* Mobile Top Counter-Drifting Floating Photo Ribbon (above centered copy) */}
      <MobilePhotoRibbon
        photos={MOBILE_TOP_PHOTOS}
        startIndex={0}
        direction="left"
        cardSizeClass="w-[132px] h-[96px]"
        onSelect={handleMobileRibbonSelect}
      />

      <div className="relative z-10 mx-auto w-full max-w-[1320px] px-4 sm:px-8">
        <div className="relative flex flex-col items-center py-3 md:py-0 md:justify-center md:min-h-[600px] lg:min-h-[650px]">
        {/* Centered Editorial Copy + Inline Brand-Badge Hyperlinks (z-15: back cards pass behind, front cards sweep ahead & part on CTA hover) */}
        <div className="pointer-events-none relative z-[15] mx-auto max-w-[500px] text-center px-2 sm:px-4 py-3">
          {/* Organic pure-white radial clear-zone guaranteeing effortless text readability over orbiting back cards & sky mist */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-10 -top-8 -bottom-4 sm:-inset-x-20 sm:-top-10 sm:-bottom-4 -z-10"
            style={{
              background:
                'radial-gradient(ellipse 50% 50% at 50% 48%, rgba(255,255,255,0.98) 48%, rgba(255,255,255,0.84) 72%, rgba(255,255,255,0) 100%)',
            }}
          />

          <h2
            className="font-display italic font-medium leading-[0.98] tracking-[-0.025em] text-[var(--ink)] flex flex-col items-center"
            style={{ fontSize: 'clamp(2.85rem, 6.8vw, 5.5rem)' }}
          >
            <BlurText text={pick({ en: 'Beyond', id: 'Di luar' })} />
            <BlurText text={pick({ en: 'work', id: 'proyek' })} baseDelay={0.09} />
          </h2>

          <FadeContent delay={0.12} y={14}>
            <p className="mt-4 sm:mt-5 text-[15px] sm:text-base leading-[1.75] sm:leading-[1.8] text-[var(--ink-muted)] text-pretty">
              {lang === 'id' ? (
                <>
                  Selalu bergerak, jarang diam. Aktif sebagai Co-Lead di{' '}
                  <InlineBrandLink item={BEYOND_LINKS.gdgoc} />, kuliah S1 Software Engineering di{' '}
                  <InlineBrandLink item={BEYOND_LINKS.telkom} />, dan ikut membuat video kreatif
                  untuk <InlineBrandLink item={BEYOND_LINKS.groupy} />, diselingi kopi dan latihan di
                  sela-selanya.
                </>
              ) : (
                <>
                  Always moving, rarely still. Co-leading developer communities at{' '}
                  <InlineBrandLink item={BEYOND_LINKS.gdgoc} />, studying Software Engineering at{' '}
                  <InlineBrandLink item={BEYOND_LINKS.telkom} />, and making videos around{' '}
                  <InlineBrandLink item={BEYOND_LINKS.groupy} />, with plenty of coffee and lifting in
                  between.
                </>
              )}
            </p>
          </FadeContent>

          {/* Unified CTA Pill (text + arrow are ONE single interactive link; hovering parts front cards & launches arrow) */}
          <div
            ref={ctaWrapRef}
            onPointerEnter={(e) => {
              if (e.pointerType !== 'mouse') return;
              ctaHoveredRef.current = true;
              hoveredIdxRef.current = -1;
            }}
            onPointerLeave={() => {
              ctaHoveredRef.current = false;
            }}
            onFocus={() => {
              ctaHoveredRef.current = true;
              hoveredIdxRef.current = -1;
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                ctaHoveredRef.current = false;
              }
            }}
            className="pointer-events-auto mt-5 sm:mt-6 inline-flex"
          >
            <Magnet magnetStrength={4.5}>
              <Link
                to="/about"
                className="launch-arrow-group group inline-flex h-[46px] items-center rounded-full bg-[#0b0d10] pl-5 pr-[4px] text-[15px] sm:text-base font-medium text-white shadow-[0_6px_18px_rgba(11,13,16,0.14)] transition-[background-color,transform] duration-150 hover:bg-neutral-800 active:scale-[0.98] touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <span>{pick({ en: 'More about me', id: 'Lebih tentang saya' })}</span>
                <span
                  aria-hidden="true"
                  className="ml-2.5 inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-white/12"
                >
                  <LaunchArrow className="h-4 w-4" />
                </span>
              </Link>
            </Magnet>
          </div>
        </div>

        {/* Interactive 3D Orbiting Stage (desktop md+ full surround; mobile uses dual-track ribbons) */}
        <div
          ref={stageRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          onPointerLeave={handleStagePointerLeave}
          className={`hidden md:block md:absolute md:inset-0 select-none touch-pan-y ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {BEYOND_PHOTOS.map((slot, index) => (
            <button
              key={slot.id}
              ref={(el) => {
                cardRefs.current[index] = el;
              }}
              type="button"
              data-perch="card"
              data-snow-card="true"
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') hoveredIdxRef.current = index;
              }}
              onPointerLeave={() => {
                if (hoveredIdxRef.current === index) hoveredIdxRef.current = -1;
              }}
              onFocus={() => {
                hoveredIdxRef.current = index;
              }}
              onBlur={() => {
                if (hoveredIdxRef.current === index) hoveredIdxRef.current = -1;
              }}
              onClick={() => handleCardClick(index)}
              aria-label={`${slot.tag}: ${pick(slot.caption)}`}
              className="group absolute left-0 top-0 overflow-hidden rounded-[20px] sm:rounded-[24px] border border-black/10 text-left shadow-[0_8px_18px_rgba(11,13,16,0.1)] touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sky-deep)] will-change-transform"
              style={{ background: slot.tint }}
            >
              {slot.src ? (
                <>
                  <img
                    src={slot.src}
                    alt={slot.tag}
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover pointer-events-none"
                  />
                  {slot.video && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-3.5 right-2.5 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/72 text-white border border-white/20"
                    >
                      <Play className="h-3 w-3 fill-current translate-x-[0.5px]" />
                    </span>
                  )}
                  <PhotoFrostLip />
                </>
              ) : (
                <div className="relative flex h-full w-full flex-col justify-between p-3 sm:p-4 pointer-events-none">
                  <div
                    aria-hidden="true"
                    className="absolute inset-2.5 rounded-[14px] border border-dashed border-black/10"
                  />
                  <span className="relative z-10 text-xs text-[var(--ink-faint)] tabular-nums">
                    {slot.label}
                  </span>
                  <span className="relative z-10 inline-flex w-fit rounded-full bg-white/82 backdrop-blur-sm border border-black/8 px-2.5 py-0.5 text-xs text-[var(--ink-muted)]">
                    {slot.tag}
                  </span>
                </div>
              )}
            </button>
          ))}
        </div>
        </div>
      </div>

      {/* Mobile Bottom Counter-Drifting Floating Photo Ribbon (below CTA, gliding above ForestHorizonTransition) */}
      <div className="md:hidden pt-1 pb-2">
        <MobilePhotoRibbon
          photos={MOBILE_BOTTOM_PHOTOS}
          startIndex={5}
          direction="right"
          cardSizeClass="w-[148px] h-[108px]"
          onSelect={handleMobileRibbonSelect}
        />
      </div>

      {/* Focused Card Preview Lightbox (click any foreground card) */}
      {selectedSlot && selectedIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedSlot.tag}
          onClick={() => setSelectedIdx(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full overflow-hidden rounded-[28px] border border-white/15 bg-white shadow-[0_32px_90px_rgba(11,13,16,0.35)] ${
              selectedSlot.height > selectedSlot.width ? 'max-w-[440px]' : 'max-w-[580px]'
            }`}
          >
            <div
              className={`relative w-full overflow-hidden ${
                selectedSlot.video
                  ? 'aspect-[9/16] max-h-[62dvh] bg-black'
                  : selectedSlot.height > selectedSlot.width
                    ? 'aspect-[3/4] max-h-[60dvh]'
                    : 'aspect-[4/3]'
              }`}
              style={{ background: selectedSlot.video ? '#0b0d10' : selectedSlot.tint }}
            >
              {selectedSlot.video ? (
                <video
                  key={selectedSlot.video}
                  src={selectedSlot.video}
                  poster={selectedSlot.src}
                  autoPlay
                  loop
                  muted
                  playsInline
                  controls
                  className="h-full w-full object-contain"
                />
              ) : selectedSlot.src ? (
                <img
                  src={selectedSlot.src}
                  alt={selectedSlot.tag}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="relative flex h-full w-full flex-col items-center justify-center p-8 text-center">
                  <div
                    aria-hidden="true"
                    className="absolute inset-5 rounded-2xl border border-dashed border-black/12"
                  />
                  <span className="font-display italic text-4xl text-[var(--ink)]">
                    {selectedSlot.tag}
                  </span>
                  <span className="mt-2 text-xs uppercase tracking-wider text-[var(--ink-faint)]">
                    Placeholder · /media/{selectedSlot.id}.webp
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setSelectedIdx(null)}
                aria-label={pick({ en: 'Close preview', id: 'Tutup pratinjau' })}
                className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#0b0d10] shadow-md hover:bg-white active:scale-95 touch-manipulation transition-[background-color,transform]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 sm:gap-4 p-4 sm:p-6">
              <div className="min-w-0">
                <span className="text-xs uppercase tracking-wider text-[var(--ink-faint)] tabular-nums">
                  {selectedSlot.label} / {String(CARD_COUNT).padStart(2, '0')} · {selectedSlot.tag}
                </span>
                <p className="mt-1 text-sm sm:text-base text-[var(--ink)] leading-relaxed">
                  {pick(selectedSlot.caption)}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIdx((selectedIdx - 1 + CARD_COUNT) % CARD_COUNT)
                  }
                  aria-label={pick({ en: 'Previous photo', id: 'Foto sebelumnya' })}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line-strong)] bg-white text-[var(--ink)] hover:bg-[var(--bg-subtle)] active:scale-95 touch-manipulation transition-[background-color,transform]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIdx((selectedIdx + 1) % CARD_COUNT)}
                  aria-label={pick({ en: 'Next photo', id: 'Foto berikutnya' })}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line-strong)] bg-white text-[var(--ink)] hover:bg-[var(--bg-subtle)] active:scale-95 touch-manipulation transition-[background-color,transform]"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
