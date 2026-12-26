import { readSkyPalette, type SkyPalette } from '../pixelSkyEngine';

/**
 * Shared virtual-grid Pixel Art rendering toolkit for ProjectDetailPage header dioramas.
 * Renders onto a logical integer pixel buffer (height = SCENE_H logical px) scaled crisply
 * with `image-rendering: pixelated` at exact integer CSS multiples (3px on desktop = exact
 * DITHER unit of SkyCanvas / SkyKingdomTransition / Forest / Sea).
 *
 * Color consistency contract:
 * Every single pixel rendered by every scene uses STRICTLY the website's 4 exact Azure sky
 * colors read from CSS variables:
 *   - --sky-deep  (#0099ff)
 *   - --sky-mid   (#57c1ff)
 *   - --sky-pale  (#bce6ff)
 *   - --bg-page   (#ffffff)
 * All intermediate tonal depth is achieved exclusively through 4x4 ordered Bayer dithering
 * between adjacent stops — zero dark navy, zero grey, zero extra hex shades.
 */

export const SCENE_H = 88; // 88 logical px -> 264px on desktop (3x = DITHER), 176px on mobile (2x)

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

export type AzureProfileKey =
  | 'default'
  | 'kopi-loka'
  | 'riceguard'
  | 'speakmate'
  | 'field-shift'
  | 'ngelaprak'
  | 'etalase-pertanian';

interface AzureToneProfile {
  /** Luminance curve (<1 opens up dark tones into Bayer midtones, >1 deepens midtones) */
  gamma: number;
  /** Subtle baseline shift so night/wood scenes keep airy sky-blue balance */
  shift: number;
  /** Per-hue offsets preserving figure-ground contrast when mapped to the 4-color ramp */
  greenBias: number;
  warmBias: number;
  blueBias: number;
}

const AZURE_PROFILES: Record<AzureProfileKey, AzureToneProfile> = {
  default: { gamma: 0.96, shift: 0.0, greenBias: -0.08, warmBias: 0.06, blueBias: 0.02 },
  // Cafe interior: dark walnut -> #0099ff / deep-mid Bayer, warm cream walls -> #bce6ff / pale-white, sunbeams -> #ffffff
  'kopi-loka': { gamma: 0.92, shift: 0.03, greenBias: -0.1, warmBias: 0.04, blueBias: 0.06 },
  // Indonesia WebGIS: keep sky/ocean bright #bce6ff-#57c1ff, surplus islands crisp #0099ff, deficit distinct mid/pale-rimmed
  riceguard: { gamma: 0.95, shift: 0.01, greenBias: -0.22, warmBias: -0.06, blueBias: 0.1 },
  // SpeakMate Voice AI studio: already authored in native 4-color Azure palette
  speakmate: { gamma: 1.0, shift: 0.0, greenBias: 0.0, warmBias: 0.0, blueBias: 0.0 },
  // Orbital NASA: upper sky -> #0099ff with crisp #ffffff stars, horizon -> #57c1ff/#bce6ff, patchwork fields clearly separated
  'field-shift': { gamma: 0.92, shift: 0.02, greenBias: -0.14, warmBias: 0.12, blueBias: 0.02 },
  // Dev studio: dark studio wall -> #0099ff / deep-mid Bayer, glowing IDE code & .DOCX/.PDF -> #bce6ff / #ffffff
  ngelaprak: { gamma: 0.88, shift: 0.04, greenBias: 0.12, warmBias: 0.14, blueBias: 0.05 },
  // Banyumas morning market: bright #57c1ff/#bce6ff sky & #ffffff clouds, crisp #0099ff awning/crates/truck/storefront
  'etalase-pertanian': { gamma: 0.94, shift: 0.02, greenBias: -0.16, warmBias: -0.22, blueBias: 0.08 },
};

const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

let activeProfileKey: AzureProfileKey = 'default';
let activePalette: SkyPalette = {
  bgPage: '#ffffff',
  pale: '#bce6ff',
  mid: '#57c1ff',
  deep: '#0099ff',
};

interface ToneSpec {
  /** Nearest solid color from the strict 4-color homepage palette (used for 1px lines/sprites) */
  solid: string;
  /** Primary & secondary 4-color stops for Bayer-dithered fills on 2x2+ blocks */
  colorA: string;
  colorB: string;
  /** Bayer mix ratio from colorA -> colorB (0 = pure colorA, 0.25/0.5/0.75 = ordered Bayer) */
  ratio: number;
}

const toneCache = new Map<string, ToneSpec>();
const patternCache = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasPattern | null>>();

export function setActiveAzureProfile(key: AzureProfileKey): void {
  activeProfileKey = key;
  if (typeof document !== 'undefined') {
    const next = readSkyPalette();
    if (
      next.bgPage !== activePalette.bgPage ||
      next.pale !== activePalette.pale ||
      next.mid !== activePalette.mid ||
      next.deep !== activePalette.deep
    ) {
      activePalette = next;
      toneCache.clear();
    }
  }
}

function parseColorRgb(color: string): [number, number, number] | null {
  const c = color.trim();
  if (c.startsWith('#')) {
    const hex = c.slice(1);
    if (hex.length === 3) {
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16),
      ];
    }
    if (hex.length === 6 || hex.length === 8) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ];
    }
  }
  return null;
}

/**
 * Maps any source hex color strictly onto the website's 4-color Azure sky system
 * (#0099ff, #57c1ff, #bce6ff, #ffffff) plus ordered Bayer 4x4 intermediates.
 */
