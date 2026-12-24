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
// Palette — Indonesia WebGIS Cartographic Ocean + Tropical Terraced Sawah
// ---------------------------------------------------------------------------
const PAL = {
  // Cartographic azure sky-to-ocean backdrop
  oceanDeep: '#2b77b5',
  oceanMid: '#4594cf',
  oceanLight: '#6eb4e4',
  oceanPale: '#9fd2f2',
  oceanIce: '#cdeafa',
  gridLine: '#84c2e8',
  gridDot: '#b8e0f7',
  coastHalo: '#97e6f5',
  coastHaloSoft: '#72cfeb',

  // High-altitude pixel clouds
  cloudBright: '#ffffff',
  cloudMid: '#ebf7ff',
  cloudShadow: '#cbe6f7',

  // Food-security choropleth island palettes
  // Surplus (Emerald Green) — Jawa, Sulawesi Selatan, Bali-Lombok pocket
  surpHi: '#85f2aa',
  surpMain: '#24b864',
  surpMid: '#18914d',
  surpDeep: '#0f5c31',

  // Balanced (Sage / Mint Teal) — Kalimantan, Bali, Central/North Sulawesi
  balHi: '#aef0d9',
  balMain: '#4ec29c',
  balMid: '#339978',
  balDeep: '#1e6650',

  // Deficit (Warm Golden-Amber) — Sumatera, NTT, Maluku, Papua
  defHi: '#ffe48f',
  defMain: '#f5b038',
  defMid: '#d9861a',
  defDeep: '#94530b',

  // Inland lake (Lake Toba)
  lakeBlue: '#5cc4f0',

  // WebGIS hub beacons, compass rose & allocation arcs
  beaconCore: '#ffffff',
  beaconSurplus: '#59ff9e',
  beaconSurplusRing: '#17a354',
  beaconDeficit: '#ffd659',
  beaconDeficitRing: '#f07b26',
  arcDash: '#d6f8ff',
  arcDim: '#69d7f5',
  packetCore: '#ffffff',
  packetTail: '#7ef9ff',
  packetGold: '#ffe36e',
  compassDark: '#1b4f78',
  compassLight: '#e8f7ff',
  compassNorth: '#e6533c',

  // Distant rolling tropical hills
  hillFar: '#59a67a',
  hillMid: '#3b8756',
  hillDark: '#296b42',

  // Terraced Indonesian Rice Paddies (Sawah)
  waterDeep: '#6bbce6',
  waterMid: '#94d5f5',
  waterLight: '#c4ebfc',
  waterGlint: '#ffffff',
  bundHi: '#88bf49',
  bundMid: '#5d9434',
  bundDark: '#3d6923',
  bundEarth: '#694e33',
  paddyLush: '#4ca63d',
  paddyBright: '#7cc746',
  paddyGold: '#c9d948',

  // Swaying Rice Stalks (Tanaman Padi)
  stalkDeep: '#1f5926',
  stalkMid: '#348236',
  stalkHi: '#5cb044',
  grainDark: '#c98816',
  grainMid: '#f0b62b',
  grainHi: '#ffe066',
  grainSpec: '#fff6bd',

  // Traditional Wooden Lumbung Padi (Curved-roof rice granary on stilts)
  roofDeep: '#211813',
  roofDark: '#362720',
  roofMid: '#4f3a2f',
  roofHi: '#6b5142',
  woodDeep: '#3d2211',
  woodDark: '#63381c',
  woodMid: '#8c552d',
  woodHi: '#b37544',
} as const;

// ---------------------------------------------------------------------------
// Pre-baked Pixel-Art Map of the Indonesian Archipelago (246 x 40 logical px)
// Codes: 'S' = Surplus (Emerald), 'B' = Balanced (Sage/Mint),
//        'D' = Deficit (Golden-Amber), 'L' = Lake Toba
// ---------------------------------------------------------------------------
const MAP_W = 246;
const MAP_H = 40;

interface IslandPart {
  ox: number;
  oy: number;
  rows: readonly string[];
}

