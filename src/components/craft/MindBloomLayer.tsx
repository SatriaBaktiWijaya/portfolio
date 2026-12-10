import type { CSSProperties } from 'react';

interface MindBloomLayerProps {
  active: boolean;
}

interface MindPiece {
  id: string;
  label: string;
  posClass: string;
  fromX: string;
  fromY: string;
  rotate: string;
  delayMs: number;
  floatDelay: string;
}

const PIECES: MindPiece[] = [
  {
    id: 'knight',
    label: 'SATRIA',
    posClass: 'left-[3%] sm:left-[5%] top-[12%] sm:top-[14%] w-[112px] sm:w-[164px] lg:w-[188px]',
    fromX: '90px',
    fromY: '70px',
    rotate: '-4deg',
    delayMs: 0,
    floatDelay: '0s',
  },
  {
    id: 'antigravity',
    label: 'ANTIGRAVITY',
    posClass: 'right-[3%] sm:right-[5%] top-[12%] sm:top-[14%] w-[104px] sm:w-[148px] lg:w-[168px]',
    fromX: '-90px',
    fromY: '64px',
    rotate: '5deg',
    delayMs: 35,
    floatDelay: '-1.2s',
  },
  {
    id: 'gdgoc',
    label: 'GDGoC',
    posClass: 'hidden sm:block left-[2%] lg:left-[6%] top-[44%] w-[132px] lg:w-[158px]',
    fromX: '110px',
    fromY: '8px',
    rotate: '-5deg',
    delayMs: 70,
    floatDelay: '-2.1s',
  },
  {
    id: 'barbell',
    label: 'GYM',
    posClass: 'hidden sm:block right-[2%] lg:right-[5%] top-[43%] w-[148px] lg:w-[184px]',
    fromX: '-110px',
    fromY: '12px',
    rotate: '-7deg',
    delayMs: 95,
    floatDelay: '-0.8s',
  },
  {
    id: 'coffee',
    label: 'KOPI',
    posClass: 'left-[4%] sm:left-[5%] bottom-[8%] sm:bottom-[10%] w-[98px] sm:w-[136px] lg:w-[152px]',
    fromX: '85px',
    fromY: '-72px',
    rotate: '-6deg',
    delayMs: 120,
    floatDelay: '-3.0s',
  },
  {
    id: 'headphones',
    label: 'MUSIC',
    posClass: 'hidden md:block left-[21%] lg:left-[23%] bottom-[5%] w-[124px] lg:w-[142px]',
    fromX: '50px',
    fromY: '-85px',
    rotate: '6deg',
    delayMs: 145,
    floatDelay: '-1.7s',
  },
  {
    id: 'terminal',
    label: 'CODE',
    posClass: 'hidden md:block right-[21%] lg:right-[23%] bottom-[5%] w-[128px] lg:w-[148px]',
    fromX: '-50px',
    fromY: '-85px',
    rotate: '-4deg',
    delayMs: 165,
    floatDelay: '-2.6s',
  },
  {
    id: 'film',
    label: 'FILM',
    posClass: 'right-[4%] sm:right-[5%] bottom-[8%] sm:bottom-[10%] w-[108px] sm:w-[144px] lg:w-[164px]',
    fromX: '-85px',
    fromY: '-72px',
    rotate: '5deg',
    delayMs: 185,
    floatDelay: '-0.4s',
  },
];

