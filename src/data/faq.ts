import type { LocalizedText } from '@/context/LangContext';

export interface FaqEntry {
  id: string;
  question: LocalizedText;
  answer: LocalizedText;
  actionLabel?: LocalizedText;
  actionTo?: string;
}

export const FAQ_ITEMS: FaqEntry[] = [
  {
    id: 'stack',
    question: {
      en: 'What stack do you prefer for new web products?',
      id: 'Stack apa yang paling kamu sukai untuk produk web baru?',
    },
    answer: {
      en: 'For interactive web apps, I reach for React 19, TypeScript, Vite, and Tailwind CSS v4. When a product needs heavy data processing or geospatial APIs, I pair it with FastAPI and PostGIS, or Laravel + Livewire for structured business workflows.',
      id: 'Untuk web interaktif, saya mengandalkan React 19, TypeScript, Vite, dan Tailwind CSS v4. Jika butuh pemrosesan data atau API geospasial, saya pasangkan dengan FastAPI dan PostGIS, atau Laravel + Livewire untuk alur bisnis terstruktur.',
    },
    actionLabel: { en: 'View full toolkit', id: 'Lihat daftar teknologi' },
    actionTo: '/about',
  },
  {
    id: 'riceguard-vs-rotasi',
    question: {
      en: 'How did RiceGuard and ROTASI differ technically?',
      id: 'Apa perbedaan teknis antara RiceGuard dan ROTASI?',
    },
    answer: {
      en: 'RiceGuard focuses on macro 38-province supply-demand allocation using Leaflet and a Pandas matching engine. ROTASI (Resilient Optimization Tool for Agro-Satellite Insights) was built for NASA Space Apps Challenge 2026 at farm-plot scale using DeckGL + MapLibre GL 3D extrusions and satellite time-series (HLS NDVI and ECOSTRESS).',
      id: 'RiceGuard berfokus pada alokasi surplus-defisit beras di 38 provinsi memakai Leaflet dan engine Pandas. ROTASI dibangun untuk NASA Space Apps Challenge 2026 di skala petak lahan menggunakan ekstrusi 3D DeckGL + MapLibre GL dan data deret waktu satelit NASA.',
    },
    actionLabel: { en: 'Open ROTASI case study', id: 'Buka studi kasus ROTASI' },
    actionTo: '/work/rotasi',
  },
  {
    id: 'craft',
    question: {
      en: 'Why build things like a pixel sky and visitor pass?',
      id: 'Kenapa repot membuat langit pixel dan kartu pengunjung di portofolio?',
    },
    answer: {
      en: 'Because a portfolio should demonstrate engineering craft directly in the browser, not just talk about it. The sky runs in pure Canvas 2D at 24fps, the visitor pass animates 14 Bézier-warped DOM strips, and text selection uses the native CSS Custom Highlight API.',
      id: 'Karena portofolio sebaiknya membuktikan kemampuan engineering langsung di browser. Langit ini dirender murni lewat Canvas 2D di 24fps, kartu pengunjung menganimasikan 14 strip Bézier, dan seleksi teks memanfaatkan CSS Custom Highlight API.',
    },
    actionLabel: { en: 'Try the Visitor Pass', id: 'Coba cetak Kartu Pengunjung' },
    actionTo: '/#contact',
  },
  {
    id: 'collaboration',
    question: {
      en: 'How do you usually collaborate with founders or teams?',
      id: 'Bagaimana pola kerjamu saat berkolaborasi dengan tim atau founder?',
    },
    answer: {
      en: 'I work best bridging design decisions and production code. We clarify the core user flow first, prototype the interactive feel early in the browser, and iterate rapidly with clean commits until it ships.',
      id: 'Saya paling efektif menjembatani keputusan desain dan kode produksi. Kita merapikan alur utama pengguna terlebih dahulu, membuat prototipe interaktif langsung di browser, lalu iterasi cepat sampai siap rilis.',
    },
    actionLabel: { en: 'Start a conversation', id: 'Mulai obrolan' },
    actionTo: '/#contact',
  },
  {
    id: 'availability',
    question: {
      en: 'Are you available for freelance or product roles?',
      id: 'Apakah kamu tersedia untuk proyek freelance atau tim produk?',
    },
    answer: {
      en: 'Yes. I am open to web development engagements, interactive frontend builds, and product collaborations, both remotely and in Indonesia.',
      id: 'Ya. Saya terbuka untuk proyek web development, pengembangan frontend interaktif, dan kolaborasi produk secara remote maupun di Indonesia.',
    },
    actionLabel: { en: 'Go to contact details', id: 'Ke bagian kontak' },
    actionTo: '/#contact',
  },
];