const INDONESIA_PARTS: readonly IslandPart[] = [
  // 1. SUMATERA (+ Nias/Mentawai + Bangka-Belitung) — Deficit Golden-Amber
  {
    ox: 11,
    oy: 3,
    rows: [
      'DDDDD...................................................',
      '.DDDDDDD................................................',
      '...DDDDDDDD.............................................',
      '.....DDDDDDDDD..........................................',
      '.......DDDDDDDDDD.......................................',
      '........DDDDLDDDDDD.....................................',
      '.........DDDDLDDDDDDD...................................',
      '..........DDDDDDDDDDDD..................................',
      '........DD.DDDDDDDDDDDDD................................',
      '............DDDDDDDDDDDDDD..............................',
      '.............DDDDDDDDDDDDDDD............................',
      '...............DDDDDDDDDDDDDDD..........................',
      '................DDDDDDDDDDDDDDDD........................',
      '..............DD..DDDDDDDDDDDDDDDDD.....................',
      '...................DDDDDDDDDDDDDDDDDD...................',
      '....................DDDDDDDDDDDDDDDDDD..DDD.............',
      '......................DDDDDDDDDDDDDDDDD.DDDD............',
      '.......................DDDDDDDDDDDDDDDDD..DD..DDD.......',
      '.........................DDDDDDDDDDDDDDDD.....DDD.......',
      '..........................DDDDDDDDDDDDDDDD..............',
      '............................DDDDDDDDDDDDDDD.............',
      '.............................DDDDDDDDDDDDDD.............',
      '...............................DDDDDDDDDDDD.............',
      '.................................DDDDDDDDD..............',
      '...................................DDDDDD...............',
      '.....................................DDDD...............',
    ],
  },
  // 2. JAWA (+ Madura) — Surplus Emerald-Green
  {
    ox: 53,
    oy: 29,
    rows: [
      '.....SSSS...............................................',
      '...SSSSSSSSSS...........................................',
      '.SSSSSSSSSSSSSSSS.......................................',
      '..SSSSSSSSSSSSSSSSSSSSSSSSS............SSSSSSSS.........',
      '....SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS.....',
      '.......SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS...',
      '...........SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS..',
      '....................SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS...',
    ],
  },
  // 3. BALI (Balanced Mint) & NUSA TENGGARA (Lombok, Sumbawa, Flores, Sumba, Timor)
  {
    ox: 110,
    oy: 33,
    rows: [
      '..BBBB..................................................',
      '.BBBBBB..SSS..DDDDDDDDD.....DDDDDDDDDDDDD...............',
      '..BBBB...SSS.DDDDDDDDDDD...DDDDDDDDDDDDDDD.......DDDD...',
      '..............DDDDDDDDDD........DDDDDDDD.......DDDDDDD..',
      '.......................DDDDDDD...............DDDDDDDDD..',
      '........................DDDDDDD............DDDDDDDDD....',
      '..........................................DDDDDDD.......',
    ],
  },
  // 4. KALIMANTAN — Balanced Sage/Mint
  {
    ox: 68,
    oy: 3,
    rows: [
      '.........................BBBBBBB........................',
      '......................BBBBBBBBBBBB......................',
      '...................BBBBBBBBBBBBBBBBBB...................',
      '................BBBBBBBBBBBBBBBBBBBBBBB.................',
      '.............BBBBBBBBBBBBBBBBBBBBBBBBBBBB...............',
      '..........BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB............',
      '.......BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB..........',
      '.....BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB.........',
      '...BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB.........',
      '..BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB..........',
      '.BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB...........',
      '..BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB............',
      '...BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB.............',
      '.....BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB..............',
      '.......BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB...............',
      '.........BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB................',
      '............BBBBBBBBBBBBBBBBBBBBBBBBBBB.................',
      '...............BBBBBBBBBBBBBBBBBBBBBBB..................',
      '..................BBBBBBBBBBBBBBBBBB....................',
      '.....................BBBBBBBBBBBBB......................',
      '........................BBBBBBBB........................',
    ],
  },
  // 5. SULAWESI — Iconic K-Shape! (North/Central Balanced Mint, Sulsel Surplus Emerald)
  {
    ox: 120,
    oy: 9,
    rows: [
      '....................BBBBBBBBBBBBBBBB....................',
      '...............BBBBBBBBBBBBBBBBBBBBBBB..................',
      '...........BBBBBBBBBBBBBBBBB.......BBBB.................',
      '..........BBBBBBBB......................................',
      '.........BBBBBBB........................................',
      '........BBBBBBBB........................................',
      '.......BBBBBBBBBBBB.....................................',
      '.......BBBBBBBBBBBBBBBBBBBB.............................',
      '......BBBBBBBBBBBBBBBBBBBBBBBB..........................',
      '......BBBBBBBBBBBBBBBBBBBBB.............................',
      '......BBBBBBBBBBBBBBB...................................',
      '......SSSSSSBBBBBBBBBB..................................',
      '.....SSSSSSSS..BBBBBBBB.................................',
      '.....SSSSSSSS...BBBBBBBB................................',
      '.....SSSSSSS.....BBBBBBBB...............................',
      '.....SSSSSSS......BBBBBBBB..............................',
      '.....SSSSSS........BBBBBB...............................',
      '.....SSSSSS.........BBBB................................',
      '.....SSSSS..............................................',
    ],
  },
  // 6. MALUKU (Halmahera mini-K + Buru + Seram + Banda/Aru) — Deficit Golden-Amber
  {
    ox: 158,
    oy: 9,
    rows: [
      '......DDD....DDD........................................',
      '.....DDDD...DDDD........................................',
      '....DDDDDDDDDDD.........................................',
      '.....DDDDDDDDD..........................................',
      '......DDDD..DDDD........................................',
      '......DDD....DDDD.......................................',
      '......DDD...............................................',
      '........................................................',
      '........................................................',
      '........................................................',
      '........................................................',
      '...DDDDD....DDDDDDDDDDDDDD..............................',
      '..DDDDDDD..DDDDDDDDDDDDDDDD.............................',
      '...DDDDD.....DDDDDDDDDDDD...............................',
      '........................................................',
      '........................DDD...DD........................',
      '..............................DDD.......................',
    ],
  },
  // 7. PAPUA — Iconic Bird's Head (Kepala Burung) & Eastern Body — Deficit Golden-Amber
  {
    ox: 188,
    oy: 13,
    rows: [
      '....DDDDDDDD............................................',
      '..DDDDDDDDDDDD..........................................',
      '.DDDDDDDDDDDDDD......DDDDD..............................',
      '..DDDDDDDDDDDDD.....DDDDDDD.............................',
      '....DDDDDDDDDDD..............DDDDDDDDDDDD...............',
      '......DDDDDDDDDD...........DDDDDDDDDDDDDDDDDDDDDDDDD....',
      '........DDDDDDDDDD.......DDDDDDDDDDDDDDDDDDDDDDDDDDD....',
      '.........DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD....',
      '...........DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD....',
      '..............DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD....',
      '..................DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD....',
      '......................DDDDDDDDDDDDDDDDDDDDDDDDDDDDDD....',
      '..........................DDDDDDDDDDDDDDDDDDDDDDDDDD....',
      '.............................DDDDDDDDDDDDDDDDDDDDDDD....',
      '................................DDDDDDDDDDDDDDDDDDDD....',
      '...................................DDDDDDDDDDDDDDDDD....',
      '.....................................DDDDDDDDDDDDDDD....',
      '......................................DDDDDDDDDDDDDD....',
      '........................................DDDDDDDDDDDD....',
      '..........................................DDDDDDDDDD....',
      '.............................................DDDDDD.....',
    ],
  },
];