function renderArtwork(id: string) {
  switch (id) {
    case 'knight':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-auto overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id="clip-knight">
              <path d="M68 18L84 36H98L110 22V48C130 56 142 74 142 98V134H156V154H24V134H42L60 98L50 86H32L24 64L52 46L68 18Z" />
            </clipPath>
          </defs>
          <g clipPath="url(#clip-knight)">
            {/* Base diagonal hatching across lower torso */}
            <rect x="0" y="0" width="180" height="180" fill="url(#mb-hatch)" />
            {/* Solid deep accent on head & crest */}
            <path d="M20 14H126V76H104V92H64V104H20Z" fill="var(--sky-deep)" />
            {/* Bayer pixel-dither transition band */}
            <rect x="88" y="42" width="54" height="58" fill="url(#mb-dither-dense)" />
            <rect x="44" y="88" width="56" height="32" fill="url(#mb-dither-light)" />
            {/* Stepped pixel blocks */}
            <rect x="98" y="64" width="16" height="16" fill="var(--sky-mid)" />
            <rect x="114" y="80" width="16" height="16" fill="var(--sky-deep)" />
            <rect x="64" y="102" width="14" height="14" fill="var(--sky-mid)" />
            <rect x="24" y="134" width="132" height="20" fill="var(--sky-deep)" />
            <rect x="76" y="134" width="44" height="20" fill="url(#mb-dither-dense)" />
          </g>
          {/* Crisp white eye dot */}
          <circle cx="66" cy="56" r="5" fill="#ffffff" />
        </svg>
      );

    case 'antigravity':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-auto overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id="clip-ag">
              {/* Sweeping orbital Antigravity A-arch */}
              <path d="M90 18C104 18 114 28 122 48L158 144C162 154 152 162 142 154L114 130C102 120 78 120 66 130L38 154C28 162 18 154 22 144L58 48C66 28 76 18 90 18ZM90 64L70 112C82 104 98 104 110 112L90 64Z" />
            </clipPath>
          </defs>
          <g clipPath="url(#clip-ag)">
            <rect x="0" y="0" width="180" height="180" fill="url(#mb-hatch)" />
            <rect x="0" y="14" width="180" height="68" fill="var(--sky-deep)" />
            <rect x="24" y="66" width="132" height="44" fill="url(#mb-dither-dense)" />
            <rect x="96" y="34" width="24" height="24" fill="var(--sky-mid)" />
            <rect x="52" y="84" width="18" height="18" fill="var(--sky-deep)" />
            <rect x="116" y="116" width="20" height="20" fill="var(--sky-mid)" />
          </g>
          {/* Floating pixel orbit sparkle */}
          <rect x="134" y="24" width="10" height="10" fill="var(--sky-deep)" />
          <rect x="146" y="34" width="6" height="6" fill="var(--sky-mid)" />
        </svg>
      );

    case 'gdgoc':
      return (
        <svg viewBox="0 0 180 140" className="w-full h-auto overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id="clip-gdgoc">
              {/* Left bracket < (upper & lower capsule pills) */}
              <path d="M74 20L24 58C18 62.5 18 71.5 24 76L74 114C81 119 91 114 89 105L85 95L48 67L85 39L89 29C91 20 81 15 74 20Z" />
              {/* Right bracket > */}
              <path d="M106 20L156 58C162 62.5 162 71.5 156 76L106 114C99 119 89 114 91 105L95 95L132 67L95 39L91 29C89 20 99 15 106 20Z" />
            </clipPath>
          </defs>
          <g clipPath="url(#clip-gdgoc)">
            <rect x="0" y="0" width="180" height="140" fill="url(#mb-hatch)" />
            {/* Left upper arm solid deep */}
            <rect x="16" y="14" width="76" height="54" fill="var(--sky-deep)" />
            {/* Right lower arm dithered */}
            <rect x="88" y="66" width="78" height="58" fill="url(#mb-dither-dense)" />
            {/* Stepped pixel accents */}
            <rect x="102" y="22" width="38" height="32" fill="var(--sky-mid)" />
            <rect x="34" y="76" width="24" height="24" fill="url(#mb-dither-light)" />
            <rect x="128" y="54" width="18" height="18" fill="var(--sky-deep)" />
          </g>
        </svg>
      );

    case 'barbell':
      return (
        <svg viewBox="0 0 210 120" className="w-full h-auto overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id="clip-barbell">
              {/* Center bar */}
              <rect x="10" y="53" width="190" height="14" rx="4" />
              {/* Left plates */}
              <rect x="24" y="26" width="18" height="68" rx="5" />
              <rect x="46" y="16" width="22" height="88" rx="6" />
              {/* Right plates */}
              <rect x="142" y="16" width="22" height="88" rx="6" />
              <rect x="168" y="26" width="18" height="68" rx="5" />
            </clipPath>
          </defs>
          <g clipPath="url(#clip-barbell)">
            <rect x="0" y="0" width="210" height="120" fill="url(#mb-hatch)" />
            <rect x="20" y="16" width="52" height="46" fill="var(--sky-deep)" />
            <rect x="140" y="58" width="52" height="48" fill="var(--sky-deep)" />
            <rect x="68" y="50" width="74" height="20" fill="url(#mb-dither-dense)" />
            <rect x="142" y="16" width="22" height="42" fill="url(#mb-dither-dense)" />
            <rect x="46" y="62" width="22" height="22" fill="var(--sky-mid)" />
          </g>
          {/* Pixel collar accents */}
          <rect x="74" y="45" width="8" height="30" rx="2" fill="var(--sky-deep)" />
          <rect x="128" y="45" width="8" height="30" rx="2" fill="var(--sky-deep)" />
        </svg>
      );

    case 'coffee':
      return (
        <svg viewBox="0 0 160 180" className="w-full h-auto overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id="clip-coffee">
              {/* Straw */}
              <polygon points="88,12 100,12 90,62 78,62" />
              {/* Dome lid */}
              <path d="M36 62C36 38 56 26 80 26C104 26 124 38 124 62Z" />
              {/* Rim */}
              <rect x="28" y="58" width="104" height="14" rx="6" />
              {/* Cup body */}
              <polygon points="36,74 124,74 110,164 50,164" />
            </clipPath>
          </defs>
          <g clipPath="url(#clip-coffee)">
            <rect x="0" y="0" width="160" height="180" fill="url(#mb-hatch)" />
            {/* Solid espresso bottom half */}
            <rect x="34" y="112" width="92" height="56" fill="var(--sky-deep)" />
            {/* Dithered milk swirl middle */}
            <rect x="34" y="74" width="92" height="42" fill="url(#mb-dither-dense)" />
            {/* Rim solid */}
            <rect x="28" y="58" width="104" height="14" fill="var(--sky-deep)" />
            {/* Straw solid */}
            <rect x="76" y="10" width="28" height="52" fill="var(--sky-mid)" />
            {/* Pixel ice cubes */}
            <rect x="54" y="84" width="18" height="18" fill="#ffffff" />
            <rect x="86" y="92" width="16" height="16" fill="#ffffff" />
          </g>
        </svg>
      );

    case 'headphones':
      return (
        <svg viewBox="0 0 170 160" className="w-full h-auto overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id="clip-hp">
              {/* Arch headband */}
              <path d="M26 94V80C26 44 52 18 85 18C118 18 144 44 144 80V94H128V80C128 53 109 34 85 34C61 34 42 53 42 80V94H26Z" />
              {/* Left earcup */}
              <rect x="18" y="84" width="32" height="58" rx="14" />
              {/* Right earcup */}
              <rect x="120" y="84" width="32" height="58" rx="14" />
            </clipPath>
          </defs>
          <g clipPath="url(#clip-hp)">
            <rect x="0" y="0" width="170" height="160" fill="url(#mb-hatch)" />
            <rect x="22" y="16" width="126" height="44" fill="var(--sky-deep)" />
            <rect x="16" y="84" width="36" height="32" fill="url(#mb-dither-dense)" />
            <rect x="118" y="106" width="36" height="38" fill="var(--sky-deep)" />
            <rect x="118" y="82" width="36" height="24" fill="url(#mb-dither-light)" />
          </g>
          {/* Sound wave pixel bars */}
          <rect x="72" y="94" width="6" height="24" rx="2" fill="var(--sky-mid)" />
          <rect x="82" y="84" width="6" height="44" rx="2" fill="var(--sky-deep)" />
          <rect x="92" y="98" width="6" height="16" rx="2" fill="var(--sky-mid)" />
        </svg>
      );

    case 'terminal':
      return (
        <svg viewBox="0 0 180 140" className="w-full h-auto overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id="clip-term">
              <rect x="14" y="16" width="152" height="108" rx="16" />
            </clipPath>
          </defs>
          <g clipPath="url(#clip-term)">
            <rect x="0" y="0" width="180" height="140" fill="url(#mb-hatch)" />
            {/* Titlebar */}
            <rect x="14" y="16" width="152" height="28" fill="var(--sky-deep)" />
            <rect x="96" y="44" width="70" height="80" fill="url(#mb-dither-light)" />
          </g>
          {/* Crisp outline & dots */}
          <rect x="14" y="16" width="152" height="108" rx="16" fill="none" stroke="var(--sky-deep)" strokeWidth="3" />
          <circle cx="32" cy="30" r="4" fill="#ffffff" />
          <circle cx="46" cy="30" r="4" fill="var(--sky-pale)" />
          <circle cx="60" cy="30" r="4" fill="var(--sky-mid)" />
          {/* Bold </> mark */}
          <path d="M62 66L42 84L62 102" fill="none" stroke="var(--sky-deep)" strokeWidth="8" strokeLinecap="square" />
          <path d="M118 66L138 84L118 102" fill="none" stroke="var(--sky-deep)" strokeWidth="8" strokeLinecap="square" />
          <path d="M98 60L82 108" fill="none" stroke="var(--sky-deep)" strokeWidth="8" strokeLinecap="square" />
        </svg>
      );

    case 'film':
      return (
        <svg viewBox="0 0 180 160" className="w-full h-auto overflow-visible" aria-hidden="true">
          {/* Hinged open top clapper */}
          <g transform="rotate(-14 26 56)">
            <rect x="22" y="28" width="134" height="24" rx="4" fill="var(--sky-deep)" />
            <polygon points="44,28 58,28 48,52 34,52" fill="#ffffff" />
            <polygon points="80,28 94,28 84,52 70,52" fill="#ffffff" />
            <polygon points="116,28 130,28 120,52 106,52" fill="#ffffff" />
          </g>
          {/* Slate body */}
          <defs>
            <clipPath id="clip-slate">
              <rect x="22" y="56" width="136" height="88" rx="8" />
            </clipPath>
          </defs>
          <g clipPath="url(#clip-slate)">
            <rect x="0" y="0" width="180" height="160" fill="url(#mb-hatch)" />
            <rect x="22" y="56" width="136" height="22" fill="var(--sky-deep)" />
            <rect x="22" y="78" width="66" height="66" fill="url(#mb-dither-dense)" />
            <rect x="116" y="108" width="42" height="36" fill="var(--sky-mid)" />
          </g>
          <rect x="22" y="56" width="136" height="88" rx="8" fill="none" stroke="var(--sky-deep)" strokeWidth="3" />
          {/* Play triangle cutout */}
          <polygon points="82,94 82,126 108,110" fill="var(--sky-deep)" />
        </svg>
      );

    default:
      return null;
  }
}

