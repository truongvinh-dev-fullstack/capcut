export type TrackType = 'image' | 'audio' | 'text';

export interface TimelineTrack {
  id: string;
  label: string;
  type: TrackType;
}

export interface TimelineClip {
  id: string;
  mediaId: string;
  trackId: string;
  title: string;
  type: TrackType;
  start: number;
  duration: number;
}

export interface Timeline {
  duration: number;
  tracks: TimelineTrack[];
  clips: TimelineClip[];
}