interface MapRun {
  x: number;
  y: number;
  len: number;
  color: string;
}

function buildIndonesiaMapRuns(): { haloRuns: MapRun[]; landRuns: MapRun[] } {
  const grid: string[][] = Array.from({ length: MAP_H }, () => Array<string>(MAP_W).fill('.'));

  for (const part of INDONESIA_PARTS) {
    for (let r = 0; r < part.rows.length; r++) {
      const line = part.rows[r];
      const gy = part.oy + r;
      if (gy < 0 || gy >= MAP_H) continue;
      for (let c = 0; c < line.length; c++) {
        const ch = line[c];
        if (ch === '.') continue;
        const gx = part.ox + c;
        if (gx >= 0 && gx < MAP_W) {
          grid[gy][gx] = ch;
        }
      }
    }
  }

  const isLand = (x: number, y: number): boolean =>
    x >= 0 && x < MAP_W && y >= 0 && y < MAP_H && grid[y][x] !== '.';

  const haloRuns: MapRun[] = [];
  const landRuns: MapRun[] = [];

  for (let y = 0; y < MAP_H; y++) {
    // 1. Shallow turquoise coastal shelf halo (1px border around islands)
    let x = 0;
    while (x < MAP_W) {
      const touches =
        !isLand(x, y) &&
        (isLand(x - 1, y) || isLand(x + 1, y) || isLand(x, y - 1) || isLand(x, y + 1));
      if (!touches) {
        x++;
        continue;
      }
      const start = x;
      while (
        x < MAP_W &&
        !isLand(x, y) &&
        (isLand(x - 1, y) || isLand(x + 1, y) || isLand(x, y - 1) || isLand(x, y + 1))
      ) {
        x++;
      }
      haloRuns.push({
        x: start,
        y,
        len: x - start,
        color: y < 22 ? PAL.coastHaloSoft : PAL.coastHalo,
      });
    }

    // 2. Shaded choropleth land pixels merged into horizontal runs
    let curColor = '';
    let runStart = 0;
    let runLen = 0;

    const flush = () => {
      if (runLen > 0 && curColor) {
        landRuns.push({ x: runStart, y, len: runLen, color: curColor });
      }
      runLen = 0;
      curColor = '';
    };

    for (let lx = 0; lx < MAP_W; lx++) {
      const code = grid[y][lx];
      if (code === '.') {
        flush();
        continue;
      }

      let col: string;
      if (code === 'L') {
        col = PAL.lakeBlue;
      } else {
        const topExposed = !isLand(lx, y - 1);
        const botExposed = !isLand(lx, y + 1);
        const relief = (lx + y * 3) % 7 === 0;
        if (code === 'S') {
          col = topExposed ? PAL.surpHi : botExposed ? PAL.surpDeep : relief ? PAL.surpMid : PAL.surpMain;
        } else if (code === 'B') {
          col = topExposed ? PAL.balHi : botExposed ? PAL.balDeep : relief ? PAL.balMid : PAL.balMain;
        } else {
          col = topExposed ? PAL.defHi : botExposed ? PAL.defDeep : relief ? PAL.defMid : PAL.defMain;
        }
      }

      if (col === curColor) {
        runLen++;
      } else {
        flush();
        curColor = col;
        runStart = lx;
        runLen = 1;
      }
    }
    flush();
  }

  return { haloRuns, landRuns };
}

