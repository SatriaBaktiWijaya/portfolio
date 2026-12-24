import {
  ditherBandY,
  ditherRect,
  drawBottomWhiteBlend,
  drawSprite,
  pixelEllipse,
  pixelLine,
  px,
  type WorkScenePainter,
} from './pixelSceneKit';

// ---------------------------------------------------------------------------
// Palette — Warm Artisanal Daylight Specialty Coffee Roastery & Cafe
// ---------------------------------------------------------------------------
const PAL = {
  // Ceiling & dark walnut beams
  ceilDark: '#1c100a',
  ceilMid: '#2c1910',
  ceilWood: '#3e2518',
  ceilHi: '#543524',

  // Cream-terracotta plaster walls
  wallShadow: '#c79b76',
  wallMid: '#ddb896',
  wallWarm: '#ebd3b8',
  wallLight: '#f6e7d4',

  // Walnut wainscot & furniture wood
  woodDeep: '#24130b',
  woodDark: '#382014',
  woodMid: '#4f2f1e',
  woodWarm: '#6b422a',
  woodHi: '#855638',

  // Floorboards
  floorDark: '#4d2c18',
  floorMid: '#6b3f23',
  floorWarm: '#855330',
  floorLight: '#9e683f',
  floorSun: '#bd8452',

  // Window exterior
  skyTop: '#5cb3ee',
  skyMid: '#8cd0f8',
  skyBot: '#cdebfc',
  cloudHi: '#ffffff',
  cloudSh: '#dff1fc',
  treeDeep: '#225933',
  treeMid: '#377d46',
  treeHi: '#5da657',
  treeSun: '#8bc96b',

  // Sunlight & Edison lamp glow
  sunBeam: '#fff4cf',
  sunMoteBright: '#fffef2',
  sunMoteWarm: '#ffe6a3',
  lampGlow: '#ffd87a',
  lampGlowSoft: '#ffeaad',
  bulbCore: '#fffdf0',
  bulbWarm: '#ffd257',

  // Brass & copper
  brassDark: '#7a5116',
  brassMid: '#b8832a',
  brassHi: '#e6b84c',
  brassSpec: '#fff0a6',
  copperDark: '#7c3317',
  copperMid: '#b8562b',
  copperHi: '#e07b47',
  copperSpec: '#ffc296',

  // Espresso chrome & steel
  chromeDark: '#262d35',
  chromeShadow: '#495461',
  chromeMid: '#82919e',
  chromeLight: '#c4d0d9',
  chromeBright: '#ecf2f7',
  chromeSpec: '#ffffff',

  // Marble & ceramics
  marbleTop: '#faf6f0',
  marbleMid: '#ebe3d8',
  marbleVein: '#d4c9bc',
  marbleEdge: '#b8aa9b',
  ceramicWhite: '#f5efe6',
  ceramicSh: '#d4c8ba',
  ceramicSage: '#8ba893',
  ceramicTerr: '#c76442',

  // Coffee & pastries
  coffeeBlack: '#241108',
  coffeeDark: '#42200f',
  coffeeAmber: '#7d411c',
  coffeeCrema: '#c9803c',
  pastryDark: '#99531d',
  pastryMid: '#d48635',
  pastryHi: '#f0b65b',

  // Chalkboard
  chalkFrame: '#4a2b19',
  chalkSlate: '#1f2825',
  chalkDust: '#2d3935',
  chalkText: '#f0e9dc',
  chalkGold: '#e8c474',

  // Foliage & terracotta pots
  leafDeep: '#184226',
  leafDark: '#276336',
  leafMid: '#408c49',
  leafHi: '#6cb860',
  leafBright: '#99db7a',
  potDark: '#8c3b22',
  potMid: '#bd5938',
  potHi: '#de7c56',

  // Roaster iron, embers & burlap
  ironDeep: '#191b20',
  ironDark: '#2c3038',
  ironMid: '#454a56',
  ironHi: '#697080',
  emberCore: '#fff2a6',
  emberBright: '#ffad33',
  emberMid: '#e64d19',
  emberDark: '#8c1f0d',
  burlapDark: '#7d5f36',
  burlapMid: '#a88452',
  burlapHi: '#c9a673',
  burlapSpec: '#dec192',
  stampRed: '#a83a2d',
  stampGreen: '#3b6e44',

  // Barista & stools
  skinLight: '#e8b692',
  skinMid: '#cc916b',
  hairDark: '#261812',
  apronDark: '#364736',
  apronMid: '#4e664d',
  apronHi: '#6c876a',
  leatherDark: '#5e2e19',
  leatherMid: '#8a4626',
  leatherHi: '#b0633b',

  // Steam & glass
  glassRim: '#dceef5',
  glassSpec: '#ffffff',
  steamLight: '#fffaf2',
  steamSoft: '#f0e2d0',
} as const;

// ---------------------------------------------------------------------------
// Compact Pixel Sprites (Crisp 1:1 details)
// ---------------------------------------------------------------------------
const MONSTERA_SPRITE = [
  '.....hh.hh......',
  '....hHHhHHh.....',
  '...hH.HH.HHh....',
  '....dHHHHHd..hh.',
  '.hh..dHHd..hHHh.',
  'hHHh..dd..hH.HHh',
  'hH.Hh.d..hHHHHd.',
  '.dHHHd.d..dHHd..',
  '..dHHd.d.d.dd...',
  '...dd..d.d......',
  '....d.d.d.......',
  '.....d.d........',
  '...PPPPPPPP.....',
  '..PpppppPPpP....',
  '...Pppppppp.....',
  '...PpppppPP.....',
  '....PppppP......',
  '....PPPPPP......',
] as const;

const MONSTERA_PAL: Record<string, string> = {
  h: PAL.leafBright,
  H: PAL.leafMid,
  d: PAL.leafDeep,
  P: PAL.potDark,
  p: PAL.potMid,
};

const POTHOS_VINE_SPRITE = [
  '.hHh..',
  'dHHd..',
  '..d.hH',
  '..d.Hd',
  '.hHd..',
  '.HH...',
  '..d.hH',
  '...dHd',
  '..hH..',
  '..dH..',
  '...d..',
  '..hH..',
  '...d..',
] as const;

const POTHOS_PAL: Record<string, string> = {
  h: PAL.leafBright,
  H: PAL.leafMid,
  d: PAL.leafDark,
};

const CHALK_MINI_CUP = [
  '.c.c.',
  'ccccc',
  'c...cc',
  'c...c',
  '.ccc.',
] as const;

const CHALK_PAL: Record<string, string> = {
  c: PAL.chalkGold,
};

