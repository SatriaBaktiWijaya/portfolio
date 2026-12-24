import {
  drawBottomWhiteBlend,
  drawSprite,
  ditherBandY,
  ditherRect,
  pixelEllipse,
  pixelLine,
  px,
  type WorkScenePainter,
} from './pixelSceneKit';

/**
 * EtalaseScene — Sunlit Banyumas Direct-Harvest Agri-Market (ETAPE Farm Stand)
 * supplying fresh produce directly to a modern HoReCa Kitchen Storefront beneath Mount Slamet.
 */

const CLOUD_TILE_W = 300;

interface CloudSpec {
  ox: number;
  y: number;
  rx: number;
  ry: number;
}

const MORNING_CLOUDS: readonly CloudSpec[] = [
  { ox: 28, y: 12, rx: 18, ry: 5 },
  { ox: 108, y: 18, rx: 14, ry: 4 },
  { ox: 186, y: 10, rx: 22, ry: 6 },
  { ox: 256, y: 21, rx: 15, ry: 4 },
];

// Friendly Young Farmer sprite (12w x 15h) with straw/green cap & fresh green apron
const FARMER_SPRITE_A: readonly string[] = [
  '...cccccc...',
  '..cCCCCCCc..',
  '.bbbbbbbbbb.',
  '...ssSSss...',
  '...sESSes...',
  '....sSSs....',
  '..wwGGGGww..',
  '.wWWgGGgWWw.',
  '.wWWGGGGWWw.',
  '..s.GGGG.s..',
  '....gGGg....',
  '....GGGG....',
  '....pppp....',
  '....p..p....',
  '...dd..dd...',
];

const FARMER_SPRITE_B: readonly string[] = [
  '...cccccc...',
  '..cCCCCCCc..',
  '.bbbbbbbbbb.',
  '...ssSSss...',
  '...sESSes...',
  '....sSSs....',
  '..wwGGGGww..',
  '.sWWgGGgWWw.',
  '..WWGGGGWWs.',
  '....GGGG....',
  '....gGGg....',
  '....GGGG....',
  '....pppp....',
  '....p..p....',
  '...dd..dd...',
];

const FARMER_PALETTE: Readonly<Record<string, string>> = {
  c: '#c99738',
  C: '#f5ce69',
  b: '#268f4d',
  s: '#d99b72',
  S: '#f2ba91',
  E: '#292220',
  e: '#292220',
  w: '#d9e3eb',
  W: '#ffffff',
  g: '#1d7a42',
  G: '#2eb863',
  p: '#3b526e',
  d: '#473022',
};

// Friendly HoReCa Chef / Buyer sprite (11w x 16h) with crisp white toque hat
const CHEF_SPRITE_IDLE: readonly string[] = [
  '..wwWWWww..',
  '.wWWWWWWWw.',
  '..wwwwwww..',
  '...ssSSs...',
  '...sESEs...',
  '....sSs....',
  '..rrWWWrr..',
  '.wWWwWWwWW.',
  '.wWWkWWwWW.',
  '..s.WWW.s..',
  '....wWW....',
  '....WWW....',
  '....ppp....',
  '....p.p....',
  '...dd.dd...',
];

const CHEF_SPRITE_WAVE: readonly string[] = [
  '..wwWWWww..',
  '.wWWWWWWWw.',
  '..wwwwwww..',
  '...ssSSs...',
  '...sESEs...',
  's...sSs....',
  '.wrrWWWrr..',
  '..WWwWWwWW.',
  '..WWkWWwWW.',
  '....WWW.s..',
  '....wWW....',
  '....WWW....',
  '....ppp....',
  '....p.p....',
  '...dd.dd...',
];

const CHEF_PALETTE: Readonly<Record<string, string>> = {
  w: '#d4dfe8',
  W: '#ffffff',
  s: '#dba27d',
  S: '#f5c29d',
  E: '#242020',
  r: '#d9573b',
  k: '#9fb4c7',
  p: '#2c3747',
  d: '#1d2430',
};

function drawMorningSkyAndClouds(
  ctx: CanvasRenderingContext2D,
  w: number,
  time: number,
  reducedMotion: boolean,
): void {
  // Crisp morning Azure -> pale-sky Bayer bands matching the portfolio sky world
  px(ctx, 0, 0, w, 7, '#0f9bff');
  ditherBandY(ctx, 0, 7, w, 10, '#0f9bff', '#57c1ff');
  ditherBandY(ctx, 0, 17, w, 12, '#57c1ff', '#92d8ff');
  ditherBandY(ctx, 0, 29, w, 11, '#92d8ff', '#bce6ff');
  ditherBandY(ctx, 0, 40, w, 9, '#bce6ff', '#e4f6ff');

  // Subtle morning sun glint near upper-right horizon sky
  const sunX = Math.max(40, Math.round(w * 0.78));
  ditherRect(ctx, sunX - 10, 4, 20, 9, null, '#fff8db', 0.2);

  // Drifting fluffy blocky pixel clouds tiled cleanly across 0..w
  const drift = reducedMotion ? 0 : Math.floor(time * 4.5);
  const startTile = Math.floor(-drift / CLOUD_TILE_W) - 1;
  const endTile = Math.ceil((w - drift) / CLOUD_TILE_W) + 1;

  for (let tile = startTile; tile <= endTile; tile++) {
    const baseOx = tile * CLOUD_TILE_W + drift;
    for (let i = 0; i < MORNING_CLOUDS.length; i++) {
      const c = MORNING_CLOUDS[i];
      const cxCloud = baseOx + c.ox;
      if (cxCloud + c.rx * 2 < -12 || cxCloud - c.rx * 2 > w + 12) continue;

      // Cool pale-sky cloud shadow base
      pixelEllipse(ctx, cxCloud, c.y + 2, c.rx, Math.max(2, c.ry - 1), '#bfe6ff');
      pixelEllipse(ctx, cxCloud - Math.round(c.rx * 0.52), c.y + 2, Math.round(c.rx * 0.6), Math.max(2, c.ry - 2), '#bfe6ff');
      pixelEllipse(ctx, cxCloud + Math.round(c.rx * 0.55), c.y + 2, Math.round(c.rx * 0.55), Math.max(2, c.ry - 2), '#bfe6ff');

      // Crisp bright white cloud puffs
      pixelEllipse(ctx, cxCloud, c.y, c.rx - 1, c.ry, '#ffffff');
      pixelEllipse(ctx, cxCloud - Math.round(c.rx * 0.52), c.y + 1, Math.round(c.rx * 0.55), Math.max(2, c.ry - 1), '#ffffff');
      pixelEllipse(ctx, cxCloud + Math.round(c.rx * 0.55), c.y + 1, Math.round(c.rx * 0.5), Math.max(2, c.ry - 1), '#ffffff');

      // Flat crisp pixel-art cloud bottom line
      const flatW = Math.round(c.rx * 1.9);
      px(ctx, cxCloud - Math.round(flatW * 0.5), c.y + c.ry - 1, flatW, 1, '#d6f0ff');
      px(ctx, cxCloud - Math.round(flatW * 0.44), c.y + c.ry - 2, Math.round(flatW * 0.88), 1, '#ffffff');
    }
  }
}