const BAKED_MAP = buildIndonesiaMapRuns();

// ---------------------------------------------------------------------------
// Traditional Wooden Lumbung Padi (Curved-Roof Rice Granary on Stilts)
// ---------------------------------------------------------------------------
const LUMBUNG_SPRITE = [
  '...........rrrr...........',
  '.........rrRRRRrr.........',
  '........rRRhhhhRRr........',
  '.......rRRhRRRRhRRr.......',
  '......rRRRrrrrrrRRRr......',
  '.....rRRRRRRRRRRRRRRr.....',
  '....rRRhRRRRRRRRRRhRRr....',
  '...rRRRRRRRRRRRRRRRRRRr...',
  '..rRRRRrrrrrrrrrrrrRRRRr..',
  '.rRRRRRRRRRRRRRRRRRRRRRRr.',
  'rrRRrrrrrrrrrrrrrrrrrrRRrr',
  'r..wWWWWWWWWWWWWWWWWWWw..r',
  '...wWHHHHHHHddHHHHHHHWw...',
  '...wWHHHHHHddddHHHHHHWw...',
  '...wWHHHHHHddddHHHHHHWw...',
  '...wWHHHHHHddddHHHHHHWw...',
  '...wWWWWWWWWWWWWWWWWWWw...',
  '..wwwwwwwwwwwwwwwwwwwwww..',
  '...ww...ww......ww...ww...',
  '...ww...ww..dd..ww...ww...',
  '...ww...ww..dW..ww...ww...',
  '...ww...ww..dd..ww...ww...',
  '...ww...ww..dW..ww...ww...',
  '...ww...ww..dd..ww...ww...',
] as const;

const LUMBUNG_PAL: Record<string, string> = {
  r: PAL.roofDeep,
  R: PAL.roofMid,
  h: PAL.roofHi,
  w: PAL.woodDark,
  W: PAL.woodMid,
  H: PAL.woodHi,
  d: PAL.woodDeep,
};

// ---------------------------------------------------------------------------
// Upper Sky-Ocean Cartographic Backdrop, Lat/Lon Grid, Clouds & Compass Rose
// ---------------------------------------------------------------------------
function drawOceanBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number,
  time: number,
  reducedMotion: boolean,
): void {
  // Crisp Azure-to-ice-blue Bayer-dithered cartographic backdrop (y = 0..64)
  px(ctx, 0, 0, w, 12, PAL.oceanDeep);
  ditherBandY(ctx, 0, 12, w, 12, PAL.oceanDeep, PAL.oceanMid);
  px(ctx, 0, 24, w, 10, PAL.oceanMid);
  ditherBandY(ctx, 0, 34, w, 12, PAL.oceanMid, PAL.oceanLight);
  ditherBandY(ctx, 0, 46, w, 10, PAL.oceanLight, PAL.oceanPale);
  ditherBandY(ctx, 0, 56, w, 8, PAL.oceanPale, PAL.oceanIce);

  // Subtle pale latitude / longitude WebGIS graticule (dotted 1px lines across 0..w)
  const lonStep = 28;
  const firstLon = cx - Math.ceil((cx + lonStep) / lonStep) * lonStep;
  for (let gx = firstLon; gx < w + lonStep; gx += lonStep) {
    for (let gy = 2; gy < 60; gy += 3) {
      px(ctx, gx, gy, 1, 1, gy < 34 ? PAL.gridLine : PAL.gridDot);
    }
  }
  for (let gy = 14; gy <= 56; gy += 14) {
    for (let gx = 0; gx < w; gx += 4) {
      px(ctx, gx, gy, 1, 1, gy < 34 ? PAL.gridLine : PAL.gridDot);
    }
  }
  // Subtle equator hairline (y = 33) across Indonesian archipelago
  for (let gx = 0; gx < w; gx += 6) {
    px(ctx, gx, 33, 2, 1, PAL.gridDot);
  }

  // Drifting high-altitude pixel clouds across top band (y = 5..18)
  const cloudDrift = reducedMotion ? 0 : time * 2.4;
  const cloudSpecs = [
    { base: -220, y: 8, rx: 14, ry: 2 },
    { base: -138, y: 11, rx: 11, ry: 2 },
    { base: -56, y: 7, rx: 13, ry: 2 },
    { base: 34, y: 10, rx: 15, ry: 2 },
    { base: 118, y: 7, rx: 10, ry: 2 },
    { base: 205, y: 11, rx: 14, ry: 2 },
    { base: 290, y: 8, rx: 12, ry: 2 },
  ];
  const span = Math.max(w + 80, 560);
  for (let i = 0; i < cloudSpecs.length; i++) {
    const c = cloudSpecs[i];
    const rawX = cx + c.base + cloudDrift * (0.7 + (i % 3) * 0.18);
    const wrappedX = ((rawX + 40) % span + span) % span - 40;
    pixelEllipse(ctx, wrappedX, c.y + 1, c.rx, c.ry, PAL.cloudShadow);
    pixelEllipse(ctx, wrappedX, c.y, c.rx - 1, c.ry, PAL.cloudMid);
    pixelEllipse(ctx, wrappedX - 2, c.y - 1, Math.max(3, c.rx - 5), 1, PAL.cloudBright);
  }
}

