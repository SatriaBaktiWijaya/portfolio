import type { LocalizedText } from '@/context/LangContext';

export type ProjectPreviewKind =
  | 'riceguard'
  | 'speakmate'
  | 'field-shift'
  | 'ngelaprak'
  | 'etalase-pertanian'
  | 'kopi-loka';

export interface ProjectCollaborator {
  name: string;
  role?: LocalizedText;
  /** Optional GitHub handle (without @) used for profile link and avatar */
  github?: string;
}

export interface ProjectGalleryImage {
  src: string;
  alt: LocalizedText;
  caption?: LocalizedText;
}

export interface ProjectAdditionalSection {
  id: string;
  badge?: LocalizedText;
  title: LocalizedText;
  description: LocalizedText;
  points?: { en: string[]; id: string[] };
  images?: ProjectGalleryImage[];
}

export interface ProjectEntry {
  slug: string;
  title: string;
  year: string;
  featured?: boolean;
  previewKind: ProjectPreviewKind;
  category: LocalizedText;
  role: LocalizedText;
  cardTags: string[];
  cardHeadline: LocalizedText;
  cardSubline: LocalizedText;
  /** Short 3-6 word lead displayed directly under the project title */
  shortIntro: LocalizedText;
  tagline: LocalizedText;
  summary: LocalizedText;
  challenge: LocalizedText;
  solution: LocalizedText;
  highlights: { en: string[]; id: string[] };
  /** Optional extra story blocks (e.g. competitions, awards, exhibition photos) */
  additional?: ProjectAdditionalSection[];
  /** People who built the project together, with clickable GitHub links */
  collaborators?: ProjectCollaborator[];
  stack: string[];
  accentTint: string;
  media?: {
    video?: string;
    poster?: string;
  };
  links?: {
    live?: string;
    repo?: string;
  };
}

