import {
  drawBottomWhiteBlend,
  drawSprite,
  ditherBandY,
  ditherRect,
  pixelLine,
  px,
  type WorkScenePainter,
} from './pixelSceneKit';

/**
 * RotasiScene — NASA Earth-Observation Satellite (HLS / ECOSTRESS style)
 * scanning Banyumas patchwork climate farmland beneath Mount Slamet.
 */

const STAR_TILE_W = 128;

interface StarSpec {
  x: number;
  y: number;
  kind: 'dim' | 'bright' | 'cross' | 'warm';
  phase: number;
}

const STAR_PATTERN: readonly StarSpec[] = [
  { x: 6, y: 4, kind: 'bright', phase: 0 },
  { x: 17, y: 12, kind: 'dim', phase: 3 },
  { x: 24, y: 6, kind: 'cross', phase: 7 },
  { x: 35, y: 18, kind: 'dim', phase: 2 },
  { x: 43, y: 9, kind: 'warm', phase: 5 },
  { x: 52, y: 3, kind: 'dim', phase: 11 },
  { x: 61, y: 15, kind: 'bright', phase: 4 },
  { x: 70, y: 7, kind: 'dim', phase: 9 },
  { x: 78, y: 21, kind: 'dim', phase: 1 },
  { x: 86, y: 5, kind: 'cross', phase: 13 },
  { x: 94, y: 13, kind: 'bright', phase: 6 },
  { x: 103, y: 8, kind: 'warm', phase: 10 },
  { x: 112, y: 19, kind: 'dim', phase: 8 },
  { x: 121, y: 4, kind: 'bright', phase: 14 },
  { x: 12, y: 24, kind: 'dim', phase: 12 },
  { x: 49, y: 26, kind: 'dim', phase: 3 },
  { x: 89, y: 27, kind: 'dim', phase: 7 },
  { x: 116, y: 11, kind: 'dim', phase: 5 },
];

type CropType = 'padi' | 'sorghum' | 'mungbean' | 'fallow' | 'padiYoung';

const CROP_SEQUENCE: readonly CropType[] = [
  'padi',
  'sorghum',
  'mungbean',
  'padiYoung',
  'fallow',
  'padi',
  'mungbean',
  'sorghum',
];

const CROP_PALETTES: Readonly<
  Record<CropType, { base: string; row: string; hi: string; ndvi: string }>
> = {
  padi: {
    base: '#219955',
    row: '#167540',
    hi: '#45cc74',
    ndvi: '#33ff99',
  },
  padiYoung: {
    base: '#3ab85c',
    row: '#248c44',
    hi: '#6de080',
    ndvi: '#57ff9a',
  },
  sorghum: {
    base: '#d49624',
    row: '#a36b15',
    hi: '#f2c654',
    ndvi: '#ffd24d',
  },
  mungbean: {
    base: '#71bf39',
    row: '#4d8f22',
    hi: '#a3e35b',
    ndvi: '#8aff5c',
  },
  fallow: {
    base: '#78563c',
    row: '#593d29',
    hi: '#966f51',
    ndvi: '#ff9654',
  },
};

const HUT_SPRITE: readonly string[] = [
  '....rrrr....',
  '..rrRRRRrr..',
  '.rRRrrrrRRr.',
  'rRRRRRRRRRRr',
  '.t.bbbbbb.t.',
  '.t.bLLbbb.t.',
  '.t.bbbbbb.t.',
  '.t........t.',
];

const HUT_PALETTE: Readonly<Record<string, string>> = {
  r: '#9e3e29',
  R: '#d45a3d',
  t: '#543520',
  b: '#855836',
  L: '#ffe27a',
};

const PALM_SPRITE: readonly string[] = [
  '..gg.gg..',
  '.gGGgGGg.',
  'gG.gGg.Gg',
  '...gtg...',
  '....t....',
  '...tT....',
  '...t.....',
  '..tT.....',
];

const PALM_PALETTE: Readonly<Record<string, string>> = {
  g: '#1a6b39',
  G: '#38a855',
  t: '#5e3d24',
  T: '#875c3a',
};

/** Subtle curving Earth limb altitude in logical y */
function earthLimbY(x: number, cx: number): number {
  const dx = x - cx;
  const drop = Math.min(5, Math.floor((dx * dx) / 28000));
  return 44 + drop;
}

/** Deterministic winding river center X for any farmland row y (45..87) */
function riverCenterX(y: number, cx: number): number {
  const t = Math.max(0, (y - 45) / 40);
  return cx + 22 - t * 40 + Math.sin(t * 4.4) * (5 + t * 5);
}

