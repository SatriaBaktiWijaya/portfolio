interface SatriaKnightMarkProps {
  size?: number;
  className?: string;
}

/**
 * Satria's personal emblem: architectural Chess Knight ("Ksatria") silhouette
 * with a single sky-accent pixel eye, sized cleanly for the navbar pill & footer mark.
 */
export function SatriaKnightMark({ size = 24, className = '' }: SatriaKnightMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Geometric Knight silhouette (ears, visor snout, stepped mane, proud stance) */}
      <path
        d="M11 3L13.5 6H15.5L17.5 3.5V7.5C20.4 8.9 22 11.7 22 15.2V21H24V24H4V21H6.8L9.6 15.4L8.2 13.8H5.4L4.2 10.6L8.4 7.6L11 3Z"
        fill="#0b0d10"
      />
      {/* Stepped pixel cutouts echoing Bayer dither heritage */}
      <rect x="18" y="13" width="2" height="2" fill="#ffffff" />
      <rect x="20" y="15" width="2" height="2" fill="#ffffff" />
      {/* Signature sky-accent eye */}
      <rect x="10.2" y="9.2" width="2.4" height="2.4" fill="var(--sky-mid)" />
    </svg>
  );
}
