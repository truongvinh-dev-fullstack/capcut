import { FileAudio, Image, Library, Plus, Upload } from 'lucide-react';
import type { ChangeEvent } from 'react';
import type { MediaAsset } from '../../../types';

interface MediaLibraryPanelProps {
  mediaAssets: MediaAsset[];
  selectedMediaId: string | null;
  onAddToTimeline: (mediaId: string) => void;
  onImportFiles: (files: FileList) => void | Promise<void>;
  onSelectMedia: (mediaId: string) => void;
}

export function MediaLibraryPanel({
  mediaAssets,
  selectedMediaId,
  onAddToTimeline,
  onImportFiles,
  onSelectMedia,
}: MediaLibraryPanelProps) {
  function handleImport(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) {
      void onImportFiles(event.target.files);
      event.target.value = '';
    }
  }

  return (
    <aside className="panel">
      <header className="panel-header">
        <div>
          <div className="panel-title">
            <Library size={16} />
            Media
          </div>
          <div className="panel-subtitle">{mediaAssets.length} assets</div>
        </div>
        <label className="import-button" title="Import images or audio">
          <Upload size={16} />
          Import
          <input
            className="sr-only"
            type="file"
            accept="image/*,audio/*"
            multiple
            onChange={handleImport}
          />
        </label>
      </header>

      <div className="media-list">
        {mediaAssets.length === 0 ? (
          <div className="empty-state">
            <strong>No media imported</strong>
            <span>Import images for manga panels and audio for voiceover.</span>
          </div>
        ) : (
          mediaAssets.map((asset) => (
            <article
              className={`media-card ${asset.id === selectedMediaId ? 'is-selected' : ''}`}
              key={asset.id}
            >
              <button className="media-card__select" type="button" onClick={() => onSelectMedia(asset.id)}>
                {asset.type === 'image' ? (
                  <img className="media-card__thumb" src={asset.sourceUrl} alt="" />
                ) : (
                  <div className="audio-thumb">
                    <FileAudio size={20} />
                  </div>
                )}
              </button>
              <span className="media-card__body">
                <span className="media-card__name">{asset.name}</span>
                <span className="media-card__meta">
                  {asset.type === 'image' ? <Image size={12} /> : <FileAudio size={12} />}
                  {' '}
                  {asset.type} - {formatDuration(asset.duration)}
                </span>
                <span className="media-card__meta">{asset.path ?? asset.sourceUrl}</span>
                <span className="media-card__meta">{formatFileSize(asset.size)}</span>
              </span>
              <button className="media-card__add" type="button" onClick={() => onAddToTimeline(asset.id)}>
                <Plus size={13} />
                Add to Timeline
              </button>
            </article>
          ))
        )}
      </div>
    </aside>
  );
}

function formatFileSize(size: number) {
  if (size <= 0) {
    return 'size unknown';
  }

  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function formatDuration(duration: number) {
  if (!Number.isFinite(duration) || duration <= 0) {
    return 'duration unknown';
  }

  return `${duration}s`;
}
