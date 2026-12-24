import {
  ditherBandY,
  ditherRect,
  drawBottomWhiteBlend,
  drawSprite,
  pixelLine,
  px,
  type WorkScenePainter,
} from './pixelSceneKit';

/**
 * Ngelaprak — Cozy late-night CS developer workstation & automated Code-to-DOCX/PDF
 * compiler pipeline rendered in pure crisp integer pixel art + ordered Bayer dithering.
 */

interface CodeToken {
  len: number;
  color: string;
}

interface CodeLine {
  indent: number;
  tokens: CodeToken[];
}

const CODE_LINES: readonly CodeLine[] = [
  { indent: 0, tokens: [{ len: 7, color: '#c084fc' }, { len: 10, color: '#38bdf8' }, { len: 6, color: '#e2e8f0' }] },
  { indent: 0, tokens: [{ len: 6, color: '#38bdf8' }, { len: 14, color: '#34d399' }, { len: 8, color: '#e2e8f0' }] },
  { indent: 4, tokens: [{ len: 8, color: '#e2e8f0' }, { len: 3, color: '#38bdf8' }, { len: 16, color: '#fbbf24' }] },
  { indent: 4, tokens: [{ len: 6, color: '#c084fc' }, { len: 10, color: '#e2e8f0' }, { len: 11, color: '#34d399' }] },
  { indent: 8, tokens: [{ len: 12, color: '#38bdf8' }, { len: 15, color: '#fbbf24' }] },
  { indent: 8, tokens: [{ len: 10, color: '#34d399' }, { len: 9, color: '#e2e8f0' }, { len: 8, color: '#fbbf24' }] },
  { indent: 4, tokens: [{ len: 18, color: '#475569' }] },
  { indent: 4, tokens: [{ len: 7, color: '#38bdf8' }, { len: 13, color: '#34d399' }, { len: 9, color: '#fbbf24' }] },
  { indent: 4, tokens: [{ len: 9, color: '#e2e8f0' }, { len: 11, color: '#38bdf8' }, { len: 7, color: '#34d399' }] },
  { indent: 8, tokens: [{ len: 6, color: '#c084fc' }, { len: 14, color: '#fbbf24' }, { len: 6, color: '#e2e8f0' }] },
  { indent: 4, tokens: [{ len: 8, color: '#34d399' }, { len: 16, color: '#e2e8f0' }] },
  { indent: 0, tokens: [{ len: 6, color: '#c084fc' }, { len: 9, color: '#38bdf8' }, { len: 12, color: '#34d399' }] },
];

const MOON_SPRITE = [
  '..YY...',
  '.YYY...',
  'YY.....',
  'YY.....',
  'YY.....',
  '.YYY...',
  '..YYY..',
];

const GEAR_FRAMES: readonly (readonly string[])[] = [
  // Frame 0 — cardinal teeth
  [
    '.....HHH.....',
    '.....MMM.....',
    '..HHMMMMMHH..',
    '..MMDDDDDMM..',
    '..MD.CCC.DM..',
    'HHMDCCGCCDMHH',
    'MMMDCGGGCDMMM',
    'HHMDCCGCCDMHH',
    '..MD.CCC.DM..',
    '..MMDDDDDMM..',
    '..DDMMMMMDD..',
    '.....DDD.....',
    '.....DDD.....',
  ],
  // Frame 1 — 22.5 deg step
  [
    '......HHH....',
    '...HHMMMM....',
    '..HHMMMMMMH..',
    '.MMMDDDDDMMM.',
    '..MD.CCC.DM..',
    '.HMDCCGCCDM..',
    'MMMDCGGGCDMMM',
    '..MDCCGCCDMH.',
    '..MD.CCC.DM..',
    '.DDDMMMMMDDD.',
    '..DMMMMMMMD..',
    '....MMMMDD...',
    '....DDD......',
  ],
  // Frame 2 — diagonal teeth
  [
    '..HH.....HH..',
    '.HMMH...HMMH.',
    '..MMMMMMMMM..',
    '..MMDDDDDMM..',
    '..MD.CCC.DM..',
    '..MDCCGCCDM..',
    '..MDCGGGCDM..',
    '..MDCCGCCDM..',
    '..MD.CCC.DM..',
    '..MMDDDDDMM..',
    '..MMMMMMMMM..',
    '.DMMD...DMMD.',
    '..DD.....DD..',
  ],
  // Frame 3 — 67.5 deg step
  [
    '....HHH......',
    '....MMMMHH...',
    '..HMMMMMMHH..',
    '.MMMDDDDDMMM.',
    '..MD.CCC.DM..',
    '..MDCCGCCDMH.',
    'MMMDCGGGCDMMM',
    '.HMDCCGCCDM..',
    '..MD.CCC.DM..',
    '.DDDMMMMMDDD.',
    '..DMMMMMMMD..',
    '...DDMMMM....',
    '......DDD....',
  ],
];

const MINI_GEAR_FRAMES: readonly (readonly string[])[] = [
  [
    '..HHH..',
    '.HMMMH.',
    'HMDDDMH',
    'HMDCDMH',
    'HMDDDMH',
    '.DMMMD.',
    '..DDD..',
  ],
  [
    'H.....H',
    '.HMMMH.',
    '.MDDDM.',
    '.MDCDM.',
    '.MDDDM.',
    '.DMMMD.',
    'D.....D',
  ],
];

const CHECK_OK_SPRITE = [
  '....W...WW..W..W',
  '...W...W..W.W.W.',
  'W.W....W..W.WW..',
  '.W.....W..W.W.W.',
  '........WW..W..W',
];