/** Winding river half-width growing with perspective */
function riverHalfWidth(y: number): number {
  const t = Math.max(0, (y - 45) / 40);
  return Math.max(1, Math.round(1.2 + t * 3.4));
}

function drawSpaceAndAtmosphere(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number,
  frame: number,
  time: number,
  reducedMotion: boolean,
): void {
  // Multi-step space-to-atmosphere Bayer vertical bands
  px(ctx, 0, 0, w, 7, '#060d1f');
  ditherBandY(ctx, 0, 7, w, 9, '#060d1f', '#08142b');
  ditherBandY(ctx, 0, 16, w, 9, '#08142b', '#0f2d5e');
  ditherBandY(ctx, 0, 25, w, 9, '#0f2d5e', '#0d5ca8');
  ditherBandY(ctx, 0, 34, w, 8, '#0d5ca8', '#0099ff');
  ditherBandY(ctx, 0, 42, w, 6, '#0099ff', '#9be2ff');

  // Crisp curving Earth-limb atmospheric glow across 0..w
  const step = 4;
  for (let x = 0; x < w; x += step) {
    const segW = Math.min(step, w - x);
    const ly = earthLimbY(x + segW * 0.5, cx);
    ditherRect(ctx, x, ly - 5, segW, 2, null, '#57c1ff', 0.25);
    ditherRect(ctx, x, ly - 3, segW, 2, null, '#9be2ff', 0.5);
    px(ctx, x, ly - 1, segW, 1, '#c9f2ff');
    px(ctx, x, ly, segW, 2, '#9be2ff');
  }

  // Deterministic tiled pixel stars across 0..w
  const startTile = Math.floor((0 - cx) / STAR_TILE_W) - 1;
  const endTile = Math.ceil((w - cx) / STAR_TILE_W) + 1;
  const twinkleTick = reducedMotion ? 0 : Math.floor(frame / 3);

  for (let tile = startTile; tile <= endTile; tile++) {
    const tileOx = cx + tile * STAR_TILE_W;
    for (let i = 0; i < STAR_PATTERN.length; i++) {
      const st = STAR_PATTERN[i];
      const sx = tileOx + st.x;
      if (sx < 0 || sx >= w) continue;

      const phase = (twinkleTick + st.phase + Math.abs(tile) * 3) % 16;
      if (st.kind === 'dim') {
        const col = phase < 2 ? '#8eb8e8' : '#4a6b9c';
        px(ctx, sx, st.y, 1, 1, col);
      } else if (st.kind === 'warm') {
        const col = phase < 3 ? '#fff3c4' : '#c9b485';
        px(ctx, sx, st.y, 1, 1, col);
      } else if (st.kind === 'bright') {
        const col = phase < 3 ? '#ffffff' : '#b8dcff';
        px(ctx, sx, st.y, 1, 1, col);
        if (phase === 0) {
          px(ctx, sx - 1, st.y, 1, 1, '#588ac2');
          px(ctx, sx + 1, st.y, 1, 1, '#588ac2');
        }
      } else {
        // Cross star
        const peak = phase < 4;
        px(ctx, sx, st.y, 1, 1, peak ? '#ffffff' : '#d2ebff');
        const armCol = peak ? '#80c8ff' : '#3a6296';
        px(ctx, sx - 1, st.y, 1, 1, armCol);
        px(ctx, sx + 1, st.y, 1, 1, armCol);
        px(ctx, sx, st.y - 1, 1, 1, armCol);
        px(ctx, sx, st.y + 1, 1, 1, armCol);
      }
    }
  }

  // Subtle curved orbital trajectory dotted arc passing through satellite altitude
  const arcSpan = Math.min(Math.floor(w / 2) + 20, 220);
  const pulsePos = reducedMotion ? 24 : ((Math.floor(time * 22) % (arcSpan * 2)) - arcSpan);
  for (let dx = -arcSpan; dx <= arcSpan; dx += 4) {
    const ax = cx + dx;
    if (ax < 0 || ax >= w) continue;
    const ay = Math.round(23 + (dx * dx) / 4800 - dx * 0.015);
    if (ay < 2 || ay > 40) continue;
    const distPulse = Math.abs(dx - pulsePos);
    if (distPulse <= 4) {
      px(ctx, ax, ay, 2, 1, '#7cf2ff');
    } else if (Math.abs(dx) % 8 === 0) {
      px(ctx, ax, ay, 1, 1, '#3d79b8');
    } else {
      px(ctx, ax, ay, 1, 1, '#234a7d');
    }
  }
}

