import { useId, type SVGProps } from 'react';

interface TechIconProps extends SVGProps<SVGSVGElement> {
  name: string;
}

/**
 * Crisp inline brand-tinted SVG icons for technology pills and toolkit tiles.
 * Zero external CDN dependencies, stays razor-sharp at any DPI.
 */
export function TechIcon({ name, className = 'h-3.5 w-3.5 shrink-0', ...props }: TechIconProps) {
  const uid = useId();
  const key = name.toLowerCase();

  // Google Antigravity (floating multicolor arch ribbon)
  if (key.includes('antigravity')) {
    const gradId = `ag-grad-${uid}`;
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <defs>
          <linearGradient id={gradId} x1="3" y1="20" x2="21" y2="4" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4285f4" />
            <stop offset="35%" stopColor="#34a853" />
            <stop offset="68%" stopColor="#fbbc05" />
            <stop offset="100%" stopColor="#ea4335" />
          </linearGradient>
        </defs>
        <path
          d="M4.2 19.6C6.4 13.4 9.1 4.2 12 4.2c2.9 0 5.6 9.2 7.8 15.4.35.95-.55 1.75-1.45 1.25-2.1-1.15-4.1-3.35-6.35-3.35s-4.25 2.2-6.35 3.35c-.9.5-1.8-.3-1.45-1.25Z"
          fill={`url(#${gradId})`}
        />
      </svg>
    );
  }

  // Claude / Claude Code (Anthropic terracotta starburst)
  if (key.includes('claude')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <g stroke="#d97757" strokeWidth="2.1" strokeLinecap="round">
          <path d="M12 3.2v17.6" />
          <path d="M3.2 12h17.6" />
          <path d="M5.8 5.8l12.4 12.4" />
          <path d="M18.2 5.8L5.8 18.2" />
        </g>
        <circle cx="12" cy="12" r="2.2" fill="#d97757" />
      </svg>
    );
  }

  // Figma
  if (key.includes('figma')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path d="M8.5 3.5H12v5.6H8.5a2.8 2.8 0 1 1 0-5.6Z" fill="#f24e1e" />
        <path d="M12 3.5h3.5a2.8 2.8 0 1 1 0 5.6H12V3.5Z" fill="#ff7262" />
        <path d="M8.5 9.1H12v5.6H8.5a2.8 2.8 0 1 1 0-5.6Z" fill="#a259ff" />
        <circle cx="14.8" cy="11.9" r="2.8" fill="#1abcfe" />
        <path d="M8.5 14.7H12v2.8a2.8 2.8 0 1 1-3.5-2.8Z" fill="#0acf83" />
      </svg>
    );
  }

  // GitHub / Git
  if (key.includes('github') || key === 'git') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path
          d="M12 2.5C6.75 2.5 2.5 6.8 2.5 12.15c0 4.26 2.72 7.88 6.49 9.16.47.09.65-.21.65-.46 0-.23-.01-.83-.01-1.63-2.64.58-3.2-1.29-3.2-1.29-.43-1.12-1.05-1.41-1.05-1.41-.86-.6.07-.59.07-.59.95.07 1.45 1 1.45 1 .84 1.47 2.22 1.05 2.76.8.08-.62.33-1.05.6-1.29-2.11-.25-4.33-1.08-4.33-4.8 0-1.06.37-1.93.98-2.61-.1-.25-.43-1.23.09-2.57 0 0 .8-.26 2.61.99a8.9 8.9 0 0 1 2.38-.33c.81 0 1.62.11 2.38.33 1.81-1.25 2.61-.99 2.61-.99.52 1.34.19 2.32.09 2.57.61.68.98 1.55.98 2.61 0 3.73-2.22 4.55-4.34 4.79.34.3.65.89.65 1.8 0 1.3-.01 2.34-.01 2.66 0 .26.17.56.66.46 3.76-1.28 6.48-4.9 6.48-9.16C21.5 6.8 17.25 2.5 12 2.5Z"
          fill="#0f172a"
        />
      </svg>
    );
  }

  // React / React 19
  if (key.includes('react')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <circle cx="12" cy="12" r="2.1" fill="#0ea5e9" />
        <ellipse cx="12" cy="12" rx="10" ry="4.1" stroke="#0ea5e9" strokeWidth="1.6" />
        <ellipse
          cx="12"
          cy="12"
          rx="10"
          ry="4.1"
          stroke="#0ea5e9"
          strokeWidth="1.6"
          transform="rotate(60 12 12)"
        />
        <ellipse
          cx="12"
          cy="12"
          rx="10"
          ry="4.1"
          stroke="#0ea5e9"
          strokeWidth="1.6"
          transform="rotate(120 12 12)"
        />
      </svg>
    );
  }

  // TypeScript
  if (key.includes('typescript')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#3178c6" />
        <path
          d="M6.5 11.2h5.2M9.1 11.2v7.2M18.2 12.6c-.4-.9-1.2-1.4-2.3-1.4-1.3 0-2.2.7-2.2 1.8 0 1 .6 1.5 2 1.9l.8.2c1.1.3 1.6.7 1.6 1.5 0 .9-.8 1.5-2 1.5-1.2 0-2-.5-2.5-1.4"
          stroke="#ffffff"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // Vite
  if (key.includes('vite')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path
          d="M21 4.2L12.5 20.5c-.2.4-.8.4-1 0L3 4.2c-.2-.4.1-.9.6-.8l8.4 1.6 8.4-1.6c.5-.1.8.4.6.8z"
          fill="#646cff"
          fillOpacity="0.18"
          stroke="#646cff"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M14.5 2.5L9.5 11.2h3.3l-1.4 6.3 5.6-8.4h-3.4l.9-6.6z"
          fill="#f59e0b"
        />
      </svg>
    );
  }

  // Tailwind CSS
  if (key.includes('tailwind')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path
          d="M12 6c-2.8 0-4.5 1.4-5.2 4.2 1-1.4 2.2-1.9 3.6-1.6.8.2 1.3.7 1.9 1.4 1 1 2.2 2.2 4.7 2.2 2.8 0 4.5-1.4 5.2-4.2-1 1.4-2.2 1.9-3.6 1.6-.8-.2-1.3-.7-1.9-1.4C15.7 7.2 14.5 6 12 6zM6.8 12.2c-2.8 0-4.5 1.4-5.2 4.2 1-1.4 2.2-1.9 3.6-1.6.8.2 1.3.7 1.9 1.4 1 1 2.2 2.2 4.7 2.2 2.8 0 4.5-1.4 5.2-4.2-1 1.4-2.2 1.9-3.6 1.6-.8-.2-1.3-.7-1.9-1.4-1-1-2.2-2.2-4.7-2.2z"
          fill="#06b6d4"
        />
      </svg>
    );
  }

  // Leaflet
  if (key.includes('leaflet')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path
          d="M19.5 3.5C11.5 3.8 5.5 8.8 5 17.5c0 .7.6 1.3 1.3 1.3 8.5-.4 13.5-6.2 13.2-15.3z"
          fill="#22c55e"
          fillOpacity="0.2"
          stroke="#16a34a"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M5.5 18.5L14.5 9.5" stroke="#16a34a" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }

  // FastAPI
  if (key.includes('fastapi')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <circle cx="12" cy="12" r="9.5" fill="#059669" />
        <path
          d="M13 5.8L7.8 13.2h4l-.8 5 5.2-7.4h-4l.8-5z"
          fill="#ffffff"
        />
      </svg>
    );
  }

  // Pandas
  if (key.includes('pandas')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <rect x="6" y="3.5" width="2.8" height="6" rx="0.6" fill="#1e293b" />
        <rect x="6" y="14.5" width="2.8" height="6" rx="0.6" fill="#1e293b" />
        <rect x="6" y="10.8" width="2.8" height="2.4" rx="0.6" fill="#f59e0b" />
        <rect x="11" y="7" width="2.8" height="13.5" rx="0.6" fill="#1e293b" />
        <rect x="15.8" y="3.5" width="2.8" height="6" rx="0.6" fill="#1e293b" />
        <rect x="15.8" y="14.5" width="2.8" height="6" rx="0.6" fill="#1e293b" />
        <rect x="15.8" y="10.8" width="2.8" height="2.4" rx="0.6" fill="#ec4899" />
      </svg>
    );
  }

  // DeckGL
  if (key.includes('deckgl') || key.includes('deck.gl')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path d="M12 3.5L21 8l-9 4.5L3 8l9-4.5z" fill="#0284c7" fillOpacity="0.25" stroke="#0284c7" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M3 12.2l9 4.5 9-4.5" stroke="#0284c7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M3 16.4l9 4.5 9-4.5" stroke="#0369a1" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // MapLibre GL
  if (key.includes('maplibre')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path
          d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11 6.5 11z"
          fill="#2563eb"
          fillOpacity="0.16"
          stroke="#2563eb"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="10" r="2.3" fill="#2563eb" />
      </svg>
    );
  }

  // Recharts
  if (key.includes('recharts')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path d="M4 19.5h16" stroke="#64748b" strokeWidth="1.6" strokeLinecap="round" />
        <rect x="5.5" y="12" width="3" height="7.5" rx="0.8" fill="#0ea5e9" />
        <rect x="10.5" y="8" width="3" height="11.5" rx="0.8" fill="#0284c7" />
        <rect x="15.5" y="4.5" width="3" height="15" rx="0.8" fill="#0369a1" />
      </svg>
    );
  }

  // PostGIS / Relational DB
  if (key.includes('postgis') || key.includes('db') || key.includes('sql')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <ellipse cx="12" cy="6.5" rx="7.5" ry="3" fill="#3b82f6" fillOpacity="0.16" stroke="#2563eb" strokeWidth="1.6" />
        <path d="M4.5 6.5v11c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-11" stroke="#2563eb" strokeWidth="1.6" />
        <path d="M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3" stroke="#2563eb" strokeWidth="1.5" />
      </svg>
    );
  }

  // python-docx
  if (key.includes('docx')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path
          d="M6.5 3h7.8L19 7.7V20a1 1 0 0 1-1 1H6.5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"
          fill="#2563eb"
          fillOpacity="0.14"
          stroke="#2563eb"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M9 12h6M9 15.5h4.5" stroke="#2563eb" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  // Python
  if (key.includes('python')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path
          d="M11.8 3.5c-3.5 0-3.3 1.5-3.3 1.5v2h3.5v.8H7.2S4.5 7.5 4.5 11.2c0 3.7 2.4 3.5 2.4 3.5h1.5v-2c0-.9.8-1.8 1.8-1.8h3.4c1 0 1.8-.8 1.8-1.8V5.3c0-1-.9-1.8-3.6-1.8z"
          fill="#3776ab"
        />
        <circle cx="9.8" cy="5.7" r="0.8" fill="#ffffff" />
        <path
          d="M12.2 20.5c3.5 0 3.3-1.5 3.3-1.5v-2H12v-.8h4.8s2.7.3 2.7-3.4c0-3.7-2.4-3.5-2.4-3.5h-1.5v2c0 .9-.8 1.8-1.8 1.8h-3.4c-1 0-1.8.8-1.8 1.8v3.8c0 1 .9 1.8 3.6 1.8z"
          fill="#eab308"
        />
        <circle cx="14.2" cy="18.3" r="0.8" fill="#ffffff" />
      </svg>
    );
  }

  // Laravel
  if (key.includes('laravel')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path
          d="M4 6.5L8.2 4l4.2 2.5v5L16.6 9l4.2 2.5v4.8L12.4 21 4 16.2V6.5z"
          fill="#ef4444"
          fillOpacity="0.14"
          stroke="#ef4444"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M4 6.5l4.2 2.5 4.2-2.5M8.2 9v9.5M12.4 11.5l4.2 2.4 4.2-2.4M16.6 13.9V18.6" stroke="#ef4444" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    );
  }

  // Livewire
  if (key.includes('livewire')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path
          d="M13.5 3L5.5 13.5h5.8L10.5 21l8-10.5h-5.8L13.5 3z"
          fill="#ec4899"
          fillOpacity="0.18"
          stroke="#db2777"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // Blade
  if (key.includes('blade')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path
          d="M8.5 7L4 12l4.5 5M15.5 7l4.5 5-4.5 5M13.5 5.5l-3 13"
          stroke="#f97316"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // PDF Pipeline
  if (key.includes('pdf')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path
          d="M6.5 3h7.8L19 7.7V20a1 1 0 0 1-1 1H6.5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"
          fill="#ef4444"
          fillOpacity="0.12"
          stroke="#dc2626"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M9 14.5h6M9 11.2h3.5" stroke="#dc2626" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  // CLI / Terminal
  if (key.includes('cli')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <rect x="3" y="4.5" width="18" height="15" rx="2.5" fill="#0f172a" fillOpacity="0.08" stroke="#334155" strokeWidth="1.6" />
        <path d="M7.5 9.5l3 2.5-3 2.5M12.5 14.5h4" stroke="#0f172a" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // Native AST / GDI Renderers
  if (key.includes('ast') || key.includes('gdi') || key.includes('renderer')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <rect x="3.5" y="4" width="17" height="12.5" rx="2" fill="#0ea5e9" fillOpacity="0.14" stroke="#0284c7" strokeWidth="1.6" />
        <path d="M8.5 20h7M12 16.5V20" stroke="#0284c7" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M8 9.5l2 2-2 2M12.5 13.5H16" stroke="#0284c7" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // Canvas 2D / Pixel Craft
  if (key.includes('canvas')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <rect x="3.5" y="4" width="17" height="16" rx="2.5" fill="#bce6ff" fillOpacity="0.45" stroke="#0099ff" strokeWidth="1.6" />
        <rect x="7" y="8" width="3.5" height="3.5" fill="#0099ff" />
        <rect x="10.5" y="11.5" width="3.5" height="3.5" fill="#57c1ff" />
        <rect x="14" y="8" width="3.5" height="3.5" fill="#0099ff" />
      </svg>
    );
  }

  // Lenis Smooth Scroll
  if (key.includes('lenis')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path
          d="M5 16c3.5 0 4.5-8 8-8s3.5 8 6 8"
          stroke="#ec4899"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <circle cx="13" cy="8" r="1.8" fill="#ec4899" />
      </svg>
    );
  }

  // Supabase
  if (key.includes('supabase')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path
          d="M13.2 3.5L5.8 13.3h6.4l-1.4 7.2 7.4-9.8h-6.4l1.4-7.2z"
          fill="#10b981"
          fillOpacity="0.22"
          stroke="#059669"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // Gemini Live / Gemini AI
  if (key.includes('gemini')) {
    const gemId = `gem-grad-${uid}`;
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <defs>
          <linearGradient id={gemId} x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0099ff" />
            <stop offset="55%" stopColor="#4f46e5" />
            <stop offset="100%" stopColor="#9333ea" />
          </linearGradient>
        </defs>
        <path
          d="M12 2.5C12.8 8 16 11.2 21.5 12C16 12.8 12.8 16 12 21.5C11.2 16 8 12.8 2.5 12C8 11.2 11.2 8 12 2.5Z"
          fill={`url(#${gemId})`}
        />
      </svg>
    );
  }

  // WebGL / Shaders
  if (key.includes('webgl') || key.includes('shader') || key.includes('orbkit')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <circle cx="12" cy="12" r="8.5" fill="#6366f1" fillOpacity="0.16" stroke="#4f46e5" strokeWidth="1.6" />
        <ellipse cx="12" cy="12" rx="8.5" ry="3.8" stroke="#4f46e5" strokeWidth="1.3" transform="rotate(-24 12 12)" />
        <circle cx="9.5" cy="9.5" r="1.5" fill="#0ea5e9" />
      </svg>
    );
  }

  // GSAP
  if (key.includes('gsap')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <circle cx="12" cy="12" r="9" fill="#16a34a" fillOpacity="0.16" stroke="#16a34a" strokeWidth="1.6" />
        <path
          d="M8.5 14.5c1.5 1.5 5 1.5 6.5-1 .8-1.3.5-3.2-.5-4-1.4-1.1-4-.8-5 .8-.8 1.2-.2 2.7 1.2 2.9 1.2.2 2.3-.5 2.8-1.4"
          stroke="#15803d"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Motion
  if (key.includes('motion')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <path
          d="M4 17.5C6.8 17.5 8 6.5 12 6.5s4.6 11 8 11"
          stroke="#7c3aed"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <circle cx="12" cy="6.5" r="2" fill="#7c3aed" />
      </svg>
    );
  }

  // Design Tokens
  if (key.includes('token') || key.includes('design')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
        <circle cx="9" cy="9" r="3.5" fill="#0ea5e9" fillOpacity="0.22" stroke="#0284c7" strokeWidth="1.5" />
        <circle cx="15" cy="9" r="3.5" fill="#f59e0b" fillOpacity="0.22" stroke="#d97706" strokeWidth="1.5" />
        <circle cx="12" cy="14.5" r="3.5" fill="#10b981" fillOpacity="0.22" stroke="#059669" strokeWidth="1.5" />
      </svg>
    );
  }

  // Generic crisp fallback code chip icon
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <path
        d="M8.5 8L4.5 12l4 4M15.5 8l4 4-4 4"
        stroke="#475569"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
