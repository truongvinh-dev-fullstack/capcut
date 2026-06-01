import { ArrowLeft, ArrowRight, Trash2 } from 'lucide-react';
import type { MediaAsset, TimelineClip } from '../../../types';

interface TimelineClipCardProps {
  canMoveLeft: boolean;
  canMoveRight: boolean;
  clip: TimelineClip;
  isSelected: boolean;
  mediaAssets: MediaAsset[];
  onDeleteClip: (clipId: string) => void;
  onMoveImageClip: (clipId: string, direction: 'left' | 'right') => void;
  onSelectClip: (clipId: string) => void;
}

export function TimelineClipCard({
  canMoveLeft,
  canMoveRight,
  clip,
  isSelected,
  mediaAssets,
  onDeleteClip,
  onMoveImageClip,
  onSelectClip,
}: TimelineClipCardProps) {
  const asset = mediaAssets.find((item) => item.id === clip.mediaId);
  const title = asset?.name ?? clip.title;

  return (
    <article
      className={`timeline-clip timeline-clip--${clip.type} ${isSelected ? 'is-selected' : ''}`}
      onClick={() => onSelectClip(clip.id)}
    >
      <button className="timeline-clip__select" type="button" onClick={() => onSelectClip(clip.id)}>
        <span className="clip-name">{title}</span>
        <span className="clip-time">
          {clip.start}s - {clip.duration}s
        </span>
      </button>
      <div className="timeline-clip__actions">
        {clip.type === 'image' ? (
          <>
            <button
              className="clip-action"
              disabled={!canMoveLeft}
              type="button"
              title="Move left"
              onClick={(event) => {
                event.stopPropagation();
                onMoveImageClip(clip.id, 'left');
              }}
            >
              <ArrowLeft size={12} />
            </button>
            <button
              className="clip-action"
              disabled={!canMoveRight}
              type="button"
              title="Move right"
              onClick={(event) => {
                event.stopPropagation();
                onMoveImageClip(clip.id, 'right');
              }}
            >
              <ArrowRight size={12} />
            </button>
          </>
        ) : null}
        <button
          className="clip-action"
          type="button"
          title="Delete clip"
          onClick={(event) => {
            event.stopPropagation();
            if (window.confirm(`Delete clip "${title}"?`)) {
              onDeleteClip(clip.id);
            }
          }}
        >
          <Trash2 size={12} />
        </button>
      </div>
    </article>
  );
}
