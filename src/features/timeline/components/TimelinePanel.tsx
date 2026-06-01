import { Image, Music, Scissors, Text, ZoomIn, ZoomOut } from 'lucide-react';
import type { MediaAsset, Timeline, TimelineTrack } from '../../../types';
import { TimelineClipCard } from './TimelineClipCard';

interface TimelinePanelProps {
  mediaAssets: MediaAsset[];
  selectedClipId: string | null;
  timeline: Timeline;
  onDeleteClip: (clipId: string) => void;
  onMoveImageClip: (clipId: string, direction: 'left' | 'right') => void;
  onSelectClip: (clipId: string) => void;
}

export function TimelinePanel({
  mediaAssets,
  selectedClipId,
  timeline,
  onDeleteClip,
  onMoveImageClip,
  onSelectClip,
}: TimelinePanelProps) {
  return (
    <section className="timeline-panel">
      <header className="timeline-header">
        <div>
          <div className="panel-title">Timeline</div>
          <div className="panel-subtitle">{formatClock(timeline.duration)} total</div>
        </div>
        <div className="timeline-tools">
          <button className="icon-button" type="button" title="Split clip" disabled>
            <Scissors size={15} />
          </button>
          <button className="icon-button" type="button" title="Zoom out" disabled>
            <ZoomOut size={15} />
          </button>
          <button className="icon-button" type="button" title="Zoom in" disabled>
            <ZoomIn size={15} />
          </button>
        </div>
      </header>

      <div className="timeline-body">
        <div className="track-labels">
          {timeline.tracks.map((track) => (
            <TrackLabel key={track.id} track={track} />
          ))}
        </div>

        <div className="timeline-stage">
          <div className="timeline-ruler">
            {Array.from({ length: 7 }, (_, index) => (
              <span key={index}>{index * 5}s</span>
            ))}
          </div>

          {timeline.tracks.map((track) => {
            const clips = timeline.clips.filter((clip) => clip.trackId === track.id);

            return (
              <div className="track-lane" key={track.id}>
                {clips.length === 0 ? (
                  <span className="track-empty">
                    {track.type === 'image'
                      ? 'Add image media to build the slideshow'
                      : track.type === 'audio'
                        ? 'Add voiceover or music'
                        : 'Text clips appear here'}
                  </span>
                ) : (
                  clips.map((clip, index) => (
                    <TimelineClipCard
                      canMoveLeft={clip.type === 'image' && index > 0}
                      canMoveRight={clip.type === 'image' && index < clips.length - 1}
                      clip={clip}
                      isSelected={selectedClipId === clip.id}
                      key={clip.id}
                      mediaAssets={mediaAssets}
                      onDeleteClip={onDeleteClip}
                      onMoveImageClip={onMoveImageClip}
                      onSelectClip={onSelectClip}
                    />
                  ))
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function TrackLabel({ track }: { track: TimelineTrack }) {
  return (
    <div className="track-label">
      {track.type === 'image' ? <Image size={15} /> : track.type === 'audio' ? <Music size={15} /> : <Text size={15} />}
      {track.label}
    </div>
  );
}

function formatClock(seconds: number) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60).toString().padStart(2, '0');
  const remainingSeconds = (safeSeconds % 60).toString().padStart(2, '0');

  return `${minutes}:${remainingSeconds}`;
}