function drawHorizonMountainsAndClouds(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number,
  time: number,
  reducedMotion: boolean,
): void {
  // Subtle distant mountain silhouettes extending edge-to-edge for ultrawide continuity
  const ridgeStep = 96;
  const startR = Math.floor((0 - cx) / ridgeStep) - 1;
  const endR = Math.ceil((w - cx) / ridgeStep) + 1;

  for (let r = startR; r <= endR; r++) {
    const peakX = cx + r * ridgeStep + (r % 2 === 0 ? 18 : -14);
    const peakH = r % 2 === 0 ? 7 : 5;
    const halfW = 36 + (Math.abs(r) % 3) * 8;
    const baseY = earthLimbY(peakX, cx) + 2;

    for (let dy = 0; dy <= peakH; dy++) {
      const frac = dy / Math.max(1, peakH);
      const span = Math.round(frac * halfW);
      if (span <= 0) continue;
      const y = baseY - peakH + dy;
      px(ctx, peakX - span, y, span * 2, 1, '#3274b0');
      // Sunlit eastern flank
      const litW = Math.max(1, Math.floor(span * 0.55));
      px(ctx, peakX + 1, y, litW, 1, '#559bd1');
    }
  }

  // Hero distant silhouette: Mount Slamet at cx - 115
  const slametX = cx - 115;
  const slametBaseY = earthLimbY(slametX, cx) + 3;
  const slametPeakY = slametBaseY - 14;
  const slametH = slametBaseY - slametPeakY;

  for (let dy = 0; dy <= slametH; dy++) {
    const t = dy / slametH;
    // Broad iconic stratovolcano concave profile
    const leftSpan = Math.round(3 + Math.pow(t, 1.32) * 44);
    const rightSpan = Math.round(3 + Math.pow(t, 1.25) * 48);
    const y = slametPeakY + dy;

    // Shadow western slope
    px(ctx, slametX - leftSpan, y, leftSpan + 1, 1, dy < 4 ? '#427fb5' : '#296399');
    // Mid atmospheric slope
    px(ctx, slametX + 1, y, rightSpan, 1, dy < 4 ? '#7bc2e8' : '#4a90c7');
    // Crisp sunlit right ridge edge
    const ridgeW = Math.max(1, Math.round(rightSpan * 0.32));
    px(ctx, slametX + rightSpan - ridgeW, y, ridgeW, 1, dy < 5 ? '#b8e8ff' : '#73bce6');
    // Volcanic gully texture on lower slope
    if (dy > 5 && dy % 2 === 0) {
      px(ctx, slametX - Math.round(leftSpan * 0.45), y, 2, 1, '#1e4e7d');
      px(ctx, slametX + Math.round(rightSpan * 0.35), y, 2, 1, '#3674ab');
    }
  }
  // Subtle volcanic crater notch at top of Mount Slamet
  px(ctx, slametX - 1, slametPeakY, 3, 1, '#7bc2e8');
  px(ctx, slametX, slametPeakY, 1, 1, '#b8e8ff');
  // Atmospheric mist dithering around Slamet's foot
  ditherRect(ctx, slametX - 46, slametBaseY - 3, 96, 3, null, '#9be2ff', 0.35);

  // Secondary distant volcano silhouette on far right (cx + 148) for visual balance
  const eastX = cx + 148;
  const eastBaseY = earthLimbY(eastX, cx) + 3;
  const eastH = 9;
  for (let dy = 0; dy <= eastH; dy++) {
    const t = dy / eastH;
    const span = Math.round(2 + Math.pow(t, 1.25) * 28);
    const y = eastBaseY - eastH + dy;
    px(ctx, eastX - span, y, span, 1, '#2d68a1');
    px(ctx, eastX, y, span, 1, '#5399cf');
  }

  // Drifting wispy high-altitude pixel clouds along the horizon limb
  const cloudTile = 210;
  const drift = reducedMotion ? 0 : Math.floor(time * 3.5);
  const startC = Math.floor((0 - cx - drift) / cloudTile) - 1;
  const endC = Math.ceil((w - cx - drift) / cloudTile) + 1;

  const wisps = [
    { ox: -95, yOff: -6, rw: 26, rh: 2 },
    { ox: -18, yOff: -9, rw: 18, rh: 1 },
    { ox: 46, yOff: -5, rw: 30, rh: 2 },
    { ox: 122, yOff: -8, rw: 22, rh: 1 },
  ];

  for (let tile = startC; tile <= endC; tile++) {
    const baseOx = cx + tile * cloudTile + drift;
    for (let i = 0; i < wisps.length; i++) {
      const wp = wisps[i];
      const wx = baseOx + wp.ox;
      if (wx + wp.rw < 0 || wx > w) continue;
      const wy = earthLimbY(wx + wp.rw * 0.5, cx) + wp.yOff;
      ditherRect(ctx, wx - 3, wy + 1, wp.rw + 6, 1, null, '#bfeaff', 0.5);
      px(ctx, wx, wy, wp.rw, wp.rh, '#e4f7ff');
      px(ctx, wx + 4, wy - 1, Math.max(4, wp.rw - 10), 1, '#ffffff');
    }
  }
}

