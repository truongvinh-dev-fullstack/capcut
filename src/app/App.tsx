import { InspectorPanel } from '../features/project-manager';
import { MediaLibraryPanel } from '../features/media-library';
import { PreviewPlayer } from '../features/preview-player';
import { ProjectHeader } from '../features/project-manager/components/ProjectHeader';
import { TimelinePanel } from '../features/timeline';
import { useEditorState } from './useEditorState';

export function App() {
  const editor = useEditorState();

  return (
    <div className="app-shell">
      <ProjectHeader
        project={editor.project}
        mediaCount={editor.mediaAssets.length}
        audioCount={editor.mediaStats.audioCount}
        imageCount={editor.mediaStats.imageCount}
        projectFileMessage={editor.projectFileMessage}
        projectFilePath={editor.projectFilePath}
        totalDuration={editor.mediaStats.totalDuration}
        onCreateProject={editor.createNewProject}
        onOpenProject={editor.openProjectFile}
        onApplyReviewPreset={editor.applyReviewPreset}
        onApplyReviewTemplate={editor.applyReviewTemplate}
        onSaveProject={editor.saveProjectFile}
      />
      <main className="editor-workspace">
        <MediaLibraryPanel
          mediaAssets={editor.mediaAssets}
          selectedMediaId={editor.selectedMediaId}
          onAddToTimeline={editor.addMediaToTimeline}
          onImportFiles={editor.importFiles}
          onSelectMedia={editor.selectMedia}
        />
        <PreviewPlayer
          mediaAssets={editor.mediaAssets}
          project={editor.project}
          selectedMedia={editor.selectedMedia}
          timeline={editor.timeline}
        />
        <InspectorPanel
          mediaAssets={editor.mediaAssets}
          project={editor.project}
          selectedClip={editor.selectedClip}
          selectedMedia={editor.selectedMedia}
          timeline={editor.timeline}
          onUpdateClip={editor.updateClip}
        />
      </main>
      <TimelinePanel
        mediaAssets={editor.mediaAssets}
        selectedClipId={editor.selectedClipId}
        timeline={editor.timeline}
        onDeleteClip={editor.deleteClip}
        onMoveImageClip={editor.moveImageClip}
        onSelectClip={editor.selectClip}
      />
    </div>
  );
}
