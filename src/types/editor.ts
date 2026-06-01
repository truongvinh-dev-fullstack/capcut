export type AspectRatio = '16:9' | '9:16' | '1:1' | '4:3';

export type MediaItemType = 'image' | 'audio' | 'text';

export type MediaSourceKind = 'local-file' | 'project-asset' | 'generated';

export type TrackType = 'image' | 'audio' | 'text' | 'mixed';

export type ExportFormat = 'mp4' | 'mov' | 'webm';

export type ExportQuality = 'draft-720p' | 'youtube-1080p' | 'youtube-4k';

export type VideoCodec = 'libx264' | 'libx265' | 'vp9';

export type AudioCodec = 'aac' | 'mp3' | 'opus';

export type JsonPrimitive = string | number | boolean | null;

export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];

export interface JsonObject {
  [key: string]: JsonValue;
}

export interface MediaItemBase {
  id: string;
  type: MediaItemType;
  name: string;
  sourceKind: MediaSourceKind;
  source: string;
  duration: number;
  importedAt: string;
  metadata?: JsonObject;
}

export interface ImageMediaItem extends MediaItemBase {
  type: 'image';
  width: number;
  height: number;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' | string;
}

export interface AudioMediaItem extends MediaItemBase {
  type: 'audio';
  sampleRate?: number;
  channels?: number;
  mimeType: 'audio/mpeg' | 'audio/wav' | 'audio/ogg' | 'audio/mp4' | string;
}

export interface TextMediaItem extends MediaItemBase {
  type: 'text';
  sourceKind: 'generated';
  text: string;
  fontFamily: string;
  fontSize: number;
}

export type MediaItem = ImageMediaItem | AudioMediaItem | TextMediaItem;

export interface ClipEffect {
  id: string;
  type:
    | 'ken-burns'
    | 'fade-in'
    | 'fade-out'
    | 'zoom'
    | 'zoom-in'
    | 'zoom-out'
    | 'slow-zoom'
    | 'pan'
    | 'pan-down'
    | 'webtoon-scroll-down'
    | 'panel-focus'
    | 'color-adjust'
    | 'volume';
  enabled: boolean;
  startTime: number;
  duration: number;
  parameters: JsonObject;
}

export interface ClipBase {
  id: string;
  trackId: string;
  mediaItemId?: string;
  name: string;
  startTime: number;
  duration: number;
  trimStart: number;
  trimEnd: number;
  opacity: number;
  locked: boolean;
  muted: boolean;
  effects: ClipEffect[];
}

export interface ImageClip extends ClipBase {
  type: 'image';
  mediaItemId: string;
  caption?: string;
  fit: 'contain' | 'cover' | 'stretch';
  position: {
    x: number;
    y: number;
  };
  scale: number;
  rotation: number;
}

export interface AudioClip extends ClipBase {
  type: 'audio';
  mediaItemId: string;
  isBackgroundMusic: boolean;
  volume: number;
  fadeIn: number;
  fadeOut: number;
  waveformColor: string;
}

export interface TextClip extends ClipBase {
  type: 'text';
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: 'normal' | 'medium' | 'bold';
  color: string;
  backgroundColor?: string;
  align: 'left' | 'center' | 'right';
  position: {
    x: number;
    y: number;
  };
}

export type Clip = ImageClip | AudioClip | TextClip;

export interface Track {
  id: string;
  type: TrackType;
  name: string;
  order: number;
  height: number;
  locked: boolean;
  muted: boolean;
  visible: boolean;
  clips: Clip[];
}

export interface ExportSettings {
  format: Extract<ExportFormat, 'mp4'>;
  quality: Extract<ExportQuality, 'draft-720p' | 'youtube-1080p'>;
  videoCodec: Extract<VideoCodec, 'libx264'>;
  audioCodec: Extract<AudioCodec, 'aac'>;
  fps?: 24 | 30 | 60;
  resolution?: '1280x720' | '1920x1080' | '1080x1920' | '3840x2160';
  bitrate?: string;
}

export interface Project {
  id: string;
  schemaVersion: 1;
  name: string;
  description?: string;
  aspectRatio: AspectRatio;
  fps: 24 | 30 | 60;
  resolution: {
    width: number;
    height: number;
  };
  duration: number;
  mediaItems: MediaItem[];
  tracks: Track[];
  exportSettings: ExportSettings;
  createdAt: string;
  updatedAt: string;
  metadata?: JsonObject;
}