// ---------------------------------------------------------------------------
// Interior Architecture Layers (Full Width 0..w Seamless Tiling)
// ---------------------------------------------------------------------------
function drawCeilingAndWall(ctx: CanvasRenderingContext2D, w: number, cx: number): void {
  // Ceiling dark walnut backing (y = 0..15)
  px(ctx, 0, 0, w, 15, PAL.ceilMid);
  for (let y = 2; y < 14; y += 3) {
    px(ctx, 0, y, w, 1, PAL.ceilDark);
  }
  px(ctx, 0, 14, w, 2, PAL.ceilWood);
  px(ctx, 0, 16, w, 1, PAL.ceilDark);

  // Repeating exposed ceiling beams across full width 0..w
  const beamStep = 48;
  const firstBeam = cx - Math.ceil((cx + 24) / beamStep) * beamStep;
  for (let bx = firstBeam; bx < w + 12; bx += beamStep) {
    px(ctx, bx - 3, 0, 7, 17, PAL.ceilWood);
    px(ctx, bx - 3, 0, 1, 17, PAL.ceilHi);
    px(ctx, bx + 3, 0, 1, 17, PAL.ceilDark);
    px(ctx, bx - 4, 15, 9, 2, PAL.ceilDark);
    // Decorative brass bracket under beam
    px(ctx, bx - 1, 16, 3, 2, PAL.brassDark);
    px(ctx, bx, 16, 1, 1, PAL.brassHi);
  }

  // Warm cream-terracotta cafe plaster wall (y = 17..58)
  px(ctx, 0, 17, w, 4, PAL.wallShadow);
  ditherBandY(ctx, 0, 21, w, 6, PAL.wallShadow, PAL.wallMid);
  ditherBandY(ctx, 0, 27, w, 8, PAL.wallMid, PAL.wallWarm);
  px(ctx, 0, 35, w, 14, PAL.wallWarm);
  ditherBandY(ctx, 0, 49, w, 9, PAL.wallWarm, PAL.wallLight);

  // Subtle warm plaster dither texture bands
  ditherRect(ctx, 0, 17, w, 3, null, PAL.ceilDark, 0.25);

  // Dark walnut wainscot paneling (y = 58..73) across full width
  px(ctx, 0, 57, w, 1, PAL.woodHi);
  px(ctx, 0, 58, w, 1, PAL.woodMid);
  px(ctx, 0, 59, w, 13, PAL.woodDark);
  px(ctx, 0, 72, w, 2, PAL.woodDeep);

  const panelStep = 22;
  const firstPanel = cx - Math.ceil((cx + 22) / panelStep) * panelStep;
  for (let px0 = firstPanel; px0 < w + panelStep; px0 += panelStep) {
    px(ctx, px0 + 2, 61, panelStep - 4, 9, PAL.woodMid);
    px(ctx, px0 + 3, 62, panelStep - 6, 7, PAL.woodDark);
    px(ctx, px0 + 3, 62, panelStep - 6, 1, PAL.woodDeep);
    px(ctx, px0 + 3, 68, panelStep - 6, 1, PAL.woodWarm);
  }

  // Warm wooden plank floorboards (y = 74..88) across full width
  px(ctx, 0, 74, w, 14, PAL.floorWarm);
  const plankRows = [74, 77, 80, 84];
  const plankColors = [PAL.floorMid, PAL.floorWarm, PAL.floorLight, PAL.floorWarm];
  for (let i = 0; i < plankRows.length; i++) {
    const py = plankRows[i];
    const nextY = i + 1 < plankRows.length ? plankRows[i + 1] : 88;
    px(ctx, 0, py, w, nextY - py, plankColors[i]);
    px(ctx, 0, py, w, 1, PAL.floorDark);
    // Plank butt joints staggered by row
    const jointStep = 34;
    const offset = (i * 15) % jointStep;
    const firstJ = cx - Math.ceil((cx + jointStep) / jointStep) * jointStep + offset;
    for (let jx = firstJ; jx < w + jointStep; jx += jointStep) {
      px(ctx, jx, py + 1, 1, nextY - py - 1, PAL.floorDark);
    }
  }
  // Subtle ambient shadow right below baseboard
  ditherRect(ctx, 0, 74, w, 2, null, PAL.woodDeep, 0.35);
}

// ---------------------------------------------------------------------------
// Ultrawide Side Wing Architecture (seamless fill beyond [cx - 175, cx + 175])
// ---------------------------------------------------------------------------
function drawUltrawideWings(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number,
  time: number,
  reducedMotion: boolean,
): void {
  // Left ultrawide wing: repeating sunlit cafe windows & cozy seating tables
  for (let wx = cx - 252; wx > -90; wx -= 96) {
    drawCafeWindow(ctx, wx, 22, 62, 36, time, reducedMotion);
    // Small cafe bistro table underneath
    const tx = wx + 22;
    px(ctx, tx, 67, 18, 2, PAL.woodHi);
    px(ctx, tx + 1, 69, 16, 1, PAL.woodDark);
    px(ctx, tx + 8, 70, 2, 9, PAL.ironDark);
    px(ctx, tx + 4, 79, 10, 2, PAL.ironDeep);
    // Tiny coffee cup on bistro table
    px(ctx, tx + 5, 65, 3, 2, PAL.ceramicWhite);
    px(ctx, tx + 12, 65, 3, 2, PAL.ceramicSage);
  }

  // Right ultrawide wing: roastery bean storage shelves & stacked burlap sacks
  for (let rx = cx + 194; rx < w + 60; rx += 72) {
    // Wall bean shelving
    px(ctx, rx, 32, 48, 2, PAL.woodMid);
    px(ctx, rx, 34, 48, 1, PAL.woodDeep);
    px(ctx, rx, 45, 48, 2, PAL.woodMid);
    px(ctx, rx, 47, 48, 1, PAL.woodDeep);
    // Coffee bean bags & jars on shelves
    for (let i = 0; i < 4; i++) {
      const bx = rx + 3 + i * 11;
      px(ctx, bx, 25, 7, 7, i % 2 === 0 ? PAL.burlapMid : PAL.ceramicTerr);
      px(ctx, bx + 1, 26, 5, 2, i % 2 === 0 ? PAL.burlapSpec : PAL.ceramicWhite);
      px(ctx, bx + 1, 38, 7, 7, i % 2 === 0 ? PAL.ceramicSage : PAL.burlapHi);
      px(ctx, bx + 2, 39, 5, 2, PAL.ceramicWhite);
    }
    // Floor burlap sack pair
    drawBurlapSack(ctx, rx + 6, 64, false);
    drawBurlapSack(ctx, rx + 22, 66, true);
  }
}