function drawGreenhouse(ctx: CanvasRenderingContext2D, x: number, y: number, gw: number, gh: number): void {
  // Arched white polyhouse silhouette nestled on terraced hills
  px(ctx, x + 1, y, gw - 2, 1, '#ffffff');
  px(ctx, x, y + 1, gw, gh - 1, '#ebf6ff');
  // Shaded right wall & bay ribs
  px(ctx, x + gw - 3, y + 1, 3, gh - 1, '#bdd9ed');
  for (let rx = x + 3; rx < x + gw - 2; rx += 3) {
    px(ctx, rx, y + 1, 1, gh - 1, '#cde3f5');
  }
  px(ctx, x, y + gh - 1, gw, 1, '#8fb8d6');
}

function drawMountSlametAndHills(ctx: CanvasRenderingContext2D, w: number, cx: number): void {
  // Subtle distant mountain ridges across 0..w for ultrawide depth
  const ridgeStep = 112;
  const startR = Math.floor((0 - cx) / ridgeStep) - 1;
  const endR = Math.ceil((w - cx) / ridgeStep) + 1;
  for (let r = startR; r <= endR; r++) {
    const pxPeak = cx + r * ridgeStep + 26;
    const hPeak = r % 2 === 0 ? 11 : 8;
    const baseY = 46;
    for (let dy = 0; dy <= hPeak; dy++) {
      const span = Math.round(3 + (dy / hPeak) * 44);
      const y = baseY - hPeak + dy;
      px(ctx, pxPeak - span, y, span, 1, '#79b3de');
      px(ctx, pxPeak, y, span, 1, '#98ccf0');
    }
  }

  // Iconic Mount Slamet centered cleanly at cx - 70
  const slametX = cx - 70;
  const baseY = 47;
  const peakY = 20;
  const mh = baseY - peakY;

  for (let dy = 0; dy <= mh; dy++) {
    const t = dy / mh;
    const leftSpan = Math.round(3 + Math.pow(t, 1.32) * 56);
    const rightSpan = Math.round(3 + Math.pow(t, 1.24) * 62);
    const y = peakY + dy;

    // Morning blue-haze shadow western slope
    px(ctx, slametX - leftSpan, y, leftSpan + 1, 1, dy < 7 ? '#5c96c7' : '#6ea8d6');
    // Sunlit eastern slope
    px(ctx, slametX + 1, y, rightSpan, 1, dy < 7 ? '#89c4eb' : '#96cef2');
    // Crisp morning sunlit ridge highlight
    const hiW = Math.max(1, Math.round(rightSpan * 0.3));
    px(ctx, slametX + rightSpan - hiW, y, hiW, 1, '#bfe6ff');

    // Subtle volcanic slope ridges
    if (dy > 6 && dy % 3 === 0) {
      px(ctx, slametX - Math.round(leftSpan * 0.42), y, 3, 1, '#5289b8');
      px(ctx, slametX + Math.round(rightSpan * 0.28), y, 3, 1, '#7ab4de');
    }
  }
  // Summit crater rim detail
  px(ctx, slametX - 2, peakY, 5, 1, '#89c4eb');
  px(ctx, slametX - 1, peakY - 1, 3, 1, '#bce4ff');

  // Wispy morning cloud collar drifting across Slamet's mid-slope
  ditherRect(ctx, slametX - 38, 34, 72, 2, null, '#e8f7ff', 0.5);
  px(ctx, slametX - 26, 33, 28, 1, '#ffffff');
  px(ctx, slametX + 10, 35, 22, 1, '#ffffff');

  // Rolling Emerald Terraced Hillside Farms extending full width 0..w
  for (let x = 0; x < w; x += 2) {
    const hillBack = Math.round(41 + Math.sin((x - cx) * 0.018 + 0.6) * 3.5);
    const hillFront = Math.round(45 + Math.sin((x - cx) * 0.026 - 1.1) * 2.5);

    // Distant lush hillside
    px(ctx, x, hillBack, 2, 54 - hillBack, '#4ca862');
    // Terraced paddy contour lines
    if ((hillBack + 2) < hillFront) {
      px(ctx, x, hillBack + 2, 2, 1, '#68c977');
    }
    if ((hillBack + 4) < hillFront) {
      px(ctx, x, hillBack + 4, 2, 1, '#398c4e');
    }

    // Closer brighter emerald hillside
    px(ctx, x, hillFront, 2, 54 - hillFront, '#3b9952');
    px(ctx, x, hillFront, 2, 1, '#75db7e');
    if (hillFront + 3 < 52) {
      px(ctx, x, hillFront + 3, 2, 1, '#2b7a40');
    }
  }

  // Small white agricultural greenhouses tucked on the rolling hillside
  const greenhouseOffsets = [10, 31, -172, -152, 180, 202, -252, 265];
  for (let i = 0; i < greenhouseOffsets.length; i++) {
    const gx = cx + greenhouseOffsets[i];
    if (gx < -20 || gx > w + 20) continue;
    const gy = i % 2 === 0 ? 41 : 43;
    drawGreenhouse(ctx, gx, gy, i % 2 === 0 ? 15 : 12, 5);
  }

  // Soft distant hillside trees dotting the ridge
  const treeStep = 28;
  const startT = Math.floor((0 - cx) / treeStep) - 1;
  const endT = Math.ceil((w - cx) / treeStep) + 1;
  for (let t = startT; t <= endT; t++) {
    const tx = cx + t * treeStep + (t % 2 === 0 ? 5 : -4);
    if (tx < -6 || tx > w + 6) continue;
    const ty = 45 + (Math.abs(t) % 3);
    pixelEllipse(ctx, tx, ty, 3, 2, '#226937');
    px(ctx, tx - 1, ty - 2, 2, 1, '#4dbd63');
  }
}