function resolveAzureTone(color: string): ToneSpec {
  const pal = activePalette;
  const key = `${activeProfileKey}|${color}`;
  const cached = toneCache.get(key);
  if (cached) return cached;

  const rgb = parseColorRgb(color);
  if (!rgb) {
    const fallback: ToneSpec = { solid: pal.mid, colorA: pal.mid, colorB: pal.mid, ratio: 0 };
    toneCache.set(key, fallback);
    return fallback;
  }

  const [r, g, b] = rgb;
  // Preserve exact pure white for clouds, highlights, docs, and page merge
  if (r >= 246 && g >= 246 && b >= 246) {
    const spec: ToneSpec = { solid: pal.bgPage, colorA: pal.bgPage, colorB: pal.bgPage, ratio: 0 };
    toneCache.set(key, spec);
    return spec;
  }

  const prof = AZURE_PROFILES[activeProfileKey];
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const sat = maxC > 0 ? (maxC - minC) / maxC : 0;

  let l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  if (sat > 0.18) {
    if (g >= r && g >= b) {
      l += prof.greenBias * sat;
    } else if (r >= g && r >= b) {
      l += prof.warmBias * sat;
    } else if (b >= r && b >= g) {
      l += prof.blueBias * sat;
    }
  }

  const clamped = Math.max(0, Math.min(1, l));
  const t = Math.max(0, Math.min(1, Math.pow(clamped, prof.gamma) + prof.shift));

  // Strict 4-color Azure ramp with crisp 4x4 ordered Bayer steps (matches SkyCanvas & SkyKingdomTransition)
  let spec: ToneSpec;
  if (t < 0.22) {
    spec = { solid: pal.deep, colorA: pal.deep, colorB: pal.deep, ratio: 0 };
  } else if (t < 0.34) {
    spec = { solid: pal.deep, colorA: pal.deep, colorB: pal.mid, ratio: 0.25 };
  } else if (t < 0.46) {
    spec = { solid: pal.mid, colorA: pal.deep, colorB: pal.mid, ratio: 0.5 };
  } else if (t < 0.60) {
    spec = { solid: pal.mid, colorA: pal.mid, colorB: pal.mid, ratio: 0 };
  } else if (t < 0.72) {
    spec = { solid: pal.mid, colorA: pal.mid, colorB: pal.pale, ratio: 0.5 };
  } else if (t < 0.84) {
    spec = { solid: pal.pale, colorA: pal.pale, colorB: pal.pale, ratio: 0 };
  } else if (t < 0.93) {
    spec = { solid: pal.pale, colorA: pal.pale, colorB: pal.bgPage, ratio: 0.5 };
  } else {
    spec = { solid: pal.bgPage, colorA: pal.bgPage, colorB: pal.bgPage, ratio: 0 };
  }

  if (toneCache.size >= 1024) toneCache.clear();
  toneCache.set(key, spec);
  return spec;
}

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

/** Integer-snapped crisp pixel rectangle rendered strictly in the 4-color Azure Bayer system */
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

  const tone = resolveAzureTone(color);
  // Keep 1px thin strokes/details solid so fine outlines & tiny glyphs never break up
  if (tone.ratio <= 0 || rw <= 1 || rh <= 1) {
    ctx.fillStyle = tone.solid;
    ctx.fillRect(rx, ry, rw, rh);
    return;
  }

  const pat = getBayerPattern(ctx, tone.colorA, tone.colorB, tone.ratio);
  ctx.fillStyle = pat ?? tone.solid;
  ctx.fillRect(rx, ry, rw, rh);
}

/** Crisp 1-logical-pixel 4x4 ordered Bayer dithered rectangle between two exact 4-color stops */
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

  const solidA = colorA ? resolveAzureTone(colorA).solid : null;
  const solidB = colorB ? resolveAzureTone(colorB).solid : null;

  if (ratio <= 0) {
    if (solidA) {
      ctx.fillStyle = solidA;
      ctx.fillRect(rx, ry, rw, rh);
    }
    return;
  }
  if (ratio >= 1) {
    if (solidB) {
      ctx.fillStyle = solidB;
      ctx.fillRect(rx, ry, rw, rh);
    }
    return;
  }

  if (solidA && solidA === solidB) {
    ctx.fillStyle = solidA;
    ctx.fillRect(rx, ry, rw, rh);
    return;
  }

  const pat = getBayerPattern(ctx, solidA, solidB, ratio);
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
  const tone = resolveAzureTone(color);
  const rxi = Math.max(1, Math.round(rx));
  const ryi = Math.max(1, Math.round(ry));
  const cxi = Math.round(cx);
  const cyi = Math.round(cy);

  if (tone.ratio > 0 && rxi >= 2 && ryi >= 2) {
    ctx.fillStyle = getBayerPattern(ctx, tone.colorA, tone.colorB, tone.ratio) ?? tone.solid;
  } else {
    ctx.fillStyle = tone.solid;
  }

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

  ctx.fillStyle = resolveAzureTone(color).solid;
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
 * Spaces and '.' are transparent. Uses exact 4-color solid stops so micro-sprites stay crisp.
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
      ctx.fillStyle = resolveAzureTone(color).solid;
      ctx.fillRect(ox + c, oy + r, 1, 1);
    }
  }
}

/**
 * Seamless stair-stepped Bayer dither blend at the bottom edge of the banner
 * into pure white (--bg-page) matching the Hero & Horizon transitions.
 */
export function drawBottomWhiteBlend(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const white = activePalette.bgPage;
  ditherRect(ctx, 0, h - 7, w, 2, null, white, 0.25);
  ditherRect(ctx, 0, h - 5, w, 2, null, white, 0.5);
  ditherRect(ctx, 0, h - 3, w, 2, null, white, 0.75);
  ctx.fillStyle = white;
  ctx.fillRect(0, h - 1, w, 1);
}
