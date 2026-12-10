export interface BeyondPhotoSlot {
  id: string;
  label: string;
  tag: string;
  caption: { en: string; id: string };
  src?: string;
  /** Desktop card dimensions in px for organic scrapbook proportions */
  width: number;
  height: number;
  /** Subtle vertical offset (px) to avoid mechanical uniformity */
  yJitter: number;
  /** Soft editorial placeholder palette until real photo is dropped in */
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
 * Drop real images into public/media/ and set `src: '/media/beyond-XX.webp'` to replace placeholders.
 */
export const BEYOND_PHOTOS: BeyondPhotoSlot[] = [
  {
    id: 'beyond-01',
    label: '01',
    tag: 'GDGoC TUP',
    caption: {
      en: 'Co-leading community sessions at GDG On Campus Telkom University Purwokerto.',
      id: 'Menjadi Co-Lead dan menggerakkan sesi komunitas di GDG On Campus Telkom University Purwokerto.',
    },
    width: 176,
    height: 224,
    yJitter: -10,
    tint: 'linear-gradient(160deg, #bae6fd 0%, #e0f2fe 50%, #f8fafc 100%)',
  },
  {
    id: 'beyond-02',
    label: '02',
    tag: 'Workshop',
    caption: {
      en: 'Hands-on web engineering workshops with student developers.',
      id: 'Workshop praktis pengembangan web bersama developer mahasiswa.',
    },
    width: 204,
    height: 142,
    yJitter: 14,
    tint: 'linear-gradient(135deg, #f1f5f9 0%, #dbeafe 100%)',
  },
  {
    id: 'beyond-03',
    label: '03',
    tag: 'SE Telkom',
    caption: {
      en: 'Software Engineering coursework, labs, and late-night project builds.',
      id: 'Perkuliahan S1 Software Engineering, praktikum, dan proyek bersama teman kampus.',
    },
    width: 184,
    height: 136,
    yJitter: -8,
    tint: 'linear-gradient(145deg, #e0f2fe 0%, #f1f5f9 100%)',
  },
  {
    id: 'beyond-04',
    label: '04',
    tag: 'Groupy Vid',
    caption: {
      en: 'Storyboarding and shooting short product videos around Groupy.',
      id: 'Menyusun konsep dan merekam video kreatif seputar Groupy.',
    },
    width: 174,
    height: 222,
    yJitter: 12,
    tint: 'linear-gradient(165deg, #dbeafe 0%, #ede9fe 52%, #f8fafc 100%)',
  },
  {
    id: 'beyond-05',
    label: '05',
    tag: 'On Set',
    caption: {
      en: 'Behind the camera capturing motion, pacing, and lighting.',
      id: 'Di balik kamera mengatur ritme, pencahayaan, dan framing video.',
    },
    width: 198,
    height: 138,
    yJitter: -12,
    tint: 'linear-gradient(135deg, #e2e8f0 0%, #f8fafc 100%)',
  },
  {
    id: 'beyond-06',
    label: '06',
    tag: 'Community',
    caption: {
      en: 'Sharing ideas and shipping demos with fellow campus builders.',
      id: 'Berbagi ide dan demo produk bareng sesama builder di kampus.',
    },
    width: 170,
    height: 206,
    yJitter: 8,
    tint: 'linear-gradient(155deg, #e0f2fe 0%, #dbeafe 100%)',
  },
  {
    id: 'beyond-07',
    label: '07',
    tag: 'Coffee Fuel',
    caption: {
      en: 'Quiet espresso sessions sketching interfaces and architecture.',
      id: 'Sesi ngopi santai sambil merancang antarmuka dan arsitektur sistem.',
    },
    width: 196,
    height: 136,
    yJitter: -14,
    tint: 'linear-gradient(135deg, #f8fafc 0%, #e0f2fe 100%)',
  },
  {
    id: 'beyond-08',
    label: '08',
    tag: 'Training',
    caption: {
      en: 'Resetting focus between sprints with consistent strength training.',
      id: 'Menjaga fokus dan stamina di sela sprint proyek lewat latihan rutin.',
    },
    width: 172,
    height: 214,
    yJitter: 10,
    tint: 'linear-gradient(160deg, #dbeafe 0%, #f1f5f9 100%)',
  },
  {
    id: 'beyond-09',
    label: '09',
    tag: 'Stage',
    caption: {
      en: 'Speaking and mentoring on frontend craft and shipping mindset.',
      id: 'Berbagi materi seputar frontend craft dan pola pikir mengeksekusi produk.',
    },
    width: 202,
    height: 140,
    yJitter: -6,
    tint: 'linear-gradient(135deg, #e0f2fe 0%, #eef2ff 100%)',
  },
  {
    id: 'beyond-10',
    label: '10',
    tag: 'Daily Notes',
    caption: {
      en: 'Snapshots from events, side quests, and nights out with the team.',
      id: 'Potongan momen dari event, eksperimen, dan kumpul bareng tim.',
    },
    width: 186,
    height: 134,
    yJitter: 12,
    tint: 'linear-gradient(145deg, #f1f5f9 0%, #e0f2fe 100%)',
  },
];
