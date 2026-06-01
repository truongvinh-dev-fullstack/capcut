import { FileAudio, ImageOff, Pause, Play, SkipBack, SkipForward, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { MediaAsset, Project, Timeline } from '../../../types';
import {
  clamp,
  findActiveImageClip,
  formatTime,
  getClipProgress,
  getImageTransform,
  hasPreviewableImageClips,
} from '../services/previewPlayback';

interface PreviewPlayerProps {
  mediaAssets: MediaAsset[];
  project: Project;
  selectedMedia: MediaAsset | null;
  timeline: Timeline;
}

export function PreviewPlayer({ mediaAssets, project, selectedMedia, timeline }: PreviewPlayerProps) {
  const totalDuration = Math.max(timeline.duration, 1);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const safeCurrentTime = clamp(currentTime, 0, totalDuration);
  const hasImageClips = useMemo(() => hasPreviewableImageClips(project), [project]);
  const activeImageClip = useMemo(
    () => findActiveImageClip(project, safeCurrentTime),
    [safeCurrentTime, project],
  );
  const activeImageAsset = activeImageClip
    ? mediaAssets.find((asset) => asset.id === activeImageClip.mediaItemId) ?? null
    : null;
  const fallbackAsset = selectedMedia ?? mediaAssets.find((asset) => asset.type === 'image') ?? null;
  const clipProgress = activeImageClip ? getClipProgress(activeImageClip, safeCurrentTime) : 0;
  const transform = activeImageClip ? getImageTransform(activeImageClip.effects, clipProgress) : undefined;

  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setCurrentTime((time) => {
        const nextTime = Math.round((time + 0.1) * 10) / 10;

        if (nextTime >= totalDuration) {
          setIsPlaying(false);
          return totalDuration;
        }

        return nextTime;
      });
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [isPlaying, totalDuration]);

  function togglePlayback() {
    if (!hasImageClips) {
      return;
    }

    if (safeCurrentTime >= totalDuration) {
      setCurrentTime(0);
    }

    setIsPlaying((playing) => !playing);
  }

  function seekTo(time: number) {
    setCurrentTime(clamp(time, 0, totalDuration));
  }

  return (
    <section className="preview-panel">
      <div className="preview-stage">
        <div className="preview-frame">
          {activeImageClip && activeImageAsset ? (
            <figure className="preview-composition">
              <img
                alt={activeImageAsset.name}
                className="preview-image"
                src={activeImageAsset.sourceUrl}
                style={{ transform }}
              />
              {activeImageClip.caption ? (
                <figcaption className="preview-caption">{activeImageClip.caption}</figcaption>
              ) : null}
            </figure>
          ) : fallbackAsset?.type === 'image' ? (
            <img className="preview-image" src={fallbackAsset.sourceUrl} alt={fallbackAsset.name} />
          ) : fallbackAsset?.type === 'audio' ? (
            <div className="audio-preview">
              <FileAudio size={44} />
              <span>{fallbackAsset.name}</span>
            </div>
          ) : (
            <div className="preview-empty">
              <ImageOff size={44} />
              <strong>No preview yet</strong>
              <span>Add at least one image clip to the timeline.</span>
            </div>
          )}
        </div>
      </div>

      <footer className="preview-controls">
        <button className="icon-button" type="button" title="Back 1 second" disabled={!hasImageClips} onClick={() => seekTo(safeCurrentTime - 1)}>
          <SkipBack size={16} />
        </button>
        <button className="play-button" type="button" title={isPlaying ? 'Pause preview' : 'Play preview'} disabled={!hasImageClips} onClick={togglePlayback}>
          {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
        </button>
        <button className="icon-button" type="button" title="Forward 1 second" disabled={!hasImageClips} onClick={() => seekTo(safeCurrentTime + 1)}>
          <SkipForward size={16} />
        </button>
        <div className="preview-scrubber">
          <input
            aria-label="Current time"
            max={totalDuration}
            min="0"
            step="0.1"
            type="range"
            value={safeCurrentTime}
            disabled={!hasImageClips}
            onChange={(event) => seekTo(Number(event.target.value))}
          />
          <span className="time-display">
            {formatTime(safeCurrentTime)} / {formatTime(totalDuration)}
          </span>
        </div>
        <button className="icon-button" type="button" title="Volume" disabled>
          <Volume2 size={16} />
        </button>
      </footer>
    </section>
  );
}