// ---------------------------------------------------------------------------
// Tall Daylight Cafe Window + Outdoor Sky & Swaying Treetops
// ---------------------------------------------------------------------------
function drawCafeWindow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  winW: number,
  winH: number,
  time: number,
  reducedMotion: boolean,
): void {
  // Outer recessed dark frame & shadow
  px(ctx, x - 2, y - 2, winW + 4, winH + 4, PAL.woodDark);
  px(ctx, x - 1, y - 1, winW + 2, winH + 2, PAL.woodWarm);

  // Exterior bright Azure sky gradient
  const skyMidY = y + Math.floor(winH * 0.42);
  px(ctx, x, y, winW, skyMidY - y, PAL.skyTop);
  ditherBandY(ctx, x, skyMidY - 3, winW, 9, PAL.skyTop, PAL.skyMid);
  px(ctx, x, skyMidY + 6, winW, winH - (skyMidY - y) - 6, PAL.skyMid);
  ditherBandY(ctx, x, y + winH - 12, winW, 12, PAL.skyMid, PAL.skyBot);

  // Slowly drifting bright clouds outside (clipped to window)
  const drift = reducedMotion ? 0 : Math.floor((time * 2.2) % (winW + 24));
  const cloudX1 = x + ((drift + 6) % (winW + 18)) - 12;
  const cloudX2 = x + ((drift + 38) % (winW + 18)) - 12;
  const drawClippedCloud = (cx0: number, cy0: number, cw: number) => {
    const lx = Math.max(x, cx0);
    const rx = Math.min(x + winW, cx0 + cw);
    if (rx > lx) {
      px(ctx, lx, cy0, rx - lx, 2, PAL.cloudHi);
      px(ctx, lx, cy0 + 2, rx - lx, 1, PAL.cloudSh);
    }
    const lx2 = Math.max(x, cx0 + 2);
    const rx2 = Math.min(x + winW, cx0 + cw - 3);
    if (rx2 > lx2) {
      px(ctx, lx2, cy0 - 1, rx2 - lx2, 1, PAL.cloudHi);
    }
  };
  drawClippedCloud(cloudX1, y + 6, 15);
  drawClippedCloud(cloudX2, y + 12, 11);

  // Lush layered green treetops outside (gentle breeze sway)
  const sway = reducedMotion ? 0 : Math.round(Math.sin(time * 1.4) * 1);
  const treeBaseY = y + winH;
  // Back canopy layer
  for (let tx = x + 4; tx < x + winW - 2; tx += 11) {
    const hVar = ((tx * 7) % 5) + 10;
    const lx = Math.max(x, tx - 6 + sway);
    const rx = Math.min(x + winW, tx + 7 + sway);
    if (rx > lx) {
      px(ctx, lx, treeBaseY - hVar, rx - lx, hVar, PAL.treeDeep);
      px(ctx, lx + 1, treeBaseY - hVar - 2, Math.max(1, rx - lx - 2), 3, PAL.treeMid);
    }
  }
  // Sunlit foreground leaf clusters
  for (let tx = x + 7; tx < x + winW - 4; tx += 13) {
    const hVar = ((tx * 11) % 4) + 7;
    const lx = Math.max(x, tx - 4 + sway);
    const rx = Math.min(x + winW, tx + 5 + sway);
    if (rx > lx) {
      px(ctx, lx, treeBaseY - hVar, rx - lx, hVar, PAL.treeMid);
      px(ctx, lx, treeBaseY - hVar, Math.max(1, rx - lx - 1), 2, PAL.treeHi);
      px(ctx, lx + 1, treeBaseY - hVar, Math.max(1, Math.floor((rx - lx) / 2)), 1, PAL.treeSun);
    }
  }

  // Subtle diagonal glass glare
  pixelLine(ctx, x + 4, y + 8, x + 10, y + 2, PAL.cloudHi);
  pixelLine(ctx, x + winW - 14, y + 10, x + winW - 7, y + 3, PAL.cloudHi);

  // Muntin bars (3 columns x 2 rows)
  const col1 = x + Math.floor(winW / 3);
  const col2 = x + Math.floor((winW * 2) / 3);
  const midRow = y + Math.floor(winH * 0.54);
  px(ctx, col1, y, 2, winH, PAL.woodDark);
  px(ctx, col1, y, 1, winH, PAL.woodWarm);
  px(ctx, col2, y, 2, winH, PAL.woodDark);
  px(ctx, col2, y, 1, winH, PAL.woodWarm);
  px(ctx, x, midRow, winW, 2, PAL.woodDark);
  px(ctx, x, midRow, winW, 1, PAL.woodWarm);

  // Sunlit wooden window sill
  px(ctx, x - 4, y + winH + 1, winW + 8, 2, PAL.wallLight);
  px(ctx, x - 4, y + winH + 3, winW + 8, 2, PAL.woodWarm);
  px(ctx, x - 3, y + winH + 5, winW + 6, 1, PAL.woodDeep);
}

// ---------------------------------------------------------------------------
// Diagonal Bayer-Dithered Sunlight Shafts & Drifting Dust Motes
// ---------------------------------------------------------------------------
function drawSunbeamsAndMotes(
  ctx: CanvasRenderingContext2D,
  winX: number,
  winY: number,
  winW: number,
  time: number,
  reducedMotion: boolean,
): void {
  // Two crisp diagonal sunlight shafts slanting down-right from window panes
  const shimmer = reducedMotion ? 0 : Math.sin(time * 1.1) * 0.03;
  const topRatio = 0.22 + shimmer;
  const botRatio = 0.14 + shimmer;

  for (let row = 0; row < 56; row++) {
    const py = winY + 4 + row;
    if (py >= 84) break;
    const shift = Math.floor(row * 0.88);
    const ratio = row < 32 ? topRatio : botRatio;

    // Shaft 1 (left panes)
    ditherRect(ctx, winX + 4 + shift, py, 22, 1, null, PAL.sunBeam, ratio);
    // Shaft 2 (right panes)
    ditherRect(ctx, winX + 32 + shift, py, 24, 1, null, PAL.sunBeam, ratio);
  }

  // Warm sunlit floor glow patch where sunbeams land
  ditherRect(ctx, winX + 44, 75, 48, 7, null, PAL.sunBeam, 0.22);
  ditherRect(ctx, winX + 52, 77, 34, 4, null, PAL.floorSun, 0.25);

  // Slowly drifting sunlit dust motes inside the shafts
  const motes = [
    { bx: 18, by: 10, sp: 0.55, ph: 0.0 },
    { bx: 36, by: 16, sp: 0.42, ph: 1.4 },
    { bx: 48, by: 22, sp: 0.65, ph: 2.8 },
    { bx: 28, by: 26, sp: 0.38, ph: 4.1 },
    { bx: 58, by: 30, sp: 0.52, ph: 0.9 },
    { bx: 42, by: 35, sp: 0.48, ph: 3.3 },
    { bx: 68, by: 39, sp: 0.61, ph: 5.0 },
    { bx: 52, by: 44, sp: 0.44, ph: 2.1 },
    { bx: 78, by: 48, sp: 0.36, ph: 1.7 },
    { bx: 62, by: 52, sp: 0.5, ph: 4.6 },
  ];
  for (let i = 0; i < motes.length; i++) {
    const m = motes[i];
    const dx = reducedMotion ? 0 : Math.round(Math.sin(time * m.sp + m.ph) * 3);
    const dy = reducedMotion ? 0 : Math.round(Math.cos(time * m.sp * 0.7 + m.ph) * 2);
    const twinkle = reducedMotion ? 1 : Math.sin(time * 2.4 + m.ph * 2);
    if (twinkle < -0.55) continue;
    const mx = winX + m.bx + Math.floor(m.by * 0.65) + dx;
    const my = winY + 5 + m.by + dy;
    if (mx < winX + winW + 76 && my < 80) {
      px(ctx, mx, my, 1, 1, twinkle > 0.3 ? PAL.sunMoteBright : PAL.sunMoteWarm);
    }
  }
}