function getCropAt(colIdx: number, bandIdx: number): CropType {
  // Deterministic non-repeating feel across bands and columns
  const idx = ((colIdx * 3 + bandIdx * 5) % CROP_SEQUENCE.length + CROP_SEQUENCE.length) % CROP_SEQUENCE.length;
  return CROP_SEQUENCE[idx];
}

function drawBanyumasFarmland(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number,
  frame: number,
  reducedMotion: boolean,
): void {
  // Base agricultural horizon fill so zero background leaks through
  px(ctx, 0, 46, w, 42, '#237846');

  // Perspective depth bands (horizon -> foreground)
  const bands = [
    { y0: 46, y1: 52, plotW: 16, rowStep: 2, haze: true },
    { y0: 52, y1: 60, plotW: 24, rowStep: 2, haze: false },
    { y0: 60, y1: 71, plotW: 34, rowStep: 3, haze: false },
    { y0: 71, y1: 86, plotW: 46, rowStep: 3, haze: false },
  ];

  for (let b = 0; b < bands.length; b++) {
    const band = bands[b];
    const bandH = band.y1 - band.y0;
    const offsetShift = b * 11;
    const minCol = Math.floor((0 - cx - offsetShift) / band.plotW) - 1;
    const maxCol = Math.ceil((w - cx - offsetShift) / band.plotW) + 1;

    for (let col = minCol; col <= maxCol; col++) {
      const x0 = cx + col * band.plotW + offsetShift;
      const x1 = x0 + band.plotW;
      if (x1 < 0 || x0 > w) continue;

      const drawX = Math.max(0, x0);
      const drawW = Math.min(w, x1) - drawX;
      if (drawW <= 0) continue;

      const crop = getCropAt(col, b);
      const pal = CROP_PALETTES[crop];

      // Main crop plot fill
      px(ctx, drawX, band.y0, drawW, bandH, pal.base);

      // Crop-specific pixel micro-texture rows
      for (let ry = band.y0 + 1; ry < band.y1 - 1; ry += band.rowStep) {
        if (crop === 'padi' || crop === 'padiYoung') {
          px(ctx, drawX + 1, ry, Math.max(1, drawW - 2), 1, pal.row);
          // Occasional shimmering sawah water highlight pixels
          for (let rx = drawX + 3 + ((ry + col) % 5); rx < drawX + drawW - 2; rx += 9) {
            px(ctx, rx, ry - 1, 2, 1, pal.hi);
            if (b >= 2 && (rx + ry) % 4 === 0) {
              px(ctx, rx + 2, ry, 1, 1, '#8be6ff');
            }
          }
        } else if (crop === 'sorghum') {
          px(ctx, drawX + 1, ry, Math.max(1, drawW - 2), 1, pal.row);
          for (let rx = drawX + 2; rx < drawX + drawW - 2; rx += 4) {
            px(ctx, rx, ry - 1, 2, 1, pal.hi);
          }
        } else if (crop === 'mungbean') {
          for (let rx = drawX + 2 + ((ry % 2) * 2); rx < drawX + drawW - 2; rx += 5) {
            px(ctx, rx, ry, 2, 1, pal.row);
            px(ctx, rx + 1, ry - 1, 2, 1, pal.hi);
          }
        } else {
          // Fallow tilled volcanic soil furrows
          px(ctx, drawX + 1, ry, Math.max(1, drawW - 2), 1, pal.row);
          if (b >= 2) {
            for (let rx = drawX + 2; rx < drawX + drawW - 2; rx += 6) {
              px(ctx, rx, ry - 1, 3, 1, pal.hi);
            }
          }
        }
      }

      // Crisp raised irrigation bunds / pematang dividers
      px(ctx, drawX, band.y0, drawW, 1, b === 0 ? '#4d8a68' : '#3a6636');
      if (x0 >= 0 && x0 < w) {
        px(ctx, x0, band.y0, 1, bandH, '#32592e');
        if (x0 + 1 < w && b >= 2) {
          px(ctx, x0 + 1, band.y0 + 1, 1, bandH - 1, '#85774f');
        }
      }
    }

    // Soft atmospheric blue haze over the furthest farmland band
    if (band.haze) {
      ditherRect(ctx, 0, band.y0, w, 3, null, '#8bd5f7', 0.45);
      ditherRect(ctx, 0, band.y0 + 3, w, 3, null, '#63b8e8', 0.2);
    }
  }

  // Winding Azure Irrigation River (Serayu canal) cutting through the patchwork
  const sparkleTick = reducedMotion ? 0 : Math.floor(frame / 2);
  for (let y = 46; y < 85; y++) {
    const rcx = Math.round(riverCenterX(y, cx));
    const hw = riverHalfWidth(y);
    // Warm earthen riverbanks
    px(ctx, rcx - hw - 1, y, 1, 1, '#8f7b52');
    px(ctx, rcx + hw + 1, y, 1, 1, '#614f35');
    // Deep water edge & vibrant azure center
    px(ctx, rcx - hw, y, hw * 2 + 1, 1, '#0d6ec4');
    if (hw >= 2) {
      px(ctx, rcx - hw + 1, y, hw * 2 - 1, 1, '#1ea8ff');
    }
    // Animated crisp water glints
    if ((y + sparkleTick) % 5 === 0) {
      const gx = rcx - Math.max(0, hw - 1) + ((y * 3 + sparkleTick) % Math.max(1, hw * 2 - 1));
      px(ctx, gx, y, hw >= 3 ? 2 : 1, 1, '#a8ecff');
    }
  }

  // Farmer field hut (Gubuk Sawah) on the right-midground plot
  const hutX = cx + 68;
  const hutY = 55;
  px(ctx, hutX + 1, hutY + 7, 10, 2, '#1d4d2c'); // subtle ground shadow
  drawSprite(ctx, hutX, hutY, HUT_SPRITE, HUT_PALETTE);

  // Micro IoT Climate / Soil Sensor Stake on the left-midground bund
  const sensorX = cx - 78;
  const sensorY = 62;
  px(ctx, sensorX, sensorY + 1, 1, 6, '#9cb4cc');
  px(ctx, sensorX - 1, sensorY, 3, 1, '#215499'); // tiny solar cap
  const sensorBlink = reducedMotion ? true : frame % 12 < 6;
  px(ctx, sensorX, sensorY - 1, 1, 1, sensorBlink ? '#42ffea' : '#1b6b68');

  // Pixel palm & shade tree clusters along field bunds (hero + ultrawide repeats)
  const treeOffsets = [-142, -133, -58, 114, 123, -210, 212, -280, 285];
  for (let i = 0; i < treeOffsets.length; i++) {
    const tx = cx + treeOffsets[i];
    if (tx < -10 || tx > w + 10) continue;
    const ty = i % 2 === 0 ? 53 : 60;
    px(ctx, tx + 2, ty + 7, 5, 1, '#194a29');
    drawSprite(ctx, tx, ty, PALM_SPRITE, PALM_PALETTE, i % 2 === 1);
  }
}

