export type BeyondDepth = 'far' | 'mid' | 'near';

export interface BeyondPhotoSlot {
  id: string;
  label: string;
  tag: string;
  src?: string;
  depth: BeyondDepth;
  /** Desktop positioning & dimensions inside the 1280px collage stage */
  desktopClass: string;
  /** Soft editorial placeholder palette until real photo is dropped in */
  tint: string;
  featuredOnMobile?: boolean;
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
 * Collage slots surrounding the centered "Beyond work" copy.
 * Drop real images into public/media/ and set `src: '/media/beyond-XX.webp'` to replace placeholders.
 */
export const BEYOND_PHOTOS: BeyondPhotoSlot[] = [
  // Far depth tier (soft, distant, peeks behind top & outer edges)
  {
    id: 'beyond-01',
    label: '01',
    tag: 'Community',
    depth: 'far',
    desktopClass: 'left-[26%] top-[10%] w-[142px] h-[94px] rounded-[20px]',
    tint: 'linear-gradient(135deg, #e0f2fe 0%, #f1f5f9 100%)',
  },
  {
    id: 'beyond-02',
    label: '02',
    tag: 'Stage',
    depth: 'far',
    desktopClass: 'left-[45%] top-[2%] w-[124px] h-[142px] rounded-[22px]',
    tint: 'linear-gradient(155deg, #dbeafe 0%, #f8fafc 100%)',
  },
  {
    id: 'beyond-03',
    label: '03',
    tag: 'Studio',
    depth: 'far',
    desktopClass: 'right-[26%] top-[12%] w-[138px] h-[92px] rounded-[20px]',
    tint: 'linear-gradient(135deg, #f1f5f9 0%, #e0f2fe 100%)',
  },
  {
    id: 'beyond-04',
    label: '04',
    tag: 'Campus',
    depth: 'far',
    desktopClass: 'left-[13%] top-[20%] w-[148px] h-[112px] rounded-[22px]',
    tint: 'linear-gradient(145deg, #e2e8f0 0%, #f8fafc 100%)',
  },
  {
    id: 'beyond-05',
    label: '05',
    tag: 'Backstage',
    depth: 'far',
    desktopClass: 'right-[12%] top-[18%] w-[150px] h-[114px] rounded-[22px]',
    tint: 'linear-gradient(145deg, #e0f2fe 0%, #eef2ff 100%)',
  },

  // Mid depth tier (framing left & right flanks cleanly)
  {
    id: 'beyond-06',
    label: '06',
    tag: 'GDGoC TUP',
    depth: 'mid',
    desktopClass: 'left-[4%] top-[24%] w-[174px] h-[206px] rounded-[24px]',
    tint: 'linear-gradient(160deg, #dbeafe 0%, #e0f2fe 52%, #f8fafc 100%)',
    featuredOnMobile: true,
  },
  {
    id: 'beyond-07',
    label: '07',
    tag: 'Workshop',
    depth: 'mid',
    desktopClass: 'left-[2%] top-[53%] w-[186px] h-[138px] rounded-[24px]',
    tint: 'linear-gradient(135deg, #f1f5f9 0%, #dbeafe 100%)',
    featuredOnMobile: true,
  },
  {
    id: 'beyond-08',
    label: '08',
    tag: 'Groupy Vid',
    depth: 'mid',
    desktopClass: 'right-[4%] top-[24%] w-[176px] h-[196px] rounded-[24px]',
    tint: 'linear-gradient(155deg, #e0f2fe 0%, #ede9fe 100%)',
    featuredOnMobile: true,
  },
  {
    id: 'beyond-09',
    label: '09',
    tag: 'SE Telkom',
    depth: 'mid',
    desktopClass: 'right-[2%] top-[52%] w-[186px] h-[142px] rounded-[24px]',
    tint: 'linear-gradient(135deg, #f8fafc 0%, #dbeafe 100%)',
    featuredOnMobile: true,
  },

  // Foreground depth tier (crisp hero moments forming the lower U-arc)
  {
    id: 'beyond-10',
    label: '10',
    tag: 'Co-Lead',
    depth: 'near',
    desktopClass: 'left-[17%] bottom-[4%] w-[198px] h-[248px] rounded-[26px]',
    tint: 'linear-gradient(165deg, #bae6fd 0%, #e0f2fe 48%, #f8fafc 100%)',
    featuredOnMobile: true,
  },
  {
    id: 'beyond-11',
    label: '11',
    tag: 'Builders',
    depth: 'near',
    desktopClass: 'left-[35%] bottom-[9%] w-[184px] h-[126px] rounded-[24px]',
    tint: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
  },
  {
    id: 'beyond-12',
    label: '12',
    tag: 'On Set',
    depth: 'near',
    desktopClass: 'right-[33%] bottom-[6%] w-[194px] h-[134px] rounded-[24px]',
    tint: 'linear-gradient(135deg, #e0f2fe 0%, #f1f5f9 100%)',
  },
  {
    id: 'beyond-13',
    label: '13',
    tag: 'Daily Fuel',
    depth: 'near',
    desktopClass: 'right-[15%] bottom-[2%] w-[198px] h-[252px] rounded-[26px]',
    tint: 'linear-gradient(165deg, #dbeafe 0%, #f0f9ff 55%, #f8fafc 100%)',
    featuredOnMobile: true,
  },
];
