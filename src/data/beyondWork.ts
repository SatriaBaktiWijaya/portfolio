export interface BeyondPhotoSlot {
  id: string;
  label: string;
  tag: string;
  caption: { en: string; id: string };
  src?: string;
  video?: string;
  /** Desktop card dimensions in px for organic scrapbook proportions */
  width: number;
  height: number;
  /** Subtle vertical offset (px) to avoid mechanical uniformity */
  yJitter: number;
  /** Soft editorial placeholder palette shown while loading */
  tint: string;
}

export interface BeyondLinkItem {
  id: 'gdgoc' | 'telkom' | 'groupy';
  label: string;
  href: string;
}

export const BEYOND_LINKS: Record<BeyondLinkItem['id'], BeyondLinkItem> = {
  gdgoc: {
    id: 'gdgoc',
    label: 'GDGoC TUP',
    href: 'https://gdgoctup.com/',
  },
  telkom: {
    id: 'telkom',
    label: 'Telkom University',
    href: 'https://bse-pwt.telkomuniversity.ac.id/',
  },
  groupy: {
    id: 'groupy',
    label: 'Groupy',
    href: 'https://groupy.id/home',
  },
};

/**
 * 10 orbiting collage slots surrounding the centered "Beyond work" copy.
 * Media lives in public/media/beyond-XX.webp (+ beyond-01.mp4 trimmed clip).
 */
export const BEYOND_PHOTOS: BeyondPhotoSlot[] = [
  {
    id: 'beyond-01',
    label: '01',
    tag: 'On Stage',
    caption: {
      en: 'Presenting our software project live to visiting students at Telkom University Purwokerto.',
      id: 'Mempresentasikan proyek langsung di depan pengunjung pameran Telkom University Purwokerto.',
    },
    src: '/media/beyond-01.webp',
    video: '/media/beyond-01.mp4',
    width: 154,
    height: 236,
    yJitter: -10,
    tint: 'linear-gradient(160deg, #bae6fd 0%, #e0f2fe 50%, #f8fafc 100%)',
  },
  {
    id: 'beyond-02',
    label: '02',
    tag: 'GDGoC TUP',
    caption: {
      en: 'Building and leading campus developer sessions together with the GDGoC TUP crew.',
      id: 'Membangun dan menggerakkan sesi komunitas bersama tim GDGoC Telkom University Purwokerto.',
    },
    src: '/media/beyond-02.webp',
    width: 222,
    height: 130,
    yJitter: 14,
    tint: 'linear-gradient(135deg, #f1f5f9 0%, #dbeafe 100%)',
  },
  {
    id: 'beyond-03',
    label: '03',
    tag: 'SE Telkom',
    caption: {
      en: 'Software Engineering exhibition booth with lecturers and live product demos.',
      id: 'Booth pameran S1 Rekayasa Perangkat Lunak bersama dosen dan demo aplikasi langsung.',
    },
    src: '/media/beyond-03.webp',
    width: 198,
    height: 148,
    yJitter: -8,
    tint: 'linear-gradient(145deg, #e0f2fe 0%, #f1f5f9 100%)',
  },
  {
    id: 'beyond-04',
    label: '04',
    tag: 'Demo Day',
    caption: {
      en: 'Standing behind our laptop demo after shipping a build with friends.',
      id: 'Momen bangga di balik laptop demo setelah merilis proyek bareng teman.',
    },
    src: '/media/beyond-04.webp',
    width: 204,
    height: 138,
    yJitter: 10,
    tint: 'linear-gradient(165deg, #dbeafe 0%, #ede9fe 52%, #f8fafc 100%)',
  },
  {
    id: 'beyond-05',
    label: '05',
    tag: 'Training',
    caption: {
      en: 'Resetting focus between project sprints with consistent gym sessions.',
      id: 'Menjaga fokus dan stamina di sela sprint proyek lewat latihan rutin di gym.',
    },
    src: '/media/beyond-05.webp',
    width: 170,
    height: 224,
    yJitter: -12,
    tint: 'linear-gradient(135deg, #e2e8f0 0%, #f8fafc 100%)',
  },
  {
    id: 'beyond-06',
    label: '06',
    tag: 'Badminton',
    caption: {
      en: 'Court nights and quick laughs with friends after class.',
      id: 'Malam main badminton dan tawa bareng teman-teman setelah kuliah.',
    },
    src: '/media/beyond-06.webp',
    width: 168,
    height: 220,
    yJitter: 8,
    tint: 'linear-gradient(155deg, #e0f2fe 0%, #dbeafe 100%)',
  },
  {
    id: 'beyond-07',
    label: '07',
    tag: 'Soto Break',
    caption: {
      en: 'Mid-day fuel: warm soto, fried snacks, and iced tea around the table.',
      id: 'Isi tenaga tengah hari: soto hangat, gorengan, dan es teh rame-rame.',
    },
    src: '/media/beyond-07.webp',
    width: 198,
    height: 148,
    yJitter: -14,
    tint: 'linear-gradient(135deg, #f8fafc 0%, #e0f2fe 100%)',
  },
  {
    id: 'beyond-08',
    label: '08',
    tag: 'The Crew',
    caption: {
      en: 'Old friends, courtyard hangouts, and memories that keep things grounded.',
      id: 'Teman lama, kumpul di lapangan, dan momen sederhana yang selalu bikin pulang.',
    },
    src: '/media/beyond-08.webp',
    width: 170,
    height: 224,
    yJitter: 10,
    tint: 'linear-gradient(160deg, #dbeafe 0%, #f1f5f9 100%)',
  },
  {
    id: 'beyond-09',
    label: '09',
    tag: 'Off Hours',
    caption: {
      en: 'Late-night Valorant queues and rice plates when the terminal is closed.',
      id: 'Push rank Valorant malam hari ditemani sepiring nasi saat terminal sudah ditutup.',
    },
    src: '/media/beyond-09.webp',
    width: 168,
    height: 218,
    yJitter: -6,
    tint: 'linear-gradient(135deg, #e0f2fe 0%, #eef2ff 100%)',
  },
  {
    id: 'beyond-10',
    label: '10',
    tag: 'Es Campur',
    caption: {
      en: 'Sweet shaved-ice detour after a long afternoon out.',
      id: 'Mampir es campur manis buat pendinginan setelah sore yang panjang.',
    },
    src: '/media/beyond-10.webp',
    width: 168,
    height: 218,
    yJitter: 12,
    tint: 'linear-gradient(145deg, #f1f5f9 0%, #e0f2fe 100%)',
  },
];