function drawCompassRose(ctx: CanvasRenderingContext2D, cx: number): void {
  const rx = cx + 148;
  const ry = 26;

  // Outer delicate cartographic compass ring
  px(ctx, rx - 5, ry - 4, 11, 1, PAL.compassLight);
  px(ctx, rx - 5, ry + 4, 11, 1, PAL.compassLight);
  px(ctx, rx - 6, ry - 3, 1, 7, PAL.compassLight);
  px(ctx, rx + 6, ry - 3, 1, 7, PAL.compassLight);
  // Diagonal minor ticks
  px(ctx, rx - 3, ry - 3, 1, 1, PAL.compassDark);
  px(ctx, rx + 3, ry - 3, 1, 1, PAL.compassDark);
  px(ctx, rx - 3, ry + 3, 1, 1, PAL.compassDark);
  px(ctx, rx + 3, ry + 3, 1, 1, PAL.compassDark);

  // Cardinal needles (N red, E/S/W crisp dark & light)
  px(ctx, rx, ry - 7, 1, 7, PAL.compassNorth);
  px(ctx, rx - 1, ry - 4, 3, 3, PAL.compassNorth);
  px(ctx, rx, ry + 1, 1, 7, PAL.compassDark);
  px(ctx, rx - 1, ry + 2, 3, 2, PAL.compassLight);
  px(ctx, rx - 7, ry, 7, 1, PAL.compassDark);
  px(ctx, rx + 1, ry, 7, 1, PAL.compassLight);
  px(ctx, rx, ry, 1, 1, PAL.beaconCore);

  // Tiny 3x3 pixel 'N' above north tip
  px(ctx, rx - 1, ry - 11, 1, 3, PAL.compassLight);
  px(ctx, rx + 1, ry - 11, 1, 3, PAL.compassLight);
  px(ctx, rx, ry - 10, 1, 1, PAL.compassLight);

  // Tiny WebGIS map legend indicator dots beneath compass (Surplus / Balanced / Deficit)
  const ly = ry + 11;
  px(ctx, rx - 8, ly, 2, 2, PAL.surpMain);
  px(ctx, rx - 5, ly + 1, 9, 1, PAL.compassLight);
  px(ctx, rx - 8, ly + 4, 2, 2, PAL.balMain);
  px(ctx, rx - 5, ly + 5, 8, 1, PAL.compassLight);
  px(ctx, rx - 8, ly + 8, 2, 2, PAL.defMain);
  px(ctx, rx - 5, ly + 9, 9, 1, PAL.compassLight);
}