/**
 * Hero Mind-Bloom background layer triggered when hovering/focusing Satria's ASCII portrait.
 * Renders 8 personal symbols in unified Hybrid Pixel-Dither + Diagonal Hatching style
 * synced to the active sky ink tokens (--sky-deep / --sky-mid / --sky-pale).
 */
export function MindBloomLayer({ active }: MindBloomLayerProps) {
  return (
    <div
      aria-hidden="true"
      className={`mind-bloom-root pointer-events-none absolute inset-0 z-[5] overflow-hidden ${
        active ? 'is-active' : ''
      }`}
    >
      {/* Shared SVG texture patterns (45-deg diagonal hatching + Bayer pixel dithers) */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <pattern
            id="mb-hatch"
            width="7"
            height="7"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="7"
              stroke="var(--sky-deep)"
              strokeWidth="2.6"
            />
          </pattern>
          <pattern id="mb-dither-dense" width="6" height="6" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="3" height="3" fill="var(--sky-deep)" />
            <rect x="3" y="3" width="3" height="3" fill="var(--sky-deep)" />
            <rect x="3" y="0" width="3" height="3" fill="var(--sky-pale)" />
          </pattern>
          <pattern id="mb-dither-light" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="4" height="4" fill="var(--sky-mid)" />
            <rect x="4" y="4" width="4" height="4" fill="var(--sky-pale)" />
          </pattern>
        </defs>
      </svg>

      {/* Soft perimeter sky-dither halo wash (keeps center white for sharp headline contrast) */}
      <div className="mind-bloom-wash absolute inset-0" />

      {/* 8 Personal Mind-Bloom Symbols */}
      {PIECES.map((piece) => (
        <div
          key={piece.id}
          className={`mind-bloom-item absolute select-none ${piece.posClass}`}
          style={
            {
              '--from-x': piece.fromX,
              '--from-y': piece.fromY,
              '--rest-rot': piece.rotate,
              '--bloom-delay': `${piece.delayMs}ms`,
              '--float-delay': piece.floatDelay,
            } as CSSProperties
          }
        >
          <div className="mind-bloom-float flex flex-col items-center">
            {renderArtwork(piece.id)}
            <span className="mt-1.5 inline-block rounded-full border border-[var(--line-faded)] bg-white/90 px-2 py-0.5 font-mono-tech text-xs font-medium tracking-[0.06em] text-[var(--ink-faint)]">
              {piece.label}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
