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
      en: "I'm Satria — a Software Engineering student and full-stack web developer who enjoys turning complex data, maps, and ideas into calm, tactile interfaces.",
      id: 'Halo, saya Satria — mahasiswa Rekayasa Perangkat Lunak dan web developer yang senang mengubah data kompleks, peta spasial, dan ide jadi antarmuka yang rapi dan nyaman dipakai.',
    },
    outsideTitle: {
      en: 'Outside of code, you will usually find me:',
      id: 'Di luar urusan koding, biasanya saya lagi:',
    },
    outsideBullets: {
      en: [
        'co-leading campus developer sessions at GDGoC TUP',
        'lifting at the gym or playing badminton with friends',
        'hunting warm soto, sweet iced treats, and late-night games',
      ],
      id: [
        'bareng tim menggerakkan sesi komunitas developer di GDGoC TUP',
        'latihan rutin di gym atau main badminton bareng teman',
        'berburu soto hangat, es campur, dan mabar tipis malam hari',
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
              en: 'Co-leading campus developer direction, workshops, and student builds.',
              id: 'Membantu memimpin arah komunitas developer kampus, workshop, dan proyek mahasiswa.',
            },
          },
          {
            role: { en: 'Social Media Manager', id: 'Social Media Manager' },
            period: { en: '2025–2026', id: '2025–2026' },
            summary: {
              en: 'Handled community content strategy, event campaigns, and visual storytelling.',
              id: 'Mengelola strategi konten komunitas, kampanye acara, dan storytelling visual.',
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
          en: 'Studying software architecture, data structures, and shipping real team products.',
          id: 'Mendalami arsitektur perangkat lunak sambil membangun produk nyata bareng tim.',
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
          en: 'Built a direct-harvest storefront for Banyumas farmers & HoReCa buyers.',
          id: 'Membangun etalase panen langsung petani Banyumas & pembeli HoReCa.',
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
          en: 'Creating casual videos and storytelling content around the Groupy community.',
          id: 'Membuat video santai dan konten storytelling seputar komunitas Groupy.',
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
          en: 'Built web tools and managed Instagram & YouTube digital content with Kemenhub.',
          id: 'Membangun aplikasi web dan mengelola konten digital Instagram & YouTube bersama Kemenhub.',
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
        group: { en: 'Frontend & Motion', id: 'Frontend & Motion' },
        note: {
          en: 'Fast, responsive interfaces with crisp pixel & micro-interaction craft.',
          id: 'Antarmuka cepat dan responsif dengan detail piksel serta micro-interaction.',
        },
        items: ['React 19', 'TypeScript', 'Vite', 'Tailwind CSS v4', 'Motion', 'Canvas 2D', 'Lenis'],
      },
      {
        group: { en: 'Mapping & Visualization', id: 'Pemetaan & Visualisasi' },
        note: {
          en: 'Turning satellite data and regional numbers into readable maps.',
          id: 'Mengubah data satelit dan angka wilayah menjadi peta yang mudah dibaca.',
        },
        items: ['Leaflet', 'MapLibre GL', 'DeckGL', 'Recharts', 'PostGIS'],
      },
      {
        group: { en: 'Backend & Automation', id: 'Backend & Otomasi' },
        note: {
          en: 'Clean APIs, multi-role web apps, and scripts that save hours every week.',
          id: 'API rapi, aplikasi web multi-peran, dan skrip otomasi penghemat waktu.',
        },
        items: ['FastAPI', 'Laravel', 'Livewire', 'Python', 'Pandas', 'Supabase', 'CLI'],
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
