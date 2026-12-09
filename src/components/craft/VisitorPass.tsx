import { useEffect, useId, useRef, useState } from 'react';
import { Printer, RefreshCw } from 'lucide-react';
import { useLang } from '@/context/LangContext';

type PassStage = 'idle' | 'peeking' | 'printing' | 'kept';

// 4x4 Ordered Bayer matrix (from motion-BE0gO09u analysis)
const BAYER_4X4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function fnv1a(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 1831565813) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dampedSpring(t: number, stiffness = 320, damping = 30): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const omega = Math.sqrt(stiffness);
  const zeta = damping / (2 * omega);
  const scaled = t * Math.min(2, 5.3 / (zeta * omega));
  if (zeta >= 1) {
    return 1 - (1 + omega * scaled) * Math.exp(-omega * scaled);
  }
  const omegaD = omega * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * omega * scaled) * (Math.cos(omegaD * scaled) + ((zeta * omega) / omegaD) * Math.sin(omegaD * scaled));
}

function clamp01(v: number) {
  return Math.min(1, Math.max(0, v));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function computeGenieFrames(
  from: Box,
  to: Box,
  t: number,
  strips = 14,
  lag = 0.22,
  bow = 0.16,
  maxWidth = Infinity,
): Box[] {
  const fromCenter = { x: from.x + from.w / 2, y: from.y };
  const toCenter = { x: to.x + to.w / 2, y: to.y };
  const dx = toCenter.x - fromCenter.x;
  const dy = toCenter.y - fromCenter.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ctrl = {
    x: (fromCenter.x + toCenter.x) / 2 - (dy / dist) * dist * bow,
    y: (fromCenter.y + toCenter.y) / 2 + (dx / dist) * dist * bow,
  };

  const bezier = (u: number) => ({
    x: (1 - u) ** 2 * fromCenter.x + 2 * (1 - u) * u * ctrl.x + u * u * toCenter.x,
    y: (1 - u) ** 2 * fromCenter.y + 2 * (1 - u) * u * ctrl.y + u * u * toCenter.y,
  });

  const stripProgress = (yNorm: number) =>
    dampedSpring(clamp01((t - lag * (1 - yNorm)) / (1 - lag || 1)), 320, 30);

  const yEdges = Array.from({ length: strips + 1 }, (_, i) => {
    const yn = i / strips;
    const p = stripProgress(yn);
    return bezier(p).y - lerp(from.y, to.y, p) + lerp(from.y + yn * from.h, to.y + yn * to.h, p);
  });

  return Array.from({ length: strips }, (_, i) => {
    const p = stripProgress((i + 0.5) / strips);
    const w = lerp(from.w, to.w, p);
    const y = yEdges[i];
    const h = Math.max(0.5, yEdges[i + 1] - yEdges[i]);
    const x = Math.max(0, Math.min(bezier(p).x - w / 2, maxWidth - w));
    return { x, y, w, h };
  });
}

function BayerStampCanvas({ seed }: { seed: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const cols = 16;
    const rows = 16;
    const cell = 4;
    canvas.width = cols * cell;
    canvas.height = rows * cell;

    const rand = mulberry32(seed);
    const styles = getComputedStyle(canvas);
    const deep = styles.getPropertyValue('--sky-deep').trim() || '#0099ff';
    const mid = styles.getPropertyValue('--sky-mid').trim() || '#57c1ff';
    const pale = styles.getPropertyValue('--sky-pale').trim() || '#bce6ff';
    const tones = ['#0b0d10', deep, mid, pale, '#ffffff'];

    const cx = (cols - 1) / 2 + (rand() - 0.5) * 2.5;
    const cy = (rows - 1) / 2 + (rand() - 0.5) * 2.5;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const dist = Math.hypot(x - cx, y - cy) / (cols * 0.65);
        const wave = 0.22 * Math.sin(x * 0.7 + seed) * Math.cos(y * 0.7);
        const lum = clamp01(dist + wave);
        const bayerOffset = ((BAYER_4X4[(y % 4) * 4 + (x % 4)] + 0.5) / 16 - 0.5) * 0.45;
        const idx = Math.min(4, Math.max(0, Math.floor((lum + bayerOffset) * 5)));
        ctx.fillStyle = tones[idx];
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
  }, [seed]);

  return (
    <canvas
      ref={canvasRef}
      width={64}
      height={64}
      aria-hidden="true"
      className="h-14 w-14 rounded-lg border border-black/10 shrink-0"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

export function VisitorPass() {
  const { pick } = useLang();
  const inputId = useId();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const [guestName, setGuestName] = useState('');
  const [issuedName, setIssuedName] = useState('Guest');
  const [passNumber, setPassNumber] = useState(1);
  const [stage, setStage] = useState<PassStage>('idle');
  const [issuedAt, setIssuedAt] = useState(() => new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }));

  const seed = fnv1a(`${issuedName}#${passNumber}`);
  const passCode = `STR-${String(seed % 10000).padStart(4, '0')}`;

  useEffect(() => {
    if (stage !== 'printing') return;

    const host = stageRef.current;
    const slot = slotRef.current;
    const card = cardRef.current;
    if (!host || !slot || !card) {
      setStage('kept');
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setStage('kept');
      return;
    }

    let cancelled = false;
    const hostRect = host.getBoundingClientRect();
    const sRect = slot.getBoundingClientRect();
    const cRect = card.getBoundingClientRect();

    const fromBox: Box = {
      x: sRect.left - hostRect.left + Math.max(0, (sRect.width - Math.min(sRect.width * 0.65, cRect.width * 0.45)) / 2),
      y: sRect.top - hostRect.top + sRect.height * 0.5,
      w: Math.min(sRect.width * 0.65, cRect.width * 0.45),
      h: Math.max(24, cRect.height * 0.25),
    };

    const toBox: Box = {
      x: cRect.left - hostRect.left,
      y: cRect.top - hostRect.top,
      w: cRect.width,
      h: cRect.height,
    };

    const stripsCount = 14;
    const durationMs = 560;
    const stripHeight = toBox.h / stripsCount;
    const sourceCanvases = card.querySelectorAll('canvas');

    const stripNodes = Array.from({ length: stripsCount }, (_, s) => {
      const wrap = document.createElement('div');
      wrap.className = 'genie-strip';
      Object.assign(wrap.style, {
        position: 'absolute',
        left: `${toBox.x}px`,
        top: `${toBox.y + s * stripHeight}px`,
        width: `${toBox.w}px`,
        height: `${Math.ceil(stripHeight) + 1}px`,
        overflow: 'hidden',
        transformOrigin: '0 0',
        pointerEvents: 'none',
        zIndex: '20',
      });

      const clone = card.cloneNode(true) as HTMLElement;
      clone.removeAttribute('id');
      Object.assign(clone.style, {
        position: 'absolute',
        left: '0px',
        top: `${-s * stripHeight}px`,
        width: `${toBox.w}px`,
        height: `${toBox.h}px`,
        opacity: '1',
        margin: '0',
      });

      clone.querySelectorAll('canvas').forEach((c, idx) => {
        const src = sourceCanvases[idx];
        const cctx = c.getContext('2d');
        if (src && cctx) cctx.drawImage(src, 0, 0);
      });

      wrap.appendChild(clone);
      host.appendChild(wrap);
      return wrap;
    });

    const framesPerStrip: Keyframe[][] = stripNodes.map(() => []);
    const steps = Math.max(12, Math.round(durationMs / 16));

    for (let step = 0; step <= steps; step++) {
      const boxes = computeGenieFrames(fromBox, toBox, step / steps, stripsCount, 0.22, 0.16, host.clientWidth || Infinity);
      boxes.forEach((b, i) => {
        const sx = b.w / (toBox.w || 1);
        const sy = b.h / (stripHeight || 1);
        framesPerStrip[i].push({
          transform: `translate(${b.x - toBox.x}px, ${b.y - (toBox.y + i * stripHeight)}px) scale(${sx}, ${sy})`,
        });
      });
    }

    const animations = stripNodes.map((node, i) =>
      node.animate(framesPerStrip[i], {
        duration: durationMs,
        easing: 'linear',
        fill: 'forwards',
      }).finished,
    );

    Promise.all(animations)
      .catch(() => {})
      .finally(() => {
        stripNodes.forEach((n) => n.remove());
        if (!cancelled) {
          setStage('kept');
        }
      });

    return () => {
      cancelled = true;
      stripNodes.forEach((n) => n.remove());
    };
  }, [stage, passNumber, issuedName]);

  const handlePrint = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = guestName.trim() || 'Guest';
    setIssuedName(cleaned);
    setIssuedAt(new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }));
    setPassNumber((n) => n + 1);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setStage('kept');
      return;
    }

    setStage('peeking');
    window.setTimeout(() => {
      setStage('printing');
    }, 180);
  };

  return (
    <div
      ref={stageRef}
      className="relative rounded-2xl border border-[var(--line-faded)] bg-[var(--bg-subtle)] p-6 sm:p-7 overflow-hidden"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-[var(--ink)]">
            {pick({ en: 'Visitor pass printer', id: 'Printer kartu pengunjung' })}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)] mt-1">
            {pick({
              en: 'Print a deterministic 4x4 Bayer-dithered pass animated with 14 Bezier genie strips.',
              id: 'Cetak kartu dengan stempel dithering Bayer 4x4 dan animasi 14 strip Bezier.',
            })}
          </p>
        </div>
        <span className="font-mono-tech text-[11px] rounded-md bg-white px-2 py-1 border border-[var(--line-faded)] text-[var(--ink-faint)]">
          #{String(passNumber).padStart(2, '0')}
        </span>
      </div>

      {/* Physical printer slot */}
      <div className="mt-5">
        <div
          ref={slotRef}
          className="relative h-4 rounded-full bg-[#0b0d10] shadow-inner flex items-center justify-center px-3"
          aria-hidden="true"
        >
          <div className="h-1 w-full rounded-full bg-white/15" />
          {stage === 'peeking' && (
            <div className="absolute -bottom-1.5 h-2.5 w-36 rounded-b bg-white border border-t-0 border-black/15 shadow-xs transition-transform" />
          )}
        </div>
      </div>

      {/* Input form */}
      <form onSubmit={handlePrint} className="mt-5 flex flex-col sm:flex-row gap-2.5">
        <div className="flex-1">
          <label htmlFor={inputId} className="sr-only">
            {pick({ en: 'Your name for the visitor pass', id: 'Nama Anda untuk kartu pengunjung' })}
          </label>
          <input
            id={inputId}
            type="text"
            maxLength={32}
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder={pick({ en: 'Your Name (optional)', id: 'Nama Anda (opsional)' })}
            className="w-full min-h-[44px] rounded-xl border border-[var(--line-strong)] bg-white px-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-faint)]"
          />
        </div>
        <button
          type="submit"
          disabled={stage === 'peeking' || stage === 'printing'}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b0d10] px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60 transition-colors shrink-0"
        >
          {stage === 'kept' ? (
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Printer className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {stage === 'kept'
              ? pick({ en: 'Reprint pass', id: 'Cetak ulang' })
              : pick({ en: 'Print pass', id: 'Cetak kartu' })}
          </span>
        </button>
      </form>

      {/* Kept Pass Card Holder */}
      <div className="mt-5 min-h-[124px] flex items-center justify-center">
        {stage === 'idle' || stage === 'peeking' ? (
          <div className="w-full rounded-xl border border-dashed border-[var(--line-strong)] bg-white/60 p-5 text-center text-xs text-[var(--ink-muted)]">
            {pick({
              en: 'No pass printed yet. Enter your name above or leave blank for Guest, then press Print pass.',
              id: 'Belum ada kartu dicetak. Isi nama di atas atau biarkan kosong untuk Tamu, lalu tekan Cetak kartu.',
            })}
          </div>
        ) : (
          <div
            ref={cardRef}
            style={{ opacity: stage === 'kept' ? 1 : 0 }}
            className="w-full rounded-xl border border-black/12 bg-white p-4 shadow-sm flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <BayerStampCanvas seed={seed} />
              <div className="min-w-0">
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[var(--ink-faint)]">
                  {pick({ en: 'Visitor Pass', id: 'Kartu Pengunjung' })} · {passCode}
                </p>
                <p className="font-display italic text-2xl leading-tight text-[var(--ink)] truncate">
                  {issuedName}
                </p>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Satria Portfolio · {issuedAt}
                </p>
              </div>
            </div>
            <div className="hidden sm:flex flex-col items-end text-right font-mono-tech text-[10px] text-[var(--ink-faint)] shrink-0">
              <span>BAYER 4X4</span>
              <span>BAY-SEED:{(seed % 997).toString().padStart(3, '0')}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
