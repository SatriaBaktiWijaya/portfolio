import type { LocalizedText } from '@/context/LangContext';

export interface PrincipleItem {
  number: string;
  title: LocalizedText;
  description: LocalizedText;
}

export interface ContactLink {
  id: string;
  label: LocalizedText;
  handle: string;
  href: string | null;
  note?: LocalizedText;
}

export const PROFILE = {
  name: 'Satria',
  role: {
    en: 'Web Developer',
    id: 'Web Developer',
  },
  heroTitle: {
    en: 'Web Developer who ships with craft',
    id: 'Web Developer yang merancang dan mengeksekusi',
  },
  heroBefore: {
    en: {
      line1: 'Web Developer',
      line2: 'who ships with craft',
    },
    id: {
      line1: 'Web Developer',
      line2: 'yang berkarya nyata',
    },
  },
  heroAfter: {
    en: {
      lead: 'Satria',
      trail: 'builds',
      line2: 'software with vision',
    },
    id: {
      lead: 'Satria',
      trail: 'merancang',
      line2: 'produk penuh visi',
    },
  },
  heroSubtitle: {
    en: "I'm Satria. I build fast, thoughtful web applications from interactive React interfaces to spatial dashboards and full-stack systems.",
    id: 'Saya Satria. Saya membangun aplikasi web yang cepat dan terukur, mulai dari antarmuka React interaktif hingga dashboard spasial dan sistem full-stack.',
  },
  email: 'satriabaktiwijaya35@gmail.com',
  location: {
    en: 'Indonesia (Remote friendly)',
    id: 'Indonesia (Terbuka untuk remote)',
  },
  availability: {
    en: 'Open to web development projects and collaborations',
    id: 'Terbuka untuk proyek pengembangan web dan kolaborasi',
  },
  nav: {
    work: { en: 'Work', id: 'Karya' },
    about: { en: 'About', id: 'Tentang' },
    faq: { en: 'FAQ', id: 'Tanya' },
    cta: { en: "Let's talk", id: 'Hubungi saya' },
  },
  principles: [
    {
      number: '01',
      title: {
        en: 'Interface craft backed by real engineering',
        id: 'Kualitas antarmuka yang ditopang rekayasa nyata',
      },
      description: {
        en: 'Visual polish means little if data flows stall or layouts shift. I pair responsive typography and tactile motion with clean TypeScript architecture.',
        id: 'Estetika tidak cukup jika alur data lambat atau layout bergeser. Saya memadukan tipografi yang rapi dan motion yang responsif dengan arsitektur TypeScript yang bersih.',
      },
    },
    {
      number: '02',
      title: {
        en: 'Complex domains made legible',
        id: 'Menyederhanakan domain yang kompleks',
      },
      description: {
        en: 'Whether mapping 38-province rice balances or NASA satellite phenology curves, the goal is turning dense datasets into calm decisions.',
        id: 'Baik memetakan neraca beras 38 provinsi maupun kurva fenologi satelit NASA, tujuannya mengubah data padat menjadi keputusan yang mudah dipahami.',
      },
    },
    {
      number: '03',
      title: {
        en: 'Performance and accessibility as baseline',
        id: 'Performa dan aksesibilitas sebagai standar dasar',
      },
      description: {
        en: 'Self-hosted variable fonts, explicit media aspect ratios, keyboard navigation, and reduced-motion fallbacks belong in the first commit, not a cleanup sprint.',
        id: 'Font self-hosted, aspect ratio media yang pasti, navigasi keyboard, dan fallback reduced-motion dibangun sejak commit pertama, bukan menyusul belakangan.',
      },
    },
    {
      number: '04',
      title: {
        en: 'Built to ship end to end',
        id: 'Dibangun untuk tuntas dari hulu ke hilir',
      },
      description: {
        en: 'From React + Vite client builds to FastAPI APIs, Laravel storefronts, and automated Python document pipelines, I ship tools people can actually run.',
        id: 'Dari frontend React + Vite hingga API FastAPI, katalog Laravel, dan pipeline dokumen Python otomatis, fokus saya selalu mengirim produk yang siap dipakai.',
      },
    },
  ] as PrincipleItem[],
  about: {
    title: {
      en: 'Developer with a sharp eye for how software feels.',
      id: 'Developer yang peduli pada rasa dan kejelasan perangkat lunak.',
    },
    paragraphs: [
      {
        en: 'I focus on building web applications that feel effortless to navigate while solving concrete operational problems. Across my recent projects, I have worked on national food-security WebGIS analytics, NASA Space Apps climate decision tools, automated document tooling, agricultural marketplaces, and brand-led coffee experiences.',
        id: 'Saya berfokus membangun aplikasi web yang terasa nyaman digunakan sekaligus menyelesaikan masalah operasional nyata. Di beberapa proyek terakhir, saya mengerjakan WebGIS analitik ketahanan pangan nasional, alat bantu keputusan iklim untuk NASA Space Apps, otomasi dokumen praktikum, etalase pertanian, hingga situs roastery kopi spesialti.',
      },
      {
        en: 'On the frontend, I enjoy sweating the invisible details: custom Canvas 2D shaders and dithering, physics-driven UI transitions, clear keyboard focus states, and layout discipline that respects content hierarchy.',
        id: 'Di sisi frontend, saya senang memperhatikan detail yang sering luput: rendering Canvas 2D dan dithering kustom, transisi UI berbasis fisika, navigasi keyboard yang jelas, serta tata letak yang menjaga hierarki konten.',
      },
    ],
    toolkit: [
      {
        group: { en: 'Frontend & Motion', id: 'Frontend & Motion' },
        items: ['React 19', 'TypeScript', 'Vite', 'Tailwind CSS v4', 'Motion', 'Canvas 2D', 'Lenis'],
      },
      {
        group: { en: 'Mapping & Visualization', id: 'Pemetaan & Visualisasi' },
        items: ['Leaflet', 'MapLibre GL', 'DeckGL', 'Recharts', 'PostGIS'],
      },
      {
        group: { en: 'Backend & Tooling', id: 'Backend & Tooling' },
        items: ['FastAPI', 'Laravel', 'Livewire', 'Python', 'Supabase', 'SQLAlchemy'],
      },
    ],
  },
  contacts: [
    {
      id: 'github',
      label: { en: 'GitHub', id: 'GitHub' },
      handle: 'github.com/SatriaBaktiWijaya',
      href: 'https://github.com/SatriaBaktiWijaya',
    },
    {
      id: 'linkedin',
      label: { en: 'LinkedIn', id: 'LinkedIn' },
      handle: 'linkedin.com/in/satria (configure in profile.ts)',
      href: null, // TODO: Add your real LinkedIn URL
      note: { en: 'Coming soon: add your LinkedIn URL', id: 'Segera: isi URL LinkedIn Anda' },
    },
    {
      id: 'cal',
      label: { en: 'Call booking', id: 'Jadwalkan panggilan' },
      handle: 'Optional Cal.com / WhatsApp link',
      href: null, // TODO: Add your Cal.com or WhatsApp link
      note: { en: 'Coming soon: add booking link', id: 'Segera: isi tautan jadwal' },
    },
  ] as ContactLink[],
};
