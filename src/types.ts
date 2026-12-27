export type AppScreen =
  | 'home'
  | 'templates'
  | 'permission'
  | 'camera'
  | 'review'
  | 'result'
  | 'gallery';

export type FilterId = 'asli' | 'hangat' | 'bw';

export type SlotCount = 2 | 3 | 4 | 5;

export type LayoutKind =
  | 'film-about'
  | 'dual-fool'
  | 'gallery-card'
  | 'red-string-polaroid'
  | 'double-strip-vinyl'
  | 'just-another-day';

export interface FrameOption {
  id: string;
  name: string;
  bg: string;
  text: string;
  muted: string;
  border: string;
  slotBg: string;
}

export interface FilterOption {
  id: FilterId;
  name: string;
  description: string;
  cssFilter: string;
}

export interface StripTemplate {
  id: string;
  name: string;
  tagline: string;
  slotCount: SlotCount;
  layout: LayoutKind;
  defaultFilter: FilterId;
  defaultFrameId: string;
  sampleIndices: number[];
  showDateStamp: boolean;
  footerLabel: string;
  supportsDoubleSheet?: boolean;
  badge?: string;
}

export interface SavedStrip {
  id: string;
  createdAt: number;
  templateId: string;
  templateName: string;
  slotCount: SlotCount;
  filterId: FilterId;
  frameId: string;
  dataUrl: string;
}
