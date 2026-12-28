import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { PageTransition } from '@/components/layout/PageTransition';
import { BAYER_4X4, readSkyPalette } from '@/components/craft/pixelSkyEngine';

const SCENE_W = 160;
const SCENE_H = 88;

function LostKnightCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hopRef = useRef({ y: 0, vy: 0, sparks: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number }> });
  const [hops, setHops] = useState(0);

  const triggerHop = () => {
    const h = hopRef.current;
    if (h.y < -1) return;
    h.vy = -3.4;
    setHops((n) => n + 1);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      h.sparks.push({
        x: 80,
        y: 44,
        vx: Math.cos(a) * 0.9,
        vy: Math.sin(a) * 0.8 - 0.5,
        life: 18,
      });
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    canvas.width = SCENE_W;
    canvas.height = SCENE_H;
    ctx.imageSmoothingEnabled = false;

    const pal = readSkyPalette();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tick = 0;
    let rafId = 0;

    const drawBayerBand = (y0: number, h: number, cA: string, cB: string, ratio: number) => {
      ctx.fillStyle = cA;
      ctx.fillRect(0, y0, SCENE_W, h);
      ctx.fillStyle = cB;
      const th = Math.round(ratio * 16);
      for (let y = y0; y < y0 + h; y++) {
        for (let x = 0; x < SCENE_W; x++) {
          if (BAYER_4X4[(y & 3) * 4 + (x & 3)] < th) ctx.fillRect(x, y, 1, 1);
        }
      }
    };

    const render = () => {
      const bob = reduced ? 0 : Math.round(Math.sin(tick * 0.05) * 1.2);
      const lookLeft = !reduced && Math.floor(tick / 55) % 2 === 1;
      const showQuestion = reduced || Math.floor(tick / 28) % 3 !== 2;

      // 4-color Azure pixel sky
      ctx.fillStyle = pal.deep;
      ctx.fillRect(0, 0, SCENE_W, 12);
      drawBayerBand(12, 8, pal.deep, pal.mid, 0.5);
      ctx.fillStyle = pal.mid;
      ctx.fillRect(0, 20, SCENE_W, 16);
      drawBayerBand(36, 10, pal.mid, pal.pale, 0.5);
      ctx.fillStyle = pal.pale;
      ctx.fillRect(0, 46, SCENE_W, 24);
      drawBayerBand(70, 10, pal.pale, pal.bgPage, 0.5);
      ctx.fillStyle = pal.bgPage;
      ctx.fillRect(0, 80, SCENE_W, 8);

      // Drifting clouds
      const c1 = Math.round(((tick * 0.14 + 22) % (SCENE_W + 30)) - 15);
      const c2 = Math.round(((tick * 0.1 + 112) % (SCENE_W + 30)) - 15);
      for (const [cx, cy, cw] of [
        [c1, 18, 18],
        [c2, 28, 14],
      ]) {
        ctx.fillStyle = pal.bgPage;
        ctx.fillRect(cx, cy, cw, 3);
        ctx.fillRect(cx + 3, cy - 2, cw - 6, 2);
      }

      // Tiny V-bird
      const bx = Math.round(((tick * 0.22 + 40) % (SCENE_W + 20)) - 10);
      const by = 14 + Math.round(Math.sin(tick * 0.06));
      const wingUp = Math.floor(tick / 14) % 2 === 0;
      ctx.fillStyle = pal.bgPage;
      ctx.fillRect(bx + 2, by + 1, 1, 1);
      ctx.fillRect(bx + 1, by + (wingUp ? 0 : 1), 1, 1);
      ctx.fillRect(bx + 3, by + (wingUp ? 0 : 1), 1, 1);
      ctx.fillRect(bx, by + (wingUp ? -1 : 2), 1, 1);
      ctx.fillRect(bx + 4, by + (wingUp ? -1 : 2), 1, 1);

      // Lone floating cloud island in the center
      const iy = 56 + bob;
      ctx.fillStyle = pal.bgPage;
      ctx.fillRect(62, iy, 36, 3);
      ctx.fillRect(65, iy - 1, 30, 1);
      ctx.fillStyle = pal.mid;
      ctx.fillRect(64, iy + 3, 32, 3);
      ctx.fillStyle = pal.deep;
      ctx.fillRect(68, iy + 6, 24, 3);
      ctx.fillRect(72, iy + 9, 16, 3);
      ctx.fillRect(76, iy + 12, 8, 2);
      ctx.fillRect(79, iy + 14, 2, 2);
      // Tiny detached pebble
      ctx.fillStyle = pal.mid;
      ctx.fillRect(54, iy + 9 + (bob > 0 ? 1 : 0), 3, 2);
      ctx.fillRect(104, iy + 7 - (bob > 0 ? 1 : 0), 3, 2);

      // Signpost pointing nowhere
      ctx.fillStyle = pal.deep;
      ctx.fillRect(92, iy - 10, 1, 10);
      ctx.fillStyle = pal.bgPage;
      ctx.fillRect(88, iy - 9, 9, 3);
      ctx.fillStyle = pal.deep;
      ctx.fillRect(89, iy - 8, 2, 1);
      ctx.fillRect(93, iy - 8, 3, 1);

      // Hop physics
      const hop = hopRef.current;
      if (hop.y < 0 || hop.vy < 0) {
        hop.y += hop.vy;
        hop.vy += 0.28;
        if (hop.y >= 0) {
          hop.y = 0;
          hop.vy = 0;
        }
      }

      // Lost Knight on the island
      const kx = 77;
      const ky = iy - 1 + Math.round(hop.y);
      const dir = lookLeft ? -1 : 1;

      // Shadow
      ctx.fillStyle = pal.pale;
      ctx.fillRect(kx - 2, iy, 6, 1);
      // Boots
      ctx.fillStyle = '#0b0d10';
      ctx.fillRect(kx - 1, ky - 2, 2, 2);
      ctx.fillRect(kx + 2, ky - 2, 2, 2);
      // Tunic + cape
      ctx.fillStyle = pal.deep;
      ctx.fillRect(kx - 1, ky - 6, 5, 4);
      ctx.fillStyle = pal.mid;
      ctx.fillRect(kx - (dir > 0 ? 3 : -4), ky - 5, 2, 3);
      // Tiny open map in knight's hand
      ctx.fillStyle = pal.bgPage;
      ctx.fillRect(kx + (dir > 0 ? 4 : -4), ky - 5, 3, 3);
      ctx.fillStyle = pal.deep;
      ctx.fillRect(kx + (dir > 0 ? 5 : -3), ky - 4, 1, 1);
      // Helmet
      const hy = ky - 11;
      ctx.fillStyle = pal.deep;
      ctx.fillRect(kx - 1, hy - 2, 4, 2);
      ctx.fillStyle = '#0b0d10';
      ctx.fillRect(kx - 1, hy, 5, 5);
      ctx.fillRect(kx, hy - 1, 3, 1);
      ctx.fillStyle = pal.bgPage;
      ctx.fillRect(kx, hy, 2, 1);
      // Visor eye pointing left or right
      ctx.fillStyle = pal.deep;
      ctx.fillRect(dir > 0 ? kx + 2 : kx - 1, hy + 2, 2, 1);

      // Blinking "?" pixel bubble above knight
      if (showQuestion) {
        const qx = kx + 1;
        const qy = hy - 11;
        ctx.fillStyle = pal.bgPage;
        ctx.fillRect(qx - 3, qy, 7, 7);
        ctx.fillStyle = pal.deep;
        // Pixel "?" glyph
        ctx.fillRect(qx - 1, qy + 1, 3, 1);
        ctx.fillRect(qx + 1, qy + 2, 1, 1);
        ctx.fillRect(qx, qy + 3, 1, 1);
        ctx.fillRect(qx, qy + 5, 1, 1);
      }

      // Sparkles
      for (let i = hop.sparks.length - 1; i >= 0; i--) {
        const sp = hop.sparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.life -= 1;
        if (sp.life <= 0) {
          hop.sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = sp.life > 9 ? pal.bgPage : pal.deep;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 1, 1);
      }

      if (!reduced) {
        tick += 1;
        rafId = window.requestAnimationFrame(render);
      }
    };

    render();
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <button
      type="button"
      onClick={triggerHop}
      aria-label="Lost pixel knight diorama — click to hop"
      className="group relative mx-auto block w-full max-w-[340px] overflow-hidden rounded-[22px] border border-[var(--line-faded)] bg-[#bce6ff] shadow-[0_14px_36px_rgba(0,153,255,0.14)] transition-transform active:scale-[0.985]"
    >
      <canvas
        ref={canvasRef}
        className="block w-full aspect-[160/88]"
        style={{ imageRendering: 'pixelated' }}
      />
      {hops > 0 && (
        <span className="pointer-events-none absolute right-2.5 top-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#0077d4] tabular-nums shadow-xs">
          ? ×{hops}
        </span>
      )}
    </button>
  );
}