export const PROJECTS: ProjectEntry[] = [
  {
    slug: 'riceguard',
    title: 'RiceGuard',
    year: '2026',
    featured: true,
    previewKind: 'riceguard',
    category: {
      en: 'WebGIS & Food Security Analytics',
      id: 'WebGIS & Analitik Ketahanan Pangan',
    },
    role: {
      en: 'Full-Stack Web Developer',
      id: 'Full-Stack Web Developer',
    },
    cardTags: ['WebGIS', 'Full-Stack', 'Spatial Data'],
    cardHeadline: {
      en: 'National rice balance WebGIS',
      id: 'WebGIS neraca beras nasional',
    },
    cardSubline: {
      en: 'RiceGuard, national supply-demand allocation',
      id: 'RiceGuard, pemetaan alokasi surplus dan defisit',
    },
    shortIntro: {
      en: 'National rice balance WebGIS dashboard.',
      id: 'Dashboard WebGIS neraca beras nasional.',
    },
    tagline: {
      en: 'Provincial rice balance analytics and surplus-to-deficit allocation mapping across all 38 Indonesian provinces.',
      id: 'Analitik neraca beras nasional dan rekomendasi alokasi surplus ke defisit di 38 provinsi Indonesia.',
    },
    summary: {
      en: 'A WebGIS decision dashboard combining regional rice production versus consumption modeling with actionable inter-province distribution matching.',
      id: 'Dashboard WebGIS yang memadukan pemodelan produksi versus kebutuhan beras daerah dengan pencocokan distribusi antarprovinsi.',
    },
    challenge: {
      en: 'Provincial rice surplus and deficit figures are hard to interpret when locked inside static spreadsheets without spatial context or clear transport matching.',
      id: 'Angka surplus dan defisit beras antardaerah sulit dibaca jika hanya tersimpan dalam tabel statis tanpa konteks spasial dan pemetaan alokasi.',
    },
    solution: {
      en: 'Built an interactive Leaflet WebGIS frontend in React 19 + TypeScript + Tailwind v4 paired with a FastAPI + Pandas calculation core to score balances and visualize allocation paths.',
      id: 'Membangun frontend WebGIS interaktif berbasis Leaflet, React 19, TypeScript, dan Tailwind v4 yang terhubung dengan engine kalkulasi FastAPI + Pandas.',
    },
    highlights: {
      en: [
        'Covers all 38 Indonesian provinces in one unified balance view',
        'Matches surplus provinces to deficit targets with transparent scoring',
        'Type-safe API contract between FastAPI backend and React client',
      ],
      id: [
        'Mencakup 38 provinsi Indonesia dalam satu tampilan neraca terpadu',
        'Mencocokkan provinsi surplus dan defisit dengan kalkulasi transparan',
        'Kontrak API type-safe antara backend FastAPI dan frontend React',
      ],
    },
    stack: ['React 19', 'TypeScript', 'Vite', 'Tailwind CSS v4', 'Leaflet', 'FastAPI', 'Pandas'],
    collaborators: [
      {
        name: 'Satria Bakti Wijaya',
        role: { en: 'Full-Stack Developer', id: 'Full-Stack Developer' },
        github: 'SatriaBaktiWijaya',
      },
      {
        name: 'Bagas Alfanto',
        role: { en: 'Full-Stack Developer', id: 'Full-Stack Developer' },
        github: 'bagasalfanto',
      },
      {
        name: 'Serlin Aprilia',
        role: { en: 'Full-Stack Developer', id: 'Full-Stack Developer' },
        github: 'srlnapr',
      },
    ],
    accentTint: '#eef7ff',
    media: {
      video: '/media/riceguard.mp4',
      poster: '/media/riceguard.webp',
    },
    links: {
      live: 'https://riceguard-larp.vercel.app/',
      repo: 'https://github.com/bagasalfanto/riceguard',
    },
  },
  {
    slug: 'speakmate',
    title: 'SpeakMate',
    year: '2026',
    featured: true,
    previewKind: 'speakmate',
    category: {
      en: 'Real-Time Voice AI & Grammar Mentor',
      id: 'Mentor Suara AI & Grammar Real-Time',
    },
    role: {
      en: 'Creator & Full-Stack Developer',
      id: 'Kreator & Full-Stack Developer',
    },
    cardTags: ['Gemini Live', 'WebGL', 'Supabase'],
    cardHeadline: {
      en: 'Real-time voice & grammar mentor',
      id: 'Mentor suara & grammar real-time',
    },
    cardSubline: {
      en: 'SpeakMate, 6 live WebGL voice mentors',
      id: 'SpeakMate, 6 mentor suara WebGL interaktif',
    },
    shortIntro: {
      en: 'Real-time AI voice and grammar mentor.',
      id: 'Mentor suara dan grammar AI real-time.',
    },
    tagline: {
      en: 'Minimalist dark-mode real-time voice mentor with 6 interactive WebGL shader orbs and instant grammar feedback.',
      id: 'Mentor percakapan suara dark-mode minimalis dengan 6 orb shader WebGL dan koreksi grammar instan.',
    },
    summary: {
      en: 'A hands-free language practice studio powered by Gemini 4 Live WebSockets, Orbkit WebGL shaders, and Supabase Edge Functions for secure ephemeral voice sessions.',
      id: 'Studio latihan bicara hands-free berbasis Gemini 4 Live WebSocket, shader WebGL Orbkit, dan Supabase Edge Functions dengan token sesi sementara yang aman.',
    },
    challenge: {
      en: 'Practicing spoken English or interview responses alone rarely feels natural—text-only chatbots break conversational flow, while exposing live AI API keys on the client is unsafe for production web apps.',
      id: 'Berlatih berbicara bahasa Inggris atau wawancara sendiri sering terasa kaku jika hanya lewat chat teks, sementara memanggil API AI suara langsung dari browser berisiko membocorkan kunci API di produksi.',
    },
    solution: {
      en: 'Built a real-time bidirectional voice studio using Gemini 4 Live WebSockets paired with Gemini 3.5 Flash Lite for instant grammar corrections, 6 character-locked Orbkit WebGL mentor orbs, custom JD/outline scenarios, and 3 Supabase Edge Functions issuing ephemeral tokens with RLS-backed session history.',
      id: 'Membangun studio suara dua arah real-time berbasis WebSocket Gemini 4 Live yang dipadukan dengan Gemini 3.5 Flash Lite untuk koreksi grammar otomatis, 6 mentor orb WebGL Orbkit berkarakter ketat, skenario kustom dari dokumen, serta 3 Supabase Edge Functions untuk token sementara dan riwayat latihan tersinkron.',
    },
    highlights: {
      en: [
        '6 distinct voice mentors with custom Orbkit WebGL shaders and strict in-character topic guardrails',
        'Hands-free ID + EN bidirectional voice sessions with instant grammar correction bank and daily streaks',
        'Custom scenario uploads (.txt/.md or pasted Job Description / presentation outline) tailored per session',
        'Secure production architecture using Supabase Auth, RLS policies, and Edge ephemeral live tokens',
      ],
      id: [
        '6 mentor suara berkarakter dengan shader WebGL Orbkit unik dan guardrail topik yang ketat',
        'Sesi suara dua arah ID + EN hands-free dilengkapi bank koreksi grammar pribadi dan streak harian',
        'Unggah skenario kustom (.txt/.md atau tempel Job Description / outline presentasi) untuk latihan terarah',
        'Arsitektur produksi aman dengan Supabase Auth, kebijakan RLS, dan token sementara lewat Edge Functions',
      ],
    },
    collaborators: [
      {
        name: 'Satria Bakti Wijaya',
        role: { en: 'Creator & Full-Stack Developer', id: 'Kreator & Full-Stack Developer' },
        github: 'SatriaBaktiWijaya',
      },
    ],
    stack: ['React 19', 'TypeScript', 'Vite', 'Gemini Live', 'WebGL Shaders', 'Supabase', 'Motion', 'GSAP'],
    accentTint: '#eef2f7',
    media: {
      video: '/media/speakmate.mp4',
      poster: '/media/speakmate.webp',
    },
    links: {
      live: 'https://speakmate-eight.vercel.app',
      repo: 'https://github.com/SatriaBaktiWijaya/speakmate',
    },
  },
  {
    slug: 'rotasi',
    title: 'ROTASI',
    year: '2026',
    previewKind: 'field-shift',
    category: {
      en: 'NASA Space Apps Challenge 2026',
      id: 'NASA Space Apps Challenge 2026',
    },
    role: {
      en: 'Frontend & Data Visualization Developer',
      id: 'Frontend & Data Visualization Developer',
    },
    cardTags: ['NASA Space Apps', '3D WebGIS', 'Climate'],
    cardHeadline: {
      en: 'Satellite crop rotation engine',
      id: 'Rotasi tanaman berbasis satelit',
    },
    cardSubline: {
      en: 'ROTASI, climate-risk modeling in 3D',
      id: 'ROTASI, pemodelan risiko iklim 3D',
    },
    shortIntro: {
      en: '3D satellite crop rotation planner.',
      id: 'Perencana rotasi tanaman satelit 3D.',
    },
    tagline: {
      en: 'Adapting farms with NASA satellite data to compare crop rotation strategies under El Nino and La Nina risk.',
      id: 'Alat bantu keputusan rotasi tanaman berbasis data satelit NASA untuk menghadapi risiko iklim El Nino dan La Nina.',
    },
    summary: {
      en: 'A climate-aware crop rotation decision tool built for NASA Space Apps Challenge 2026, pairing 3D satellite farm plots with CVaR risk trade-offs and honest uncertainty disclosure.',
      id: 'Platform pendukung keputusan rotasi tanaman untuk NASA Space Apps Challenge 2026, memadukan poligon lahan 3D, skor risiko CVaR, dan transparansi batas ketidakpastian data.',
    },
    challenge: {
      en: 'NASA Earth observation datasets sit across dozens of portals at differing spatial resolutions and rarely translate into clear rotation trade-offs for farmers and field officers.',
      id: 'Dataset satelit NASA tersebar di banyak portal dengan resolusi spasial berbeda dan belum disajikan sebagai perbandingan rotasi tanaman yang praktis bagi penyuluh.',
    },
    solution: {
      en: 'Integrated NASA HLS 30m NDVI phenology, ECOSTRESS 70m water stress, and 25-year NASA POWER analogs inside a DeckGL + MapLibre GL 3D interface with an interactive Caution Slider.',
      id: 'Mengintegrasikan kurva fenologi NASA HLS 30m, indeks stres air ECOSTRESS 70m, dan analog iklim 25 tahun NASA POWER ke dalam peta 3D DeckGL + MapLibre GL dengan Caution Slider interaktif.',
    },
    highlights: {
      en: [
        'Compares baseline Padi-Padi-Bera against drought-resilient Mungbean and Sorghum rotations',
        'Live Caution Slider adjusts Pareto scoring via Conditional Value at Risk (CVaR)',
        'Explicit confidence level (HIGH/MODERATE/LOW) and data-gap provenance modal',
      ],
      id: [
        'Membandingkan pola Padi-Padi-Bera dengan rotasi Kacang Hijau dan Sorgum tahan kering',
        'Caution Slider mengubah bobot skor Pareto berbasis Conditional Value at Risk (CVaR)',
        'Menampilkan tingkat keyakinan data (HIGH/MODERATE/LOW) dan celah data secara jujur',
      ],
    },
    stack: ['React 19', 'TypeScript', 'Vite', 'DeckGL', 'MapLibre GL', 'Recharts', 'FastAPI', 'PostGIS'],
    collaborators: [
      {
        name: 'Satria Bakti Wijaya',
        role: { en: 'Frontend & Data Viz', id: 'Frontend & Visualisasi Data' },
        github: 'SatriaBaktiWijaya',
      },
      {
        name: 'Abu Abdirrahman Humaid Al-Atsary',
        role: { en: 'Backend & AI Engineer', id: 'Backend & AI Engineer' },
        github: 'hum4id',
      },
      {
        name: 'Serlin Aprilia',
        role: { en: 'Frontend & UX Developer', id: 'Frontend & UX Developer' },
        github: 'srlnapr',
      },
      {
        name: 'Rifki Nauval Dzaki',
        role: { en: 'Backend & Database', id: 'Backend & Basis Data' },
        github: 'RIfkiND',
      },
    ],
    accentTint: '#f0f9ff',
    media: {
      video: '/media/rotasi.mp4',
      poster: '/media/rotasi.webp',
    },
    links: {
      live: 'https://nasa-spaceapp-three.vercel.app/#workspace?field=banyumas-purwokerto-selatan-karangklesem-01&q=Karangklesem+Representative+Field',
      repo: 'https://github.com/TimSantai/nasa-spaceapp',
    },
  },
  {
    slug: 'ngelaprak',
    title: 'Ngelaprak',
    year: '2026',
    previewKind: 'ngelaprak',
    category: {
      en: 'Developer & Document Automation Tool',
      id: 'Otomasi Dokumen & Tooling Developer',
    },
    role: {
      en: 'Creator & Systems Developer',
      id: 'Kreator & Systems Developer',
    },
    cardTags: ['CLI Tool', 'Automation', 'Python'],
    cardHeadline: {
      en: 'Automated CS lab reports',
      id: 'Laporan praktikum otomatis',
    },
    cardSubline: {
      en: 'Ngelaprak, workspace to Word and PDF pipeline',
      id: 'Ngelaprak, konversi kode ke Word dan PDF',
    },
    shortIntro: {
      en: 'Automated CS lab report compiler.',
      id: 'Kompilator laporan praktikum informatika otomatis.',
    },
    tagline: {
      en: 'Automated computer science lab report pipeline compiling code, native IDE captures, and formatted Word/PDF outputs.',
      id: 'Pipeline otomatis penyusun laporan praktikum informatika lengkap dengan tangkapan layar IDE native dan ekspor Word/PDF.',
    },
    summary: {
      en: 'Turns scattered module briefs, source code, and templates into clean, structured .docx and .pdf lab reports with zero manual formatting.',
      id: 'Mengubah berkas modul, kode program, dan template yang tercecer menjadi laporan praktikum .docx dan .pdf yang terstruktur rapi secara otomatis.',
    },
    challenge: {
      en: 'Formatting weekly programming lab reports by hand wastes hours aligning code blocks, capturing IDE screenshots, and fixing inherited bold heading styles in Word.',
      id: 'Menyusun laporan praktikum pemrograman setiap minggu menyita waktu untuk merapikan potongan kode, screenshot IDE, dan style template Word yang sering berantakan.',
    },
    solution: {
      en: 'Built an autonomous workspace organizer and document compiler featuring native pixel-accurate IDE renderers (NetBeans, Code::Blocks, VS Code, DBeaver) and typography normalization.',
      id: 'Membangun auto-scaffold direktori kerja dan kompilator dokumen dengan renderer IDE native (NetBeans, Code::Blocks, VS Code, DBeaver) serta standarisasi tipografi otomatis.',
    },
    highlights: {
      en: [
        'Auto-detects course, module number, student metadata, and programming language',
        'Supports editor-crop and full-window native IDE captures without HTML mocks',
        'Exports ready-to-submit .docx and .pdf files adhering to existing templates',
      ],
      id: [
        'Deteksi mandiri mata kuliah, nomor modul, identitas mahasiswa, dan bahasa pemrograman',
        'Mendukung tangkapan editor maupun jendela IDE native penuh tanpa mock HTML',
        'Menghasilkan berkas .docx dan .pdf siap kumpul sesuai template asli',
      ],
    },
    stack: ['Python', 'python-docx', 'Native AST/GDI Renderers', 'PDF Pipeline', 'CLI'],
    collaborators: [
      {
        name: 'Satria Bakti Wijaya',
        role: { en: 'Creator & Developer', id: 'Kreator & Developer' },
        github: 'SatriaBaktiWijaya',
      },
      {
        name: 'Alexander Fritz Isaie',
        role: { en: 'Co-Contributor', id: 'Kontributor' },
        github: 'alexanderfrit',
      },
    ],
    accentTint: '#f5f6f8',
    media: {
      video: '/media/ngelaprak.mp4',
      poster: '/media/ngelaprak.webp',
    },
    links: {
      live: 'https://nge-laprak.vercel.app/',
      repo: 'https://github.com/SatriaBaktiWijaya/NgeLaprak',
    },
  },
  {
    slug: 'etalase-pertanian',
    title: 'Etalase Pertanian',
    year: '2025',
    previewKind: 'etalase-pertanian',
    category: {
      en: 'Agri-Commerce & Supply Matching',
      id: 'Etalase Digital & Pencocokan Panen',
    },
    role: {
      en: 'Frontend Developer',
      id: 'Frontend Developer',
    },
    cardTags: ['Laravel', 'Agri-Commerce', 'Livewire'],
    cardHeadline: {
      en: 'Direct harvest supply storefront',
      id: 'Etalase hasil panen presisi',
    },
    cardSubline: {
      en: 'Etalase Pertanian, direct harvest matching',
      id: 'Etalase Pertanian, katalog dan stok panen',
    },
    shortIntro: {
      en: 'Direct harvest storefront for farmers.',
      id: 'Etalase hasil panen langsung petani.',
    },
    tagline: {
      en: 'Precision harvest storefront connecting young farmers, HoReCa buyers, and cooperative admins in real time.',
      id: 'Etalase hasil panen presisi yang menghubungkan petani muda, pembeli HoReCa, dan admin koperasi secara real-time.',
    },
    summary: {
      en: 'Replaces fragmented paid WhatsApp broadcasts with a structured digital harvest catalog, buyer-farmer matching, and intra-supply stock exchange.',
      id: 'Menggantikan broadcast WhatsApp manual dengan katalog panen digital terstruktur, pencocokan permintaan HoReCa, dan bursa stok antarkelompok tani.',
    },
    challenge: {
      en: 'Young horticultural farmers struggled to reach consistent hospitality buyers without middlemen, while buyers lacked reliable regional harvest stock visibility.',
      id: 'Petani muda kesulitan menjangkau pembeli HoReCa secara langsung, sementara pembeli belum memiliki visibilitas stok panen per kecamatan yang rapi.',
    },
    solution: {
      en: 'Engineered a multi-role Laravel + Livewire + Tailwind CSS application with live chapter filtering, farmer self-service harvest updates, and cooperative oversight.',
      id: 'Merancang aplikasi multi-peran dengan Laravel, Livewire, dan Tailwind CSS lengkap dengan filter chapter daerah, input stok mandiri petani, dan pemantauan koperasi.',
    },
    highlights: {
      en: [
        'Three dedicated role workspaces: Young Farmer, HoReCa Buyer, and Co-op Admin',
        'Real-time Livewire filtering across regional chapters and harvest readiness',
        'Intra-farmer supply exchange to fulfill larger bulk hospitality orders',
      ],
      id: [
        'Tiga ruang kerja peran: Petani Muda, Pembeli Horeca, dan Admin Koperasi',
        'Filter real-time Livewire per chapter kecamatan dan status ketersediaan panen',
        'Bursa stok antarpetani untuk memenuhi pesanan partai besar HoReCa',
      ],
    },
    additional: [
      {
        id: 'krenova-banyumas',
        badge: {
          en: 'Finalist · Krenova Banyumas 2026',
          id: 'Finalis · Krenova Banyumas 2026',
        },
        title: {
          en: 'Krenova Kabupaten Banyumas 2026 Finalist',
          id: 'Finalis Lomba Krenova Kabupaten Banyumas 2026',
        },
        description: {
          en: 'ETAPE (Platform Digital Terintegrasi untuk Pendataan dan Pemetaan Potensi Produksi Pertanian Kabupaten Banyumas) was named a Finalist in the 2026 Banyumas Regional Innovation Competition (Krenova), certified by the Regent of Banyumas on November 18, 2026.',
          id: 'ETAPE (Platform Digital Terintegrasi untuk Pendataan dan Pemetaan Potensi Produksi Pertanian Kabupaten Banyumas) terpilih sebagai Finalis dalam Lomba Krenova Kabupaten Banyumas Tahun 2026 yang disahkan oleh Bupati Banyumas pada 18 November 2026.',
        },
        points: {
          en: [
            'Official Finalist Certificate No. 000.9.2/39.7/2026 signed by the Regent of Banyumas',
            'Recognized for integrated digital data collection and regional agricultural production mapping',
          ],
          id: [
            'Sertifikat Penghargaan Finalis Nomor 000.9.2/39.7/2026 dari Bupati Banyumas',
            'Diakui atas inovasi pendataan digital terintegrasi dan pemetaan potensi produksi pertanian Kabupaten Banyumas',
          ],
        },
        images: [
          {
            src: '/media/etape-krenova-certificate.webp',
            alt: {
              en: 'Official Krenova Kabupaten Banyumas 2026 Finalist Certificate for ETAPE',
              id: 'Sertifikat Penghargaan Finalis Lomba Krenova Kabupaten Banyumas Tahun 2026 untuk ETAPE',
            },
            caption: {
              en: 'Official Finalist Certificate — Lomba Krenova Kabupaten Banyumas 2026 (No. 000.9.2/39.7/2026).',
              id: 'Sertifikat Penghargaan Finalis Lomba Krenova Kabupaten Banyumas Tahun 2026 (No. 000.9.2/39.7/2026).',
            },
          },
        ],
      },
    ],
    collaborators: [
      {
        name: 'Satria Bakti Wijaya',
        role: { en: 'Frontend Developer', id: 'Frontend Developer' },
        github: 'SatriaBaktiWijaya',
      },
      {
        name: 'Hafiz Alwan Susilo',
        role: { en: 'Backend Developer', id: 'Backend Developer' },
        github: 'alwan9',
      },
      {
        name: 'Eko Rifki Setyawan',
        role: { en: 'UI/UX Designer', id: 'UI/UX Designer' },
        github: 'Ekorifki',
      },
      {
        name: 'Alexander Fritz Isaie',
        role: { en: 'Full-Stack Developer', id: 'Full-Stack Developer' },
        github: 'alexanderfrit',
      },
      {
        name: 'Rakha',
        role: { en: 'Frontend Developer', id: 'Frontend Developer' },
        github: 'Aulkhami',
      },
      {
        name: 'Reyner Atira Prasetyo',
        role: { en: 'Product Manager', id: 'Product Manager' },
        github: 'reyneratira',
      },
      {
        name: 'Abednego Dwi Septiadi',
        role: { en: 'Advisor & Team Lead', id: 'Pembimbing & Ketua Tim' },
      },
    ],
    stack: ['Laravel', 'Livewire', 'Vite', 'Tailwind CSS', 'Blade', 'Relational DB'],
    accentTint: '#f2f8f3',
    media: {
      video: '/media/etalase-pertanian.mp4',
      poster: '/media/etalase-pertanian.webp',
    },
    links: {
      live: 'https://etapebanyumas.id/',
    },
  },
  {
    slug: 'kopi-loka',
    title: 'Kopi Loka',
    year: '2025',
    previewKind: 'kopi-loka',
    category: {
      en: 'Artisanal Roastery & Cafe Experience',
      id: 'Pengalaman Digital Roastery & Kafe',
    },
    role: {
      en: 'Frontend Design Engineer',
      id: 'Frontend Design Engineer',
    },
    cardTags: ['Brand Web', 'Roastery', 'Interaction'],
    cardHeadline: {
      en: '24-hour coffee brand experience',
      id: 'Pengalaman web kedai kopi',
    },
    cardSubline: {
      en: 'Kopi Loka, specialty beans and cafe booking',
      id: 'Kopi Loka, profil sangrai dan reservasi meja',
    },
    shortIntro: {
      en: 'Specialty coffee roastery web experience.',
      id: 'Pengalaman web roastery kopi spesialti.',
    },
    tagline: {
      en: 'Specialty coffee roastery web experience built around origin transparency, roast profiles, and live cafe booking.',
      id: 'Pengalaman web roastery kopi spesialti dengan transparansi asal biji, profil sangrai, dan reservasi meja langsung.',
    },
    summary: {
      en: 'Brings the sensory warmth of an independent coffee roastery online through structured bean specs, real-time open status, and frictionless pickup pre-orders.',
      id: 'Menghadirkan karakter hangat roastery kopi independen secara digital melalui spesifikasi origin, status jam buka real-time, dan pre-order pickup.',
    },
    challenge: {
      en: 'Most local cafe websites hide menu prices, lack single-origin roast metadata for enthusiasts, and bury live opening hours inside Instagram highlights.',
      id: 'Banyak situs kafe lokal tidak mencantumkan harga menu, detail origin untuk penikmat kopi, dan jam operasional aktual secara jelas.',
    },
    solution: {
      en: 'Crafted an interactive tasting-note catalog with elevation, process method, and roast specs alongside an immediate table reservation and WhatsApp pre-order flow.',
      id: 'Menyusun katalog profil rasa interaktif lengkap dengan elevasi tanam, metode proses, serta alur reservasi meja dan pre-order WhatsApp yang ringkas.',
    },
    highlights: {
      en: [
        'Real-time local hours status indicator calculated from client time',
        'Technical origin transparency: altitude, processing method, and tasting spectrum',
        'Filterable menu and instant reservation or roasted-bean pickup flow',
      ],
      id: [
        'Indikator status jam operasional real-time berdasarkan waktu pengunjung',
        'Transparansi origin: elevasi mdpl, metode proses, dan spektrum rasa',
        'Menu terfilter serta alur reservasi meja dan pemesanan biji kopi yang ringkas',
      ],
    },
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Custom Motion', 'Design Tokens'],
    collaborators: [
      {
        name: 'Satria Bakti Wijaya',
        role: { en: 'Frontend Design Engineer', id: 'Frontend Design Engineer' },
        github: 'SatriaBaktiWijaya',
      },
    ],
    accentTint: '#fbf7f2',
    media: {
      video: '/media/kopi-loka.mp4',
      poster: '/media/kopi-loka.webp',
    },
    links: {
      live: 'https://kopi-loka.vercel.app/',
      repo: 'https://github.com/SatriaBaktiWijaya/kopi-loka',
    },
  },
];

export function getProjectBySlug(slug: string | undefined): ProjectEntry | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}