function drawScanSwathAndNdvi(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number,
  lensX: number,
  lensY: number,
  scanCenterX: number,
  frame: number,
  reducedMotion: boolean,
): void {
  const footHalfW = 24;
  const groundTopY = 52;
  const groundBotY = 81;
  const footLeft = scanCenterX - footHalfW;
  const footRight = scanCenterX + footHalfW;

  // 1. Translucent Bayer-dithered scanning cone descending from nadir lens
  const beamStartY = lensY + 2;
  const totalDy = Math.max(1, groundBotY - beamStartY);

  for (let y = beamStartY; y <= groundBotY; y++) {
    const t = (y - beamStartY) / totalDy;
    const lx = Math.round(lensX + (footLeft - lensX) * t);
    const rx = Math.round(lensX + (footRight - lensX) * t);
    const bw = rx - lx + 1;
    if (bw <= 0) continue;

    // Outer cyan sheath (soft low-density Bayer dither)
    const clippedL = Math.max(0, lx);
    const clippedW = Math.min(w, rx + 1) - clippedL;
    if (clippedW > 0) {
      ditherRect(ctx, clippedL, y, clippedW, 1, null, '#22e3d9', 0.125);
      // Inner brighter emerald-cyan core
      const inset = Math.floor(bw * 0.22);
      const coreL = Math.max(0, lx + inset);
      const coreW = Math.min(w, rx - inset + 1) - coreL;
      if (coreW > 0) {
        ditherRect(ctx, coreL, y, coreW, 1, null, '#52ffbe', 0.1875);
      }
    }
  }

  // Crisp laser edge lines bounding the swath
  pixelLine(ctx, lensX - 1, beamStartY, footLeft, groundBotY, '#5cf2ff', 4, reducedMotion ? 0 : frame);
  pixelLine(ctx, lensX + 1, beamStartY, footRight, groundBotY, '#5cf2ff', 4, reducedMotion ? 0 : frame);

  // Subtle horizontal scan-wave pulse travelling down the beam
  const waveProgress = reducedMotion ? 0.55 : ((frame % 20) / 20);
  const waveY = Math.round(beamStartY + waveProgress * (groundTopY - beamStartY + 12));
  const wt = (waveY - beamStartY) / totalDy;
  const wLx = Math.round(lensX + (footLeft - lensX) * wt);
  const wRx = Math.round(lensX + (footRight - lensX) * wt);
  if (wRx > wLx) {
    ditherRect(ctx, Math.max(0, wLx), waveY, Math.min(w, wRx) - Math.max(0, wLx), 1, null, '#c2fff5', 0.65);
  }

  // 2. Crisp Pixel NDVI Data-Grid Overlay where the swath illuminates the farmland
  const cellW = 8;
  const cellH = 5;
  const startCellX = Math.floor(footLeft / cellW) * cellW;
  const endCellX = Math.ceil(footRight / cellW) * cellW;

  for (let cy = groundTopY; cy < groundBotY; cy += cellH) {
    const bandIdx = cy < 60 ? 1 : cy < 71 ? 2 : 3;
    const bandPlotW = bandIdx === 1 ? 24 : bandIdx === 2 ? 34 : 46;
    const offsetShift = bandIdx * 11;

    for (let gx = startCellX; gx < endCellX; gx += cellW) {
      const cellMidX = gx + cellW * 0.5;
      // Keep grid cells inside the cone footprint at this row
      const t = (cy - beamStartY) / totalDy;
      const rowLeft = lensX + (footLeft - lensX) * t;
      const rowRight = lensX + (footRight - lensX) * t;
      if (cellMidX < rowLeft + 1 || cellMidX > rowRight - 1) continue;
      if (gx < 0 || gx + cellW > w) continue;

      // Sample underlying feature (river vs crop type) for authentic NDVI tint
      const rcx = riverCenterX(cy + 2, cx);
      const rhw = riverHalfWidth(cy + 2);
      let ndviCol = '#38ff9c';
      if (Math.abs(cellMidX - rcx) <= rhw + 2) {
        ndviCol = '#4ee8ff'; // Water index highlight
      } else {
        const colIdx = Math.floor((cellMidX - cx - offsetShift) / bandPlotW);
        ndviCol = CROP_PALETTES[getCropAt(colIdx, bandIdx)].ndvi;
      }

      // Bayer-dithered NDVI cell readout tint
      ditherRect(ctx, gx + 1, cy + 1, cellW - 2, cellH - 2, null, ndviCol, 0.35);

      // Crisp cyan pixel-grid corner ticks & hairline borders
      px(ctx, gx, cy, 2, 1, '#9cfff0');
      px(ctx, gx, cy, 1, 2, '#9cfff0');
      px(ctx, gx + cellW - 1, cy, 1, 1, '#32d9ff');
      px(ctx, gx, cy + cellH - 1, 1, 1, '#32d9ff');
    }
  }

  // 3. Floating pixel telemetry ticks & mini data readout pips over the active swath
  const tickY = groundTopY - 3;
  const tickFloat = reducedMotion ? 0 : (frame % 8 < 4 ? 0 : -1);
  // Left & right bracket cursors
  px(ctx, scanCenterX - 18, tickY + tickFloat, 3, 1, '#a6fff4');
  px(ctx, scanCenterX - 18, tickY + tickFloat, 1, 3, '#a6fff4');
  px(ctx, scanCenterX + 16, tickY + tickFloat, 3, 1, '#a6fff4');
  px(ctx, scanCenterX + 18, tickY + tickFloat, 1, 3, '#a6fff4');

  // Tiny telemetry bar graph pip floating at scan center
  const barBaseX = scanCenterX - 4;
  const barHeights = [2, 4, 3, 5];
  for (let i = 0; i < barHeights.length; i++) {
    const pulse = reducedMotion ? 0 : ((frame + i * 2) % 6 < 3 ? 0 : 1);
    const bh = Math.max(1, barHeights[i] - pulse);
    px(ctx, barBaseX + i * 2, tickY + 2 - bh, 1, bh, i % 2 === 0 ? '#5cffcc' : '#6be6ff');
  }
}