// ---------------------------------------------------------------------------
// Indonesia Archipelago + Animated Provincial Hub Beacons + Allocation Arcs
// ---------------------------------------------------------------------------
function drawIndonesiaMapAndNetwork(
  ctx: CanvasRenderingContext2D,
  cx: number,
  frame: number,
  time: number,
  reducedMotion: boolean,
): void {
  const mapX = cx - 122;
  const mapY = 19;

  // 1. Shallow coastal turquoise shelf halo
  for (let i = 0; i < BAKED_MAP.haloRuns.length; i++) {
    const r = BAKED_MAP.haloRuns[i];
    px(ctx, mapX + r.x, mapY + r.y, r.len, 1, r.color);
  }

  // 2. Crisp 3-tone shaded Indonesian islands
  for (let i = 0; i < BAKED_MAP.landRuns.length; i++) {
    const r = BAKED_MAP.landRuns[i];
    px(ctx, mapX + r.x, mapY + r.y, r.len, 1, r.color);
  }

  // 3. Provincial Food-Security Hub Coordinates (relative to mapX, mapY)
  const hubs = {
    jawaTengah: { x: mapX + 83, y: mapY + 34, surplus: true },
    jawaTimur: { x: mapX + 99, y: mapY + 34, surplus: true },
    sulsel: { x: mapX + 128, y: mapY + 24, surplus: true },
    sumut: { x: mapX + 26, y: mapY + 10, surplus: false },
    sumsel: { x: mapX + 43, y: mapY + 21, surplus: false },
    kaltim: { x: mapX + 102, y: mapY + 14, surplus: false },
    ntt: { x: mapX + 157, y: mapY + 37, surplus: false },
    maluku: { x: mapX + 178, y: mapY + 21, surplus: false },
    papua: { x: mapX + 224, y: mapY + 23, surplus: false },
  };

  // 4. Curved Animated Dotted Allocation Arcs (Surplus -> Deficit / Balanced)
  const arcs: Array<{
    from: { x: number; y: number };
    to: { x: number; y: number };
    ctrlY: number;
    speed: number;
    phase: number;
  }> = [
    // Jawa Tengah -> Sumatera Utara (high sweeping arc)
    { from: hubs.jawaTengah, to: hubs.sumut, ctrlY: mapY + 4, speed: 0.24, phase: 0.0 },
    // Jawa Tengah -> Sumatera Selatan
    { from: hubs.jawaTengah, to: hubs.sumsel, ctrlY: mapY + 19, speed: 0.32, phase: 0.35 },
    // Jawa Timur -> Kalimantan
    { from: hubs.jawaTimur, to: hubs.kaltim, ctrlY: mapY + 20, speed: 0.29, phase: 0.6 },
    // Jawa Timur -> Nusa Tenggara Timur
    { from: hubs.jawaTimur, to: hubs.ntt, ctrlY: mapY + 26, speed: 0.3, phase: 0.15 },
    // Sulawesi Selatan -> Maluku
    { from: hubs.sulsel, to: hubs.maluku, ctrlY: mapY + 14, speed: 0.31, phase: 0.48 },
    // Sulawesi Selatan -> Papua (long eastern logistics corridor!)
    { from: hubs.sulsel, to: hubs.papua, ctrlY: mapY + 4, speed: 0.22, phase: 0.22 },
  ];

  const evalQuad = (
    x0: number,
    y0: number,
    cx0: number,
    cy0: number,
    x1: number,
    y1: number,
    t: number,
  ) => {
    const mt = 1 - t;
    return {
      x: mt * mt * x0 + 2 * mt * t * cx0 + t * t * x1,
      y: mt * mt * y0 + 2 * mt * t * cy0 + t * t * y1,
    };
  };

  for (let a = 0; a < arcs.length; a++) {
    const arc = arcs[a];
    const ctrlX = (arc.from.x + arc.to.x) * 0.5;
    const dist = Math.hypot(arc.to.x - arc.from.x, arc.to.y - arc.from.y);
    const steps = Math.max(16, Math.round(dist * 0.9));

    // Dotted curve trajectory
    const dashShift = reducedMotion ? 0 : Math.floor(frame / 2);
    for (let s = 2; s < steps - 1; s++) {
      if ((s - dashShift + 1000) % 4 < 2) {
        const pt = evalQuad(arc.from.x, arc.from.y, ctrlX, arc.ctrlY, arc.to.x, arc.to.y, s / steps);
        px(ctx, pt.x, pt.y, 1, 1, s % 2 === 0 ? PAL.arcDash : PAL.arcDim);
      }
    }

    // Travelling bright cargo pulse packets along the curve (2 staggered pulses on long arcs)
    const numPackets = dist > 70 ? 2 : 1;
    for (let p = 0; p < numPackets; p++) {
      const t = reducedMotion
        ? (0.38 + p * 0.35 + arc.phase * 0.2) % 0.85
        : (time * arc.speed + arc.phase + p * 0.5) % 1;

      // Glowing comet tail (3 trailing pixels)
      for (let tail = 3; tail >= 1; tail--) {
        const tt = Math.max(0, t - tail * 0.025);
        const pt = evalQuad(arc.from.x, arc.from.y, ctrlX, arc.ctrlY, arc.to.x, arc.to.y, tt);
        px(ctx, pt.x, pt.y, 1, 1, tail === 1 ? PAL.packetTail : PAL.packetGold);
      }
      // Bright packet head
      const head = evalQuad(arc.from.x, arc.from.y, ctrlX, arc.ctrlY, arc.to.x, arc.to.y, t);
      px(ctx, head.x, head.y, 2, 2, PAL.packetCore);
      px(ctx, head.x - 1, head.y, 1, 1, PAL.packetTail);
    }
  }

  // 5. Glowing Provincial Hub Beacons with Animated Pulsing Ring Ripples
  const hubList = Object.values(hubs);
  for (let i = 0; i < hubList.length; i++) {
    const h = hubList[i];
    const ringColor = h.surplus ? PAL.beaconSurplus : PAL.beaconDeficit;
    const outerColor = h.surplus ? PAL.beaconSurplusRing : PAL.beaconDeficitRing;

    // Animated expanding pixel diamond ripple
    const phase = reducedMotion ? 1 : (frame + i * 3) % 12;
    if (phase < 8) {
      const r = 2 + Math.floor(phase / 2);
      const col = phase < 4 ? ringColor : outerColor;
      px(ctx, h.x - r, h.y, 1, 1, col);
      px(ctx, h.x + r, h.y, 1, 1, col);
      px(ctx, h.x, h.y - r, 1, 1, col);
      px(ctx, h.x, h.y + r, 1, 1, col);
      if (r >= 3) {
        px(ctx, h.x - r + 1, h.y - 1, 1, 1, col);
        px(ctx, h.x + r - 1, h.y - 1, 1, 1, col);
        px(ctx, h.x - r + 1, h.y + 1, 1, 1, col);
        px(ctx, h.x + r - 1, h.y + 1, 1, 1, col);
      }
    }

    // Beacon glow & crisp white core
    px(ctx, h.x - 1, h.y, 3, 1, ringColor);
    px(ctx, h.x, h.y - 1, 1, 3, ringColor);
    px(ctx, h.x, h.y, 1, 1, PAL.beaconCore);
  }
}

