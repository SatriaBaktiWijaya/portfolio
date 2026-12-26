import {
  drawBottomWhiteBlend,
  drawSprite,
  ditherBandY,
  ditherRect,
  pixelEllipse,
  pixelLine,
  px,
  type SceneDrawContext,
  type WorkScenePainter,
} from './pixelSceneKit';

/**
 * SpeakMate — Real-time Voice & Grammar AI Mentor Diorama.
 * Rendered strictly through pixelSceneKit (quantized to the 4-color homepage Azure Bayer system):
 * - Acoustic studio wall with subtle vertical sound-diffuser slats & soft top spotlight cone
 * - Central glowing Voice AI Orb (swirling layered rings + 6 orbiting mentor persona nodes)
 * - Left: Studio condenser microphone emitting expanding sound rings + animated live waveform bars
 * - Right: Floating live speech bubble -> verified grammar correction card with animated ✓ tick
 */

const MIC_SPRITE = [
  '....WWWW....',
  '...WMMMMW...',
  '..WMDDDDMW..',
  '..WMMMMMMW..',
  '..WMDDDDMW..',
  '..WMMMMMMW..',
  '..WMDDDDMW..',
  '...WMMMMW...',
  '....WWWW....',
  '.D........D.',
  '.D........D.',
  '..D......D..',
  '...DDDDDD...',
  '.....DD.....',
  '.....DD.....',
  '....DDDD....',
  '..DDDDDDDD..',
] as const;

const MIC_PALETTE: Record<string, string> = {
  W: '#ffffff',
  M: '#57c1ff',
  D: '#0099ff',
};

const CHECK_BADGE_SPRITE = [
  '.DDDDDD.',
  'DWWWWWW D'.replace(' ', ''),
  'DWDDDDWD',
  'DWDDDWDW',
  'DWDDWDWW',
  'DWDWDWWW',
  'DWWWWWW D'.replace(' ', ''),
  '.DDDDDD.',
] as const;

const CHECK_PALETTE: Record<string, string> = {
  W: '#ffffff',
  D: '#0099ff',
};

const ORB_SWIRL_OFFSETS = [
  { r: 12, speed: 0.7, phase: 0.0, size: 2 },
  { r: 10, speed: -0.95, phase: 1.4, size: 2 },
  { r: 7, speed: 1.25, phase: 2.9, size: 1 },
  { r: 14, speed: 0.52, phase: 4.1, size: 1 },
] as const;