// ---------------------------------------------------------------------------
// Back Wall: Chalkboard Menu, Framed Art & Wooden Floating Shelves
// ---------------------------------------------------------------------------
function drawBackWallDecor(ctx: CanvasRenderingContext2D, cx: number): void {
  // 1. Chalkboard Menu Sign (cx - 67 to cx - 19, y = 23..43)
  const cbX = cx - 67;
  const cbY = 23;
  const cbW = 48;
  const cbH = 20;
  // Drop shadow on wall
  ditherRect(ctx, cbX + 2, cbY + 2, cbW, cbH, null, PAL.woodDeep, 0.3);
  // Frame & slate
  px(ctx, cbX, cbY, cbW, cbH, PAL.chalkFrame);
  px(ctx, cbX + 1, cbY + 1, cbW - 2, 1, PAL.woodWarm);
  px(ctx, cbX + 2, cbY + 2, cbW - 4, cbH - 4, PAL.chalkSlate);
  ditherRect(ctx, cbX + 3, cbY + 3, cbW - 6, cbH - 6, null, PAL.chalkDust, 0.2);

  // Header pixel text "LOKA" + divider rule
  const hx = cbX + 11;
  const hy = cbY + 4;
  // L
  px(ctx, hx, hy, 1, 4, PAL.chalkGold);
  px(ctx, hx, hy + 3, 3, 1, PAL.chalkGold);
  // O
  px(ctx, hx + 5, hy, 3, 1, PAL.chalkGold);
  px(ctx, hx + 5, hy + 3, 3, 1, PAL.chalkGold);
  px(ctx, hx + 5, hy, 1, 4, PAL.chalkGold);
  px(ctx, hx + 7, hy, 1, 4, PAL.chalkGold);
  // K
  px(ctx, hx + 10, hy, 1, 4, PAL.chalkGold);
  px(ctx, hx + 11, hy + 1, 1, 2, PAL.chalkGold);
  px(ctx, hx + 12, hy, 1, 1, PAL.chalkGold);
  px(ctx, hx + 12, hy + 3, 1, 1, PAL.chalkGold);
  // A
  px(ctx, hx + 15, hy, 3, 1, PAL.chalkGold);
  px(ctx, hx + 15, hy, 1, 4, PAL.chalkGold);
  px(ctx, hx + 17, hy, 1, 4, PAL.chalkGold);
  px(ctx, hx + 16, hy + 2, 1, 1, PAL.chalkGold);
  // Tiny decorative cup doodle on chalkboard
  drawSprite(ctx, cbX + 36, cbY + 4, CHALK_MINI_CUP, CHALK_PAL);

  // Menu rows: "ESPRESSO · V60 · ROAST" stylized pixel bars & price dots
  px(ctx, cbX + 5, cbY + 9, 36, 1, PAL.chalkDust);
  const rowsY = [cbY + 11, cbY + 14, cbY + 16];
  const widths = [18, 12, 16];
  for (let i = 0; i < rowsY.length; i++) {
    px(ctx, cbX + 5, rowsY[i], widths[i], 1, PAL.chalkText);
    // Dotted leader + price tick
    for (let dx = widths[i] + 7; dx < 32; dx += 2) {
      px(ctx, cbX + dx, rowsY[i], 1, 1, PAL.chalkDust);
    }
    px(ctx, cbX + 34, rowsY[i], 6, 1, PAL.chalkGold);
  }

  // 2. Two Wooden Floating Shelves (cx - 12 to cx + 76)
  const shX = cx - 12;
  const shW = 86;

  // Top Shelf (y = 32)
  ditherRect(ctx, shX + 1, 35, shW, 2, null, PAL.wallShadow, 0.5);
  px(ctx, shX, 32, shW, 2, PAL.woodWarm);
  px(ctx, shX, 32, shW, 1, PAL.woodHi);
  px(ctx, shX, 34, shW, 1, PAL.woodDark);

  // Items on Top Shelf:
  // Glass coffee bean canisters (3x)
  for (let i = 0; i < 3; i++) {
    const gx = shX + 3 + i * 9;
    px(ctx, gx, 25, 6, 7, PAL.glassRim);
    px(ctx, gx + 1, 27, 4, 4, i === 1 ? PAL.coffeeAmber : PAL.coffeeDark);
    ditherRect(ctx, gx + 1, 28, 4, 3, PAL.coffeeDark, PAL.coffeeBlack, 0.45);
    px(ctx, gx + 1, 26, 1, 4, PAL.glassSpec); // Glass highlight
    px(ctx, gx + 1, 24, 4, 1, PAL.burlapMid); // Cork lid
  }
  // Ceramic V60 drippers (white & sage)
  const drawV60 = (vx: number, vy: number, col: string, sh: string) => {
    px(ctx, vx, vy, 7, 1, col);
    px(ctx, vx + 1, vy + 1, 5, 2, col);
    px(ctx, vx + 2, vy + 3, 3, 1, sh);
    px(ctx, vx + 1, vy + 4, 5, 1, sh);
    px(ctx, vx + 6, vy + 1, 2, 2, col); // Handle
    px(ctx, vx + 6, vy + 2, 1, 1, PAL.wallWarm);
  };
  drawV60(shX + 33, 27, PAL.ceramicWhite, PAL.ceramicSh);
  drawV60(shX + 43, 27, PAL.ceramicSage, PAL.apronDark);

  // Kraft specialty coffee bags ("GAYO", "BALI")
  px(ctx, shX + 54, 24, 7, 8, PAL.burlapHi);
  px(ctx, shX + 55, 26, 5, 3, PAL.stampRed);
  px(ctx, shX + 56, 27, 3, 1, PAL.ceramicWhite);
  px(ctx, shX + 63, 25, 7, 7, PAL.burlapSpec);
  px(ctx, shX + 64, 27, 5, 3, PAL.stampGreen);
  px(ctx, shX + 65, 28, 3, 1, PAL.ceramicWhite);

  // Small potted trailing pothos at right end of top shelf
  px(ctx, shX + 74, 28, 7, 4, PAL.potMid);
  px(ctx, shX + 73, 27, 9, 1, PAL.potHi);
  px(ctx, shX + 75, 25, 5, 2, PAL.leafMid);
  px(ctx, shX + 76, 24, 3, 1, PAL.leafBright);
  drawSprite(ctx, shX + 77, 29, POTHOS_VINE_SPRITE, POTHOS_PAL);

  // Lower Shelf (y = 43)
  ditherRect(ctx, shX + 1, 46, shW - 14, 2, null, PAL.wallShadow, 0.5);
  px(ctx, shX, 43, shW - 14, 2, PAL.woodWarm);
  px(ctx, shX, 43, shW - 14, 1, PAL.woodHi);
  px(ctx, shX, 45, shW - 14, 1, PAL.woodDark);

  // Items on Lower Shelf:
  // Stacked ceramic espresso cups
  for (let s = 0; s < 3; s++) {
    const cx0 = shX + 4 + s * 7;
    px(ctx, cx0, 40, 5, 3, PAL.ceramicWhite);
    px(ctx, cx0 + 4, 41, 1, 1, PAL.ceramicSh);
    px(ctx, cx0, 37, 5, 3, s === 1 ? PAL.ceramicSage : PAL.ceramicWhite);
    px(ctx, cx0 + 1, 37, 2, 1, PAL.chromeSpec);
  }
  // Glass Chemex hourglass brewer
  px(ctx, shX + 30, 36, 5, 2, PAL.glassRim);
  px(ctx, shX + 31, 38, 3, 2, PAL.woodWarm); // Wood collar
  px(ctx, shX + 29, 40, 7, 3, PAL.glassRim);
  px(ctx, shX + 30, 41, 5, 2, PAL.coffeeAmber);
  px(ctx, shX + 30, 40, 1, 2, PAL.glassSpec);

  // Syrup bottles with brass pumps
  const bottleCols = [PAL.coffeeAmber, PAL.pastryMid, PAL.leafDark];
  for (let b = 0; b < 3; b++) {
    const bx = shX + 42 + b * 6;
    px(ctx, bx, 38, 4, 5, bottleCols[b]);
    px(ctx, bx + 1, 39, 1, 3, PAL.glassSpec);
    px(ctx, bx + 1, 36, 2, 2, PAL.brassHi);
    px(ctx, bx + 2, 36, 2, 1, PAL.brassMid);
  }
  // Brass hand grinder
  px(ctx, shX + 62, 38, 5, 5, PAL.brassMid);
  px(ctx, shX + 63, 38, 2, 5, PAL.brassHi);
  px(ctx, shX + 64, 36, 1, 2, PAL.woodDark);
  px(ctx, shX + 64, 36, 4, 1, PAL.brassSpec);

  // 3. Framed Botanical Coffee Cherry Art (cx + 80 to cx + 96, y = 26..42)
  const fx = cx + 80;
  const fy = 26;
  ditherRect(ctx, fx + 1, fy + 1, 15, 16, null, PAL.wallShadow, 0.35);
  px(ctx, fx, fy, 15, 16, PAL.woodMid);
  px(ctx, fx + 1, fy + 1, 13, 14, PAL.ceramicWhite);
  // Miniature botanical coffee branch inside frame
  pixelLine(ctx, fx + 3, fy + 12, fx + 11, fy + 4, PAL.woodWarm);
  px(ctx, fx + 5, fy + 8, 2, 2, PAL.leafMid);
  px(ctx, fx + 9, fy + 5, 2, 2, PAL.leafHi);
  px(ctx, fx + 7, fy + 9, 2, 2, PAL.stampRed); // Ripe coffee cherry
  px(ctx, fx + 9, fy + 7, 2, 2, PAL.stampRed);
  px(ctx, fx + 6, fy + 6, 1, 1, PAL.leafDark);
}

