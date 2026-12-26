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

export interface ExperienceRoleStep {
  role: LocalizedText;
  period: LocalizedText;
  summary: LocalizedText;
}

export interface ToolkitItem {
  name: string;
  tag: LocalizedText;
  featured?: boolean;
}

export interface ToolkitGroup {
  id: string;
  index: string;
  group: LocalizedText;
  shortLabel: LocalizedText;
  items: ToolkitItem[];
}

export interface ExperienceItem {
  id: string;
  org: string;
  role?: LocalizedText;
  period?: LocalizedText;
  summary?: LocalizedText;
  /** Optional multi-role progression inside the same organization (newest first) */
  roles?: ExperienceRoleStep[];
  href?: string;
  logo: string;
  logoAlt: string;
}

export const PROFILE = {
  name: 'Satria',
  role: {
    en: 'Web Developer',
    id: 'Web Developer',
  },
  heroTitle: {
    en: 'Web Developer shipping with craft',
    id: 'Web Developer yang berkarya nyata',
  },
  heroBefore: {
    en: {
      line1: 'Web Developer',
      line2: 'shipping with craft',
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
        en: 'Craft backed by engineering',
        id: 'Antarmuka ditopang rekayasa nyata',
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
        en: 'Speed and accessibility first',
        id: 'Performa dan aksesibilitas utama',
      },
      description: {
        en: 'Self-hosted variable fonts, explicit media aspect ratios, keyboard navigation, and reduced-motion fallbacks belong in the first commit, not a cleanup sprint.',
        id: 'Font self-hosted, aspect ratio media yang pasti, navigasi keyboard, dan fallback reduced-motion dibangun sejak commit pertama, bukan menyusul belakangan.',
      },
    },
    {
      number: '04',
      title: {
        en: 'Built to ship complete',
        id: 'Tuntas dari awal sampai rilis',
      },
      description: {
        en: 'From React + Vite client builds to FastAPI APIs, Laravel storefronts, and automated Python document pipelines, I ship tools people can actually run.',
        id: 'Dari frontend React + Vite hingga API FastAPI, katalog Laravel, dan pipeline dokumen Python otomatis, fokus saya selalu mengirim produk yang siap dipakai.',
      },
    },
  ] as PrincipleItem[],
  about: {
    title: {
      en: 'A builder who sweats the details.',
      id: 'Membangun web yang jernih & terasa hidup.',
    },
    introLead: {
      en: "I'm Satria — Software Engineering student & web developer turning data, maps, and ideas into crisp interfaces.",
      id: 'Saya Satria — mahasiswa RPL & web developer yang mengubah data, peta, dan ide jadi antarmuka rapi.',
    },
    outsideTitle: {
      en: 'Outside of code:',
      id: 'Di luar koding:',
    },
    outsideBullets: {
      en: [
        'Co-leading GDGoC TUP',
        'Gym & badminton nights',
        'Soto, coffee & late-night games',
      ],
      id: [
        'Co-lead di GDGoC TUP',
        'Gym & main badminton',
        'Soto, kopi & mabar malam',
      ],
    },
    locationLine: {
      en: 'Based in Purwokerto, Indonesia — always happy to chat or build together.',
      id: 'Tinggal di Purwokerto, Indonesia — selalu terbuka buat ngobrol atau kolaborasi.',
    },
    experience: [
      {
        id: 'gdgoc',
        org: 'GDGoC TUP',
        href: 'https://gdgoctup.com/',
        logo: '/media/logos/gdgoc.png',
        logoAlt: 'GDGoC Telkom University Purwokerto logo',
        roles: [
          {
            role: { en: 'Co-Lead', id: 'Co-Lead' },
            period: { en: 'Now', id: 'Sekarang' },
            summary: {
              en: 'Campus dev community direction & workshops.',
              id: 'Arah komunitas developer kampus & workshop.',
            },
          },
          {
            role: { en: 'Social Media Manager', id: 'Social Media Manager' },
            period: { en: '2025–2026', id: '2025–2026' },
            summary: {
              en: 'Content strategy, campaigns & visual storytelling.',
              id: 'Strategi konten, kampanye & visual storytelling.',
            },
          },
        ],
      },
      {
        id: 'telkom',
        org: 'Telkom University Purwokerto',
        role: { en: 'Software Engineering', id: 'S1 Rekayasa Perangkat Lunak' },
        period: { en: 'Now', id: 'Sekarang' },
        summary: {
          en: 'Software architecture & collaborative product builds.',
          id: 'Arsitektur perangkat lunak & bangun produk bareng tim.',
        },
        href: 'https://bse-pwt.telkomuniversity.ac.id/',
        logo: '/media/logos/telkom.png',
        logoAlt: 'Telkom University logo',
      },
      {
        id: 'etape-krenova',
        org: 'ETAPE Banyumas',
        role: { en: 'Frontend · Krenova Finalist', id: 'Frontend · Finalis Krenova' },
        period: { en: '2025–2026', id: '2025–2026' },
        summary: {
          en: 'Direct-harvest storefront for local farmers.',
          id: 'Etalase panen langsung untuk petani Banyumas.',
        },
        href: '/work/etalase-pertanian',
        logo: '/media/logos/etape.svg',
        logoAlt: 'ETAPE Banyumas logo',
      },
      {
        id: 'groupy',
        org: 'Groupy',
        role: { en: 'Video & Content', id: 'Video & Konten' },
        period: { en: 'Now', id: 'Sekarang' },
        summary: {
          en: 'Short-form videos & community storytelling.',
          id: 'Video pendek & konten storytelling komunitas.',
        },
        href: 'https://groupy.id/home',
        logo: '/media/logos/groupy.png',
        logoAlt: 'Groupy logo',
      },
      {
        id: 'terminal-tidar',
        org: 'Terminal Tidar',
        role: {
          en: 'Full-Stack Dev & Social Media Manager',
          id: 'Full-Stack Dev & Social Media Manager',
        },
        period: { en: '2024–2025', id: '2024–2025' },
        summary: {
          en: 'Web tools & Instagram/YouTube content with Kemenhub.',
          id: 'Aplikasi web & konten Instagram/YouTube bersama Kemenhub.',
        },
        logo: '/media/logos/kemenhub.png',
        logoAlt: 'Kementerian Perhubungan RI logo',
      },
    ] as ExperienceItem[],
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
        id: 'frontend',
        index: '01',
        group: { en: 'Frontend & Motion', id: 'Frontend & Motion' },
        shortLabel: { en: 'Frontend', id: 'Frontend' },
        items: [
          { name: 'React 19', tag: { en: 'UI Framework', id: 'Framework UI' }, featured: true },
          { name: 'TypeScript', tag: { en: 'Type Safety', id: 'Type Safety' }, featured: true },
          { name: 'Vite', tag: { en: 'Build Tool', id: 'Build Tool' } },
          { name: 'Tailwind CSS', tag: { en: 'Styling', id: 'Styling' } },
          { name: 'Motion', tag: { en: 'Physics UI', id: 'Animasi UI' } },
          { name: 'GSAP', tag: { en: 'Timeline', id: 'Timeline' } },
          { name: 'Canvas 2D', tag: { en: 'Pixel Craft', id: 'Grafis Piksel' } },
          { name: 'Lenis', tag: { en: 'Smooth Scroll', id: 'Smooth Scroll' } },
        ],
      },
      {
        id: 'ai-workflow',
        index: '02',
        group: { en: 'AI & Workflow', id: 'AI & Workflow' },
        shortLabel: { en: 'AI & Tools', id: 'AI & Tools' },
        items: [
          { name: 'Antigravity', tag: { en: 'Agentic IDE', id: 'Agentic IDE' }, featured: true },
          { name: 'Claude Code', tag: { en: 'CLI Agent', id: 'Agen CLI' }, featured: true },
          { name: 'Gemini Live', tag: { en: 'Voice AI', id: 'Voice AI' } },
          { name: 'Figma', tag: { en: 'UI Design', id: 'Desain UI' } },
          { name: 'GitHub', tag: { en: 'Version Control', id: 'Git & Kolaborasi' } },
        ],
      },
      {
        id: 'mapping',
        index: '03',
        group: { en: 'Mapping & Data', id: 'Peta & Data' },
        shortLabel: { en: 'Mapping', id: 'Peta' },
        items: [
          { name: 'Leaflet', tag: { en: 'WebGIS', id: 'WebGIS' }, featured: true },
          { name: 'MapLibre GL', tag: { en: 'Vector Maps', id: 'Peta Vektor' } },
          { name: 'DeckGL', tag: { en: '3D Layers', id: 'Layer 3D' } },
          { name: 'Recharts', tag: { en: 'Analytics', id: 'Grafik Data' } },
          { name: 'PostGIS', tag: { en: 'Spatial DB', id: 'DB Spasial' } },
        ],
      },
      {
        id: 'backend',
        index: '04',
        group: { en: 'Backend & Systems', id: 'Backend & Sistem' },
        shortLabel: { en: 'Backend', id: 'Backend' },
        items: [
          { name: 'FastAPI', tag: { en: 'Python API', id: 'API Python' }, featured: true },
          { name: 'Laravel', tag: { en: 'Full-Stack', id: 'Full-Stack' } },
          { name: 'Livewire', tag: { en: 'Reactive PHP', id: 'PHP Reaktif' } },
          { name: 'Python', tag: { en: 'Automation', id: 'Otomasi' } },
          { name: 'Pandas', tag: { en: 'Data Prep', id: 'Olah Data' } },
          { name: 'Supabase', tag: { en: 'Postgres', id: 'Postgres' } },
          { name: 'CLI', tag: { en: 'Dev Tooling', id: 'Tooling CLI' } },
        ],
      },
    ] as ToolkitGroup[],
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
