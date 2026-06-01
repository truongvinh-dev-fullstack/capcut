import { SlidersHorizontal } from 'lucide-react';
import { ExportPanel } from '../../export-engine';
import type { Clip, MediaAsset, Project, Timeline, TimelineClip } from '../../../types';
import { ClipInspector } from './ClipInspector';

interface InspectorPanelProps {
  mediaAssets: MediaAsset[];
  project: Project;
  selectedClip: TimelineClip | null;
  selectedMedia: MediaAsset | null;
  timeline: Timeline;
  onUpdateClip: (clipId: string, updater: (clip: Clip) => Clip) => void;
}

export function InspectorPanel({
  mediaAssets,
  project,
  selectedClip,
  selectedMedia,
  timeline,
  onUpdateClip,
}: InspectorPanelProps) {
  const projectClip = selectedClip ? findProjectClip(project, selectedClip.id) : null;

  return (
    <aside className="panel inspector">
      <header className="panel-header">
        <div>
          <div className="panel-title">
            <SlidersHorizontal size={16} />
            Inspector
          </div>
          <div className="panel-subtitle">{projectClip?.name ?? selectedMedia?.name ?? 'Project'}</div>
        </div>
      </header>

      <div className="inspector-content">
        <section className="inspector-section">
          <h2>Selection</h2>
          <div className="meta-grid">
            <MetaRow label="Name" value={projectClip?.name ?? selectedMedia?.name ?? project.name} />
            <MetaRow label="Type" value={projectClip?.type ?? selectedMedia?.type ?? 'project'} />
            <MetaRow label="Duration" value={`${projectClip?.duration ?? selectedMedia?.duration ?? timeline.duration}s`} />
            <MetaRow label="Start" value={projectClip ? `${projectClip.startTime}s` : '0s'} />
            <MetaRow label="Resolution" value={`${project.resolution.width}x${project.resolution.height}`} />
          </div>
        </section>

        {projectClip ? (
          <ClipInspector clip={projectClip} onUpdateClip={onUpdateClip} />
        ) : (
          <section className="inspector-section">
            <h2>Clip</h2>
            <div className="empty-state">Select a clip on the timeline</div>
          </section>
        )}

        <ExportPanel mediaAssets={mediaAssets} project={project} timeline={timeline} />
      </div>
    </aside>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="meta-row">
      <span className="meta-label">{label}</span>
      <span className="meta-value">{value}</span>
    </div>
  );
}

function findProjectClip(project: Project, clipId: string) {
  return project.tracks.flatMap((track) => track.clips).find((clip) => clip.id === clipId) ?? null;
}