function drawMarketLaneAndFoliage(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number,
  frame: number,
  reducedMotion: boolean,
): void {
  const sway = reducedMotion ? 0 : (frame % 16 < 8 ? 0 : 1);

  // Rustic wooden pasture/market fence along y = 48..54 across 0..w
  px(ctx, 0, 50, w, 1, '#a67247');
  px(ctx, 0, 53, w, 1, '#8c5c36');
  const postStep = 14;
  const startPost = Math.floor((0 - cx) / postStep) - 1;
  const endPost = Math.ceil((w - cx) / postStep) + 1;
  for (let p = startPost; p <= endPost; p++) {
    const x = cx + p * postStep;
    if (x < -2 || x > w + 2) continue;
    px(ctx, x, 48, 2, 7, '#754928');
    px(ctx, x, 48, 1, 7, '#9e683e');
  }

  // Lush roadside chili & vegetable beds along y = 52..58 across 0..w
  px(ctx, 0, 55, w, 4, '#593b25'); // rich dark soil bed
  px(ctx, 0, 54, w, 2, '#256b38'); // shaded foliage base

  const bushStep = 9;
  const startBush = Math.floor((0 - cx) / bushStep) - 1;
  const endBush = Math.ceil((w - cx) / bushStep) + 1;
  for (let b = startBush; b <= endBush; b++) {
    const bx = cx + b * bushStep;
    if (bx < -8 || bx > w + 8) continue;
    const localSway = (b % 2 === 0 ? sway : 0);
    // Leafy vegetable & chili bushes
    pixelEllipse(ctx, bx + localSway, 53, 4, 2, '#2f9446');
    px(ctx, bx - 2 + localSway, 51, 4, 1, '#58c963');
    // Bright red Banyumas chili pepper dots & occasional golden flowers
    if (Math.abs(b) % 2 === 0) {
      px(ctx, bx - 1 + localSway, 53, 1, 2, '#f02929');
      px(ctx, bx + 2 + localSway, 52, 1, 2, '#ff594d');
    } else {
      px(ctx, bx + localSway, 53, 2, 1, '#ffd042');
    }
  }

  // Sunlit cobblestone/earth village market lane (y = 58..86, full width 0..w)
  px(ctx, 0, 58, w, 1, '#bfa17c'); // back curb shadow
  px(ctx, 0, 59, w, 2, '#f0e2c9'); // sunlit curbstone top
  px(ctx, 0, 61, w, 25, '#e2cca9'); // warm village lane base

  // Subtle warm earth/stone vertical variation via Bayer dither
  ditherRect(ctx, 0, 67, w, 9, '#e2cca9', '#d6bc96', 0.45); // central wheel-track lane
  ditherRect(ctx, 0, 76, w, 10, '#e2cca9', '#cfb38c', 0.65);

  // Deterministic cobblestone pixel masonry across 0..w
  const stoneW = 10;
  for (let row = 0; row < 6; row++) {
    const sy = 62 + row * 4;
    const rowShift = (row % 2) * 5;
    const startS = Math.floor((0 - cx - rowShift) / stoneW) - 1;
    const endS = Math.ceil((w - cx - rowShift) / stoneW) + 1;
    for (let s = startS; s <= endS; s++) {
      const sx = cx + s * stoneW + rowShift;
      if (sx + stoneW < 0 || sx > w) continue;
      // Subtle mortar line & sunlit stone top highlight
      px(ctx, sx, sy, 1, 3, '#c4a882');
      px(ctx, sx + 1, sy, stoneW - 2, 1, row < 3 ? '#f0e1c7' : '#e6d3b5');
      if ((s + row) % 3 === 0) {
        px(ctx, sx + 2, sy + 1, stoneW - 4, 1, '#d1b58e');
      }
    }
  }

  // Foreground roadside stone border & potted chili/herb accents on outer edges (visible on desktop/ultrawide)
  const planterOffsets = [-168, 168, -225, 225, -285, 285];
  for (let i = 0; i < planterOffsets.length; i++) {
    const pxPos = cx + planterOffsets[i];
    if (pxPos < -10 || pxPos > w + 10) continue;
    // Terracotta pot
    px(ctx, pxPos, 73, 7, 5, '#b85c39');
    px(ctx, pxPos - 1, 72, 9, 2, '#d4714a');
    px(ctx, pxPos + 5, 73, 2, 5, '#8a3e22');
    // Potted chili plant with swaying leaves
    pixelEllipse(ctx, pxPos + 3 + sway, 69, 4, 3, '#2e8f44');
    px(ctx, pxPos + 2 + sway, 67, 3, 1, '#62d16b');
    px(ctx, pxPos + 1 + sway, 70, 1, 2, '#f02929');
    px(ctx, pxPos + 5 + sway, 69, 1, 2, '#ff594d');
  }
}