// ---------------------------------------------------------------------------
// Terraced Indonesian Rice Paddies (Sawah), Water Channels & Lumbung Padi
// ---------------------------------------------------------------------------
function drawRiceTerracesAndLumbung(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number,
  frame: number,
  time: number,
  reducedMotion: boolean,
): void {
  // 1. Soft rolling tropical emerald hills framing far left & far right edges
  for (let x = 0; x < w; x++) {
    const dx = Math.abs(x - cx);
    // Keep center low (y=63) so the Indonesia map floats cleanly above the sawah,
    // rising gracefully into lush green terraced hills on left & right wings!
    const wingLift = dx < 95 ? 0 : Math.min(13, Math.floor((dx - 95) * 0.14));
    const wave = Math.round(Math.sin(x * 0.045) * 2 + Math.cos(x * 0.021) * 1.5);
    const hillY = 63 - wingLift + wave;
    if (hillY < 64) {
      px(ctx, x, hillY, 1, 65 - hillY, wingLift > 5 ? PAL.hillMid : PAL.hillFar);
      px(ctx, x, hillY, 1, 1, PAL.paddyBright);
    }
  }

  // 2. Stepped Terraced Rice Paddies (Sawah) spanning full width 0..w (y = 62..88)
  const terraceBands = [
    { baseY: 62, h: 5, water: true, lush: PAL.paddyLush, bund: PAL.bundMid },
    { baseY: 67, h: 6, water: false, lush: PAL.paddyBright, bund: PAL.bundDark },
    { baseY: 73, h: 6, water: true, lush: PAL.paddyGold, bund: PAL.bundMid },
    { baseY: 79, h: 9, water: false, lush: PAL.paddyLush, bund: PAL.bundDark },
  ];

  for (let b = 0; b < terraceBands.length; b++) {
    const band = terraceBands[b];
    // Curved organic sawah terrace contours across full width 0..w
    for (let x = 0; x < w; x += 2) {
      const curve = Math.round(Math.sin((x - cx) * 0.028 + b * 1.3) * 1.5);
      const ty = band.baseY + curve;

      // Earthen/grassy terrace bund ridge
      px(ctx, x, ty, 2, 1, PAL.bundHi);
      px(ctx, x, ty + 1, 2, 1, band.bund);
      px(ctx, x, ty + 2, 2, 1, PAL.bundEarth);

      // Paddy terrace interior (either flooded sky-reflecting water or emerald-gold rice carpet)
      const innerY = ty + 2;
      const innerH = band.h + 2;
      if (band.water) {
        px(ctx, x, innerY, 2, innerH, PAL.waterMid);
        if ((x + b * 4) % 8 < 4) {
          px(ctx, x, innerY + 1, 2, 1, PAL.waterLight);
        }
      } else {
        px(ctx, x, innerY, 2, innerH, band.lush);
      }
    }

    // Smooth Bayer-dithered sky reflection sheen across flooded water channels
    if (band.water) {
      ditherRect(ctx, 0, band.baseY + 3, w, 3, null, PAL.waterLight, 0.35);
      ditherRect(ctx, 0, band.baseY + 5, w, 2, null, PAL.waterDeep, 0.25);

      // Animated sparkling pixel water glints in the paddy irrigation channels
      const glintStep = 18;
      const firstG = cx - Math.ceil((cx + glintStep) / glintStep) * glintStep + b * 7;
      for (let gx = firstG; gx < w + glintStep; gx += glintStep) {
        const spark = reducedMotion ? (gx % 36 === 0) : ((frame + Math.abs(gx)) % 9) < 2;
        if (spark) {
          const curve = Math.round(Math.sin((gx - cx) * 0.028 + b * 1.3) * 1.5);
          px(ctx, gx, band.baseY + curve + 3, 2, 1, PAL.waterGlint);
        }
      }
    } else {
      // Bayer-dithered golden ripening texture across lush green terraces
      ditherRect(ctx, 0, band.baseY + 3, w, 3, null, PAL.paddyGold, 0.22);
    }
  }

  // 3. Traditional Wooden Lumbung Padi (Rice Granary on Stilts) on the far left (cx - 172 to cx - 146)
  const lumbungX = cx - 170;
  const lumbungY = 44;
  // Soft shadow under stilts on terrace
  ditherRect(ctx, lumbungX + 2, 67, 22, 2, null, PAL.bundDark, 0.5);
  drawSprite(ctx, lumbungX, lumbungY, LUMBUNG_SPRITE, LUMBUNG_PAL);

  // Small wooden irrigation sluice gate on far right wing (cx + 158) for balanced pastoral charm
  const sluiceX = cx + 156;
  px(ctx, sluiceX, 62, 2, 8, PAL.woodDark);
  px(ctx, sluiceX + 8, 62, 2, 8, PAL.woodDark);
  px(ctx, sluiceX - 1, 63, 12, 2, PAL.woodHi);
  px(ctx, sluiceX + 2, 65, 6, 4, PAL.waterLight);
  ditherRect(ctx, sluiceX + 2, 66, 6, 4, PAL.waterMid, PAL.waterGlint, 0.35);

  // 4. Dense Swaying Pixel Rice Stalks (Tanaman Padi) with Drooping Golden Grain Panicles
  const drawRiceStalk = (
    sx: number,
    baseY: number,
    height: number,
    leanDir: number,
    wavePhase: number,
  ) => {
    const sway = reducedMotion ? 0 : Math.round(Math.sin(time * 2.1 + wavePhase) * 1.15);
    const tipX = sx + leanDir * 2 + sway;
    const tipY = baseY - height;

    // Curved emerald stem
    pixelLine(ctx, sx, baseY, tipX, tipY + 2, PAL.stalkMid);
    // Arching emerald leaf blades
    pixelLine(ctx, sx, baseY - 2, sx - leanDir * 3 + Math.round(sway * 0.5), baseY - Math.floor(height * 0.6), PAL.stalkDeep);
    pixelLine(ctx, sx, baseY - 3, sx + leanDir * 4 + sway, baseY - Math.floor(height * 0.55), PAL.stalkHi);

    // Heavy drooping golden-yellow rice grain panicle at stalk tip!
    const px0 = tipX;
    const py0 = tipY + 1;
    px(ctx, px0, py0, 2, 2, PAL.grainMid);
    px(ctx, px0 + leanDir, py0 - 1, 2, 2, PAL.grainHi);
    px(ctx, px0 + leanDir * 2, py0, 2, 2, PAL.grainMid);
    px(ctx, px0 + leanDir * 3, py0 + 2, 1, 2, PAL.grainDark); // Drooping heavy tip
    px(ctx, px0 + leanDir, py0 - 1, 1, 1, PAL.grainSpec); // Sunlit grain highlight
  };

  // Back row of rice stalks along terrace mid-line (denser on left & right wings framing the map)
  for (let x = 2; x < w - 2; x += 7) {
    const dx = Math.abs(x - cx);
    // Keep center band slightly shorter so the Indonesian map stays completely unobstructed
    const isWing = dx > 118;
    const baseY = isWing ? 73 + ((x * 3) % 4) : 77 + ((x * 5) % 3);
    const h = isWing ? 11 + ((x * 7) % 5) : 7 + ((x * 3) % 3);
    const dir = x < cx ? 1 : -1;
    drawRiceStalk(x, baseY, h, dir, x * 0.075);
  }

  // Lush foreground cluster of taller golden-heavy rice stalks across bottom edge (y = 81..86)
  for (let x = 0; x < w; x += 6) {
    const dx = Math.abs(x - cx);
    // Extra lush tall stalks framing far left & right corners + gentle foreground fringe in center
    const isEdgeFrame = dx > 132;
    const h = isEdgeFrame ? 14 + ((x * 11) % 6) : 9 + ((x * 7) % 4);
    const baseY = 85;
    const dir = (x % 12 === 0 ? 1 : -1) * (isEdgeFrame ? (x < cx ? 1 : -1) : 1);
    drawRiceStalk(x, baseY, h, dir, x * 0.09 + 1.1);
  }
}

// ---------------------------------------------------------------------------
// Main Exported Painter
// ---------------------------------------------------------------------------
export const paintRiceGuardScene: WorkScenePainter = ({
  ctx,
  w,
  h,
  cx,
  frame,
  time,
  reducedMotion,
}) => {
  // 1. Full-width Azure-to-ice-blue cartographic ocean backdrop, lat/lon grid & drifting clouds
  drawOceanBackdrop(ctx, w, cx, time, reducedMotion);

  // 2. Cartographic compass rose & compact food-security legend (upper-right cx + 148, y = 26)
  drawCompassRose(ctx, cx);

  // 3. Focal Indonesia Archipelago map with choropleth shading, pulsing hub beacons & curved allocation arcs
  drawIndonesiaMapAndNetwork(ctx, cx, frame, time, reducedMotion);

  // 4. Full-width terraced rice paddies (sawah), irrigation reflections, Lumbung Padi & swaying rice stalks
  drawRiceTerracesAndLumbung(ctx, w, cx, frame, time, reducedMotion);

  // 5. Crisp Bayer-dithered merge into pure white above project title
  drawBottomWhiteBlend(ctx, w, h);
};