function drawDocSheet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: 'docx' | 'pdf',
  clipLeft?: number,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const w = 13;
  const h = 16;

  const drawClipped = (ox: number, oy: number, rw: number, rh: number, color: string) => {
    const startX = clipLeft !== undefined ? Math.max(rx + ox, clipLeft) : rx + ox;
    const endX = rx + ox + rw;
    if (endX <= startX) return;
    px(ctx, startX, ry + oy, endX - startX, rh, color);
  };

  // Crisp page drop shadow
  drawClipped(1, 1, w, h, '#0f172a');
  // Pure white paper body
  drawClipped(0, 0, w, h, '#ffffff');
  // Subtle right & bottom paper border
  drawClipped(w - 1, 0, 1, h, '#cbd5e1');
  drawClipped(0, h - 1, w, 1, '#cbd5e1');

  // Top header band (.DOCX blue / .PDF red)
  const headerMain = kind === 'docx' ? '#2563eb' : '#dc2626';
  const headerLight = kind === 'docx' ? '#60a5fa' : '#f87171';
  drawClipped(0, 0, w, 3, headerMain);
  drawClipped(1, 1, 4, 1, headerLight);
  // Tiny dog-ear corner pixel
  drawClipped(w - 2, 0, 2, 2, '#e2e8f0');

  // Formatted miniature lab report lines
  drawClipped(2, 5, 8, 1, '#334155');
  drawClipped(2, 7, 6, 1, '#94a3b8');

  // Miniature embedded IDE code capture box inside the report
  drawClipped(2, 9, 9, 4, '#0f172a');
  drawClipped(3, 10, 4, 1, '#38bdf8');
  drawClipped(8, 10, 2, 1, '#fbbf24');
  drawClipped(3, 12, 6, 1, '#34d399');

  // Footer text line
  drawClipped(2, 14, 5, 1, '#94a3b8');
}

function drawCodePacket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  clipRight: number,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const w = 13;
  const h = 9;

  const drawClipped = (ox: number, oy: number, rw: number, rh: number, color: string) => {
    const startX = rx + ox;
    const endX = Math.min(rx + ox + rw, clipRight);
    if (endX <= startX) return;
    px(ctx, startX, ry + oy, endX - startX, rh, color);
  };

  // Outer glow frame
  drawClipped(0, 0, w, h, '#38bdf8');
  drawClipped(1, 1, w - 2, h - 2, '#0b1120');

  // Crisp pixel `{ }` glyphs inside packet
  // Left brace `{`
  drawClipped(3, 2, 1, 1, '#fbbf24');
  drawClipped(2, 3, 1, 1, '#fbbf24');
  drawClipped(1, 4, 1, 1, '#fbbf24');
  drawClipped(2, 5, 1, 1, '#fbbf24');
  drawClipped(3, 6, 1, 1, '#fbbf24');

  // Syntax bars in center
  drawClipped(5, 3, 3, 1, '#34d399');
  drawClipped(5, 5, 3, 1, '#38bdf8');

  // Right brace `}`
  drawClipped(9, 2, 1, 1, '#fbbf24');
  drawClipped(10, 3, 1, 1, '#fbbf24');
  drawClipped(11, 4, 1, 1, '#fbbf24');
  drawClipped(10, 5, 1, 1, '#fbbf24');
  drawClipped(9, 6, 1, 1, '#fbbf24');
}

