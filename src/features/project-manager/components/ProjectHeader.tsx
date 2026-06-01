import { FilePlus2, FolderOpen, MonitorPlay, PanelTop, Save, Smartphone, Wand2 } from 'lucide-react';
import type { AspectRatio, Project } from '../../../types';

interface ProjectHeaderProps {
  project: Project;
  mediaCount: number;
  audioCount: number;
  imageCount: number;
  projectFileMessage: string;
  projectFilePath: string | null;
  totalDuration: number;
  onCreateProject: () => void;
  onApplyReviewPreset: (aspectRatio: Extract<AspectRatio, '16:9' | '9:16'>) => void;
  onApplyReviewTemplate: () => void;
  onOpenProject: () => unknown | Promise<unknown>;
  onSaveProject: () => unknown | Promise<unknown>;
}

export function ProjectHeader({
  project,
  mediaCount,
  audioCount,
  imageCount,
  projectFileMessage,
  projectFilePath,
  totalDuration,
  onCreateProject,
  onApplyReviewPreset,
  onApplyReviewTemplate,
  onOpenProject,
  onSaveProject,
}: ProjectHeaderProps) {
  return (
    <header className="project-header">
      <div className="project-header__brand">
        <div className="project-header__logo">
          <PanelTop size={18} />
        </div>
        <div>
          <h1>{project.name}</h1>
          <span>
            {project.resolution.width}x{project.resolution.height} at {project.fps} fps
          </span>
        </div>
      </div>

      <div className="project-header__meta" title={projectFilePath ?? projectFileMessage}>
        <span>{formatDuration(totalDuration)}</span>
        <span>{imageCount} images</span>
        <span>{audioCount} audio</span>
        <span>{mediaCount} assets</span>
        <span>{project.aspectRatio}</span>
        {projectFileMessage ? (
          <span className={`project-header__message ${isErrorMessage(projectFileMessage) ? 'is-error' : ''}`}>
            {projectFileMessage}
          </span>
        ) : null}
      </div>

      <div className="project-header__actions">
        <button className="toolbar-button" type="button" onClick={onCreateProject}>
          <FilePlus2 size={16} />
          New Project
        </button>
        <button className="toolbar-button" type="button" onClick={() => onApplyReviewPreset('9:16')}>
          <Smartphone size={16} />
          9:16 Shorts
        </button>
        <button className="toolbar-button" type="button" onClick={() => onApplyReviewPreset('16:9')}>
            <MonitorPlay size={16} />
          16:9 YouTube
        </button>
        <button className="toolbar-button" type="button" onClick={onApplyReviewTemplate}>
          <Wand2 size={16} />
          Apply Manga Review Template
        </button>
        <button className="toolbar-button" type="button" onClick={() => void onOpenProject()}>
          <FolderOpen size={16} />
          Open Project
        </button>
        <button className="toolbar-button" type="button" onClick={() => void onSaveProject()}>
          <Save size={16} />
          Save Project
        </button>
      </div>
    </header>
  );
}

function formatDuration(seconds: number) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60).toString().padStart(2, '0');
  const remainingSeconds = (safeSeconds % 60).toString().padStart(2, '0');

  return `${minutes}:${remainingSeconds}`;
}

function isErrorMessage(message: string) {
  const normalizedMessage = message.toLowerCase();

  return normalizedMessage.includes('error')
    || normalizedMessage.includes('invalid')
    || normalizedMessage.includes('could not')
    || normalizedMessage.includes('failed')
    || normalizedMessage.includes('start it with');
}