function drawProduceCrate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cw: number,
  ch: number,
  produce: 'chili' | 'tomato' | 'greens' | 'carrot' | 'corn',
): void {
  // Subtle crate ground shadow
  px(ctx, x + 1, y + ch, cw, 1, '#b59974');

  // Overflowing produce mound peeking above crate rim
  if (produce === 'chili') {
    px(ctx, x + 1, y - 2, cw - 2, 4, '#c41818');
    for (let ix = x + 1; ix < x + cw - 1; ix += 2) {
      px(ctx, ix, y - 3 + ((ix - x) % 2), 2, 2, '#f02b2b');
      px(ctx, ix, y - 3 + ((ix - x) % 2), 1, 1, '#ff786b');
    }
    // Crisp green chili stems
    px(ctx, x + 3, y - 3, 1, 1, '#3bc452');
    px(ctx, x + cw - 4, y - 3, 1, 1, '#3bc452');
  } else if (produce === 'tomato') {
    px(ctx, x + 1, y - 2, cw - 2, 4, '#c7261c');
    for (let ix = x + 1; ix < x + cw - 2; ix += 3) {
      px(ctx, ix, y - 3, 3, 3, '#f23a29');
      px(ctx, ix, y - 3, 1, 1, '#ffb5ab'); // glossy tomato highlight
      px(ctx, ix + 1, y - 4, 1, 1, '#2b8a3b'); // stem calyx
    }
  } else if (produce === 'greens') {
    px(ctx, x + 1, y - 3, cw - 2, 5, '#25873a');
    for (let ix = x + 1; ix < x + cw - 1; ix += 2) {
      px(ctx, ix, y - 4 + ((ix - x) % 2), 2, 3, '#44c455');
      px(ctx, ix + 1, y - 2, 1, 2, '#dcf7bc'); // pale bok choy stems
    }
    px(ctx, x + 2, y - 4, cw - 5, 1, '#7be874');
  } else if (produce === 'carrot') {
    px(ctx, x + 1, y - 2, cw - 2, 4, '#d15a0a');
    for (let ix = x + 1; ix < x + cw - 2; ix += 3) {
      px(ctx, ix, y - 2, 3, 2, '#ff7d1a');
      px(ctx, ix, y - 2, 2, 1, '#ffad4d');
      px(ctx, ix + 2, y - 4, 2, 2, '#3eb54a'); // feathery green tops
    }
  } else {
    // Golden sweet corn
    px(ctx, x + 1, y - 2, cw - 2, 4, '#d99614');
    for (let ix = x + 1; ix < x + cw - 2; ix += 3) {
      px(ctx, ix, y - 3, 2, 3, '#ffd836');
      px(ctx, ix, y - 3, 1, 1, '#fff5a8');
      px(ctx, ix + 2, y - 2, 1, 2, '#69c452'); // corn husk
    }
  }

  // Wooden harvest crate box with slatted texture
  px(ctx, x, y, cw, ch, '#9c6434');
  px(ctx, x, y, cw, 1, '#cf945b'); // sunlit top lip
  px(ctx, x, y + ch - 1, cw, 1, '#663d1e'); // bottom trim
  px(ctx, x, y, 1, ch, '#784824'); // left post
  px(ctx, x + cw - 1, y, 1, ch, '#663d1e'); // right post
  // Horizontal crate slats
  for (let sy = y + 2; sy < y + ch - 1; sy += 2) {
    px(ctx, x + 1, sy, cw - 2, 1, '#b87b44');
    if (sy + 1 < y + ch - 1) {
      px(ctx, x + 1, sy + 1, cw - 2, 1, '#6e4321');
    }
  }
}

