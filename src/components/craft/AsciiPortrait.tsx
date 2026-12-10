import { useEffect, useRef, useState, type RefObject } from 'react';
import { useLang } from '@/context/LangContext';

interface AsciiPortraitProps {
  src?: string;
  revealProgressRef?: RefObject<number>;
  className?: string;
  onActiveChange?: (active: boolean) => void;
}

interface AsciiSample {
  col: number;
  row: number;
  char: string;
  toneIdx: number; // 0 = darkest ink, 1 = sky-deep, 2 = sky-mid, 3 = sky-pale
  inwardOrder: number; // 0 = outer edge, 1 = center
}

interface CropLayout {
  widthPct: number;
  heightPct: number;
  marginLeftPct: number;
  marginTopPct: number;
}

const ASCII_RAMP = '@%#*+=-:.';

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function hashCell(x: number, y: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function AsciiPortrait({
  src = '/media/satria-portrait.png',
  revealProgressRef,
  className = '',
  onActiveChange,
}: AsciiPortraitProps) {
  const { pick } = useLang();
  const containerRef = useRef<HTMLButtonElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const samplesRef = useRef<{ cols: number; rows: number; items: AsciiSample[] } | null>(null);
  const lastDrawnStepRef = useRef<number>(-1);

  const [inkRevision, setInkRevision] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [tapped, setTapped] = useState(false);
  const [imgReady, setImgReady] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [cropLayout, setCropLayout] = useState<CropLayout | null>(null);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  const isClear = hovered || tapped;

  useEffect(() => {
    onActiveChange?.(isClear);
    return () => {
      onActiveChange?.(false);
    };
  }, [isClear, onActiveChange]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Repaint when data-ink theme changes
  useEffect(() => {
    const observer = new MutationObserver(() => {
      lastDrawnStepRef.current = -1;
      setInkRevision((n) => n + 1);
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-ink'],
    });
    return () => observer.disconnect();
  }, []);

  // Pre-sample uncropped full head + hood window into a crisp 34x34 ASCII grid
  useEffect(() => {
    let active = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;

    img.onload = () => {
      if (!active) return;

      const natW = img.naturalWidth;
      const natH = img.naturalHeight;
      const cropSize = Math.min(natW, natH) * 0.88;
      const sx = (natW - cropSize) / 2;
      const sy = Math.min(natH - cropSize, natH * 0.08);

      setCropLayout({
        widthPct: (natW / cropSize) * 100,
        heightPct: (natH / cropSize) * 100,
        marginLeftPct: -(sx / cropSize) * 100,
        marginTopPct: -(sy / cropSize) * 100,
      });

      const cols = 34;
      const rows = 34;
      const off = document.createElement('canvas');
      off.width = cols;
      off.height = rows;
      const octx = off.getContext('2d', { willReadFrequently: true });
      if (!octx) return;

      octx.fillStyle = '#ffffff';
      octx.fillRect(0, 0, cols, rows);
      octx.imageSmoothingQuality = 'high';
      octx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, cols, rows);

      const data = octx.getImageData(0, 0, cols, rows).data;
      const items: AsciiSample[] = [];
      const cx = (cols - 1) / 2;
      const cy = (rows - 1) / 2;
      const maxDist = Math.hypot(cx, cy) || 1;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = (r * cols + c) * 4;
          const red = data[idx];
          const green = data[idx + 1];
          const blue = data[idx + 2];
          const alpha = data[idx + 3];

          if (alpha < 25 || (red > 240 && green > 240 && blue > 240)) {
            continue;
          }

          const lum = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
          const charIdx = Math.min(
            ASCII_RAMP.length - 1,
            Math.max(0, Math.floor(lum * (ASCII_RAMP.length - 1))),
          );
          const char = ASCII_RAMP[charIdx];

          let toneIdx = 1;
          if (lum < 0.24) toneIdx = 0;
          else if (lum < 0.56) toneIdx = 1;
          else if (lum < 0.8) toneIdx = 2;
          else toneIdx = 3;

          const normDist = Math.min(1, Math.hypot(c - cx, r - cy) / maxDist);
          const inwardOrder = clamp01(1 - normDist + (hashCell(c, r) - 0.5) * 0.22);

          items.push({ col: c, row: r, char, toneIdx, inwardOrder });
        }
      }

      samplesRef.current = { cols, rows, items };
      lastDrawnStepRef.current = -1;
      setImgReady(true);
    };

    img.onerror = () => {
      if (active) setImgFailed(true);
    };

    return () => {
      active = false;
    };
  }, [src]);

  // Redraw only when discrete 12-step scroll reveal, container size, or theme changes (zero continuous RAF)
  useEffect(() => {
    const host = containerRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const sampled = samplesRef.current;
    if (!host || !canvas || !ctx || !sampled || !imgReady) return;

    const draw = (force = false) => {
      const rawProgress = revealProgressRef ? revealProgressRef.current : 1;
      const clamped = clamp01(rawProgress);
      const stepped = clamped >= 1 ? 1 : Math.floor(clamped * 12) / 12;

      if (!force && stepped === lastDrawnStepRef.current) return;
      lastDrawnStepRef.current = stepped;

      const w = host.clientWidth || 224;
      const h = host.clientHeight || 224;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(w * dpr);
      const targetH = Math.round(h * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const styles = getComputedStyle(canvas);
      const deep = styles.getPropertyValue('--sky-deep').trim() || '#0099ff';
      const mid = styles.getPropertyValue('--sky-mid').trim() || '#57c1ff';
      const pale = styles.getPropertyValue('--sky-pale').trim() || '#bce6ff';
      const tones = ['#0b0d10', deep, mid, pale];

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const cellW = w / sampled.cols;
      const cellH = h / sampled.rows;
      const fontSize = Math.max(5.5, cellH * 1.18);

      ctx.font = `600 ${fontSize.toFixed(1)}px "IBM Plex Mono", ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const item of sampled.items) {
        if (item.inwardOrder > stepped) continue;
        if (item.toneIdx <= 2) {
          ctx.fillStyle =
            item.toneIdx === 0 ? 'rgba(0, 153, 255, 0.08)' : 'rgba(87, 193, 255, 0.14)';
          ctx.fillRect(
            item.col * cellW,
            item.row * cellH,
            Math.ceil(cellW),
            Math.ceil(cellH),
          );
        }
        ctx.fillStyle = tones[item.toneIdx];
        ctx.fillText(
          item.char,
          (item.col + 0.5) * cellW,
          (item.row + 0.52) * cellH,
        );
      }
    };

    draw(true);

    const ro = new ResizeObserver(() => {
      lastDrawnStepRef.current = -1;
      draw(true);
    });
    ro.observe(host);

    let raf1 = 0;
    let raf2 = 0;
    const onScroll = () => {
      if (raf1 || raf2) return;
      // Read after parent ScrollHero applies scroll progress
      raf1 = requestAnimationFrame(() => {
        raf1 = 0;
        raf2 = requestAnimationFrame(() => {
          raf2 = 0;
          draw(false);
        });
      });
    };

    if (revealProgressRef) {
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [imgReady, inkRevision, revealProgressRef]);

  const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';

  return (
    <button
      ref={containerRef}
      type="button"
      aria-pressed={tapped}
      aria-label={
        isClear
          ? pick({
              en: 'Showing clear photo of Satria. Move away or tap to return ASCII filter.',
              id: 'Menampilkan foto jelas Satria. Geser kursor atau ketuk untuk kembali ke filter ASCII.',
            })
          : pick({
              en: 'ASCII filtered portrait of Satria. Hover, focus, or tap to reveal clear face.',
              id: 'Potret ASCII Satria. Arahkan kursor, fokus, atau ketuk untuk menampilkan wajah asli.',
            })
      }
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') {
          setHovered(false);
          setTapped(false);
        }
      }}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      onClick={() => {
        setTapped((prev) => !prev);
      }}
      className={`relative block h-full w-full overflow-hidden bg-transparent border-0 p-0 ${className}`}
    >
      {/* Frameless zoomed underlying photo aligned pixel-for-pixel with ASCII crop */}
      {!imgFailed && (
        <span
          className="block h-full w-full overflow-hidden"
          style={{
            opacity: isClear ? 1 : 0,
            transform: reducedMotion ? 'none' : isClear ? 'scale(1)' : 'scale(0.98)',
            transition: reducedMotion
              ? 'opacity 180ms ease-out'
              : `opacity 260ms ${ease}, transform 260ms ${ease}`,
            willChange: reducedMotion ? 'opacity' : 'opacity, transform',
          }}
        >
          <img
            src={src}
            alt="Satria"
            width={480}
            height={480}
            fetchPriority="high"
            style={
              cropLayout
                ? {
                    width: `${cropLayout.widthPct}%`,
                    height: `${cropLayout.heightPct}%`,
                    marginLeft: `${cropLayout.marginLeftPct}%`,
                    marginTop: `${cropLayout.marginTopPct}%`,
                    maxWidth: 'none',
                    maxHeight: 'none',
                  }
                : undefined
            }
            className="block pointer-events-none select-none"
          />
        </span>
      )}

      {/* Frameless GPU-composited ASCII Art Overlay */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{
          opacity: isClear ? 0 : 1,
          transform: reducedMotion ? 'none' : isClear ? 'scale(1.06)' : 'scale(1)',
          filter: reducedMotion ? 'none' : isClear ? 'blur(3px)' : 'none',
          transition: reducedMotion
            ? 'opacity 180ms ease-out'
            : `opacity 260ms ${ease}, transform 260ms ${ease}, filter 260ms ${ease}`,
          willChange: reducedMotion ? 'opacity' : 'opacity, transform, filter',
        }}
      />
    </button>
  );
}