// ---------------------------------------------------------------------------
// Hanging Brass Edison Pendant Lamps + Breathing Warm Light Cones
// ---------------------------------------------------------------------------
function drawPendantLamps(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number,
  time: number,
  reducedMotion: boolean,
): void {
  const lampPositions: number[] = [cx - 115, cx - 42, cx + 28, cx + 108];
  // Add periodic lamps for ultrawide left & right wings
  for (let lx = cx - 205; lx > 8; lx -= 96) lampPositions.push(lx);
  for (let lx = cx + 204; lx < w - 8; lx += 96) lampPositions.push(lx);

  for (let i = 0; i < lampPositions.length; i++) {
    const lx = lampPositions[i];
    const cordEndY = 17 + (i % 2) * 2;
    const pulse = reducedMotion ? 0 : Math.sin(time * 2.1 + i * 1.6) * 0.035;

    // Warm Bayer-dithered light cone beneath bulb
    for (let dy = 0; dy < 20; dy++) {
      const halfW = 3 + Math.floor(dy * 0.82);
      const baseRatio = dy < 6 ? 0.24 : dy < 13 ? 0.14 : 0.07;
      ditherRect(
        ctx,
        lx - halfW,
        cordEndY + 5 + dy,
        halfW * 2 + 1,
        1,
        null,
        dy < 8 ? PAL.lampGlow : PAL.lampGlowSoft,
        Math.max(0.03, baseRatio + pulse),
      );
    }

    // Braided cord from ceiling
    px(ctx, lx, 0, 1, cordEndY, PAL.ironDeep);
    // Brass socket & bell shade
    px(ctx, lx - 1, cordEndY, 3, 2, PAL.brassDark);
    px(ctx, lx - 3, cordEndY + 2, 7, 1, PAL.brassMid);
    px(ctx, lx - 4, cordEndY + 3, 9, 2, PAL.brassMid);
    px(ctx, lx - 3, cordEndY + 3, 3, 1, PAL.brassHi);
    px(ctx, lx - 2, cordEndY + 3, 1, 1, PAL.brassSpec);
    // Glowing Edison bulb & filament
    px(ctx, lx - 1, cordEndY + 5, 3, 2, PAL.bulbWarm);
    px(ctx, lx, cordEndY + 5, 1, 2, PAL.bulbCore);
  }
}

// ---------------------------------------------------------------------------
// Barista Figure Behind the Espresso Counter
// ---------------------------------------------------------------------------
function drawBarista(
  ctx: CanvasRenderingContext2D,
  cx: number,
  frame: number,
  reducedMotion: boolean,
): void {
  const bx = cx - 4;
  const by = 40;
  const bob = reducedMotion ? 0 : Math.floor(frame / 14) % 2;

  // Head & dark hair / barista cap
  px(ctx, bx + 2, by + bob, 6, 3, PAL.hairDark);
  px(ctx, bx + 1, by + 2 + bob, 8, 1, PAL.apronDark); // Cap brim
  px(ctx, bx + 2, by + 3 + bob, 6, 4, PAL.skinLight);
  px(ctx, bx + 2, by + 5 + bob, 1, 2, PAL.skinMid);
  // Subtle eye pixels
  px(ctx, bx + 4, by + 4 + bob, 1, 1, PAL.hairDark);
  px(ctx, bx + 6, by + 4 + bob, 1, 1, PAL.hairDark);

  // Shoulders (warm cream shirt) + olive canvas apron
  px(ctx, bx, by + 7, 10, 8, PAL.ceramicWhite);
  px(ctx, bx + 2, by + 8, 6, 7, PAL.apronMid);
  px(ctx, bx + 2, by + 7, 1, 2, PAL.apronDark); // Apron straps
  px(ctx, bx + 7, by + 7, 1, 2, PAL.apronDark);
  px(ctx, bx + 3, by + 9, 4, 1, PAL.apronHi); // Pocket trim

  // Arms tending the pour-over / espresso machine
  const armShift = reducedMotion ? 0 : Math.floor(frame / 8) % 2;
  px(ctx, bx - 2, by + 9 + armShift, 3, 3, PAL.ceramicWhite);
  px(ctx, bx - 3, by + 11 + armShift, 2, 2, PAL.skinLight);
  px(ctx, bx + 9, by + 9, 3, 4, PAL.ceramicWhite);
  px(ctx, bx + 11, by + 11, 2, 2, PAL.skinLight);
}