function drawFarmStand(
  ctx: CanvasRenderingContext2D,
  cx: number,
  frame: number,
  reducedMotion: boolean,
): void {
  const sx = cx - 134;
  const sw = 112; // spans cx - 134 .. cx - 22
  const roofTopY = 36;
  const awningBotY = 47;
  const groundY = 75;

  // Soft ground shadow under stand
  ditherRect(ctx, sx + 2, groundY, sw - 2, 3, null, '#a38762', 0.45);

  // Shady wooden interior back wall & shelving
  px(ctx, sx + 5, awningBotY + 1, sw - 10, groundY - awningBotY - 1, '#52321f');
  px(ctx, sx + 6, awningBotY + 1, sw - 12, 3, '#382013'); // deep awning interior shadow
  // Back wall wooden plank lines
  for (let py = awningBotY + 5; py < groundY - 8; py += 4) {
    px(ctx, sx + 6, py, sw - 12, 1, '#663f28');
  }
  // Hanging dried red chili & garlic ristras inside the stand
  for (let hx = sx + 24; hx <= sx + 48; hx += 12) {
    px(ctx, hx, awningBotY + 3, 1, 7, '#a88f68');
    px(ctx, hx - 1, awningBotY + 5, 3, 2, '#e62e2e');
    px(ctx, hx - 1, awningBotY + 8, 3, 2, '#f54c3d');
  }
  // Upper interior produce shelf with wicker baskets
  px(ctx, sx + 18, 57, 46, 2, '#9c6434');
  px(ctx, sx + 21, 54, 9, 3, '#c99353');
  px(ctx, sx + 22, 53, 7, 1, '#4dc457');
  px(ctx, sx + 34, 54, 9, 3, '#c99353');
  px(ctx, sx + 35, 53, 7, 1, '#ff8826');

  // Friendly Young Farmer standing inside/behind counter arranging produce
  const farmerX = cx - 56;
  const farmerY = 49 + (reducedMotion ? 0 : (frame % 14 < 7 ? 0 : 1));
  const farmerSprite = !reducedMotion && frame % 14 >= 7 ? FARMER_SPRITE_B : FARMER_SPRITE_A;
  drawSprite(ctx, farmerX, farmerY, farmerSprite, FARMER_PALETTE);

  // Sturdy timber corner & middle posts
  const posts = [sx + 3, sx + sw - 6];
  for (let i = 0; i < posts.length; i++) {
    px(ctx, posts[i], awningBotY, 3, groundY - awningBotY, '#754624');
    px(ctx, posts[i], awningBotY, 1, groundY - awningBotY, '#a66b3c');
  }

  // Slatted wooden counter front behind the foreground crates
  px(ctx, sx + 5, 63, sw - 10, 12, '#996032');
  px(ctx, sx + 4, 62, sw - 8, 2, '#cc9058'); // counter top ledge
  for (let cy = 65; cy < 75; cy += 3) {
    px(ctx, sx + 5, cy, sw - 10, 1, '#734420');
  }

  // Hanging Chalkboard Stock Sign on left pillar (cx - 131, y = 50..60)
  const signX = sx + 7;
  const signY = 50;
  px(ctx, signX, signY, 13, 10, '#85512b'); // wood frame
  px(ctx, signX + 1, signY + 1, 11, 8, '#1e2c38'); // slate chalkboard
  // Crisp chalk stock lines & green in-stock dot
  px(ctx, signX + 2, signY + 2, 6, 1, '#e8f2f7');
  px(ctx, signX + 2, signY + 4, 8, 1, '#a9c7d9');
  px(ctx, signX + 2, signY + 6, 5, 1, '#e8f2f7');
  px(ctx, signX + 9, signY + 6, 2, 2, '#34e07c'); // verified fresh stock dot

  // Overflowing Angled Wooden Harvest Crates (tiered rows packed with produce!)
  // Upper-counter crates
  drawProduceCrate(ctx, sx + 22, 60, 16, 7, 'tomato');
  drawProduceCrate(ctx, sx + 40, 60, 16, 7, 'greens');
  drawProduceCrate(ctx, sx + 58, 60, 16, 7, 'corn');

  // Foreground sidewalk crates (angled stepping down toward the market lane)
  drawProduceCrate(ctx, sx + 9, 68, 18, 8, 'chili');
  drawProduceCrate(ctx, sx + 29, 68, 18, 8, 'greens');
  drawProduceCrate(ctx, sx + 49, 68, 18, 8, 'carrot');
  drawProduceCrate(ctx, sx + 69, 68, 18, 8, 'tomato');
  drawProduceCrate(ctx, sx + 89, 67, 17, 9, 'corn');

  // Crisp Green-and-Cream Striped Canvas Awning (y = 38..47)
  const awningX = sx;
  const awningW = sw;
  const stripeW = 8;

  // Roof ridge header fascia with mini "ETAPE" timber sign
  px(ctx, awningX + 28, roofTopY - 2, 56, 6, '#6e4121');
  px(ctx, awningX + 29, roofTopY - 1, 54, 4, '#248f4e');
  // Leaf badge + crisp pixel-word rhythm ("ETAPE")
  px(ctx, awningX + 32, roofTopY, 3, 2, '#99f77e');
  px(ctx, awningX + 38, roofTopY, 3, 1, '#fff9e8');
  px(ctx, awningX + 38, roofTopY + 1, 2, 1, '#fff9e8');
  px(ctx, awningX + 43, roofTopY, 3, 2, '#fff9e8');
  px(ctx, awningX + 48, roofTopY, 3, 2, '#fff9e8');
  px(ctx, awningX + 53, roofTopY, 3, 2, '#fff9e8');
  px(ctx, awningX + 58, roofTopY, 3, 1, '#fff9e8');
  px(ctx, awningX + 58, roofTopY + 1, 2, 1, '#fff9e8');
  // Mini fresh price/direct-harvest underline accent
  px(ctx, awningX + 64, roofTopY + 1, 15, 1, '#ffe073');

  // Sloped striped canvas canopy
  for (let row = 0; row < 9; row++) {
    const y = roofTopY + 3 + row;
    const inset = Math.max(0, 3 - Math.floor(row / 3));
    const rx0 = awningX + inset;
    const rx1 = awningX + awningW - inset;
    for (let x = rx0; x < rx1; x += stripeW) {
      const segW = Math.min(stripeW, rx1 - x);
      const isGreen = Math.floor((x - awningX) / stripeW) % 2 === 0;
      let col: string;
      if (isGreen) {
        col = row < 2 ? '#3ac76d' : row < 7 ? '#259e53' : '#1b7a3f';
      } else {
        col = row < 2 ? '#ffffff' : row < 7 ? '#fff7e6' : '#e6d8be';
      }
      px(ctx, x, y, segW, 1, col);
    }
  }

  // Animated Scalloped Fringe along awning bottom (subtle breeze flutter!)
  const breezePhase = reducedMotion ? 0 : Math.floor(frame / 3);
  for (let x = awningX; x < awningX + awningW; x += stripeW) {
    const segW = Math.min(stripeW, awningX + awningW - x);
    const stripeIdx = Math.floor((x - awningX) / stripeW);
    const isGreen = stripeIdx % 2 === 0;
    const flutter = reducedMotion ? 0 : ((breezePhase + stripeIdx) % 4 === 0 ? 1 : 0);
    const colMain = isGreen ? '#1e8746' : '#ebe0c7';
    const colTip = isGreen ? '#156634' : '#d6c6a7';
    px(ctx, x, awningBotY + 1, segW, 1, colMain);
    if (segW >= 4) {
      px(ctx, x + 1, awningBotY + 2, segW - 2, 1 + flutter, colTip);
    }
  }

  // Tiny animated freshness sparkles popping gently above the produce crates
  const sparkles = [
    { x: sx + 17, y: 63, phase: 0 },
    { x: sx + 47, y: 55, phase: 5 },
    { x: sx + 76, y: 62, phase: 11 },
  ];
  for (let i = 0; i < sparkles.length; i++) {
    const sp = sparkles[i];
    const p = reducedMotion ? 1 : (frame + sp.phase) % 18;
    if (p < 4) {
      px(ctx, sp.x, sp.y, 1, 1, '#ffffff');
      if (p === 1 || p === 2) {
        px(ctx, sp.x - 1, sp.y, 1, 1, '#a8ffcf');
        px(ctx, sp.x + 1, sp.y, 1, 1, '#a8ffcf');
        px(ctx, sp.x, sp.y - 1, 1, 1, '#a8ffcf');
        px(ctx, sp.x, sp.y + 1, 1, 1, '#a8ffcf');
      }
    }
  }
}