export function NotFoundPage() {
  const { pick } = useLang();

  return (
    <PageTransition>
      <div className="mx-auto max-w-[680px] px-4 sm:px-8 pt-28 sm:pt-36 pb-24 text-center">
        <LostKnightCanvas />

        <p className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0077d4] tabular-nums">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          <span>404 · {pick({ en: 'Uncharted cloud', id: 'Awan tak terpetakan' })}</span>
        </p>
        <h1 className="mt-2 font-display italic text-5xl sm:text-6xl leading-[1.05] text-[var(--ink)]">
          {pick({ en: 'The knight took a wrong turn.', id: 'Ksatrianya salah belok.' })}
        </h1>
        <p className="mt-3 mx-auto max-w-[44ch] text-base text-[var(--ink-muted)]">
          {pick({
            en: "This island isn't on the map yet. Let's head back to the sky kingdom.",
            id: 'Pulau ini belum ada di peta. Yuk kembali ke halaman utama.',
          })}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0b0d10] px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{pick({ en: 'Return home', id: 'Kembali ke beranda' })}</span>
          </Link>
          <Link
            to="/#work"
            className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--line-faded)] bg-white px-5 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--line-strong)] hover:bg-[#f6f8fb] transition-colors"
          >
            {pick({ en: 'Selected Work', id: 'Lihat Karya' })}
          </Link>
          <Link
            to="/about"
            className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--line-faded)] bg-white px-5 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--line-strong)] hover:bg-[#f6f8fb] transition-colors"
          >
            {pick({ en: 'About', id: 'Tentang' })}
          </Link>
        </div>
      </div>
    </PageTransition>
  );
}