export const paintSpeakMateScene: WorkScenePainter = ({
  ctx,
  w,
  h,
  cx,
  frame,
  time,
  reducedMotion,
}: SceneDrawContext) => {
  const t = reducedMotion ? 0 : time;
  const f = reducedMotion ? 0 : frame;

  // 1. Acoustic studio backdrop (deep Azure ceiling softening into mid/pale Bayer studio atmosphere)
  ditherBandY(ctx, 0, 0, w, 24, '#0099ff', '#57c1ff');
  px(ctx, 0, 24, w, 40, '#57c1ff');
  ditherBandY(ctx, 0, 64, w, 18, '#57c1ff', '#bce6ff');
  px(ctx, 0, 82, w, h - 82, '#bce6ff');

  // Repeating subtle acoustic slat panels spanning full width 0..w (ultrawide-safe)
  const slatStep = 14;
  const firstSlat = ((cx % slatStep) + slatStep) % slatStep;
  for (let sx = firstSlat; sx < w; sx += slatStep) {
    // Skip central spotlight zone so the Voice Orb breathes cleanly
    if (Math.abs(sx - cx) < 42) continue;
    ditherRect(ctx, sx, 0, 4, 70, '#57c1ff', '#bce6ff', 0.25);
    px(ctx, sx + 4, 0, 1, 70, '#0099ff');
  }

  // Subtle horizontal studio console ledge spanning full width
  px(ctx, 0, 72, w, 2, '#0099ff');
  ditherRect(ctx, 0, 74, w, 6, '#57c1ff', '#bce6ff', 0.5);

  // 2. Soft top-down Bayer spotlight cone illuminating the central Voice AI Orb
  for (let row = 0; row < 58; row += 2) {
    const spread = 16 + Math.floor(row * 0.72);
    const ratio = row < 20 ? 0.25 : row < 44 ? 0.5 : 0.25;
    ditherRect(ctx, cx - spread, 10 + row, spread * 2, 2, null, '#bce6ff', ratio);
  }

  // 3. Central Hero — Glowing Voice AI Orb (inspired by SpeakMate WebGL Orbkit shaders)
  const orbCy = 46;
  const breath = reducedMotion ? 0 : Math.sin(t * 2.2);
  const outerR = 19 + (breath > 0.45 ? 1 : 0);

  // Ambient outer pulse ring
  if (!reducedMotion && (f % 24) < 16) {
    const pulseR = 20 + Math.floor((f % 24) * 0.65);
    for (let a = 0; a < 36; a++) {
      const ang = (a / 36) * Math.PI * 2;
      const rx = Math.round(cx + Math.cos(ang) * pulseR);
      const ry = Math.round(orbCy + Math.sin(ang) * pulseR * 0.92);
      if (a % 2 === 0) px(ctx, rx, ry, 1, 1, '#ffffff');
    }
  }

  // Dark bezel ring framing the orb
  pixelEllipse(ctx, cx, orbCy, outerR + 1, outerR, '#0099ff');
  // Main orb body
  pixelEllipse(ctx, cx, orbCy, outerR - 1, outerR - 2, '#57c1ff');
  // Inner luminous crescent + Bayer fluid swirl bands
  pixelEllipse(ctx, cx - 2, orbCy - 2, outerR - 5, outerR - 6, '#bce6ff');
  ditherRect(ctx, cx - 12, orbCy - 10, 24, 18, '#57c1ff', '#bce6ff', 0.5);

  // Swirling animated pixel shader arcs inside the orb
  for (const arc of ORB_SWIRL_OFFSETS) {
    for (let step = 0; step < 12; step++) {
      const ang = arc.phase + t * arc.speed + step * 0.24;
      const ox = Math.round(cx + Math.cos(ang) * arc.r);
      const oy = Math.round(orbCy + Math.sin(ang) * (arc.r * 0.82));
      const color = step < 4 ? '#ffffff' : step < 8 ? '#bce6ff' : '#0099ff';
      px(ctx, ox, oy, arc.size, arc.size, color);
    }
  }

  // Specular top-left highlight & core glow
  pixelEllipse(ctx, cx - 5, orbCy - 6, 4, 3, '#ffffff');
  px(ctx, cx - 1, orbCy - 1, 3, 2, '#ffffff');

  // 6 orbiting mentor constellation nodes (6 SpeakMate mentors!)
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + t * 0.45;
    const mx = Math.round(cx + Math.cos(ang) * 28);
    const my = Math.round(orbCy + Math.sin(ang) * 18);
    const activeNode = Math.floor(t * 1.2) % 6 === i;
    px(ctx, mx - 1, my - 1, activeNode ? 3 : 2, activeNode ? 3 : 2, activeNode ? '#ffffff' : '#0099ff');
    if (activeNode) {
      px(ctx, mx, my, 1, 1, '#0099ff');
    }
  }

  // Subtle pill badge under orb ("LIVE · ID/EN" pixel indicator)
  px(ctx, cx - 18, 69, 36, 7, '#0099ff');
  px(ctx, cx - 17, 70, 34, 5, '#ffffff');
  // Blinking live dot + crisp pixel bar lines
  px(ctx, cx - 14, 72, 2, 2, f % 10 < 6 ? '#0099ff' : '#bce6ff');
  px(ctx, cx - 9, 72, 10, 1, '#0099ff');
  px(ctx, cx + 3, 72, 11, 1, '#57c1ff');

  // 4. Left Zone — Condenser Microphone & Live Voice Equalizer Waveform
  const micX = cx - 134;
  const micY = 55;
  drawSprite(ctx, micX, micY, MIC_SPRITE, MIC_PALETTE);

  // Expanding sound wave arcs from microphone toward the equalizer
  for (let wIdx = 0; wIdx < 3; wIdx++) {
    const phase = (f + wIdx * 6) % 18;
    const dist = 15 + Math.floor(phase * 0.7);
    const arcCol = phase < 10 ? '#ffffff' : '#bce6ff';
    for (let dy = -5; dy <= 5; dy++) {
      const curve = Math.round((dy * dy) / 14);
      if (Math.abs(dy) % 2 === 0 || phase < 8) {
        px(ctx, micX + dist - curve, micY + 4 + dy, 1, 1, arcCol);
      }
    }
  }

  // Real-time animated voice waveform equalizer bars (cx - 104 .. cx - 40)
  const barCount = 15;
  const barStartX = cx - 104;
  const waveMidY = 48;
  for (let i = 0; i < barCount; i++) {
    const bx = barStartX + i * 4;
    const env = Math.sin(((i + 0.5) / barCount) * Math.PI);
    const dynamic = reducedMotion
      ? 0.55 + 0.35 * Math.sin(i * 1.3)
      : 0.35 + 0.65 * Math.abs(Math.sin(t * 4.4 + i * 0.65) * Math.cos(t * 2.1 - i * 0.35));
    const halfH = Math.max(2, Math.round(env * dynamic * 16));

    // Peak cap pixels
    px(ctx, bx, waveMidY - halfH - 2, 2, 1, '#ffffff');
    px(ctx, bx, waveMidY + halfH + 1, 2, 1, '#bce6ff');

    // Bar body with crisp center white highlight
    px(ctx, bx, waveMidY - halfH, 2, halfH * 2, '#0099ff');
    if (halfH >= 5) {
      px(ctx, bx, waveMidY - Math.floor(halfH * 0.55), 2, Math.floor(halfH * 1.1), '#ffffff');
    } else {
      px(ctx, bx, waveMidY - 1, 2, 2, '#bce6ff');
    }
  }

  // Subtle connecting dotted audio telemetry stream into the orb
  pixelLine(ctx, cx - 42, waveMidY, cx - 22, orbCy, '#ffffff', 4, f);

  // 5. Right Zone — Instant Grammar Correction Pipeline Cards
  const cardX = cx + 44;

  // Dotted stream emerging from orb into correction cards
  pixelLine(ctx, cx + 22, orbCy, cardX - 2, 39, '#ffffff', 4, -f);
  pixelLine(ctx, cx + 22, orbCy + 2, cardX - 2, 57, '#bce6ff', 4, -f + 2);

  // Upper Card: Spoken Input Speech Bubble (with subtle grammar highlight tick)
  const topY = 27;
  px(ctx, cardX + 2, topY + 2, 84, 19, '#0099ff'); // crisp drop shadow
  px(ctx, cardX, topY, 84, 19, '#0099ff');
  px(ctx, cardX + 1, topY + 1, 82, 17, '#bce6ff');
  px(ctx, cardX + 2, topY + 2, 80, 15, '#ffffff');

  // Speech bubble tail on left
  px(ctx, cardX - 3, topY + 11, 3, 2, '#0099ff');
  px(ctx, cardX - 2, topY + 12, 3, 1, '#ffffff');

  // Simulated spoken text lines + underlined grammar word
  px(ctx, cardX + 6, topY + 5, 16, 2, '#57c1ff');
  px(ctx, cardX + 25, topY + 5, 22, 2, '#0099ff'); // flagged phrase
  // Dotted correction underline pulsing subtly
  for (let ux = 0; ux < 22; ux += 3) {
    px(ctx, cardX + 25 + ux, topY + 8, 2, 1, f % 12 < 7 ? '#0099ff' : '#57c1ff');
  }
  px(ctx, cardX + 50, topY + 5, 18, 2, '#57c1ff');
  px(ctx, cardX + 6, topY + 12, 38, 2, '#bce6ff');
  px(ctx, cardX + 47, topY + 12, 22, 2, '#57c1ff');

  // Animated vertical transfer chevron from Spoken -> Corrected card
  const arrowY = 47 + (reducedMotion ? 0 : (f % 8 < 4 ? 0 : 1));
  px(ctx, cardX + 40, arrowY, 4, 1, '#ffffff');
  px(ctx, cardX + 41, arrowY + 1, 2, 1, '#ffffff');

  // Lower Card: Instant Corrected Output Card + Checkmark Badge
  const botY = 51;
  px(ctx, cardX + 2, botY + 2, 96, 20, '#0099ff');
  px(ctx, cardX, botY, 96, 20, '#0099ff');
  px(ctx, cardX + 1, botY + 1, 94, 18, '#ffffff');
  // Crisp Azure left accent stripe
  px(ctx, cardX + 2, botY + 2, 3, 16, '#0099ff');

  // Corrected crisp lines
  px(ctx, cardX + 9, botY + 5, 22, 2, '#0099ff');
  px(ctx, cardX + 34, botY + 5, 28, 2, '#0099ff');
  px(ctx, cardX + 65, botY + 5, 14, 2, '#57c1ff');
  px(ctx, cardX + 9, botY + 10, 44, 2, '#57c1ff');
  px(ctx, cardX + 56, botY + 10, 20, 2, '#bce6ff');
  px(ctx, cardX + 9, botY + 15, 26, 1, '#bce6ff');

  // Verified pixel checkmark badge on right of corrected card
  drawSprite(ctx, cardX + 84, botY + 6, CHECK_BADGE_SPRITE, CHECK_PALETTE);

  // Subtle confirmation sparkle above checkmark
  if (!reducedMotion && f % 16 < 6) {
    px(ctx, cardX + 94, botY + 1, 1, 3, '#ffffff');
    px(ctx, cardX + 93, botY + 2, 3, 1, '#ffffff');
  }

  // Right-wing mini floating score / streak bars for wide desktop balance
  const streakX = cx + 152;
  if (streakX + 26 < w) {
    px(ctx, streakX, 34, 26, 36, '#0099ff');
    px(ctx, streakX + 1, 35, 24, 34, '#bce6ff');
    px(ctx, streakX + 2, 36, 22, 32, '#ffffff');
    // Mini ascending progress bar chart (daily practice score trend!)
    const heights = [6, 10, 9, 14, 18];
    for (let bi = 0; bi < heights.length; bi++) {
      const bh = heights[bi] + (!reducedMotion && bi === 4 && f % 14 < 7 ? 2 : 0);
      px(ctx, streakX + 4 + bi * 4, 65 - bh, 3, bh, bi === 4 ? '#0099ff' : '#57c1ff');
    }
    px(ctx, streakX + 4, 39, 14, 2, '#0099ff');
    px(ctx, streakX + 4, 43, 10, 1, '#57c1ff');
  }

  // Left-wing mini audio level monitor for wide desktop balance
  const leftWingX = cx - 176;
  if (leftWingX > 4) {
    px(ctx, leftWingX, 34, 26, 36, '#0099ff');
    px(ctx, leftWingX + 1, 35, 24, 34, '#bce6ff');
    px(ctx, leftWingX + 2, 36, 22, 32, '#ffffff');
    for (let row = 0; row < 5; row++) {
      const lit = reducedMotion ? row >= 2 : (Math.floor(t * 5 + row) % 5) <= row;
      px(ctx, leftWingX + 5, 40 + row * 5, 16, 3, lit ? '#0099ff' : '#bce6ff');
    }
  }

  // 6. Seamless Bayer dither merge into pure white page above SpeakMate title
  drawBottomWhiteBlend(ctx, w, h);
};
