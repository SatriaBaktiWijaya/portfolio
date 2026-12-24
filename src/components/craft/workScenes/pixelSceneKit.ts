/**
 * Shared virtual-grid Pixel Art rendering toolkit for ProjectDetailPage header dioramas.
 * Renders onto an offscreen/logical integer pixel buffer (height = SCENE_H logical px)
 * scaled crisply with `image-rendering: pixelated` at exact integer CSS pixel multiples.
 *
 * All colors are deterministically quantized into the portfolio's signature Azure Sky-Blue
 * monochrome ramp (#082347 -> #0b2e59 -> #0072c6 -> #0099ff -> #57c1ff -> #bce6ff -> #ffffff)
 * so every project banner shares 100% visual cohesion with the Hero, Sky Kingdom, Island,
 * Forest, and Sea worlds.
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

/**
 * Portfolio-consistent 11-stop Azure Sky-Blue ramp (deep twilight navy -> pure white).
 * Strictly zero muddy greys and zero harsh pure black (#000000).
 */
const AZURE_RAMP = [
  '#082347', // 0: deepest twilight shadow
  '#0b2e59', // 1: midnight azure (matches GitHub peak)
  '#0c4a87', // 2: deep cobalt
  '#006ec4', // 3: strong azure
  '#0099ff', // 4: --sky-deep
  '#2bb0ff', // 5: vivid sky
  '#57c1ff', // 6: --sky-mid
  '#87d4ff', // 7: soft sky
  '#bce6ff', // 8: --sky-pale
  '#e3f5ff', // 9: ice mist highlight
  '#ffffff', // 10: --bg-page pure white
] as const;

export type AzureProfileKey =
  | 'default'
  | 'kopi-loka'
  | 'riceguard'
  | 'field-shift'
  | 'ngelaprak'
  | 'etalase-pertanian';

interface AzureToneProfile {
  /** Minimum ramp index for darkest tones (keeps daytime scenes airy, not heavy dark) */
  minIdx: number;
  /** Luminance lift added before quantization */
  lift: number;
  /** Gamma curve (<1 brightens midtones, >1 deepens midtones) */
  gamma: number;
  /** Per-hue offsets so adjacent green/amber/blue elements retain crisp figure-ground contrast */
  greenBias: number;
  warmBias: number;
  blueBias: number;
}

const AZURE_PROFILES: Record<AzureProfileKey, AzureToneProfile> = {
  default: {
    minIdx: 1,
    lift: 0.04,
    gamma: 0.95,
    greenBias: -0.06,
    warmBias: 0.05,
    blueBias: 0.02,
  },
  // Cozy cafe: lift dark walnut slightly into rich cobalt/azure so ceiling stays harmonious behind navbar
  'kopi-loka': {
    minIdx: 1,
    lift: 0.1,
    gamma: 0.88,
    greenBias: -0.1,
    warmBias: 0.03,
    blueBias: 0.08,
  },
  // WebGIS Indonesia map: keep ocean airy pale/mid sky, surplus green islands deep cobalt, deficit amber crisp bright/mid
  riceguard: {
    minIdx: 1,
    lift: 0.06,
    gamma: 0.94,
    greenBias: -0.18,
    warmBias: -0.02,
    blueBias: 0.1,
  },
  // Orbital NASA satellite: keep crisp twilight upper sky while separating green/gold/lime farmland strips
  'field-shift': {
    minIdx: 0,
    lift: 0.06,
    gamma: 0.9,
    greenBias: -0.1,
    warmBias: 0.12,
    blueBias: 0.02,
  },
  // Twilight developer workstation: lift dark studio slightly into crisp twilight azure with glowing pale-sky code/docs
  ngelaprak: {
    minIdx: 1,
    lift: 0.12,
    gamma: 0.85,
    greenBias: 0.08,
    warmBias: 0.12,
    blueBias: 0.04,
  },
  // Sunny Banyumas harvest market: bright airy sky & road, crisp deep-azure awning/crates/truck contrast
  'etalase-pertanian': {
    minIdx: 1,
    lift: 0.08,
    gamma: 0.92,
    greenBias: -0.12,
    warmBias: -0.16,
    blueBias: 0.08,
  },
};

let activeProfileKey: AzureProfileKey = 'default';
const colorRemapCache = new Map<string, string>();

export function setActiveAzureProfile(key: AzureProfileKey): void {
  activeProfileKey = key;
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
 * Remaps any hex color into the portfolio's crisp Azure Sky-Blue monochrome ramp
 * with hue-aware contrast separation and O(1) memoization.
 */
export function toAzureColor(color: string): string {
  const cacheKey = `${activeProfileKey}|${color}`;
  const cached = colorRemapCache.get(cacheKey);
  if (cached) return cached;

  const rgb = parseColorRgb(color);
  if (!rgb) {
    colorRemapCache.set(cacheKey, color);
    return color;
  }

  const [r, g, b] = rgb;
  // Preserve pure white strictly for bottom Bayer fades, clouds, and crisp highlights
  if (r >= 248 && g >= 248 && b >= 248) {
    colorRemapCache.set(cacheKey, '#ffffff');
    return '#ffffff';
  }

  const prof = AZURE_PROFILES[activeProfileKey];
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const sat = maxC > 0 ? (maxC - minC) / maxC : 0;

  // Perceptual luminance
  let l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  // Apply gentle hue-based separation only for chromatic colors so contrasting elements stay readable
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
  const curved = Math.pow(clamped, prof.gamma);
  const lifted = Math.max(0, Math.min(1, curved * (1 - prof.lift) + prof.lift));

  const maxIdx = AZURE_RAMP.length - 1;
  const span = maxIdx - prof.minIdx;
  const idx = Math.max(prof.minIdx, Math.min(maxIdx, prof.minIdx + Math.round(lifted * span)));
  const mapped = AZURE_RAMP[idx];

  if (colorRemapCache.size >= 1024) colorRemapCache.clear();
  colorRemapCache.set(cacheKey, mapped);
  return mapped;
}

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

  const mappedA = colorA ? toAzureColor(colorA) : null;
  const mappedB = colorB ? toAzureColor(colorB) : null;
  const threshold = Math.max(0, Math.min(16, Math.round(ratio * 16)));
  const key = `${mappedA ?? ''}|${mappedB ?? ''}|${threshold}`;
  if (map.has(key)) return map.get(key) ?? null;

  const tile = document.createElement('canvas');
  tile.width = 4;
  tile.height = 4;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  for (let by = 0; by < 4; by++) {
    for (let bx = 0; bx < 4; bx++) {
      if (BAYER_4X4[by * 4 + bx] < threshold) {
        if (mappedB) {
          tctx.fillStyle = mappedB;
          tctx.fillRect(bx, by, 1, 1);
        }
      } else if (mappedA) {
        tctx.fillStyle = mappedA;
        tctx.fillRect(bx, by, 1, 1);
      }
    }
  }

  const pat = ctx.createPattern(tile, 'repeat');
  if (map.size >= 240) map.clear();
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
  ctx.fillStyle = toAzureColor(color);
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
  ctx.fillStyle = toAzureColor(color);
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

  ctx.fillStyle = toAzureColor(color);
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
      ctx.fillStyle = toAzureColor(color);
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
