import type {
  AudioClip,
  Clip,
  ImageClip,
  MediaItem,
  Project,
  Timeline,
  TimelineClip,
  TimelineTrack,
} from '../types';
import { DEFAULT_IMAGE_DURATION } from './editorMedia';

export function appendMediaItemToTimeline(project: Project, mediaItem: MediaItem): { project: Project; clipId: string } {
  const tracks = project.tracks.map((track) => ({ ...track, clips: [...track.clips] }));
  const newClip = createClipForMediaItem(mediaItem, tracks, project);
  const track = tracks.find((item) => item.id === newClip.trackId);

  track?.clips.push(newClip);

  return {
    clipId: newClip.id,
    project: recalculateProjectDuration({
      ...project,
      tracks: tracks.map((item) =>
        item.id === newClip.trackId
          ? { ...item, clips: recalculateTrackStartTimes(item.clips) }
          : item,
      ),
    }),
  };
}

export function deleteClipFromProject(project: Project, clipId: string): Project {
  return recalculateProjectDuration({
    ...project,
    tracks: project.tracks.map((track) => ({
      ...track,
      clips: recalculateTrackStartTimes(track.clips.filter((clip) => clip.id !== clipId)),
    })),
  });
}

export function moveImageClipInProject(project: Project, clipId: string, direction: 'left' | 'right'): Project {
  return {
    ...project,
    tracks: project.tracks.map((track) => {
      if (track.type !== 'image') {
        return track;
      }

      return {
        ...track,
        clips: moveClipInTrack(track.clips, clipId, direction),
      };
    }),
  };
}

export function updateClipInProject(project: Project, clipId: string, updater: (clip: Clip) => Clip): Project {
  return recalculateProjectDuration({
    ...project,
    tracks: project.tracks.map((track) => {
      const hasClip = track.clips.some((clip) => clip.id === clipId);

      if (!hasClip) {
        return track;
      }

      const updatedClips = track.clips.map((clip) => (clip.id === clipId ? updater(clip) : clip));

      return {
        ...track,
        clips: track.type === 'image' ? recalculateTrackStartTimes(updatedClips) : updatedClips,
      };
    }),
  });
}

export function toTimeline(project: Project): Timeline {
  const timelineTracks: TimelineTrack[] = project.tracks
    .filter((track) => track.type === 'image' || track.type === 'audio' || track.type === 'text')
    .sort((first, second) => first.order - second.order)
    .map((track) => ({
      id: track.id,
      label: track.name,
      type: track.type === 'audio' ? 'audio' : track.type === 'text' ? 'text' : 'image',
    }));
  const clips: TimelineClip[] = project.tracks.flatMap((track) =>
    track.clips.flatMap((clip) => toTimelineClip(clip)),
  );

  return {
    duration: Math.max(project.duration, 1),
    tracks: timelineTracks,
    clips,
  };
}

export function findFirstClipId(project: Project) {
  return project.tracks
    .flatMap((track) => track.clips)
    .sort((first, second) => first.startTime - second.startTime)[0]?.id ?? null;
}

function createClipForMediaItem(mediaItem: MediaItem, existingTracks: Project['tracks'], project: Project): ImageClip | AudioClip {
  const trackType = mediaItem.type === 'audio' ? 'audio' : 'image';
  const track = existingTracks.find((item) => item.type === trackType);
  const trackId = track?.id ?? (trackType === 'audio' ? 'track-audio' : 'track-images');
  const startTime =
    track?.clips.reduce((end, clip) => Math.max(end, clip.startTime + clip.duration), 0) ?? 0;
  const baseClip = {
    id: crypto.randomUUID(),
    trackId,
    mediaItemId: mediaItem.id,
    name: mediaItem.name,
    startTime,
    duration: mediaItem.type === 'image' ? getDefaultImageDuration(project, mediaItem.duration) : mediaItem.duration,
    trimStart: 0,
    trimEnd: 0,
    opacity: 1,
    locked: false,
    muted: false,
    effects: [],
  };

  if (mediaItem.type === 'audio') {
    return {
      ...baseClip,
      type: 'audio',
      isBackgroundMusic: false,
      volume: 1,
      fadeIn: 0,
      fadeOut: 0,
      waveformColor: '#d18552',
    };
  }

  return {
    ...baseClip,
    type: 'image',
    caption: '',
    effects: createDefaultImageEffects(project, baseClip.duration),
    fit: 'contain',
    position: { x: 0.5, y: 0.5 },
    scale: 1,
    rotation: 0,
  };
}

function getDefaultImageDuration(project: Project, fallbackDuration: number) {
  const projectDefault = typeof project.metadata?.defaultImageDuration === 'number'
    ? project.metadata.defaultImageDuration
    : DEFAULT_IMAGE_DURATION;

  return fallbackDuration === DEFAULT_IMAGE_DURATION ? projectDefault : fallbackDuration;
}

function createDefaultImageEffects(project: Project, duration: number) {
  if (project.metadata?.defaultImageEffect !== 'slow-zoom') {
    return [];
  }

  return [
    {
      id: crypto.randomUUID(),
      type: 'slow-zoom' as const,
      enabled: true,
      startTime: 0,
      duration,
      parameters: {},
    },
  ];
}

function toTimelineClip(clip: Clip): TimelineClip[] {
  return [
    {
      id: clip.id,
      mediaId: clip.mediaItemId ?? clip.id,
      trackId: clip.trackId,
      title: clip.name,
      type: clip.type,
      start: clip.startTime,
      duration: clip.duration,
    },
  ];
}

function moveClipInTrack(clips: Clip[], clipId: string, direction: 'left' | 'right') {
  const nextClips = [...clips];
  const currentIndex = nextClips.findIndex((clip) => clip.id === clipId);
  const targetIndex = direction === 'left' ? currentIndex - 1 : currentIndex + 1;

  if (currentIndex < 0 || targetIndex < 0 || targetIndex >= nextClips.length) {
    return clips;
  }

  [nextClips[currentIndex], nextClips[targetIndex]] = [nextClips[targetIndex], nextClips[currentIndex]];

  return recalculateTrackStartTimes(nextClips);
}

function recalculateTrackStartTimes(clips: Clip[]) {
  let startTime = 0;

  return clips.map((clip) => {
    const nextClip = {
      ...clip,
      startTime,
    };

    startTime += clip.duration;

    return nextClip;
  });
}

function recalculateProjectDuration(project: Project): Project {
  const duration = project.tracks.reduce((projectDuration, track) => {
    const trackDuration = track.clips.reduce(
      (trackEnd, clip) => Math.max(trackEnd, clip.startTime + clip.duration),
      0,
    );

    return Math.max(projectDuration, trackDuration);
  }, 0);

  return {
    ...project,
    duration,
  };
}