export const paintNgelaprakScene: WorkScenePainter = ({ ctx, w, h, cx, frame, reducedMotion }) => {
  const animFrame = reducedMotion ? 0 : frame;

  // ---------------------------------------------------------------------------
  // 1. STUDIO WALL & CEILING BACKDROP (0..w, y = 0..64)
  // ---------------------------------------------------------------------------
  px(ctx, 0, 0, w, 9, '#0f172a');
  ditherBandY(ctx, 0, 9, w, 9, '#0f172a', '#162033');
  px(ctx, 0, 18, w, 24, '#162033');
  ditherBandY(ctx, 0, 42, w, 12, '#162033', '#1e2b42');
  px(ctx, 0, 54, w, 11, '#1e2b42');

  // Subtle vertical architectural studio wall paneling across full width
  const panelOrigin = ((cx % 32) + 32) % 32;
  for (let gx = panelOrigin; gx < w; gx += 32) {
    px(ctx, gx, 12, 1, 46, '#121b2d');
    px(ctx, gx + 1, 12, 1, 46, '#22314c');
  }

  // Horizontal studio wall dado rail
  px(ctx, 0, 58, w, 1, '#2b3e5c');
  px(ctx, 0, 59, w, 2, '#1a263b');
  px(ctx, 0, 61, w, 1, '#101827');

  // Subtle far-edge wall posters on ultrawide screens
  if (w > 410) {
    // Far-left framed binary wave poster
    const pxLeft = cx - 226;
    px(ctx, pxLeft, 16, 26, 26, '#0b1220');
    px(ctx, pxLeft + 1, 17, 24, 24, '#1e293b');
    px(ctx, pxLeft + 3, 19, 20, 20, '#0f172a');
    px(ctx, pxLeft + 5, 22, 12, 2, '#38bdf8');
    px(ctx, pxLeft + 5, 26, 15, 1, '#34d399');
    px(ctx, pxLeft + 5, 29, 9, 1, '#fbbf24');
    px(ctx, pxLeft + 5, 32, 14, 1, '#64748b');
    px(ctx, pxLeft + 5, 35, 10, 1, '#38bdf8');

    // Far-right minimalist studio clock
    const clkX = cx + 224;
    px(ctx, clkX, 18, 16, 16, '#334155');
    px(ctx, clkX + 1, 19, 14, 14, '#0f172a');
    px(ctx, clkX + 7, 20, 2, 1, '#64748b');
    px(ctx, clkX + 7, 31, 2, 1, '#64748b');
    px(ctx, clkX + 2, 25, 1, 2, '#64748b');
    px(ctx, clkX + 13, 25, 1, 2, '#64748b');
    px(ctx, clkX + 7, 22, 1, 5, '#e2e8f0');
    px(ctx, clkX + 7, 26, 5, 1, '#38bdf8');
    px(ctx, clkX + 7, 26, 1, 1, '#fbbf24');
  }

  // ---------------------------------------------------------------------------
  // 2. TALL NIGHT WINDOW ON FAR LEFT (cx - 186 .. cx - 138, y = 8..56)
  // ---------------------------------------------------------------------------
  const winX = cx - 186;
  const winY = 8;
  const winW = 46;
  const winH = 47;

  // Outer shadow & slate frame
  px(ctx, winX - 2, winY - 2, winW + 4, winH + 4, '#0b1220');
  px(ctx, winX - 1, winY - 1, winW + 2, winH + 2, '#334155');

  // Azure-midnight sky inside window
  px(ctx, winX, winY, winW, 14, '#081122');
  ditherBandY(ctx, winX, winY + 14, winW, 12, '#081122', '#102447');
  px(ctx, winX, winY + 26, winW, 9, '#102447');
  ditherBandY(ctx, winX, winY + 35, winW, 9, '#102447', '#1d4375');
  px(ctx, winX, winY + 44, winW, 3, '#1d4375');

  // Soft moonlight halo & crescent pixel moon
  ditherRect(ctx, winX + 6, winY + 4, 13, 11, null, '#38bdf8', 0.14);
  drawSprite(ctx, winX + 9, winY + 6, MOON_SPRITE, { Y: '#fef3c7' });
  px(ctx, winX + 10, winY + 7, 1, 1, '#fde68a');

  // Twinkling pixel stars
  const stars: Array<[number, number, number]> = [
    [25, 5, 0],
    [35, 9, 3],
    [29, 17, 6],
    [16, 21, 9],
    [39, 19, 12],
    [6, 16, 15],
  ];
  for (const [sx, sy, phase] of stars) {
    const twinkle = !reducedMotion && ((animFrame + phase) % 18) < 3;
    px(ctx, winX + sx, winY + sy, 1, 1, twinkle ? '#ffffff' : '#bae6fd');
    if (twinkle) {
      px(ctx, winX + sx - 1, winY + sy, 1, 1, '#38bdf8');
      px(ctx, winX + sx + 1, winY + sy, 1, 1, '#38bdf8');
    }
  }

  // Distant midnight campus/city silhouette inside lower window
  px(ctx, winX, winY + 38, 10, 9, '#091326');
  px(ctx, winX + 10, winY + 34, 9, 13, '#0b162c');
  px(ctx, winX + 19, winY + 40, 11, 7, '#091326');
  px(ctx, winX + 30, winY + 36, 8, 11, '#0b162c');
  px(ctx, winX + 38, winY + 41, 8, 6, '#091326');
  // Tiny warm lit skyline windows
  px(ctx, winX + 12, winY + 37, 1, 1, '#fbbf24');
  px(ctx, winX + 15, winY + 39, 1, 1, '#fde68a');
  px(ctx, winX + 32, winY + 39, 1, 1, '#fbbf24');
  px(ctx, winX + 35, winY + 42, 1, 1, '#f59e0b');
  px(ctx, winX + 4, winY + 42, 1, 1, '#fde68a');

  // Window mullions & sill
  px(ctx, winX + 22, winY, 2, winH, '#334155');
  px(ctx, winX + 22, winY, 1, winH, '#475569');
  px(ctx, winX, winY + 24, winW, 2, '#334155');
  px(ctx, winX, winY + 24, winW, 1, '#475569');
  // Protruding window sill
  px(ctx, winX - 3, winY + winH, winW + 6, 2, '#64748b');
  px(ctx, winX - 3, winY + winH + 2, winW + 6, 1, '#334155');
  px(ctx, winX - 2, winY + winH + 3, winW + 4, 1, '#0f172a');

  // Cool moonlight slant dithered softly onto studio wall beside window
  ditherRect(ctx, winX + winW + 3, winY + 12, 12, 34, null, '#38bdf8', 0.08);

  // ---------------------------------------------------------------------------
  // 3. UPPER WALL PEGBOARD (above pipeline: cx + 10 .. cx + 124, y = 10..30)
  // ---------------------------------------------------------------------------
  const pegX = cx + 10;
  const pegY = 10;
  const pegW = 114;
  const pegH = 20;
  px(ctx, pegX, pegY, pegW, pegH, '#0f172a');
  px(ctx, pegX + 1, pegY + 1, pegW - 2, pegH - 2, '#1b283f');
  px(ctx, pegX + 1, pegY + 1, pegW - 2, 1, '#2a3d5c');

  // Crisp pegboard holes
  for (let py = pegY + 4; py < pegY + pegH - 2; py += 4) {
    for (let pxDot = pegX + 4; pxDot < pegX + pegW - 3; pxDot += 4) {
      px(ctx, pxDot, py, 1, 1, '#0d1524');
    }
  }

  // Sticky note 1 (amber)
  px(ctx, pegX + 8, pegY + 4, 10, 10, '#fde047');
  px(ctx, pegX + 8, pegY + 4, 10, 2, '#facc15');
  px(ctx, pegX + 10, pegY + 8, 6, 1, '#854d0e');
  px(ctx, pegX + 10, pegY + 10, 4, 1, '#a16207');

  // Mini architecture / AST diagram card
  px(ctx, pegX + 25, pegY + 3, 22, 13, '#0b1120');
  px(ctx, pegX + 26, pegY + 4, 20, 11, '#111c30');
  px(ctx, pegX + 28, pegY + 6, 5, 3, '#38bdf8');
  px(ctx, pegX + 33, pegY + 7, 3, 1, '#94a3b8');
  px(ctx, pegX + 36, pegY + 6, 5, 3, '#34d399');
  px(ctx, pegX + 28, pegY + 11, 15, 1, '#475569');
  px(ctx, pegX + 28, pegY + 13, 10, 1, '#64748b');

  // Sticky note 2 (coral pink)
  px(ctx, pegX + 54, pegY + 5, 9, 9, '#fda4af');
  px(ctx, pegX + 54, pegY + 5, 9, 2, '#f43f5e');
  px(ctx, pegX + 56, pegY + 9, 5, 1, '#881337');
  px(ctx, pegX + 56, pegY + 11, 4, 1, '#9f1239');

  // Hanging pixel studio headphones on peg hook
  px(ctx, pegX + 72, pegY + 4, 6, 1, '#94a3b8');
  px(ctx, pegX + 71, pegY + 5, 1, 5, '#64748b');
  px(ctx, pegX + 78, pegY + 5, 1, 5, '#64748b');
  px(ctx, pegX + 70, pegY + 9, 3, 5, '#334155');
  px(ctx, pegX + 77, pegY + 9, 3, 5, '#334155');
  px(ctx, pegX + 71, pegY + 10, 1, 3, '#38bdf8');
  px(ctx, pegX + 78, pegY + 10, 1, 3, '#38bdf8');

  // Mini pipeline checklist card
  px(ctx, pegX + 87, pegY + 3, 20, 13, '#0b1120');
  px(ctx, pegX + 88, pegY + 4, 18, 11, '#111c30');
  px(ctx, pegX + 90, pegY + 6, 2, 2, '#34d399');
  px(ctx, pegX + 94, pegY + 6, 10, 1, '#cbd5e1');
  px(ctx, pegX + 90, pegY + 9, 2, 2, '#34d399');
  px(ctx, pegX + 94, pegY + 9, 8, 1, '#94a3b8');
  px(ctx, pegX + 90, pegY + 12, 2, 2, '#38bdf8');
  px(ctx, pegX + 94, pegY + 12, 9, 1, '#94a3b8');

  // ---------------------------------------------------------------------------
  // 4. CS TEXTBOOK BOOKSHELF ON RIGHT (cx + 156 .. cx + 210, y = 11..54)
  // ---------------------------------------------------------------------------
  const bkX = cx + 156;
  const bkY = 11;
  const bkW = 54;
  const bkH = 43;

  // Walnut bookcase shell
  px(ctx, bkX, bkY, bkW, bkH, '#26150c');
  px(ctx, bkX + 1, bkY + 1, bkW - 2, bkH - 2, '#4a2c1a');
  px(ctx, bkX + 1, bkY + 1, bkW - 2, 1, '#694128');
  // Recessed shelf cavities
  px(ctx, bkX + 3, bkY + 3, bkW - 6, 17, '#1b110d');
  px(ctx, bkX + 3, bkY + 23, bkW - 6, 17, '#1b110d');
  // Middle wooden shelf plank
  px(ctx, bkX + 2, bkY + 20, bkW - 4, 3, '#5c3822');
  px(ctx, bkX + 2, bkY + 20, bkW - 4, 1, '#7a4d30');

  // Top shelf CS textbooks (varied heights & colors)
  const topBooks: Array<[number, number, number, string, string]> = [
    [4, 4, 14, '#ef4444', '#fca5a5'],   // Algorithms
    [9, 5, 15, '#38bdf8', '#bae6fd'],   // OS Concepts
    [15, 4, 13, '#10b981', '#a7f3d0'],  // Data Structures
    [20, 5, 15, '#f59e0b', '#fde68a'],  // Database Systems
    [26, 4, 12, '#8b5cf6', '#ddd6fe'],  // Compilers
    [31, 4, 14, '#e2e8f0', '#94a3b8'],  // Clean Code
    [36, 5, 13, '#06b6d4', '#a5f3fc'],  // Networking
    [42, 4, 11, '#f43f5e', '#fecdd3'],  // Discrete Math
  ];
  for (const [ox, bw, bh, body, band] of topBooks) {
    const by = bkY + 20 - bh;
    px(ctx, bkX + ox, by, bw, bh, body);
    px(ctx, bkX + ox, by, 1, bh, band); // subtle spine highlight
    px(ctx, bkX + ox + 1, by + 3, bw - 2, 1, band);
    px(ctx, bkX + ox + 1, by + bh - 4, bw - 2, 1, band);
  }

  // Bottom shelf CS textbooks + lying book stack
  const botBooks: Array<[number, number, number, string, string]> = [
    [4, 5, 15, '#2563eb', '#93c5fd'],
    [10, 4, 13, '#ea580c', '#fed7aa'],
    [15, 4, 14, '#059669', '#6ee7b7'],
    [20, 5, 12, '#7c3aed', '#c4b5fd'],
    [26, 4, 15, '#dc2626', '#fca5a5'],
  ];
  for (const [ox, bw, bh, body, band] of botBooks) {
    const by = bkY + 40 - bh;
    px(ctx, bkX + ox, by, bw, bh, body);
    px(ctx, bkX + ox, by, 1, bh, band);
    px(ctx, bkX + ox + 1, by + 3, bw - 2, 1, band);
  }
  // Horizontal stacked manuals on bottom-right shelf
  px(ctx, bkX + 33, bkY + 36, 15, 4, '#334155');
  px(ctx, bkX + 34, bkY + 37, 13, 2, '#e2e8f0');
  px(ctx, bkX + 34, bkY + 32, 13, 4, '#0ea5e9');
  px(ctx, bkX + 35, bkY + 33, 11, 2, '#f8fafc');

  // Potted pixel succulent perched on top of bookshelf
  px(ctx, bkX + 38, bkY - 4, 8, 4, '#c2410c');
  px(ctx, bkX + 37, bkY - 5, 10, 2, '#ea580c');
  px(ctx, bkX + 39, bkY - 8, 2, 3, '#16a34a');
  px(ctx, bkX + 41, bkY - 10, 2, 5, '#22c55e');
  px(ctx, bkX + 43, bkY - 8, 2, 3, '#15803d');
  px(ctx, bkX + 41, bkY - 10, 1, 2, '#86efac');

  // ---------------------------------------------------------------------------
  // 5. WARM ARCHITECT DESK LAMP — BAYER LIGHT CONE (cast over left workstation)
  // ---------------------------------------------------------------------------
  const lampPulse = reducedMotion ? 0 : Math.sin(animFrame * 0.25) * 0.035;
  const lampHeadX = cx - 76;
  const lampHeadY = 20;

  // Stepped Bayer-dithered trapezoidal cone of warm amber light
  const coneSlices: Array<[number, number, number, number]> = [
    [24, 6, -12, 24],
    [30, 8, -22, 46],
    [38, 10, -32, 68],
    [48, 10, -40, 86],
    [58, 7, -46, 98],
  ];
  for (const [sy, sh, ox, sw] of coneSlices) {
    ditherRect(ctx, lampHeadX + ox, sy, sw, sh, null, '#fbbf24', 0.11 + lampPulse);
    ditherRect(
      ctx,
      lampHeadX + Math.round(ox * 0.55),
      sy,
      Math.round(sw * 0.55),
      sh,
      null,
      '#fde68a',
      0.16 + lampPulse,
    );
  }

  // ---------------------------------------------------------------------------
  // 6. STUDIO DESK SURFACE (full width 0..w, y = 63..88)
  // ---------------------------------------------------------------------------
  px(ctx, 0, 63, w, 1, '#7c5338'); // Top specular edge
  px(ctx, 0, 64, w, 13, '#5a3723'); // Warm walnut surface
  // Crisp horizontal wood grain streaks
  for (let gx = ((cx % 44) + 44) % 44; gx < w; gx += 44) {
    px(ctx, gx, 67, 18, 1, '#4c2e1c');
    px(ctx, gx + 12, 71, 22, 1, '#68412a');
    px(ctx, gx + 4, 74, 15, 1, '#4a2c1a');
  }
  px(ctx, 0, 77, w, 3, '#3d2415'); // Front desk fascia
  px(ctx, 0, 80, w, 8, '#1b1412'); // Under-desk shadow (blends to white via drawBottomWhiteBlend)

  // Dark developer desk mat under IDE workstation
  const matX = cx - 114;
  const matY = 65;
  const matW = 118;
  const matH = 13;
  px(ctx, matX, matY, matW, matH, '#162032');
  px(ctx, matX, matY, matW, 1, '#283852');
  px(ctx, matX, matY + matH - 1, matW, 1, '#0e1522');
  px(ctx, matX, matY, 1, matH, '#283852');
  px(ctx, matX + matW - 1, matY, 1, matH, '#283852');

  // Warm lamp light pool + subtle monitor glow dithered onto desk mat
  ditherRect(ctx, cx - 110, 66, 62, 10, null, '#fbbf24', 0.1 + lampPulse);
  ditherRect(ctx, cx - 94, 65, 68, 5, null, '#38bdf8', 0.12);

  // ---------------------------------------------------------------------------
  // 7. ARTICULATED ARCHITECT DESK LAMP HARDWARE (behind left side of monitor)
  // ---------------------------------------------------------------------------
  const lampBaseX = cx - 122;
  // Base on desk
  px(ctx, lampBaseX - 5, 61, 11, 4, '#1e293b');
  px(ctx, lampBaseX - 4, 60, 9, 2, '#334155');
  px(ctx, lampBaseX - 2, 59, 5, 1, '#475569');
  // Lower articulated arm
  pixelLine(ctx, lampBaseX, 59, lampBaseX + 9, 36, '#475569');
  pixelLine(ctx, lampBaseX + 1, 59, lampBaseX + 10, 36, '#94a3b8');
  // Brass elbow joint
  px(ctx, lampBaseX + 8, 35, 3, 3, '#b45309');
  px(ctx, lampBaseX + 9, 36, 1, 1, '#fde047');
  // Upper articulated arm
  pixelLine(ctx, lampBaseX + 10, 35, lampHeadX - 2, lampHeadY - 2, '#64748b');
  pixelLine(ctx, lampBaseX + 10, 36, lampHeadX - 2, lampHeadY - 1, '#cbd5e1');
  // Conical matte lamp hood
  px(ctx, lampHeadX - 4, lampHeadY - 3, 7, 3, '#334155');
  px(ctx, lampHeadX - 6, lampHeadY, 12, 3, '#1e293b');
  px(ctx, lampHeadX - 7, lampHeadY + 2, 15, 2, '#334155');
  // Glowing warm bulb mouth
  px(ctx, lampHeadX - 5, lampHeadY + 4, 11, 1, '#fef08a');
  px(ctx, lampHeadX - 3, lampHeadY + 5, 7, 1, '#fef9c3');

  // ---------------------------------------------------------------------------
  // 8. PC TOWER (far left of desk, cx - 142 .. cx - 126, y = 43..65)
  // ---------------------------------------------------------------------------
  const pcX = cx - 142;
  const pcY = 43;
  px(ctx, pcX, pcY, 15, 22, '#0b1120');
  px(ctx, pcX + 1, pcY + 1, 13, 20, '#182234');
  px(ctx, pcX + 1, pcY + 1, 13, 1, '#2b3b56');
  // Front air intake vents
  for (let vy = pcY + 4; vy <= pcY + 14; vy += 2) {
    px(ctx, pcX + 3, vy, 8, 1, '#0d1422');
  }
  // Vertical cyan accent strip
  px(ctx, pcX + 12, pcY + 3, 1, 15, '#0ea5e9');
  // Power & blinking drive activity LED
  px(ctx, pcX + 3, pcY + 18, 2, 1, '#22c55e');
  const ledBlink = !reducedMotion && (animFrame % 7 === 0 || animFrame % 7 === 2);
  px(ctx, pcX + 7, pcY + 18, 2, 1, ledBlink ? '#fbbf24' : '#78350f');

  // ---------------------------------------------------------------------------
  // 9. LEFT-CENTER HERO: WIDE BEVELED IDE MONITOR (cx - 106 .. cx - 12, y = 26..63)
  // ---------------------------------------------------------------------------
  const monX = cx - 106;
  const monY = 26;
  const monW = 94;
  const monH = 36;

  // Ambient monitor glow behind bezel on studio wall
  ditherRect(ctx, monX - 4, monY - 3, monW + 8, monH + 5, null, '#38bdf8', 0.1);

  // Monitor stand neck & chamfered base
  px(ctx, monX + 42, monY + monH, 10, 6, '#1e293b');
  px(ctx, monX + 43, monY + monH, 3, 6, '#334155');
  px(ctx, monX + 31, monY + monH + 5, 32, 3, '#1e293b');
  px(ctx, monX + 32, monY + monH + 5, 30, 1, '#475569');
  px(ctx, monX + 31, monY + monH + 8, 32, 1, '#0b1120');

  // Monitor casing & bevel
  px(ctx, monX, monY, monW, monH, '#090e1a');
  px(ctx, monX + 1, monY + 1, monW - 2, monH - 2, '#1e293b');
  px(ctx, monX + 1, monY + 1, monW - 2, 1, '#334155');
  // Bottom chin & crisp green power LED
  px(ctx, monX + 2, monY + monH - 4, monW - 4, 3, '#1a2436');
  px(ctx, monX + monW - 8, monY + monH - 3, 2, 1, '#22c55e');

  // Screen interior (sx = monX + 3, sy = monY + 3, sw = 88, sh = 29)
  const sx = monX + 3;
  const sy = monY + 3;
  const sw = 88;
  const sh = 29;
  px(ctx, sx, sy, sw, sh, '#0b1120');

  // IDE Top Title / Tab Bar (y = sy .. sy + 2)
  px(ctx, sx, sy, sw, 3, '#1a2438');
  px(ctx, sx + 2, sy + 1, 1, 1, '#f87171');
  px(ctx, sx + 4, sy + 1, 1, 1, '#fbbf24');
  px(ctx, sx + 6, sy + 1, 1, 1, '#4ade80');
  // Active tab
  px(ctx, sx + 19, sy, 24, 3, '#0b1120');
  px(ctx, sx + 19, sy, 24, 1, '#38bdf8');
  px(ctx, sx + 22, sy + 1, 14, 1, '#e2e8f0');
  // Inactive tab
  px(ctx, sx + 44, sy, 20, 3, '#223047');
  px(ctx, sx + 47, sy + 1, 12, 1, '#64748b');

  // Left Sidebar File Tree: Modul/ Code/ Laprak/ (sx .. sx + 18)
  px(ctx, sx, sy + 3, 19, sh - 3, '#10192b');
  px(ctx, sx + 18, sy + 3, 1, sh - 3, '#22324c');

  // Modul/
  px(ctx, sx + 2, sy + 5, 3, 2, '#fbbf24');
  px(ctx, sx + 6, sy + 6, 9, 1, '#94a3b8');
  // Code/
  px(ctx, sx + 2, sy + 9, 3, 2, '#fbbf24');
  px(ctx, sx + 6, sy + 10, 8, 1, '#cbd5e1');
  // Active highlighted source file
  px(ctx, sx + 1, sy + 12, 17, 3, '#1c3557');
  px(ctx, sx + 4, sy + 13, 2, 1, '#38bdf8');
  px(ctx, sx + 7, sy + 13, 9, 1, '#f8fafc');
  // Secondary source file
  px(ctx, sx + 4, sy + 16, 2, 1, '#34d399');
  px(ctx, sx + 7, sy + 16, 8, 1, '#64748b');
  // Laprak/
  px(ctx, sx + 2, sy + 19, 3, 2, '#34d399');
  px(ctx, sx + 6, sy + 20, 10, 1, '#cbd5e1');
  // .docx & .pdf output items in sidebar
  px(ctx, sx + 4, sy + 23, 2, 1, '#3b82f6');
  px(ctx, sx + 7, sy + 23, 8, 1, '#94a3b8');
  px(ctx, sx + 4, sy + 26, 2, 1, '#ef4444');
  px(ctx, sx + 7, sy + 26, 7, 1, '#94a3b8');

  // Main Editor Pane (sx + 19 .. sx + 87, y = sy + 3 .. sy + 21)
  const edX = sx + 19;
  const edY = sy + 3;
  const edW = sw - 19;
  const scrollOffset = reducedMotion ? 0 : Math.floor(animFrame / 14) % CODE_LINES.length;
  const typingProgress = reducedMotion ? 1 : ((animFrame % 14) + 3) / 16;

  // Active line subtle highlight (row 5)
  px(ctx, edX, edY + 10, edW - 2, 2, '#132038');

  for (let row = 0; row < 9; row++) {
    const lineY = edY + 1 + row * 2;
    const codeLine = CODE_LINES[(row + scrollOffset) % CODE_LINES.length];

    // Line number tick in gutter
    px(ctx, edX + 1, lineY, 2, 1, row === 5 ? '#64748b' : '#2b3a54');

    let curX = edX + 5 + codeLine.indent;
    const maxRight = edX + edW - 5;

    for (let t = 0; t < codeLine.tokens.length; t++) {
      const tok = codeLine.tokens[t];
      const isActiveLast = row === 5 && t === codeLine.tokens.length - 1;
      const drawLen = isActiveLast
        ? Math.max(2, Math.round(tok.len * Math.min(1, typingProgress)))
        : tok.len;
      const clippedLen = Math.min(drawLen, maxRight - curX);
      if (clippedLen > 0) {
        px(ctx, curX, lineY, clippedLen, 1, tok.color);
      }
      curX += clippedLen + 2;
      if (curX >= maxRight) break;
    }

    // Blinking crisp IDE block cursor on active row
    if (row === 5) {
      const cursorOn = reducedMotion || (animFrame % 6) < 4;
      if (cursorOn) {
        px(ctx, Math.min(curX - 1, maxRight), lineY, 2, 2, '#38bdf8');
        px(ctx, Math.min(curX - 1, maxRight), lineY, 1, 1, '#f8fafc');
      }
    }
  }

  // Editor scrollbar
  px(ctx, edX + edW - 2, edY + 1, 1, 17, '#1a253a');
  const thumbY = edY + 1 + Math.round((scrollOffset / CODE_LINES.length) * 11);
  px(ctx, edX + edW - 2, thumbY, 1, 5, '#475569');

  // Bottom Glowing Green Terminal Strip (y = sy + 22 .. sy + 28)
  const termY = sy + 22;
  px(ctx, edX, termY, edW, 7, '#060c14');
  px(ctx, edX, termY, edW, 1, '#1e3a34');
  // Subtle green terminal glow
  ditherRect(ctx, edX + 1, termY + 1, edW - 2, 5, null, '#10b981', 0.12);
  // Prompt line 1
  px(ctx, edX + 2, termY + 2, 2, 1, '#34d399');
  px(ctx, edX + 5, termY + 2, 14, 1, '#a7f3d0');
  px(ctx, edX + 21, termY + 2, 10, 1, '#38bdf8');
  // Animated emerald build progress bar on line 2
  px(ctx, edX + 2, termY + 4, 2, 1, '#22c55e');
  px(ctx, edX + 5, termY + 4, 34, 1, '#112a22');
  const progFill = reducedMotion ? 26 : 6 + ((animFrame * 3) % 29);
  px(ctx, edX + 5, termY + 4, progFill, 1, '#34d399');
  px(ctx, edX + 41, termY + 4, 8, 1, '#4ade80');

  // ---------------------------------------------------------------------------
  // 10. DESK FOREGROUND PROPS (Folders, Mechanical Keyboard, Mouse, Coffee Mug)
  // ---------------------------------------------------------------------------
  // Stacked lab module folders (left of keyboard)
  const fldX = cx - 122;
  // Bottom navy binder
  px(ctx, fldX, 72, 19, 4, '#1e3a8a');
  px(ctx, fldX + 1, 73, 17, 2, '#e2e8f0');
  // Mid amber folder
  px(ctx, fldX + 1, 69, 18, 3, '#d97706');
  px(ctx, fldX + 2, 70, 16, 1, '#fef3c7');
  // Top crimson folder with white label
  px(ctx, fldX, 66, 17, 3, '#b91c1c');
  px(ctx, fldX + 1, 66, 15, 1, '#ef4444');
  px(ctx, fldX + 4, 67, 7, 1, '#ffffff');

  // Mechanical Keyboard on deskmat (cx - 96 .. cx - 34, y = 70..78)
  const kbX = cx - 96;
  const kbY = 70;
  px(ctx, kbX, kbY + 8, 62, 1, '#090d16'); // drop shadow
  px(ctx, kbX, kbY, 62, 8, '#0f172a');
  px(ctx, kbX + 1, kbY + 1, 60, 6, '#1e293b');
  // Keycaps row 1 (with sky-blue ESC)
  px(ctx, kbX + 2, kbY + 2, 3, 1, '#38bdf8');
  for (let kx = kbX + 6; kx <= kbX + 52; kx += 4) {
    px(ctx, kx, kbY + 2, 3, 1, '#64748b');
  }
  px(ctx, kbX + 56, kbY + 2, 3, 1, '#34d399');
  // Keycaps row 2 (with amber ENTER)
  for (let kx = kbX + 2; kx <= kbX + 50; kx += 4) {
    px(ctx, kx, kbY + 4, 3, 1, '#475569');
  }
  px(ctx, kbX + 54, kbY + 4, 5, 1, '#f59e0b');
  // Keycaps row 3 (with wide spacebar)
  px(ctx, kbX + 2, kbY + 6, 4, 1, '#475569');
  px(ctx, kbX + 8, kbY + 6, 4, 1, '#475569');
  px(ctx, kbX + 14, kbY + 6, 26, 1, '#64748b');
  px(ctx, kbX + 42, kbY + 6, 4, 1, '#475569');
  px(ctx, kbX + 48, kbY + 6, 4, 1, '#475569');
  px(ctx, kbX + 54, kbY + 6, 5, 1, '#475569');

  // Pixel Mouse (cx - 26 .. cx - 17, y = 71..77)
  const msX = cx - 26;
  const msY = 71;
  pixelLine(ctx, msX + 4, msY - 1, msX + 6, msY - 5, '#0f172a');
  px(ctx, msX + 1, msY + 6, 8, 1, '#090d16');
  px(ctx, msX + 1, msY, 8, 6, '#334155');
  px(ctx, msX, msY + 1, 10, 4, '#334155');
  px(ctx, msX + 2, msY + 1, 6, 2, '#475569');
  px(ctx, msX + 4, msY + 1, 2, 2, '#38bdf8'); // glowing scroll wheel

  // Steaming Pixel Coffee Mug (cx - 10 .. cx - 1, y = 63..72)
  const mugX = cx - 10;
  const mugY = 63;
  px(ctx, mugX + 1, mugY + 9, 8, 1, '#090d16'); // desk shadow
  px(ctx, mugX, mugY, 8, 9, '#f1f5f9');
  px(ctx, mugX + 6, mugY, 2, 9, '#cbd5e1'); // right ceramic shade
  px(ctx, mugX, mugY + 4, 8, 2, '#ea580c'); // terracotta band
  px(ctx, mugX + 6, mugY + 4, 2, 2, '#c2410c');
  px(ctx, mugX + 1, mugY + 1, 6, 1, '#451a03'); // coffee rim
  // C-shaped handle
  px(ctx, mugX + 8, mugY + 2, 2, 1, '#cbd5e1');
  px(ctx, mugX + 9, mugY + 3, 1, 3, '#cbd5e1');
  px(ctx, mugX + 8, mugY + 6, 2, 1, '#94a3b8');

  // Animated rising pixel steam wisps from coffee mug
  for (let s = 0; s < 3; s++) {
    const cycle = (animFrame + s * 4) % 12;
    const steamY = mugY - 2 - cycle;
    const sway = Math.round(Math.sin((animFrame * 0.4) + s * 2.1));
    const steamX = mugX + 2 + s * 2 + sway;
    if (steamY > 48 && steamY < mugY) {
      const col = cycle < 5 ? '#e2e8f0' : cycle < 9 ? '#94a3b8' : '#475569';
      px(ctx, steamX, steamY, 1, 2, col);
      if (cycle < 8) {
        px(ctx, steamX + (s % 2 === 0 ? 1 : -1), steamY - 1, 1, 1, '#64748b');
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 11. RIGHT-CENTER PIPELINE: AUTOMATED COMPILATION BRIDGE (cx + 8 .. cx + 150)
  // ---------------------------------------------------------------------------
  const trackY = 50;
  const hubCx = cx + 68;
  const hubCy = 50;
  const hubLeft = hubCx - 16;
  const hubRight = hubCx + 16;

  // Support struts planted onto the walnut desk
  const struts = [cx + 10, cx + 34, hubLeft + 4, hubRight - 5, cx + 104];
  for (const stX of struts) {
    px(ctx, stX, trackY + 4, 3, 14, '#1e293b');
    px(ctx, stX, trackY + 4, 1, 14, '#334155');
    px(ctx, stX - 1, 67, 5, 2, '#0f172a');
    px(ctx, stX - 1, 66, 5, 1, '#334155');
  }

  // Left Conveyor / Data Track: IDE Monitor (cx - 12) -> Compiler Forge Hub (hubLeft)
  const inStart = cx - 12;
  const inW = hubLeft - inStart;
  px(ctx, inStart, trackY - 4, inW, 9, '#0b1120');
  px(ctx, inStart, trackY - 4, inW, 1, '#334155');
  px(ctx, inStart, trackY + 4, inW, 1, '#334155');
  px(ctx, inStart, trackY + 5, inW, 1, '#0f172a');
  // Animated glowing cyan dashed data stream marching right
  pixelLine(ctx, inStart + 2, trackY, hubLeft - 1, trackY, '#0284c7', 4, -animFrame);
  pixelLine(ctx, inStart + 2, trackY - 1, hubLeft - 1, trackY - 1, '#38bdf8', 6, -animFrame);

  // Right Conveyor / Output Track: Compiler Forge Hub (hubRight) -> Finished Stack (cx + 122)
  const outEnd = cx + 122;
  const outW = outEnd - hubRight;
  px(ctx, hubRight, trackY - 4, outW, 9, '#0b1120');
  px(ctx, hubRight, trackY - 4, outW, 1, '#334155');
  px(ctx, hubRight, trackY + 4, outW, 1, '#334155');
  px(ctx, hubRight, trackY + 5, outW, 1, '#0f172a');
  // Animated glowing emerald output stream marching right
  pixelLine(ctx, hubRight + 1, trackY, outEnd - 1, trackY, '#059669', 4, -animFrame);
  pixelLine(ctx, hubRight + 1, trackY - 1, outEnd - 1, trackY - 1, '#34d399', 6, -animFrame);

  // Travelling Code-Block Packets `{ }` along intake track into Forge Hub
  const packetCount = 2;
  const packetSpan = hubLeft - (inStart + 4);
  let sparkActive = false;
  for (let i = 0; i < packetCount; i++) {
    const phase = reducedMotion
      ? (i === 0 ? 0.25 : 0.72)
      : ((animFrame * 0.032 + i * 0.5) % 1);
    const pktX = inStart + 4 + phase * packetSpan;
    if (phase > 0.84) sparkActive = true;
    drawCodePacket(ctx, pktX, trackY - 5, hubLeft);
  }

  // Emerging `.DOCX` & `.PDF` pages gliding from Forge Hub to Finished Stack
  const docSpan = outEnd - hubRight;
  for (let i = 0; i < 2; i++) {
    const phase = reducedMotion
      ? (i === 0 ? 0.22 : 0.68)
      : ((animFrame * 0.032 + i * 0.5 + 0.15) % 1);
    const docX = hubRight - 2 + phase * (docSpan - 8);
    const kind: 'docx' | 'pdf' = i % 2 === 0 ? 'docx' : 'pdf';
    drawDocSheet(ctx, docX, trackY - 9, kind, hubRight);
  }

  // ---------------------------------------------------------------------------
  // 12. ROTATING PIXEL COMPILER GEAR / FORGE HUB (centered at cx + 68, y = 50)
  // ---------------------------------------------------------------------------
  const hubTop = hubCy - 16;
  const hubH = 31;
  // Subtle cool forge halo
  ditherRect(ctx, hubLeft - 3, hubTop - 3, 38, hubH + 6, null, '#38bdf8', 0.1);

  // Metallic compiler chamber casing
  px(ctx, hubLeft, hubTop, 32, hubH, '#090e1a');
  px(ctx, hubLeft + 1, hubTop + 1, 30, hubH - 2, '#1e293b');
  px(ctx, hubLeft + 1, hubTop + 1, 30, 1, '#475569');
  // Recessed dark gear bay
  px(ctx, hubLeft + 3, hubTop + 6, 26, 22, '#070c16');
  px(ctx, hubLeft + 4, hubTop + 7, 24, 20, '#0b1220');

  // Top forge status bar & 3 cycling LEDs
  px(ctx, hubLeft + 4, hubTop + 3, 24, 2, '#0f172a');
  const ledPhase = reducedMotion ? 0 : Math.floor(animFrame / 3) % 3;
  px(ctx, hubLeft + 6, hubTop + 3, 2, 2, ledPhase === 0 ? '#38bdf8' : '#1e3a5f');
  px(ctx, hubLeft + 10, hubTop + 3, 2, 2, ledPhase === 1 ? '#fbbf24' : '#78350f');
  px(ctx, hubLeft + 14, hubTop + 3, 2, 2, ledPhase === 2 ? '#34d399' : '#064e3b');
  px(ctx, hubLeft + 19, hubTop + 3, 7, 1, '#475569');

  // Glowing intake (cyan) & output (emerald) slots
  px(ctx, hubLeft, trackY - 5, 2, 11, '#38bdf8');
  px(ctx, hubLeft + 1, trackY - 3, 2, 7, '#bae6fd');
  px(ctx, hubRight - 2, trackY - 5, 2, 11, '#34d399');
  px(ctx, hubRight - 3, trackY - 3, 2, 7, '#a7f3d0');

  // Secondary meshing mini gear (counter-rotating, upper-right of bay)
  const miniGearIdx = reducedMotion ? 0 : Math.floor(animFrame / 2) % MINI_GEAR_FRAMES.length;
  drawSprite(ctx, hubCx + 4, hubCy - 8, MINI_GEAR_FRAMES[miniGearIdx], {
    H: '#cbd5e1',
    M: '#64748b',
    D: '#334155',
    C: '#34d399',
  });

  // Primary rotating compiler gear (13x13 crisp sprite)
  const gearIdx = reducedMotion ? 0 : Math.floor(animFrame / 2) % GEAR_FRAMES.length;
  drawSprite(ctx, hubCx - 8, hubCy - 5, GEAR_FRAMES[gearIdx], {
    H: '#e2e8f0',
    M: '#94a3b8',
    D: '#475569',
    C: '#38bdf8',
    G: sparkActive ? '#fef08a' : '#34d399',
  });

  // Subtle compiler sparks popping when a code packet hits the forge
  if (sparkActive && !reducedMotion) {
    const spOff = animFrame % 3;
    px(ctx, hubLeft + 3 + spOff, hubCy - 7 - spOff, 1, 1, '#fef08a');
    px(ctx, hubLeft + 6, hubCy - 9 + spOff, 1, 1, '#38bdf8');
    px(ctx, hubRight - 5 - spOff, hubCy + 6, 1, 1, '#34d399');
  }

  // ---------------------------------------------------------------------------
  // 13. FINISHED LAB REPORT STACK (.DOCX + .PDF) & GLOWING EMERALD `OK` BADGE
  // ---------------------------------------------------------------------------
  const stkX = cx + 120;
  // Output tray on desk
  px(ctx, stkX - 2, 68, 34, 5, '#0f172a');
  px(ctx, stkX - 1, 67, 32, 5, '#1e293b');
  px(ctx, stkX - 1, 67, 32, 1, '#475569');

  // Base stack of crisp white finished pages
  for (let layer = 0; layer < 4; layer++) {
    const ly = 66 - layer * 2;
    px(ctx, stkX + 1, ly, 28, 2, layer % 2 === 0 ? '#ffffff' : '#e2e8f0');
    px(ctx, stkX + 1, ly + 1, 28, 1, '#cbd5e1');
  }

  // Featured upright fanned finished reports: .DOCX (blue) & .PDF (red)
  drawDocSheet(ctx, stkX + 2, 46, 'docx');
  drawDocSheet(ctx, stkX + 14, 48, 'pdf');

  // Glowing emerald Checkmark + `OK` status badge floating above stack
  const badgeX = stkX + 5;
  const badgeY = 33;
  const okPulse = reducedMotion ? 0.2 : 0.16 + Math.sin(animFrame * 0.35) * 0.08;
  ditherRect(ctx, badgeX - 2, badgeY - 2, 24, 13, null, '#34d399', okPulse);

  px(ctx, badgeX, badgeY, 20, 9, '#047857');
  px(ctx, badgeX + 1, badgeY + 1, 18, 7, '#10b981');
  px(ctx, badgeX + 1, badgeY + 1, 18, 1, '#34d399');

  // Crisp white pixel checkmark + OK glyph centered inside badge
  drawSprite(ctx, badgeX + 2, badgeY + 2, CHECK_OK_SPRITE, { W: '#ffffff' });

  // ---------------------------------------------------------------------------
  // 14. SEAMLESS BAYER DITHER BLEND INTO PURE WHITE PAGE BACKGROUND
  // ---------------------------------------------------------------------------
  drawBottomWhiteBlend(ctx, w, h);
};