export const sampleProject: Project = {
  id: 'sample-manga-review-project',
  schemaVersion: 1,
  name: 'Sample Manga Review Episode',
  description: 'JSON-safe sample project for testing editor state and UI wiring.',
  aspectRatio: '16:9',
  fps: 30,
  resolution: {
    width: 1920,
    height: 1080,
  },
  duration: 24,
  mediaItems: [
    {
      id: 'media-cover-panel',
      type: 'image',
      name: 'chapter-cover.png',
      sourceKind: 'project-asset',
      source: 'assets/chapter-cover.png',
      duration: 6,
      importedAt: '2026-06-01T00:00:00.000Z',
      width: 1920,
      height: 1080,
      mimeType: 'image/png',
    },
    {
      id: 'media-reaction-panel',
      type: 'image',
      name: 'reaction-panel.png',
      sourceKind: 'project-asset',
      source: 'assets/reaction-panel.png',
      duration: 6,
      importedAt: '2026-06-01T00:00:00.000Z',
      width: 1920,
      height: 1080,
      mimeType: 'image/png',
    },
    {
      id: 'media-voiceover',
      type: 'audio',
      name: 'voiceover.wav',
      sourceKind: 'project-asset',
      source: 'assets/voiceover.wav',
      duration: 24,
      importedAt: '2026-06-01T00:00:00.000Z',
      sampleRate: 48000,
      channels: 2,
      mimeType: 'audio/wav',
    },
    {
      id: 'media-title-text',
      type: 'text',
      name: 'Episode title',
      sourceKind: 'generated',
      source: 'generated/title',
      duration: 4,
      importedAt: '2026-06-01T00:00:00.000Z',
      text: 'Hidden Power Revealed',
      fontFamily: 'Inter',
      fontSize: 64,
    },
  ],
  tracks: [
    {
      id: 'track-images',
      type: 'image',
      name: 'Image Track',
      order: 1,
      height: 72,
      locked: false,
      muted: false,
      visible: true,
      clips: [
        {
          id: 'clip-cover-panel',
          type: 'image',
          trackId: 'track-images',
          mediaItemId: 'media-cover-panel',
          name: 'Chapter cover',
          startTime: 0,
          duration: 6,
          trimStart: 0,
          trimEnd: 0,
          opacity: 1,
          locked: false,
          muted: false,
          caption: '',
          effects: [
            {
              id: 'effect-cover-zoom',
              type: 'ken-burns',
              enabled: true,
              startTime: 0,
              duration: 6,
              parameters: {
                fromScale: 1,
                toScale: 1.08,
                direction: 'center',
              },
            },
          ],
          fit: 'contain',
          position: { x: 0.5, y: 0.5 },
          scale: 1,
          rotation: 0,
        },
        {
          id: 'clip-reaction-panel',
          type: 'image',
          trackId: 'track-images',
          mediaItemId: 'media-reaction-panel',
          name: 'Reaction panel',
          startTime: 6,
          duration: 6,
          trimStart: 0,
          trimEnd: 0,
          opacity: 1,
          locked: false,
          muted: false,
          caption: '',
          effects: [],
          fit: 'contain',
          position: { x: 0.5, y: 0.5 },
          scale: 1,
          rotation: 0,
        },
      ],
    },
    {
      id: 'track-text',
      type: 'text',
      name: 'Text Track',
      order: 3,
      height: 64,
      locked: false,
      muted: false,
      visible: true,
      clips: [
        {
          id: 'clip-title-text',
          type: 'text',
          trackId: 'track-text',
          mediaItemId: 'media-title-text',
          name: 'Opening title',
          startTime: 0.5,
          duration: 4,
          trimStart: 0,
          trimEnd: 0,
          opacity: 1,
          locked: false,
          muted: false,
          effects: [
            {
              id: 'effect-title-fade-in',
              type: 'fade-in',
              enabled: true,
              startTime: 0,
              duration: 0.4,
              parameters: {},
            },
          ],
          text: 'Hidden Power Revealed',
          fontFamily: 'Inter',
          fontSize: 64,
          fontWeight: 'bold',
          color: '#ffffff',
          backgroundColor: 'rgba(0,0,0,0.55)',
          align: 'center',
          position: { x: 0.5, y: 0.82 },
        },
      ],
    },
    {
      id: 'track-voiceover',
      type: 'audio',
      name: 'Audio Track',
      order: 2,
      height: 72,
      locked: false,
      muted: false,
      visible: true,
      clips: [
        {
          id: 'clip-voiceover',
          type: 'audio',
          trackId: 'track-voiceover',
          mediaItemId: 'media-voiceover',
          name: 'Main narration',
          startTime: 0,
          duration: 24,
          trimStart: 0,
          trimEnd: 0,
          opacity: 1,
          locked: false,
          muted: false,
          isBackgroundMusic: false,
          effects: [
            {
              id: 'effect-voice-volume',
              type: 'volume',
              enabled: true,
              startTime: 0,
              duration: 24,
              parameters: {
                gainDb: 0,
              },
            },
          ],
          volume: 1,
          fadeIn: 0.25,
          fadeOut: 0.5,
          waveformColor: '#d18552',
        },
      ],
    },
  ],
  exportSettings: {
    format: 'mp4',
    quality: 'youtube-1080p',
    videoCodec: 'libx264',
    audioCodec: 'aac',
    fps: 30,
    resolution: '1920x1080',
    bitrate: '12M',
  },
  createdAt: '2026-06-01T00:00:00.000Z',
  updatedAt: '2026-06-01T00:00:00.000Z',
  metadata: {
    targetPlatform: 'YouTube',
    workflow: 'manga-review',
  },
};