function drawHorecaStorefront(
  ctx: CanvasRenderingContext2D,
  cx: number,
  frame: number,
  reducedMotion: boolean,
  deliveryArrived: boolean,
): void {
  const hx = cx + 56;
  const hw = 92; // spans cx + 56 .. cx + 148
  const topY = 35;
  const groundY = 75;

  // Soft ground shadow under storefront
  ditherRect(ctx, hx + 2, groundY, hw - 1, 3, null, '#a38762', 0.45);

  // Clean modern hospitality facade (warm cream stucco + charcoal architectural trim)
  px(ctx, hx, topY, hw, groundY - topY, '#f7f0e4');
  // Subtle left/right wall shading & architectural frame
  px(ctx, hx, topY, 2, groundY - topY, '#dfd5c3');
  px(ctx, hx + hw - 3, topY, 3, groundY - topY, '#d9cebb');

  // Modern slate-charcoal parapet roofline & fascia band
  px(ctx, hx - 1, topY - 1, hw + 2, 4, '#29384a');
  px(ctx, hx, topY - 1, hw, 1, '#475d78');
  px(ctx, hx, topY + 3, hw, 5, '#33465c');

  // Crisp storefront kitchen signboard ("KITCHEN" / cafe emblem)
  px(ctx, hx + 16, topY + 4, 42, 3, '#1d2938');
  // Warm amber coffee/chef emblem + crisp white pixel typography rhythm
  px(ctx, hx + 18, topY + 5, 2, 1, '#ffb84d');
  for (let lx = hx + 23; lx <= hx + 53; lx += 4) {
    px(ctx, lx, topY + 5, 2, 1, '#f5efe6');
  }

  // Tiny rooftop herb planter boxes on the modern parapet
  px(ctx, hx + 6, topY - 3, 10, 2, '#69442a');
  px(ctx, hx + 7, topY - 5, 8, 2, '#34a853');
  px(ctx, hx + 8, topY - 5, 3, 1, '#6de079');

  px(ctx, hx + hw - 18, topY - 3, 10, 2, '#69442a');
  px(ctx, hx + hw - 17, topY - 5, 8, 2, '#2d9448');

  // Stone/tile lower wainscot base along facade
  px(ctx, hx, 67, hw, 8, '#cfc5b4');
  px(ctx, hx, 66, hw, 1, '#b5a894');

  // Glowing Panoramic Cafe / HoReCa Kitchen Window (hx + 6 .. hx + 48, y = 51..66)
  const winX = hx + 6;
  const winY = 51;
  const winW = 42;
  const winH = 15;
  px(ctx, winX - 1, winY - 1, winW + 2, winH + 2, '#2c3d52'); // charcoal mullion frame
  // Warm glowing golden interior
  px(ctx, winX, winY, winW, winH, '#ffdf85');
  ditherBandY(ctx, winX, winY, winW, 6, '#ffb852', '#ffdf85');
  px(ctx, winX, winY + 10, winW, 5, '#d99a4e'); // warm kitchen counter inside

  // Silhouettes inside window: glowing pendant lamps & hanging copper pans
  for (let lx = winX + 8; lx <= winX + 34; lx += 13) {
    px(ctx, lx, winY, 1, 3, '#3b4a5e');
    px(ctx, lx - 1, winY + 3, 3, 2, '#fff9d6'); // warm lamp shade
    ditherRect(ctx, lx - 3, winY + 5, 7, 3, null, '#fff8cc', 0.35);
  }
  // Copper pan / espresso silhouette on counter
  px(ctx, winX + 4, winY + 7, 6, 4, '#594235');
  px(ctx, winX + 5, winY + 8, 2, 1, '#c9d6e3');
  px(ctx, winX + 26, winY + 8, 4, 3, '#b85b35'); // copper pot
  px(ctx, winX + 32, winY + 8, 3, 3, '#389952'); // fresh herb jar on counter

  // Crisp glass mullion & diagonal window sheen
  px(ctx, winX + 21, winY, 1, winH, '#2c3d52');
  pixelLine(ctx, winX + 4, winY + 12, winX + 14, winY + 2, '#ffffff');
  pixelLine(ctx, winX + 25, winY + 11, winX + 34, winY + 2, '#ffffff');
  // Window sill ledge
  px(ctx, winX - 2, winY + winH + 1, winW + 4, 2, '#475c75');

  // Open Hospitality Service Doorway (hx + 54 .. hx + 76, y = 51..75)
  const doorX = hx + 54;
  const doorY = 51;
  const doorW = 22;
  const doorH = 24;
  px(ctx, doorX - 1, doorY - 1, doorW + 2, doorH + 1, '#2b3b4f');
  px(ctx, doorX, doorY, doorW, doorH, '#362721'); // cozy warm interior depth
  ditherRect(ctx, doorX + 2, doorY + 2, doorW - 4, 12, '#362721', '#754e32', 0.5);
  px(ctx, doorX, doorY + doorH - 2, doorW, 2, '#8c7e6c'); // stone doorstep

  // Chef / HoReCa Buyer standing at doorway welcoming fresh delivery!
  const chefSprite = deliveryArrived || (!reducedMotion && frame % 24 < 6)
    ? CHEF_SPRITE_WAVE
    : CHEF_SPRITE_IDLE;
  drawSprite(ctx, doorX + 5, doorY + 8, chefSprite, CHEF_PALETTE);

  // Warm Terracotta & Cream Striped Awning over Window & Doorway (y = 43..50)
  const awX = hx + 2;
  const awW = 78;
  const stripeW = 6;
  const breezePhase = reducedMotion ? 0 : Math.floor((frame + 2) / 3);

  for (let row = 0; row < 7; row++) {
    const y = 43 + row;
    const inset = Math.max(0, 2 - Math.floor(row / 3));
    const rx0 = awX + inset;
    const rx1 = awX + awW - inset;
    for (let x = rx0; x < rx1; x += stripeW) {
      const segW = Math.min(stripeW, rx1 - x);
      const isTerra = Math.floor((x - awX) / stripeW) % 2 === 0;
      const col = isTerra
        ? row < 2 ? '#eb6e49' : row < 5 ? '#d4522f' : '#a83c20'
        : row < 2 ? '#ffffff' : row < 5 ? '#fff5e4' : '#e3d5bd';
      px(ctx, x, y, segW, 1, col);
    }
  }
  // Scalloped fringe on HoReCa awning
  for (let x = awX; x < awX + awW; x += stripeW) {
    const segW = Math.min(stripeW, awX + awW - x);
    const idx = Math.floor((x - awX) / stripeW);
    const flutter = reducedMotion ? 0 : ((breezePhase + idx) % 4 === 0 ? 1 : 0);
    px(ctx, x + 1, 50, Math.max(1, segW - 2), 1 + flutter, idx % 2 === 0 ? '#96331a' : '#d4c3a7');
  }

  // Pulsing Green `READY` / Stock-Matched Indicator Lamp (hx + 82, y = 44..54)
  const lampX = hx + 82;
  const lampY = 44;
  px(ctx, lampX, lampY, 8, 10, '#1e293b'); // sleek dark status display bezel
  px(ctx, lampX + 1, lampY + 1, 6, 8, '#0f172a');
  const pulseHigh = deliveryArrived || reducedMotion || (frame % 10 < 6);
  // Glowing green status lamp core + tiny pixel bars
  px(ctx, lampX + 2, lampY + 2, 4, 3, pulseHigh ? '#22e577' : '#157a44');
  if (pulseHigh) {
    px(ctx, lampX + 3, lampY + 2, 2, 1, '#b8ffd6');
    // Soft Bayer-dithered green READY glow halo
    ditherRect(ctx, lampX - 1, lampY - 1, 10, 9, null, '#2cf282', deliveryArrived ? 0.35 : 0.2);
  }
  // Tiny READY signal dots below LED
  px(ctx, lampX + 2, lampY + 6, 4, 1, pulseHigh ? '#80ffba' : '#3a6650');
  px(ctx, lampX + 2, lampY + 8, 3, 1, '#4b6178');

  // Neat potted ficus plant & stacked return crate beside right doorway corner
  px(ctx, hx + 80, 68, 7, 7, '#a86939');
  px(ctx, hx + 80, 68, 7, 1, '#cf945b');
  px(ctx, hx + 81, 70, 5, 1, '#754622');
  px(ctx, hx + 81, 72, 5, 1, '#754622');
}