// ---------------------------------------------------------------------------
// Centerpiece Espresso Bar Counter, Espresso Machine, V60, Cloche, Grinder
// ---------------------------------------------------------------------------
function drawEspressoBarAndEquipment(
  ctx: CanvasRenderingContext2D,
  cx: number,
  frame: number,
  time: number,
  reducedMotion: boolean,
): void {
  const barX = cx - 68;
  const barW = 162;
  const topY = 55;

  // Floor contact shadow under counter
  ditherRect(ctx, barX - 2, 79, barW + 4, 3, null, PAL.woodDeep, 0.5);

  // Counter body: vertical walnut wood slats (y = 58..79)
  px(ctx, barX, topY + 3, barW, 21, PAL.woodDark);
  for (let sx = barX + 1; sx < barX + barW - 1; sx += 4) {
    px(ctx, sx, topY + 4, 2, 19, PAL.woodMid);
    px(ctx, sx, topY + 4, 1, 19, PAL.woodWarm);
  }
  // Framing trim & brass kickplate
  px(ctx, barX, topY + 3, 2, 21, PAL.woodWarm);
  px(ctx, barX + barW - 2, topY + 3, 2, 21, PAL.woodDeep);
  px(ctx, barX + 1, 78, barW - 2, 2, PAL.brassDark);
  px(ctx, barX + 1, 78, barW - 2, 1, PAL.brassMid);
  // Subtle recessed LED under-lip glow
  px(ctx, barX + 1, topY + 3, barW - 2, 1, PAL.woodDeep);

  // Marble countertop (y = 55..58) with subtle overhang & veins
  px(ctx, barX - 2, topY, barW + 4, 3, PAL.marbleTop);
  px(ctx, barX - 2, topY + 2, barW + 4, 1, PAL.marbleEdge);
  px(ctx, barX - 1, topY + 1, barW + 2, 1, PAL.marbleMid);
  for (let vx = barX + 8; vx < barX + barW - 6; vx += 19) {
    px(ctx, vx, topY + 1, 5, 1, PAL.marbleVein);
    px(ctx, vx + 3, topY, 3, 1, PAL.marbleVein);
  }

  // ---- 1. Glass Pastry Cloche Dome with Croissants & Caneles (cx - 62..-44) ----
  const clX = cx - 61;
  // Wooden cake stand pedestal
  px(ctx, clX + 1, 54, 15, 1, PAL.woodWarm);
  px(ctx, clX + 6, 53, 5, 1, PAL.woodDark);
  px(ctx, clX, 52, 17, 1, PAL.woodHi);
  // Pastries inside: golden croissant & dark caramelized caneles
  px(ctx, clX + 2, 49, 6, 3, PAL.pastryMid);
  px(ctx, clX + 3, 48, 4, 2, PAL.pastryHi);
  px(ctx, clX + 5, 50, 2, 2, PAL.pastryDark);
  px(ctx, clX + 10, 49, 3, 3, PAL.coffeeDark); // Canele
  px(ctx, clX + 11, 49, 1, 2, PAL.pastryDark);
  px(ctx, clX + 13, 50, 2, 2, PAL.coffeeDark);
  // Glass cloche dome contour + specular highlight
  px(ctx, clX + 4, 44, 9, 1, PAL.glassRim);
  px(ctx, clX + 2, 45, 2, 1, PAL.glassRim);
  px(ctx, clX + 13, 45, 2, 1, PAL.glassRim);
  px(ctx, clX + 1, 46, 1, 6, PAL.glassRim);
  px(ctx, clX + 15, 46, 1, 6, PAL.glassRim);
  px(ctx, clX + 7, 43, 3, 1, PAL.glassSpec); // Dome knob
  px(ctx, clX + 3, 46, 1, 3, PAL.glassSpec); // Curved highlight
  px(ctx, clX + 4, 45, 2, 1, PAL.glassSpec);
  ditherRect(ctx, clX + 2, 46, 13, 6, null, PAL.glassRim, 0.14);

  // ---- 2. Ceramic Latte Cup on Wooden Coaster (cx - 39..-31) ----
  const mugX = cx - 38;
  px(ctx, mugX - 1, 54, 9, 1, PAL.woodWarm); // Coaster
  px(ctx, mugX, 50, 6, 4, PAL.ceramicWhite);
  px(ctx, mugX + 4, 51, 2, 3, PAL.ceramicSh);
  px(ctx, mugX + 6, 51, 2, 2, PAL.ceramicWhite); // Handle
  px(ctx, mugX + 6, 52, 1, 1, PAL.wallLight);
  px(ctx, mugX + 1, 50, 4, 1, PAL.coffeeCrema); // Latte art foam

  // ---- 3. V60 Pour-Over Stand + Glass Carafe + Copper Gooseneck Kettle (cx - 25..+3) ----
  const vX = cx - 24;
  // Wooden pour-over drip stand
  px(ctx, vX, 54, 11, 1, PAL.woodDark);
  px(ctx, vX, 46, 2, 8, PAL.woodWarm);
  px(ctx, vX + 1, 46, 9, 1, PAL.woodHi);
  // Ceramic V60 cone on top of stand
  px(ctx, vX + 3, 43, 6, 1, PAL.ceramicWhite);
  px(ctx, vX + 4, 44, 4, 2, PAL.ceramicWhite);
  px(ctx, vX + 5, 45, 2, 1, PAL.ceramicSh);
  px(ctx, vX + 4, 43, 4, 1, PAL.coffeeDark); // Wet coffee bloom bed
  // Glass V60 server carafe filled with dark amber coffee
  px(ctx, vX + 4, 48, 4, 2, PAL.glassRim);
  px(ctx, vX + 3, 50, 6, 4, PAL.glassRim);
  px(ctx, vX + 4, 51, 4, 3, PAL.coffeeAmber);
  px(ctx, vX + 4, 52, 4, 2, PAL.coffeeDark);
  px(ctx, vX + 4, 50, 1, 3, PAL.glassSpec);
  px(ctx, vX + 9, 50, 2, 3, PAL.ironDark); // Carafe handle
  px(ctx, vX + 9, 51, 1, 1, PAL.wallLight);

  // Animated coffee drip from V60 into carafe
  const dripPhase = reducedMotion ? 1 : frame % 6;
  if (dripPhase < 4) {
    px(ctx, vX + 5, 47 + Math.min(2, dripPhase), 1, 1, PAL.coffeeAmber);
  }

  // Gleaming Copper Gooseneck Kettle (cx - 10..+2)
  const kX = cx - 10;
  // Curved gooseneck spout reaching left
  px(ctx, kX - 3, 48, 2, 1, PAL.copperHi);
  px(ctx, kX - 2, 49, 1, 3, PAL.copperMid);
  px(ctx, kX - 1, 51, 2, 2, PAL.copperDark);
  // Kettle conical copper body
  px(ctx, kX + 1, 48, 7, 6, PAL.copperMid);
  px(ctx, kX + 2, 47, 5, 1, PAL.copperHi);
  px(ctx, kX + 2, 49, 2, 4, PAL.copperHi);
  px(ctx, kX + 2, 49, 1, 3, PAL.copperSpec);
  px(ctx, kX + 6, 49, 2, 5, PAL.copperDark);
  px(ctx, kX + 4, 46, 1, 1, PAL.woodDark); // Lid knob
  // Black ergonomic handle
  px(ctx, kX + 8, 48, 2, 4, PAL.ironDeep);
  px(ctx, kX + 8, 49, 1, 2, PAL.wallLight);

  // ---- 4. Multi-Group Chrome & Brass Espresso Machine (cx + 8..+52, y = 41..55) ----
  const emX = cx + 8;
  const emW = 44;
  // Side panels & main chrome chassis
  px(ctx, emX, 43, emW, 12, PAL.chromeDark);
  px(ctx, emX + 1, 43, emW - 2, 6, PAL.chromeMid);
  px(ctx, emX + 1, 43, emW - 2, 2, PAL.chromeLight);
  px(ctx, emX + 2, 43, 10, 1, PAL.chromeSpec);
  // Brass accent side trim & badge bar
  px(ctx, emX, 43, 2, 12, PAL.brassMid);
  px(ctx, emX, 44, 1, 9, PAL.brassHi);
  px(ctx, emX + emW - 2, 43, 2, 12, PAL.brassDark);
  px(ctx, emX + 2, 48, emW - 4, 1, PAL.brassMid);

  // Top cup warmer rail & stacked porcelain espresso cups
  px(ctx, emX + 1, 42, emW - 2, 1, PAL.chromeBright);
  px(ctx, emX + 2, 40, 1, 2, PAL.brassHi);
  px(ctx, emX + emW - 3, 40, 1, 2, PAL.brassHi);
  px(ctx, emX + 2, 40, emW - 4, 1, PAL.chromeLight);
  for (let c = 0; c < 5; c++) {
    const ux = emX + 5 + c * 7;
    px(ctx, ux, 40, 4, 2, PAL.ceramicWhite);
    px(ctx, ux + 3, 41, 1, 1, PAL.ceramicSh);
  }

  // Dual brass-rimmed pressure gauges (center of fascia)
  const drawGauge = (gx: number) => {
    px(ctx, gx, 44, 4, 4, PAL.brassHi);
    px(ctx, gx + 1, 45, 2, 2, PAL.ceramicWhite);
    px(ctx, gx + 2, 45, 1, 1, PAL.stampRed); // Pressure needle
  };
  drawGauge(emX + 17);
  drawGauge(emX + 23);

  // Recessed brewing bay & stainless drip tray
  px(ctx, emX + 4, 49, emW - 8, 5, PAL.chromeDark);
  px(ctx, emX + 3, 53, emW - 6, 2, PAL.chromeLight);
  px(ctx, emX + 4, 53, emW - 8, 1, PAL.chromeShadow);

  // Two Groupheads + Locked Portafilter Handles + Espresso Cups underneath
  const groups = [emX + 10, emX + 29];
  for (let g = 0; g < groups.length; g++) {
    const gx = groups[g];
    // Chrome grouphead bell
    px(ctx, gx, 49, 6, 2, PAL.chromeBright);
    px(ctx, gx + 1, 49, 2, 1, PAL.chromeSpec);
    // Brass portafilter basket + black handle
    px(ctx, gx + 1, 50, 4, 1, PAL.brassHi);
    px(ctx, gx + 5, 50, 4, 1, PAL.ironDeep);
    // Espresso cup on drip tray
    px(ctx, gx + 1, 52, 4, 2, PAL.ceramicWhite);
    px(ctx, gx + 2, 52, 2, 1, PAL.coffeeCrema);
    // Animated espresso extraction stream (subtle golden-dark pulse)
    const pullTick = reducedMotion ? 0 : (frame + g * 3) % 8;
    if (g === 0 || pullTick < 6) {
      px(ctx, gx + 2, 51, 1, 1, pullTick % 2 === 0 ? PAL.coffeeCrema : PAL.coffeeAmber);
      px(ctx, gx + 3, 51, 1, 1, PAL.coffeeDark);
    }
  }

  // Articulated chrome steam wand on left side of machine
  px(ctx, emX + 4, 49, 1, 3, PAL.chromeBright);
  px(ctx, emX + 3, 52, 1, 1, PAL.chromeSpec);

  // ---- 5. Commercial Coffee Grinder & Potted Succulent (cx + 58..+88) ----
  const grX = cx + 58;
  // Tinted glass bean hopper full of beans
  px(ctx, grX + 1, 42, 8, 4, PAL.glassRim);
  px(ctx, grX + 2, 43, 6, 3, PAL.coffeeDark);
  ditherRect(ctx, grX + 2, 44, 6, 2, PAL.coffeeDark, PAL.coffeeBlack, 0.5);
  px(ctx, grX + 1, 41, 8, 1, PAL.ironDeep); // Hopper lid
  px(ctx, grX + 2, 43, 1, 2, PAL.glassSpec);
  // Grinder body & chrome dosing chute
  px(ctx, grX + 2, 46, 6, 8, PAL.ironDark);
  px(ctx, grX + 3, 46, 2, 8, PAL.ironMid);
  px(ctx, grX + 1, 53, 8, 2, PAL.chromeShadow);
  px(ctx, grX + 1, 49, 2, 2, PAL.chromeLight); // Chute

  // Small potted succulent near right edge of bar (cx + 75..85)
  const sucX = cx + 76;
  px(ctx, sucX + 1, 51, 7, 4, PAL.ceramicWhite);
  px(ctx, sucX + 1, 53, 7, 2, PAL.ceramicSh);
  px(ctx, sucX + 2, 48, 5, 3, PAL.leafMid);
  px(ctx, sucX + 1, 49, 2, 2, PAL.leafHi);
  px(ctx, sucX + 6, 49, 2, 2, PAL.leafDark);
  px(ctx, sucX + 3, 47, 3, 2, PAL.leafBright);

  // ---- 6. Rising Organic Curling Steam Wisps ----
  const drawSteam = (sx: number, sy: number, height: number, phaseOffset: number) => {
    for (let i = 0; i < height; i++) {
      const anim = reducedMotion ? 0 : time * 3.4 + phaseOffset;
      const travel = reducedMotion ? i : (i + Math.floor(anim * 1.6)) % height;
      const py = sy - travel;
      const sway = Math.round(Math.sin(travel * 0.75 + phaseOffset + (reducedMotion ? 0 : time * 2.2)) * 1.1);
      // Fade steam naturally at top by skipping alternating ticks
      if (travel > height - 3 && (i + (reducedMotion ? 0 : frame)) % 2 === 0) continue;
      px(ctx, sx + sway, py, 1, 1, travel < height * 0.55 ? PAL.steamLight : PAL.steamSoft);
    }
  };
  drawSteam(mugX + 2, 49, 7, 0.2); // Latte cup steam
  drawSteam(vX + 5, 42, 8, 1.8); // V60 dripper steam
  drawSteam(emX + 3, 48, 9, 3.5); // Espresso steam wand
  drawSteam(emX + 14, 48, 7, 4.9); // Espresso grouphead steam
}