function drawNasaSatellite(
  ctx: CanvasRenderingContext2D,
  satX: number,
  satY: number,
  frame: number,
  time: number,
  reducedMotion: boolean,
): void {
  const bx = Math.round(satX);
  const by = Math.round(satY);

  // Subtle dark space-halo silhouette outline so satellite pops cleanly over stars
  // Left & Right articulated photovoltaic solar wings
  const wingW = 21;
  const wingH = 7;
  const wingY = by - 3;
  const leftWingX = bx - 8 - wingW - 2;
  const rightWingX = bx + 8 + 2;

  // Truss arms linking wings to main bus
  px(ctx, bx - 10, by - 1, 4, 3, '#586d8a');
  px(ctx, bx - 10, by, 4, 1, '#b8cde6');
  px(ctx, bx + 7, by - 1, 4, 3, '#586d8a');
  px(ctx, bx + 7, by, 4, 1, '#b8cde6');

  // Sweeping sunlight glint column across the solar arrays
  const glintSpan = wingW * 2 + 28;
  const glintOffset = reducedMotion ? 10 : Math.floor((time * 24) % (glintSpan + 24)) - 8;

  const drawSolarWing = (wx: number, isRight: boolean) => {
    // Dark structural perimeter frame
    px(ctx, wx - 1, wingY - 1, wingW + 2, wingH + 2, '#071226');
    // Silver aluminum bevel frame
    px(ctx, wx, wingY, wingW, wingH, '#6d8cb5');
    // Deep photovoltaic silicon cells
    px(ctx, wx + 1, wingY + 1, wingW - 2, wingH - 2, '#10316e');
    // Upper cell bevel reflection
    px(ctx, wx + 1, wingY + 1, wingW - 2, 1, '#2660b8');
    // Mid-cell cobalt tone
    px(ctx, wx + 1, wingY + 2, wingW - 2, 2, '#194999');

    // Silver cell gridlines (vertical + center horizontal busbar)
    px(ctx, wx + 1, wingY + 3, wingW - 2, 1, '#8fb4db');
    for (let gx = wx + 4; gx < wx + wingW - 1; gx += 4) {
      px(ctx, gx, wingY + 1, 1, wingH - 2, '#7da3cc');
    }

    // Sweeping diagonal sunlight glint pixel band
    const localGlint = isRight ? glintOffset - (wingW + 18) : glintOffset;
    for (let gy = 0; gy < wingH - 2; gy++) {
      const gx = wx + 1 + localGlint - gy;
      if (gx >= wx + 1 && gx < wx + wingW - 1) {
        px(ctx, gx, wingY + 1 + gy, 1, 1, '#b3f0ff');
        if (gx + 1 < wx + wingW - 1) {
          px(ctx, gx + 1, wingY + 1 + gy, 1, 1, '#ffffff');
        }
      }
    }
  };

  drawSolarWing(leftWingX, false);
  drawSolarWing(rightWingX, true);

  // Top telemetry boom & parabolic dish (right-upper corner of bus)
  const dishBaseX = bx + 4;
  const dishBaseY = by - 7;
  px(ctx, dishBaseX, dishBaseY + 2, 1, 3, '#8ca4c2'); // mast
  // Curved parabolic dish silhouette
  px(ctx, dishBaseX - 1, dishBaseY - 1, 5, 1, '#ffffff');
  px(ctx, dishBaseX - 2, dishBaseY, 7, 1, '#c4d8ed');
  px(ctx, dishBaseX - 1, dishBaseY + 1, 5, 1, '#6f87a8');
  px(ctx, dishBaseX + 1, dishBaseY - 2, 1, 1, '#7cf2ff'); // feed horn

  // Subtle radio-wave ping arc from dish every few ticks
  if (!reducedMotion && frame % 16 < 6) {
    const rStep = frame % 6;
    const rx = dishBaseX + 3 + Math.floor(rStep / 2);
    const ry = dishBaseY - 2 - Math.floor(rStep / 2);
    px(ctx, rx, ry, 1, 1, '#66e8ff');
    px(ctx, rx + 1, ry + 1, 1, 1, '#39a7d9');
  }

  // Left-top beacon antenna + blinking crimson/cyan status LED
  px(ctx, bx - 4, by - 8, 1, 4, '#9ab2cf');
  const redOn = reducedMotion ? true : frame % 10 < 5;
  px(ctx, bx - 4, by - 9, 1, 1, redOn ? '#ff4265' : '#691729');
  if (redOn) {
    ditherRect(ctx, bx - 5, by - 10, 3, 3, null, '#ff4265', 0.25);
  }

  // Main Spacecraft Bus (Octagonal Gold Kapton MLI Thermal Foil)
  // Dark outline for razor-sharp readability
  px(ctx, bx - 6, by - 6, 13, 12, '#071226');
  px(ctx, bx - 7, by - 5, 15, 10, '#071226');

  // Gold foil base & multi-tone facets
  px(ctx, bx - 6, by - 4, 13, 8, '#b87614');
  px(ctx, bx - 5, by - 5, 11, 10, '#d9981e');

  // Sunlit top-left Kapton gold facet + specular foil glint
  px(ctx, bx - 5, by - 5, 8, 2, '#f5c23b');
  px(ctx, bx - 4, by - 5, 5, 1, '#ffe885');
  px(ctx, bx - 5, by - 3, 3, 4, '#e6aa29');
  px(ctx, bx - 4, by - 3, 1, 1, '#fff6bd');

  // Crinkled foil Bayer texture on center facet
  ditherRect(ctx, bx - 2, by - 3, 6, 5, '#d9981e', '#f2bd38', 0.5);

  // Shaded bronze bottom-right facet
  px(ctx, bx + 2, by + 1, 4, 3, '#8a540c');
  px(ctx, bx - 4, by + 3, 9, 2, '#995f0f');

  // NASA-style crisp white/cobalt thermal radiator louver panel on right side of bus
  px(ctx, bx + 2, by - 3, 4, 4, '#dce8f5');
  px(ctx, bx + 3, by - 2, 2, 1, '#1f6fd6');
  px(ctx, bx + 2, by, 4, 1, '#9bb4cf');

  // Cyan telemetry downlink LED on front bus
  const cyanOn = reducedMotion ? true : (frame + 3) % 8 < 5;
  px(ctx, bx - 2, by - 1, 1, 1, cyanOn ? '#45fff2' : '#185c6b');

  // Nadir Optical / Thermal Sensor Housing (HLS / ECOSTRESS lens pod)
  const lensY = by + 7;
  px(ctx, bx - 3, by + 5, 7, 3, '#1e2c42');
  px(ctx, bx - 2, by + 5, 5, 2, '#475f80');
  px(ctx, bx - 2, by + 5, 2, 1, '#8ca4c4');
  // Glowing nadir optical aperture
  px(ctx, bx - 1, lensY, 3, 1, '#26f0d8');
  px(ctx, bx, lensY, 1, 1, '#d6fff9');
}

