import type { TrackType } from './timeline';

export type MediaKind = TrackType;

export interface MediaAsset {
  id: string;
  name: string;
  type: MediaKind;
  sourceUrl: string;
  path?: string;
  size: number;
  duration: number;
  importedAt: string;
}