// ---------------------------------------------------------------------------
// Vintage Cast-Iron & Brass Coffee Roaster + Chimney Flue + Burlap Sacks
// ---------------------------------------------------------------------------
function drawBurlapSack(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  openTop: boolean,
): void {
  px(ctx, x + 2, y, 10, 2, PAL.burlapMid);
  px(ctx, x + 1, y + 2, 12, 11, PAL.burlapHi);
  px(ctx, x, y + 4, 14, 9, PAL.burlapMid);
  px(ctx, x + 1, y + 3, 4, 8, PAL.burlapHi);
  px(ctx, x + 2, y + 4, 2, 5, PAL.burlapSpec);
  px(ctx, x + 10, y + 4, 4, 9, PAL.burlapDark);
  ditherRect(ctx, x + 1, y + 4, 12, 8, null, PAL.burlapDark, 0.18);
  // Roastery origin stripe across middle of sack
  px(ctx, x + 1, y + 8, 12, 2, openTop ? PAL.stampGreen : PAL.stampRed);
  px(ctx, x + 3, y + 8, 6, 1, PAL.burlapSpec);
  if (openTop) {
    // Open rolled rim revealing roasted coffee beans
    px(ctx, x + 2, y, 10, 2, PAL.burlapSpec);
    px(ctx, x + 3, y - 1, 8, 2, PAL.coffeeDark);
    ditherRect(ctx, x + 3, y - 1, 8, 2, PAL.coffeeDark, PAL.coffeeBlack, 0.5);
  }
}