function drawDeliveryPickup(
  ctx: CanvasRenderingContext2D,
  truckX: number,
  truckY: number,
  facingRight: boolean,
  loaded: boolean,
  moving: boolean,
  frame: number,
  reducedMotion: boolean,
): void {
  const tx = Math.round(truckX);
  // Subtle 1px engine suspension bounce while rolling
  const bounce = moving && !reducedMotion && frame % 4 < 2 ? -1 : 0;
  const ty = Math.round(truckY) + bounce;
  const tw = 34;

  // Ground shadow directly beneath pickup (does not bounce)
  ditherRect(ctx, tx + 1, Math.round(truckY) + 15, tw - 2, 3, null, '#8f7553', 0.5);

  // Helper to mirror horizontal coordinates cleanly when pickup reverses direction
  const fx = (localX: number, wRect: number) =>
    facingRight ? tx + localX : tx + tw - localX - wRect;

  // 1. Exhaust puffs trailing behind tailpipe while rolling
  if (moving && !reducedMotion) {
    const pipeX = fx(-3, 2);
    const pipeY = ty + 12;
    const p1 = frame % 8;
    const dir = facingRight ? -1 : 1;
    px(ctx, pipeX + dir * (1 + Math.floor(p1 / 2)), pipeY - Math.floor(p1 / 3), 2, 2, '#f2f7fa');
    const p2 = (frame + 4) % 8;
    ditherRect(
      ctx,
      pipeX + dir * (4 + Math.floor(p2 / 2)),
      pipeY - 2 - Math.floor(p2 / 3),
      3,
      2,
      null,
      '#ffffff',
      0.55,
    );
  }

  // 2. Cargo bed contents (stacked produce crates when outbound, empty wooden crates on return)
  if (loaded) {
    // Pile of vibrant Banyumas harvest crates!
    // Bottom-left crate: Red Chilies
    px(ctx, fx(2, 8), ty + 3, 8, 5, '#b57842');
    px(ctx, fx(3, 6), ty + 1, 6, 3, '#eb2626');
    px(ctx, fx(4, 2), ty + 1, 2, 1, '#ff786b');
    px(ctx, fx(7, 1), ty + 1, 1, 1, '#3bc452');
    // Bottom-right crate: Leafy Greens
    px(ctx, fx(11, 8), ty + 3, 8, 5, '#a66c38');
    px(ctx, fx(12, 6), ty + 1, 6, 3, '#36bd50');
    px(ctx, fx(13, 3), ty, 3, 2, '#78eb71');
    // Top center crate: Golden Corn & Orange Carrots
    px(ctx, fx(6, 8), ty - 1, 8, 4, '#c78a4e');
    px(ctx, fx(7, 3), ty - 3, 3, 2, '#ff841f');
    px(ctx, fx(10, 3), ty - 3, 3, 2, '#ffd838');
  } else {
    // Neatly stacked empty wooden return crates
    px(ctx, fx(3, 8), ty + 4, 8, 4, '#a66c38');
    px(ctx, fx(4, 6), ty + 5, 6, 1, '#6e421e');
    px(ctx, fx(11, 7), ty + 5, 7, 3, '#b57842');
  }

  // 3. Open Pickup Cargo Bed (local x = 1..20)
  px(ctx, fx(1, 19), ty + 7, 19, 6, '#239e74'); // fresh ETAPE emerald-teal side panel
  px(ctx, fx(1, 19), ty + 7, 19, 1, '#52d6a4'); // top bed rail highlight
  px(ctx, fx(2, 17), ty + 9, 17, 1, '#167554'); // ribbed bed panel detail
  px(ctx, fx(0, 2), ty + 10, 2, 2, '#f03e3e'); // red taillight

  // 4. Pickup Cab (local x = 20..33)
  px(ctx, fx(20, 11), ty + 2, 11, 11, '#1ea87a');
  px(ctx, fx(21, 9), ty + 1, 9, 2, '#fff9ed'); // crisp cream cab roof
  px(ctx, fx(30, 3), ty + 6, 3, 7, '#1ea87a'); // short mini-truck nose
  px(ctx, fx(20, 13), ty + 11, 13, 2, '#147555'); // lower body trim
  // Fresh white livery stripe along cab door
  px(ctx, fx(21, 11), ty + 9, 11, 1, '#fff9ed');

  // Windshield & side window with driver silhouette
  px(ctx, fx(22, 7), ty + 3, 7, 5, '#8ad9ff');
  px(ctx, fx(26, 3), ty + 3, 3, 5, '#b8ebff'); // front windshield highlight
  px(ctx, fx(23, 2), ty + 4, 2, 3, '#304359'); // driver silhouette
  px(ctx, fx(27, 1), ty + 4, 1, 2, '#ffffff'); // glass glint

  // Warm headlight & front bumper
  px(ctx, fx(32, 2), ty + 8, 2, 2, '#fff08a');
  px(ctx, fx(31, 3), ty + 12, 3, 2, '#3d4c5e'); // front bumper
  px(ctx, fx(0, 3), ty + 12, 3, 2, '#3d4c5e'); // rear bumper

  // Chassis undercarriage & wheel wells
  px(ctx, fx(3, 27), ty + 12, 27, 2, '#242e3b');

  // 5. Spinning Pixel Wheels (rear local x = 5, front local x = 24)
  const wheelAngle = reducedMotion || !moving ? 0 : (frame % 4);
  const wheelPositions = [fx(5, 5), fx(24, 5)];
  for (let i = 0; i < wheelPositions.length; i++) {
    const wx = wheelPositions[i];
    const wy = Math.round(truckY) + 11; // wheels hug road steadily even during 1px chassis bounce
    // Round 5x5 dark rubber tire
    px(ctx, wx + 1, wy, 3, 5, '#1d2430');
    px(ctx, wx, wy + 1, 5, 3, '#1d2430');
    // Steel hubcap
    px(ctx, wx + 1, wy + 1, 3, 3, '#8fa1b5');
    // Rotating spoke highlight pixel
    const spokeDx = wheelAngle === 0 ? 1 : wheelAngle === 1 ? 2 : wheelAngle === 2 ? 2 : 1;
    const spokeDy = wheelAngle === 0 ? 1 : wheelAngle === 1 ? 1 : wheelAngle === 2 ? 2 : 2;
    px(ctx, wx + spokeDx, wy + spokeDy, 1, 1, '#ffffff');
    px(ctx, wx + 2, wy + 2, 1, 1, '#3b4a5e');
  }
}

