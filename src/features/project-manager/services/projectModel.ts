import type { AspectRatio, Clip, MediaItem, MediaSourceKind, Project, Track } from '../../../types';

export interface CreateProjectInput {
  name?: string;
  aspectRatio?: AspectRatio;
  width?: number;
  height?: number;
}

export function createProject(input: CreateProjectInput = {}): Project {
  const now = new Date().toISOString();
  const aspectRatio = input.aspectRatio ?? '16:9';
  const width = input.width ?? (aspectRatio === '9:16' ? 1080 : 1920);
  const height = input.height ?? (aspectRatio === '9:16' ? 1920 : 1080);

  return {
    id: crypto.randomUUID(),
    schemaVersion: 1,
    name: input.name ?? 'Untitled Manga Review',
    aspectRatio,
    fps: 30,
    resolution: {
      width,
      height,
    },
    duration: 0,
    mediaItems: [],
    tracks: createDefaultTracks(),
    exportSettings: {
      format: 'mp4',
      quality: 'youtube-1080p',
      videoCodec: 'libx264',
      audioCodec: 'aac',
      fps: 30,
      resolution: width === 1280 ? '1280x720' : '1920x1080',
      bitrate: '12M',
    },
    createdAt: now,
    updatedAt: now,
  };
}

export function saveProjectToJson(project: Project) {
  return JSON.stringify(project, null, 2);
}

export function parseProjectJson(json: string): Project {
  let parsedProject: unknown;

  try {
    parsedProject = JSON.parse(json) as unknown;
  } catch {
    throw new Error('Invalid project JSON: file is not valid JSON.');
  }

  if (!parsedProject || typeof parsedProject !== 'object') {
    throw new Error('Invalid project JSON: root value must be an object.');
  }

  return normalizeProject(parsedProject);
}

export function createDefaultTracks(): Track[] {
  return [
    {
      id: 'track-images',
      type: 'image',
      name: 'Image Track',
      order: 1,
      height: 72,
      locked: false,
      muted: false,
      visible: true,
      clips: [],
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
      clips: [],
    },
    {
      id: 'track-audio',
      type: 'audio',
      name: 'Audio Track',
      order: 2,
      height: 72,
      locked: false,
      muted: false,
      visible: true,
      clips: [],
    },
  ];
}

function normalizeProject(value: unknown): Project {
  // TODO: Replace this permissive normalizer with schema-versioned migrations before adding more project versions.
  const source = value as Partial<Project>;
  const fallback = createProject({
    aspectRatio: isAspectRatio(source.aspectRatio) ? source.aspectRatio : '16:9',
    name: typeof source.name === 'string' && source.name.trim() ? source.name : 'Imported Project',
  });
  const resolution = typeof source.resolution === 'object' && source.resolution
    ? source.resolution
    : fallback.resolution;

  return {
    ...fallback,
    id: typeof source.id === 'string' && source.id ? source.id : fallback.id,
    schemaVersion: 1,
    name: typeof source.name === 'string' && source.name.trim() ? source.name : fallback.name,
    description: typeof source.description === 'string' ? source.description : fallback.description,
    aspectRatio: isAspectRatio(source.aspectRatio) ? source.aspectRatio : fallback.aspectRatio,
    fps: isFps(source.fps) ? source.fps : fallback.fps,
    resolution: {
      width: positiveNumber(resolution.width, fallback.resolution.width),
      height: positiveNumber(resolution.height, fallback.resolution.height),
    },
    duration: positiveNumber(source.duration, fallback.duration),
    mediaItems: Array.isArray(source.mediaItems) ? source.mediaItems.flatMap(normalizeMediaItem) : fallback.mediaItems,
    tracks: normalizeTracks(source.tracks),
    exportSettings: {
      ...fallback.exportSettings,
      ...(typeof source.exportSettings === 'object' && source.exportSettings ? source.exportSettings : {}),
      format: 'mp4',
      videoCodec: 'libx264',
      audioCodec: 'aac',
    },
    createdAt: typeof source.createdAt === 'string' ? source.createdAt : fallback.createdAt,
    updatedAt: typeof source.updatedAt === 'string' ? source.updatedAt : new Date().toISOString(),
    metadata: typeof source.metadata === 'object' && source.metadata ? source.metadata : fallback.metadata,
  };
}

function normalizeTracks(value: unknown): Track[] {
  const fallbackTracks = createDefaultTracks();
  const incomingTracks = Array.isArray(value) ? value : [];

  return fallbackTracks.map((fallbackTrack) => {
    const source = incomingTracks.find((track): track is Partial<Track> =>
      Boolean(track && typeof track === 'object' && (track as Partial<Track>).type === fallbackTrack.type),
    );

    return {
      ...fallbackTrack,
      id: typeof source?.id === 'string' ? source.id : fallbackTrack.id,
      name: typeof source?.name === 'string' ? source.name : fallbackTrack.name,
      order: positiveNumber(source?.order, fallbackTrack.order),
      height: positiveNumber(source?.height, fallbackTrack.height),
      locked: typeof source?.locked === 'boolean' ? source.locked : fallbackTrack.locked,
      muted: typeof source?.muted === 'boolean' ? source.muted : fallbackTrack.muted,
      visible: typeof source?.visible === 'boolean' ? source.visible : fallbackTrack.visible,
      clips: Array.isArray(source?.clips) ? source.clips.flatMap((clip) => normalizeClip(clip, fallbackTrack.id)) : [],
    };
  });
}

