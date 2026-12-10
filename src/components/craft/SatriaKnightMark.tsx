interface SatriaKnightMarkProps {
  size?: number;
  className?: string;
}

/**
 * Satria's personal emblem: simplified, modern, friendly Knight Helmet
 * with a smooth sweeping plume, clean curved visor, and sky-accent spark.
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
      {/* Sweeping modern rounded crest/plume */}
      <path
        d="M5.5 14.5C4.8 9.2 8.8 4.2 15.2 4C19.2 3.9 22.4 5.6 24.4 8.1C21.6 7.5 18.8 7.8 16.4 8.9C12.2 10.7 9.4 13.7 8.4 17.5C6.8 16.9 5.8 15.8 5.5 14.5Z"
        fill="#0b0d10"
      />
      {/* Friendly rounded helmet dome + cheek guard */}
      <path
        d="M11 12.6C12.6 10.3 15.6 9.2 18.9 9.7C21.3 10.1 22.8 11.4 23.4 12.9H17.6C16.2 12.9 15.2 13.9 15.2 15.2C15.2 16.5 16.2 17.5 17.5 17.5H20.8C20.2 21.1 17.4 23.6 13.4 23.6H9.6C8.8 23.6 8.3 22.8 8.6 22C9.4 19.7 9.6 14.6 11 12.6Z"
        fill="#0b0d10"
      />
      {/* Friendly sky-accent visor eye spark */}
      <rect x="17.2" y="14.2" width="4.4" height="2.2" rx="1.1" fill="var(--sky-mid)" />
    </svg>
  );
}
