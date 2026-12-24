/**
 * Shared virtual-grid Pixel Art rendering toolkit for ProjectDetailPage header dioramas.
 * Renders onto an offscreen/logical integer pixel buffer (height = SCENE_H logical px)
 * scaled crisply with `image-rendering: pixelated` at exact integer CSS pixel multiples.
 */

export const SCENE_H = 88; // 88 logical px -> 264px on desktop (3x), 176px on mobile (2x)

export interface SceneDrawContext {
  ctx: CanvasRenderingContext2D;
  /** Logical pixel width (adapts smoothly to viewport, centered around cx) */
  w: number;
  /** Fixed logical pixel height (SCENE_H = 88) */
  h: number;
  /** Horizontal center of the logical canvas (floor(w / 2)) */
  cx: number;
  /** Integer animation tick counter (increments at ~10 FPS; 0 when reducedMotion) */
  frame: number;
  /** Elapsed seconds (0 when reducedMotion) */
  time: number;
  /** True when user prefers reduced motion */
  reducedMotion: boolean;
}

export type WorkScenePainter = (s: SceneDrawContext) => void;

const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

const patternCache = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasPattern | null>>();

function getBayerPattern(
  ctx: CanvasRenderingContext2D,
  colorA: string | null,
  colorB: string | null,
  ratio: number,
): CanvasPattern | null {
  let map = patternCache.get(ctx);
  if (!map) {
    map = new Map();
    patternCache.set(ctx, map);
  }

  const threshold = Math.max(0, Math.min(16, Math.round(ratio * 16)));
  const key = `${colorA ?? ''}|${colorB ?? ''}|${threshold}`;
  if (map.has(key)) return map.get(key) ?? null;

  const tile = document.createElement('canvas');
  tile.width = 4;
  tile.height = 4;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  for (let by = 0; by < 4; by++) {
    for (let bx = 0; bx < 4; bx++) {
      if (BAYER_4X4[by * 4 + bx] < threshold) {
        if (colorB) {
          tctx.fillStyle = colorB;
          tctx.fillRect(bx, by, 1, 1);
        }
      } else if (colorA) {
        tctx.fillStyle = colorA;
        tctx.fillRect(bx, by, 1, 1);
      }
    }
  }

  const pat = ctx.createPattern(tile, 'repeat');
  if (map.size >= 160) map.clear();
  map.set(key, pat);
  return pat;
}

/** Integer-snapped crisp pixel rectangle */
export function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (rw <= 0 || rh <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(rx, ry, rw, rh);
}

/** Crisp 1-logical-pixel 4x4 ordered Bayer dithered rectangle */
export function ditherRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colorA: string | null,
  colorB: string | null,
  ratio: number,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (rw <= 0 || rh <= 0) return;

  if (ratio <= 0) {
    if (colorA) px(ctx, rx, ry, rw, rh, colorA);
    return;
  }
  if (ratio >= 1) {
    if (colorB) px(ctx, rx, ry, rw, rh, colorB);
    return;
  }

  const pat = getBayerPattern(ctx, colorA, colorB, ratio);
  if (!pat) return;
  ctx.fillStyle = pat;
  ctx.fillRect(rx, ry, rw, rh);
}

/** Smooth 3-step ordered Bayer vertical transition between two colors */
export function ditherBandY(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colorTop: string,
  colorBot: string,
): void {
  const step = Math.max(1, Math.floor(h / 3));
  ditherRect(ctx, x, y, w, step, colorTop, colorBot, 0.25);
  ditherRect(ctx, x, y + step, w, step, colorTop, colorBot, 0.5);
  ditherRect(ctx, x, y + step * 2, w, h - step * 2, colorTop, colorBot, 0.75);
}

/** Crisp integer pixel ellipse (great for pixel clouds, foliage, lamp halos) */
export function pixelEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
): void {
  ctx.fillStyle = color;
  const rxi = Math.max(1, Math.round(rx));
  const ryi = Math.max(1, Math.round(ry));
  const cxi = Math.round(cx);
  const cyi = Math.round(cy);

  for (let dy = -ryi; dy <= ryi; dy++) {
    const ny = dy / ryi;
    const span = Math.round(Math.sqrt(Math.max(0, 1 - ny * ny)) * rxi);
    if (span <= 0) continue;
    ctx.fillRect(cxi - span, cyi + dy, span * 2, 1);
  }
}

/** Crisp Bresenham pixel line with optional dash interval */
export function pixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  dashPeriod = 0,
  dashOffset = 0,
): void {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);

  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  let step = 0;

  ctx.fillStyle = color;
  while (true) {
    if (dashPeriod <= 0 || ((step + Math.round(dashOffset)) % dashPeriod) < Math.ceil(dashPeriod / 2)) {
      ctx.fillRect(ix0, iy0, 1, 1);
    }
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
    step++;
  }
}

/**
 * Draws an ASCII sprite grid at integer logical coordinates (x, y).
 * Spaces and '.' are transparent.
 */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rows: readonly string[],
  palette: Readonly<Record<string, string>>,
  flipX = false,
): void {
  const ox = Math.round(x);
  const oy = Math.round(y);
  for (let r = 0; r < rows.length; r++) {
    const line = rows[r];
    const len = line.length;
    for (let c = 0; c < len; c++) {
      const ch = line[flipX ? len - 1 - c : c];
      if (ch === ' ' || ch === '.') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + c, oy + r, 1, 1);
    }
  }
}

/**
 * Seamless stair-stepped Bayer dither blend at the bottom edge of the banner
 * into pure white (#ffffff) so the diorama melts cleanly above the project title.
 */
export function drawBottomWhiteBlend(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ditherRect(ctx, 0, h - 6, w, 2, null, '#ffffff', 0.25);
  ditherRect(ctx, 0, h - 4, w, 2, null, '#ffffff', 0.5);
  ditherRect(ctx, 0, h - 2, w, 1, null, '#ffffff', 0.75);
  px(ctx, 0, h - 1, w, 1, '#ffffff');
}