function drawRoasterStation(
  ctx: CanvasRenderingContext2D,
  cx: number,
  frame: number,
  time: number,
  reducedMotion: boolean,
): void {
  const rx = cx + 106;

  // 1. Cast-iron exhaust chimney flue reaching up into the ceiling (y = 0..42)
  px(ctx, rx + 20, 0, 7, 42, PAL.ironDark);
  px(ctx, rx + 21, 0, 2, 42, PAL.ironMid);
  px(ctx, rx + 22, 0, 1, 42, PAL.ironHi);
  px(ctx, rx + 26, 0, 1, 42, PAL.ironDeep);
  // Brass flue collar rings
  px(ctx, rx + 19, 15, 9, 2, PAL.brassMid);
  px(ctx, rx + 20, 15, 3, 1, PAL.brassHi);
  px(ctx, rx + 19, 34, 9, 2, PAL.brassMid);
  px(ctx, rx + 20, 34, 3, 1, PAL.brassHi);

  // 2. Top brass green-bean loading hopper funnel (y = 33..42)
  px(ctx, rx + 5, 33, 13, 2, PAL.brassHi);
  px(ctx, rx + 6, 33, 5, 1, PAL.brassSpec);
  px(ctx, rx + 6, 35, 11, 2, PAL.brassMid);
  px(ctx, rx + 8, 37, 7, 3, PAL.brassDark);
  px(ctx, rx + 9, 40, 5, 2, PAL.brassMid);

  // 3. Heavy Cast-Iron & Brass Roasting Drum (y = 42..64)
  px(ctx, rx + 3, 42, 30, 18, PAL.ironDark);
  px(ctx, rx + 4, 41, 28, 1, PAL.ironMid);
  // Cylindrical shading bands
  px(ctx, rx + 4, 43, 28, 3, PAL.ironMid);
  px(ctx, rx + 5, 44, 26, 1, PAL.ironHi);
  // Rotating drum specular / vent detail (smoothly scrolls vertically across drum face)
  const rotOffset = reducedMotion ? 0 : frame % 6;
  px(ctx, rx + 8, 45 + Math.floor(rotOffset / 2), 14, 1, PAL.ironHi);
  px(ctx, rx + 8, 49 + Math.floor(rotOffset / 2), 14, 1, PAL.ironDeep);

  // Brass drum banding & faceplate dial
  px(ctx, rx + 5, 42, 2, 18, PAL.brassMid);
  px(ctx, rx + 5, 43, 1, 14, PAL.brassHi);
  px(ctx, rx + 25, 42, 2, 18, PAL.brassMid);
  px(ctx, rx + 25, 43, 1, 14, PAL.brassHi);
  // Front thermometer gauge
  px(ctx, rx + 10, 46, 5, 5, PAL.brassHi);
  px(ctx, rx + 11, 47, 3, 3, PAL.ceramicWhite);
  px(ctx, rx + 12, 47, 1, 2, PAL.stampRed);

  // 4. Lower Roaster Pedestal Base & Glowing Amber Fire-Window (y = 60..79)
  px(ctx, rx + 4, 60, 28, 19, PAL.ironDeep);
  px(ctx, rx + 5, 60, 26, 17, PAL.ironDark);
  px(ctx, rx + 2, 77, 32, 3, PAL.ironDeep); // Heavy iron feet

  // Animated Ember Fire-Window (rx + 17..26, y = 63..70)
  const fx = rx + 17;
  const fy = 63;
  px(ctx, fx - 1, fy - 1, 11, 9, PAL.brassDark);
  px(ctx, fx, fy, 9, 7, PAL.emberDark);
  const f1 = reducedMotion ? 0 : frame % 4;
  const f2 = reducedMotion ? 1 : (frame + 2) % 3;
  px(ctx, fx + 1, fy + 2, 7, 5, PAL.emberMid);
  px(ctx, fx + 2, fy + 3 - (f1 % 2), 5, 4 + (f1 % 2), PAL.emberBright);
  px(ctx, fx + 3 + (f2 === 0 ? 0 : 1), fy + 4 - (f1 === 1 ? 1 : 0), 3, 2, PAL.emberCore);
  // Subtle ember spark pixel dancing
  if (!reducedMotion && f1 % 2 === 0) {
    px(ctx, fx + 2 + f2 * 2, fy + 1, 1, 1, PAL.emberCore);
  }
  // Iron grate bars over fire-window
  px(ctx, fx + 3, fy, 1, 7, PAL.ironDeep);
  px(ctx, fx + 6, fy, 1, 7, PAL.ironDeep);

  // Warm orange Bayer-dithered fire glow spilling onto adjacent iron & floorboards
  const glowRatio = reducedMotion ? 0.2 : 0.18 + Math.sin(time * 7.5) * 0.05;
  ditherRect(ctx, fx - 4, fy - 2, 17, 13, null, PAL.emberBright, glowRatio);
  ditherRect(ctx, fx - 5, 76, 19, 5, null, PAL.emberMid, glowRatio * 0.85);

  // 5. Front Circular Cooling Tray with Dark Roasted Beans & Rotating Agitator
  const ctX = rx - 4;
  px(ctx, ctX, 62, 18, 7, PAL.ironMid);
  px(ctx, ctX, 62, 18, 2, PAL.brassHi); // Brass rim
  px(ctx, ctX + 1, 61, 16, 2, PAL.coffeeDark); // Mound of freshly roasted beans
  ditherRect(ctx, ctX + 2, 61, 14, 2, PAL.coffeeDark, PAL.coffeeAmber, 0.35);
  // Rotating brass agitator arm sweeping across beans
  const agPos = reducedMotion ? 5 : Math.floor(((Math.sin(time * 2.5) + 1) * 0.5) * 11);
  px(ctx, ctX + 3 + agPos, 60, 2, 2, PAL.brassSpec);
  // Cooling tray stand leg
  px(ctx, ctX + 7, 69, 4, 10, PAL.ironDark);
  px(ctx, ctX + 5, 78, 8, 2, PAL.ironDeep);

  // Rising warm aroma wisps from freshly roasted beans in cooling tray
  for (let i = 0; i < 6; i++) {
    const travel = reducedMotion ? i : (i + Math.floor(time * 3.8)) % 6;
    const sw = Math.round(Math.sin(travel * 0.9 + (reducedMotion ? 0 : time * 2)) * 1);
    px(ctx, ctX + 8 + sw, 59 - travel, 1, 1, PAL.steamSoft);
  }

  // 6. Stacked Burlap Coffee Bean Sacks beside Roaster (cx + 146..172)
  drawBurlapSack(ctx, cx + 153, 62, false);
  drawBurlapSack(ctx, cx + 144, 67, true);
}

// ---------------------------------------------------------------------------
// Foreground Bar Stools & Framing Potted Monstera Plants
// ---------------------------------------------------------------------------
function drawForegroundStoolsAndPlants(ctx: CanvasRenderingContext2D, cx: number): void {
  // 4 Wooden & Saddle-Leather Bar Stools in front of counter
  const stoolXs = [cx - 50, cx - 14, cx + 22, cx + 58];
  for (let i = 0; i < stoolXs.length; i++) {
    const sx = stoolXs[i];
    // Floor shadow
    ditherRect(ctx, sx, 81, 12, 2, null, PAL.woodDeep, 0.45);
    // Legs & horizontal footrest rung
    px(ctx, sx + 1, 69, 2, 13, PAL.woodDark);
    px(ctx, sx + 9, 69, 2, 13, PAL.woodDark);
    px(ctx, sx + 2, 69, 1, 13, PAL.woodWarm);
    px(ctx, sx + 10, 69, 1, 13, PAL.woodWarm);
    px(ctx, sx + 2, 76, 8, 1, PAL.brassMid); // Brass footrest bar
    px(ctx, sx + 3, 71, 6, 1, PAL.woodMid);
    // Saddle-leather cushioned seat
    px(ctx, sx, 66, 12, 3, PAL.leatherMid);
    px(ctx, sx + 1, 65, 10, 2, PAL.leatherHi);
    px(ctx, sx, 68, 12, 1, PAL.leatherDark);
  }

  // Lush Potted Monstera Plants framing left & right edges of focal scene
  drawSprite(ctx, cx - 168, 63, MONSTERA_SPRITE, MONSTERA_PAL, false);
  drawSprite(ctx, cx + 167, 63, MONSTERA_SPRITE, MONSTERA_PAL, true);

  // Small terracotta herb pot on the main window sill (cx - 146, y = 54)
  px(ctx, cx - 146, 56, 5, 3, PAL.potMid);
  px(ctx, cx - 147, 55, 7, 1, PAL.potHi);
  pixelEllipse(ctx, cx - 144, 53, 3, 2, PAL.leafMid);
  px(ctx, cx - 145, 52, 2, 1, PAL.leafBright);
}

// ---------------------------------------------------------------------------
// Main Exported Painter
// ---------------------------------------------------------------------------
export const paintKopiLokaScene: WorkScenePainter = ({
  ctx,
  w,
  h,
  cx,
  frame,
  time,
  reducedMotion,
}) => {
  // 1. Full-width interior room base (ceiling, beams, plaster wall, wainscot, floorboards)
  drawCeilingAndWall(ctx, w, cx);

  // 2. Seamless ultrawide extensions outside [cx - 175, cx + 175]
  drawUltrawideWings(ctx, w, cx, time, reducedMotion);

  // 3. Tall sunlit left cafe window (cx - 154 to cx - 80)
  drawCafeWindow(ctx, cx - 154, 21, 74, 37, time, reducedMotion);

  // 4. Back wall decor (chalkboard menu, floating shelves, canisters, V60s, pothos, framed art)
  drawBackWallDecor(ctx, cx);

  // 5. Barista silhouette behind the counter
  drawBarista(ctx, cx, frame, reducedMotion);

  // 6. Centerpiece walnut & marble espresso bar + espresso machine, V60, copper kettle, cloche
  drawEspressoBarAndEquipment(ctx, cx, frame, time, reducedMotion);

  // 7. Right roastery nook: vintage cast-iron & brass roaster, glowing embers, flue, burlap sacks
  drawRoasterStation(ctx, cx, frame, time, reducedMotion);

  // 8. Foreground bar stools & framing monstera plants
  drawForegroundStoolsAndPlants(ctx, cx);

  // 9. Atmospheric overlays: diagonal sunlit shafts + dust motes + hanging brass Edison pendants
  drawSunbeamsAndMotes(ctx, cx - 154, 21, 74, time, reducedMotion);
  drawPendantLamps(ctx, w, cx, time, reducedMotion);

  // 10. Crisp Bayer-dithered merge into pure white above project title
  drawBottomWhiteBlend(ctx, w, h);
};
