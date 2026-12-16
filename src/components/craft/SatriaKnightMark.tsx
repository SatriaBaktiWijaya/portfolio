interface SatriaKnightMarkProps {
  size?: number;
  className?: string;
}

export const KNIGHT_HELMET_PATH =
  'M 34 11 H 54.6 C 61.5 11 65.0 16.2 64.4 22.8 C 72.5 24.4 79.8 29.6 83.8 37.0 C 76.0 43.0 67.2 47.6 57.6 50.6 A 8.9 8.9 0 1 0 49.4 66.5 L 52.3 77.6 H 50.5 V 83.2 H 28.5 V 77.5 H 23 V 71.8 H 28.5 V 66 H 34 V 60.5 H 39.5 V 55 H 34 V 49.5 H 39.5 V 44 H 45 V 33 H 39.5 V 27.5 H 45 V 24.8 C 48.8 23.0 52.5 22.0 55.2 22.2 C 53.2 19.8 49.0 20.0 45.0 22.0 H 39.5 V 27.5 H 34 V 33 H 28.5 V 38.5 H 12 V 33 H 17.5 V 27.5 H 23 V 22 H 28.5 V 16.5 H 34 Z M 59.8 53.1 C 69.2 50.2 78.7 45.4 86.3 38.2 C 88.9 41.9 90.4 46.0 91.0 50.2 C 80.7 52.0 70.4 53.8 60.6 56.0 C 60.4 55.0 60.2 54.0 59.8 53.1 Z M 60.7 58.9 C 70.0 56.9 78.6 55.1 86.3 53.8 C 87.3 57.1 87.3 60.5 86.9 63.0 C 89.3 64.2 91.3 65.5 92.7 67.1 C 80.0 67.8 68.6 65.5 60.6 60.1 Z M 51.2 63.6 A 5.5 5.5 0 1 1 57.4 60.2 C 66.5 68.3 79.0 71.2 92.8 70.1 C 90.8 77.4 86.5 84.7 81.2 88.7 C 78.5 89.3 60.5 85.9 55.4 78.7 C 53.8 74.3 52.4 68.9 51.2 63.6 Z';

/**
 * Satria's personal emblem (Variant 2): Friendly rounded knight helmet facing right
 * with bold visor brow, circular hinge ring, stair-stepped pixel-dissolve crest plume
 * and rear neck guard, detached floating pixel blocks, and glowing sky-accent pixel eye.
 */
export function SatriaKnightMark({ size = 24, className = '' }: SatriaKnightMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path fillRule="evenodd" d={KNIGHT_HELMET_PATH} fill="#0b0d10" />
      <g shapeRendering="crispEdges" fill="#0b0d10">
        {/* Inner pixel-dissolve seam blocks */}
        <rect x="34" y="33" width="5.5" height="5.5" />
        <rect x="28.5" y="38.5" width="5.5" height="11" />
        <rect x="28.5" y="55" width="5.5" height="5.5" />
        {/* 5 detached floating square pixel blocks on the left */}
        <rect x="17.5" y="44" width="5.5" height="5.5" />
        <rect x="6.5" y="49.5" width="5.5" height="5.5" />
        <rect x="23" y="49.5" width="5.5" height="5.5" />
        <rect x="17.5" y="60.5" width="5.5" height="5.5" />
        <rect x="7.5" y="66" width="5.5" height="5.5" />
      </g>
      <rect
        x="75.7"
        y="57.4"
        width="5.5"
        height="5.5"
        shapeRendering="crispEdges"
        fill="var(--sky-deep)"
      />
    </svg>
  );
}
