import type { AspectRatio, Clip, ClipEffect, ImageClip, Project } from '../../../types';

const MANGA_IMAGE_DURATION = 4;

export function applyMangaReviewPreset(project: Project, aspectRatio: Extract<AspectRatio, '16:9' | '9:16'>): Project {
  const resolution = aspectRatio === '9:16'
    ? { width: 1080, height: 1920 }
    : { width: 1920, height: 1080 };

  return {
    ...project,
    aspectRatio,
    resolution,
    exportSettings: {
      ...project.exportSettings,
      format: 'mp4',
      quality: 'youtube-1080p',
      videoCodec: 'libx264',
      audioCodec: 'aac',
      fps: 30,
      resolution: aspectRatio === '9:16' ? '1080x1920' : '1920x1080',
      bitrate: aspectRatio === '9:16' ? '10M' : '12M',
    },
    metadata: {
      ...project.metadata,
      backgroundColor: 'black',
      reviewPreset: aspectRatio === '9:16' ? 'shorts-tiktok' : 'youtube-16x9',
    },
  };
}

export function applyMangaReviewTemplate(project: Project): Project {
  const tracks = project.tracks.map((track) => {
    if (track.type !== 'image') {
      return track;
    }

    return {
      ...track,
      clips: recalculateImageClipStarts(track.clips.map((clip) => (
        clip.type === 'image' ? applyImageTemplate(clip) : clip
      ))),
    };
  });

  return recalculateProjectDuration({
    ...applyMangaReviewPreset(project, project.aspectRatio === '9:16' ? '9:16' : '16:9'),
    metadata: {
      ...project.metadata,
      backgroundColor: 'black',
      defaultImageDuration: MANGA_IMAGE_DURATION,
      defaultImageEffect: 'slow-zoom',
      reviewPreset: project.aspectRatio === '9:16' ? 'shorts-tiktok' : 'youtube-16x9',
    },
    tracks,
  });
}

function applyImageTemplate(clip: ImageClip): ImageClip {
  return {
    ...clip,
    caption: clip.caption?.trim() ? clip.caption : clip.name,
    duration: MANGA_IMAGE_DURATION,
    effects: [createImageEffect('slow-zoom', MANGA_IMAGE_DURATION)],
    fit: 'contain',
  };
}

export function createImageEffect(type: ClipEffect['type'], duration: number): ClipEffect {
  return {
    id: crypto.randomUUID(),
    type,
    enabled: true,
    startTime: 0,
    duration,
    parameters: {},
  };
}

function recalculateImageClipStarts(clips: Clip[]) {
  let startTime = 0;

  return clips.map((clip) => {
    if (clip.type !== 'image') {
      return clip;
    }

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
