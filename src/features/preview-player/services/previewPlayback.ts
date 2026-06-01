import type { ClipEffect, ImageClip, Project } from '../../../types';

export function hasPreviewableImageClips(project: Project) {
  return project.tracks.some((track) =>
    track.type === 'image' && track.clips.some((clip) => clip.type === 'image'),
  );
}

export function findActiveImageClip(project: Project, currentTime: number) {
  return project.tracks
    .filter((track) => track.type === 'image')
    .flatMap((track) => track.clips)
    .filter((clip): clip is ImageClip => clip.type === 'image')
    .sort((first, second) => first.startTime - second.startTime)
    .find((clip) => currentTime >= clip.startTime && currentTime < clip.startTime + clip.duration) ?? null;
}

export function getClipProgress(clip: ImageClip, currentTime: number) {
  if (clip.duration <= 0) {
    return 0;
  }

  return clamp((currentTime - clip.startTime) / clip.duration, 0, 1);
}

export function getImageTransform(effects: ClipEffect[], progress: number) {
  const effect = effects.find((item) =>
    item.enabled && (
      item.type === 'zoom-in'
      || item.type === 'zoom-out'
      || item.type === 'pan-down'
      || item.type === 'slow-zoom'
      || item.type === 'webtoon-scroll-down'
      || item.type === 'panel-focus'
    ),
  );

  if (!effect) {
    return 'translate3d(0, 0, 0) scale(1)';
  }

  if (effect.type === 'zoom-in') {
    return `translate3d(0, 0, 0) scale(${1 + progress * 0.12})`;
  }

  if (effect.type === 'slow-zoom') {
    return `translate3d(0, 0, 0) scale(${1 + progress * 0.06})`;
  }

  if (effect.type === 'zoom-out') {
    return `translate3d(0, 0, 0) scale(${1.12 - progress * 0.12})`;
  }

  if (effect.type === 'panel-focus') {
    const focusScale = progress < 0.5 ? 1 + progress * 0.14 : 1.07 - (progress - 0.5) * 0.04;
    return `translate3d(0, 0, 0) scale(${focusScale})`;
  }

  if (effect.type === 'webtoon-scroll-down') {
    return `translate3d(0, ${-10 + progress * 20}%, 0) scale(1.12)`;
  }

  return `translate3d(0, ${-5 + progress * 10}%, 0) scale(1.08)`;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function formatTime(seconds: number) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60).toString().padStart(2, '0');
  const remainingSeconds = (safeSeconds % 60).toString().padStart(2, '0');

  return `${minutes}:${remainingSeconds}`;
}