export const paintEtalaseScene: WorkScenePainter = ({
  ctx,
  w,
  h,
  cx,
  frame,
  time,
  reducedMotion,
}) => {
  // 1. Sunlit morning Azure-to-pale-sky Bayer gradient & drifting blocky clouds
  drawMorningSkyAndClouds(ctx, w, time, reducedMotion);

  // 2. Majestic Mount Slamet (cx - 70), terraced emerald hillsides & white greenhouses
  drawMountSlametAndHills(ctx, w, cx);

  // 3. Wooden fence, swaying roadside chili beds & warm cobblestone village market lane
  drawMarketLaneAndFoliage(ctx, w, cx, frame, reducedMotion);

  // 4. Compute delivery pickup cycle (Farm Stand -> HoReCa Storefront -> Return)
  const startX = cx - 22;
  const endX = cx + 38;
  let truckX = cx + 3;
  let facingRight = true;
  let loaded = true;
  let moving = false;
  let deliveryArrived = false;

  if (!reducedMotion) {
    const cycleSec = 11.0;
    const phase = (time % cycleSec) / cycleSec;
    if (phase < 0.42) {
      // Outbound delivery: loaded with fresh harvest crates
      const u = phase / 0.42;
      const eased = u * u * (3 - 2 * u); // smooth ease-in-out
      truckX = startX + (endX - startX) * eased;
      facingRight = true;
      loaded = true;
      moving = true;
    } else if (phase < 0.56) {
      // Arrived at HoReCa doorway — unloading & READY indicator pulses bright!
      truckX = endX;
      facingRight = true;
      loaded = true;
      moving = false;
      deliveryArrived = true;
    } else if (phase < 0.9) {
      // Return trip to Farm Stand with neat empty return crates
      const u = (phase - 0.56) / 0.34;
      const eased = u * u * (3 - 2 * u);
      truckX = endX - (endX - startX) * eased;
      facingRight = false;
      loaded = false;
      moving = true;
    } else {
      // Loading fresh harvest at ETAPE Farm Stand
      truckX = startX;
      facingRight = true;
      loaded = true;
      moving = false;
    }
  }

  // 5. Left-Center Focal Subject: Charming Wooden ETAPE Direct-Harvest Farm Stand
  drawFarmStand(ctx, cx, frame, reducedMotion);

  // 6. Right Focal Subject: Modern HoReCa Cafe / Kitchen Storefront & READY Indicator
  drawHorecaStorefront(ctx, cx, frame, reducedMotion, deliveryArrived);

  // 7. Center Animated Action: Harvest Delivery Pickup rolling along the lane
  drawDeliveryPickup(ctx, truckX, 62, facingRight, loaded, moving, frame, reducedMotion);

  // 8. Seamless bottom white Bayer blend into #ffffff above the project title
  drawBottomWhiteBlend(ctx, w, h);
};
