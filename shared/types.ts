export type PaperId = 'classic' | 'roses' | 'starry' | 'postcard';

export type FilterId = 'natural' | 'bw-classic' | 'bw-silver' | 'bw-high' | 'bw-soft';

export type SongId = 'la-vie-en-rose' | 'clair-de-lune' | 'midnight-waltz' | 'silver-train';

export interface SongMeta {
  id: SongId;
  title: string;
  bpm: number;
  beatLabel: string;
  notes: number[];
}

export interface PaperMeta {
  id: PaperId;
  name: string;
  shortName: string;
  description: string;
}

export interface FilterMeta {
  id: FilterId;
  name: string;
  caption: string;
  cssFilter: string;
}

export interface StripSession {
  id: string;
  cityA?: string;
  cityB?: string | null;
  songId: SongId;
  paper: PaperId;
  filterA: FilterId;
  filterB: FilterId | null;
  framesA: string[];
  framesB: string[];
  status: 'waiting_for_friend' | 'completed';
  createdAt: string;
  completedAt: string | null;
}

export const SONGS: SongMeta[] = [
  {
    id: 'la-vie-en-rose',
    title: 'La Vie En Rose',
    bpm: 76,
    beatLabel: 'Beat 0:42',
    notes: [329.63, 392.0, 440.0, 493.88, 523.25, 493.88, 440.0, 392.0],
  },
  {
    id: 'clair-de-lune',
    title: 'Clair de Lune',
    bpm: 66,
    beatLabel: 'Beat 1:08',
    notes: [277.18, 329.63, 415.3, 493.88, 440.0, 415.3, 329.63, 277.18],
  },
  {
    id: 'midnight-waltz',
    title: 'Midnight Waltz',
    bpm: 84,
    beatLabel: 'Beat 0:54',
    notes: [293.66, 349.23, 440.0, 523.25, 493.88, 440.0, 349.23, 293.66],
  },
  {
    id: 'silver-train',
    title: 'Silver Gelatin Train',
    bpm: 92,
    beatLabel: 'Beat 0:36',
    notes: [261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 261.63],
  },
];

export const PAPERS: PaperMeta[] = [
  {
    id: 'classic',
    name: 'Classic Cream',
    shortName: 'Cream',
    description: 'Warm archival matte paper with subtle fiber grain',
  },
  {
    id: 'roses',
    name: 'Roses & Love',
    shortName: 'Roses',
    description: 'Pressed rose botanicals and handwritten script',
  },
  {
    id: 'starry',
    name: 'Starry Night',
    shortName: 'Starry',
    description: 'Indigo ink sky with silver-white celestial marks',
  },
  {
    id: 'postcard',
    name: 'Vintage Postcard',
    shortName: 'Letter',
    description: 'Aged airmail border and postmark stamps',
  },
];

export const FILTERS: FilterMeta[] = [
  {
    id: 'bw-classic',
    name: 'Classic Noir',
    caption: 'Classic Noir B&W',
    cssFilter: 'grayscale(100%) contrast(120%) brightness(102%)',
  },
  {
    id: 'bw-silver',
    name: 'Silver Gelatin',
    caption: 'Silver Gelatin B&W',
    cssFilter: 'grayscale(100%) contrast(105%) brightness(108%)',
  },
  {
    id: 'bw-high',
    name: 'High-Contrast 35mm',
    caption: 'High-Contrast 35mm B&W',
    cssFilter: 'grayscale(100%) contrast(145%) brightness(96%)',
  },
  {
    id: 'bw-soft',
    name: 'Soft Grain',
    caption: 'Soft Grain B&W',
    cssFilter: 'grayscale(100%) contrast(95%) brightness(106%)',
  },
];
