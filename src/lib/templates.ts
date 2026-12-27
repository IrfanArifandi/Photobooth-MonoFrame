import sample1 from '../assets/sample-1.jpg';
import sample2 from '../assets/sample-2.jpg';
import sample3 from '../assets/sample-3.jpg';
import sample4 from '../assets/sample-4.jpg';
import sample5 from '../assets/sample-5.jpg';
import sample6 from '../assets/sample-6.jpg';
import type { FilterId, FilterOption, FrameOption, StripTemplate } from '../types';

export const SAMPLE_PHOTOS = [
  sample1,
  sample2,
  sample3,
  sample4,
  sample5,
  sample6,
] as const;

export const FILTERS: FilterOption[] = [
  {
    id: 'asli',
    name: 'Asli',
    description: 'Warna natural dari kamera',
    cssFilter: 'none',
  },
  {
    id: 'hangat',
    name: 'Hangat',
    description: 'Nuansa film analog sore',
    cssFilter: 'sepia(0.22) saturate(1.12) contrast(1.04) brightness(1.02)',
  },
  {
    id: 'bw',
    name: 'Hitam-putih',
    description: 'Monokrom kontras lembut',
    cssFilter: 'grayscale(1) contrast(1.16) brightness(1.02)',
  },
];

export const FRAMES: FrameOption[] = [
  {
    id: 'gelap',
    name: 'Film Gelap',
    bg: '#111216',
    text: '#F3F5FA',
    muted: '#9BA1B5',
    border: '#2B2E38',
    slotBg: '#1D1F26',
  },
  {
    id: 'burgundy',
    name: 'Merah Wine',
    bg: '#5B141A',
    text: '#FAF2E4',
    muted: '#D7C0B8',
    border: '#7A242B',
    slotBg: '#2F0A0D',
  },
  {
    id: 'krem',
    name: 'Krem Hangat',
    bg: '#FAF2E4',
    text: '#5B141A',
    muted: '#7B6958',
    border: '#E5D8C3',
    slotBg: '#EAE0CE',
  },
  {
    id: 'galeri-putih',
    name: 'Putih Galeri',
    bg: '#F4F5F7',
    text: '#1D1F26',
    muted: '#7A7E8C',
    border: '#E0E3EA',
    slotBg: '#E4E7EE',
  },
  {
    id: 'koran',
    name: 'Kertas Koran',
    bg: '#ECE9E1',
    text: '#19191B',
    muted: '#66645F',
    border: '#D5D1C7',
    slotBg: '#DCD8CE',
  },
];

/**
 * 6 templates sourced from folder "tamplate photobooth":
 * 1. About You      (tamplate 1) — B&W 35mm film strip over newspaper & vinyl collage (4 foto)
 * 2. Fool For You   (tamplate 2) — Dual tilted burgundy + cream strips over B&W wall (3 foto)
 * 3. Galeri Semua   (tamplate 3) — Floating iOS Tahun/Bulan/Semua cards with pop-out (2 foto)
 * 4. Red String     (tamplate 4) — Vintage scrapbook polaroids connected with red yarn & pins (4 foto)
 * 5. Double Strip   (tamplate 5) — Side-by-side 2x4 studio strip with vinyl & kiss stamp (4 foto)
 * 6. Another Day    (tamplate 6) — Clipped cards over blurred room with pop-out foreground (3 foto)
 */
export const STRIP_TEMPLATES: StripTemplate[] = [
  {
    id: 'about-you',
    name: 'About You',
    tagline: 'Strip film 35mm hitam-putih di atas kolase koran & piringan vinyl.',
    slotCount: 4,
    layout: 'film-about',
    defaultFilter: 'bw',
    defaultFrameId: 'gelap',
    sampleIndices: [0, 3, 2, 5],
    showDateStamp: true,
    footerLabel: 'Click It',
    badge: 'Film 35mm',
  },
  {
    id: 'fool-for-you',
    name: 'Fool For You',
    tagline: 'Dua strip miring burgundy & krem dengan kode gelombang musik.',
    slotCount: 3,
    layout: 'dual-fool',
    defaultFilter: 'asli',
    defaultFrameId: 'burgundy',
    sampleIndices: [3, 0, 5],
    showDateStamp: true,
    footerLabel: 'MONOFRAME GROUP',
    badge: 'Dual Strip',
  },
  {
    id: 'galeri-semua',
    name: 'Galeri Semua',
    tagline: 'Dua kartu foto melayang ala galeri Tahun · Bulan · Semua dengan efek pop-out.',
    slotCount: 2,
    layout: 'gallery-card',
    defaultFilter: 'asli',
    defaultFrameId: 'galeri-putih',
    sampleIndices: [5, 0],
    showDateStamp: false,
    footerLabel: 'Love',
    badge: 'Pop-out',
  },
  {
    id: 'red-string',
    name: 'Red String',
    tagline: 'Lima bingkai polaroid & kartu vintage di papan kliping, terhubung benang merah.',
    slotCount: 5,
    layout: 'red-string-polaroid',
    defaultFilter: 'hangat',
    defaultFrameId: 'krem',
    sampleIndices: [0, 2, 3, 1, 5],
    showDateStamp: true,
    footerLabel: 'last forever',
    badge: 'Vintage',
  },
  {
    id: 'double-strip',
    name: 'Double Strip',
    tagline: 'Strip studio rangkap 2x4 dengan aksen piringan vinyl, klip kertas & cap bibir.',
    slotCount: 4,
    layout: 'double-strip-vinyl',
    defaultFilter: 'asli',
    defaultFrameId: 'burgundy',
    sampleIndices: [5, 0, 3, 2],
    showDateStamp: false,
    footerLabel: 'OURstudio',
    supportsDoubleSheet: true,
    badge: 'Rangkap 2',
  },
  {
    id: 'another-day',
    name: 'Another Day',
    tagline: 'Tiga kartu jepitan klip di atas latar blur dengan subjek pop-out di depan.',
    slotCount: 3,
    layout: 'just-another-day',
    defaultFilter: 'asli',
    defaultFrameId: 'galeri-putih',
    sampleIndices: [0, 3, 5],
    showDateStamp: false,
    footerLabel: 'with the squad',
    badge: 'Scrapbook',
  },
];

export function getFilterById(id: FilterId): FilterOption {
  return FILTERS.find((f) => f.id === id) ?? FILTERS[0];
}

export function getFrameById(id: string): FrameOption {
  return FRAMES.find((f) => f.id === id) ?? FRAMES[0];
}

export function getTemplateById(id: string): StripTemplate {
  return STRIP_TEMPLATES.find((t) => t.id === id) ?? STRIP_TEMPLATES[0];
}

export function formatIndonesianDate(timestamp = Date.now()): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
      .format(new Date(timestamp))
      .toUpperCase();
  } catch {
    return new Date(timestamp).toISOString().slice(0, 10);
  }
}