function normalizeMediaItem(value: unknown): MediaItem[] {
  if (!value || typeof value !== 'object') {
    return [];
  }

  const source = value as Partial<MediaItem>;
  const sourceKind: MediaSourceKind =
    source.sourceKind === 'generated' || source.sourceKind === 'project-asset'
      ? source.sourceKind
      : 'local-file';
  const base = {
    id: typeof source.id === 'string' ? source.id : crypto.randomUUID(),
    name: typeof source.name === 'string' ? source.name : 'Untitled media',
    sourceKind,
    source: typeof source.source === 'string' ? source.source : '',
    duration: positiveNumber(source.duration, 5),
    importedAt: typeof source.importedAt === 'string' ? source.importedAt : new Date().toISOString(),
    metadata: typeof source.metadata === 'object' && source.metadata ? source.metadata : {},
  };

  if (source.type === 'audio') {
    return [{
      ...base,
      type: 'audio',
      channels: positiveNumber(source.channels, 2),
      mimeType: typeof source.mimeType === 'string' ? source.mimeType : 'audio/wav',
      sampleRate: positiveNumber(source.sampleRate, 48000),
    }];
  }

  if (source.type === 'text') {
    return [{
      ...base,
      type: 'text',
      sourceKind: 'generated',
      text: typeof source.text === 'string' ? source.text : '',
      fontFamily: typeof source.fontFamily === 'string' ? source.fontFamily : 'Inter',
      fontSize: positiveNumber(source.fontSize, 48),
    }];
  }

  if (source.type === 'image') {
    return [{
      ...base,
      type: 'image',
      height: positiveNumber(source.height, 1080),
      mimeType: typeof source.mimeType === 'string' ? source.mimeType : 'image/png',
      width: positiveNumber(source.width, 1920),
    }];
  }

  return [];
}

function normalizeClip(value: unknown, fallbackTrackId: string): Clip[] {
  if (!value || typeof value !== 'object') {
    return [];
  }

  const source = value as Partial<Clip>;
  const base = {
    id: typeof source.id === 'string' ? source.id : crypto.randomUUID(),
    trackId: typeof source.trackId === 'string' ? source.trackId : fallbackTrackId,
    mediaItemId: typeof source.mediaItemId === 'string' ? source.mediaItemId : undefined,
    name: typeof source.name === 'string' ? source.name : 'Untitled clip',
    startTime: positiveNumber(source.startTime, 0),
    duration: positiveNumber(source.duration, 5),
    trimStart: positiveNumber(source.trimStart, 0),
    trimEnd: positiveNumber(source.trimEnd, 0),
    opacity: positiveNumber(source.opacity, 1),
    locked: typeof source.locked === 'boolean' ? source.locked : false,
    muted: typeof source.muted === 'boolean' ? source.muted : false,
    effects: Array.isArray(source.effects) ? source.effects : [],
  };

  if (source.type === 'audio' && base.mediaItemId) {
    return [{
      ...base,
      type: 'audio',
      mediaItemId: base.mediaItemId,
      fadeIn: positiveNumber(source.fadeIn, 0),
      fadeOut: positiveNumber(source.fadeOut, 0),
      isBackgroundMusic: typeof source.isBackgroundMusic === 'boolean' ? source.isBackgroundMusic : false,
      volume: positiveNumber(source.volume, 1),
      waveformColor: typeof source.waveformColor === 'string' ? source.waveformColor : '#d18552',
    }];
  }

  if (source.type === 'text') {
    return [{
      ...base,
      type: 'text',
      align: source.align === 'left' || source.align === 'right' ? source.align : 'center',
      color: typeof source.color === 'string' ? source.color : '#ffffff',
      fontFamily: typeof source.fontFamily === 'string' ? source.fontFamily : 'Inter',
      fontSize: positiveNumber(source.fontSize, 48),
      fontWeight: source.fontWeight === 'normal' || source.fontWeight === 'medium' ? source.fontWeight : 'bold',
      position: typeof source.position === 'object' && source.position ? source.position : { x: 0.5, y: 0.82 },
      text: typeof source.text === 'string' ? source.text : '',
    }];
  }

  if (source.type === 'image' && base.mediaItemId) {
    return [{
      ...base,
      type: 'image',
      mediaItemId: base.mediaItemId,
      caption: typeof source.caption === 'string' ? source.caption : '',
      fit: source.fit === 'cover' || source.fit === 'stretch' ? source.fit : 'contain',
      position: typeof source.position === 'object' && source.position ? source.position : { x: 0.5, y: 0.5 },
      rotation: positiveNumber(source.rotation, 0),
      scale: positiveNumber(source.scale, 1),
    }];
  }

  return [];
}

function isAspectRatio(value: unknown): value is AspectRatio {
  return value === '16:9' || value === '9:16' || value === '1:1' || value === '4:3';
}

function isFps(value: unknown): value is Project['fps'] {
  return value === 24 || value === 30 || value === 60;
}

function positiveNumber(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}