export const paintRotasiScene: WorkScenePainter = ({
  ctx,
  w,
  h,
  cx,
  frame,
  time,
  reducedMotion,
}) => {
  // 1. Deep space-to-atmosphere sky, curved Earth limb, twinkling stars & orbital track
  drawSpaceAndAtmosphere(ctx, w, cx, frame, time, reducedMotion);

  // 2. Distant Mount Slamet silhouette & wispy drifting horizon clouds
  drawHorizonMountainsAndClouds(ctx, w, cx, time, reducedMotion);

  // 3. Banyumas geometric crop rotation farmland, irrigation river & micro-landmarks
  drawBanyumasFarmland(ctx, w, cx, frame, reducedMotion);

  // 4. Satellite orbital glide & gentle vertical bob (cleanly inside cx-35..cx+45, y=14..38)
  const satX = reducedMotion ? cx + 5 : cx + 5 + Math.round(Math.sin(time * 0.45) * 6);
  const satY = reducedMotion ? 25 : 25 + Math.round(Math.sin(time * 0.9) * 1.4);

  // Sweeping ground scan target smoothly crossing the Banyumas plots
  const scanCenterX = reducedMotion
    ? cx + 6
    : Math.round(cx + Math.sin(time * 0.65) * 82);

  // Draw scan beam & ground NDVI overlay slightly behind satellite's lens housing
  drawScanSwathAndNdvi(ctx, w, cx, satX, satY + 7, scanCenterX, frame, reducedMotion);

  // 5. Hero NASA Earth-Observation Satellite (gold foil bus, solar wings, dish, LEDs)
  drawNasaSatellite(ctx, satX, satY, frame, time, reducedMotion);

  // 6. Seamless bottom white Bayer blend into #ffffff above the project title
  drawBottomWhiteBlend(ctx, w, h);
};
