import { useMemo, useState } from 'react';
import {
  applyMangaReviewPreset,
  applyMangaReviewTemplate,
  openProjectJsonFile,
  saveProjectJsonFile,
  useProject,
} from '../features/project-manager';
import type { AspectRatio } from '../types';
import type { Clip } from '../types';
import { createMediaItem, toMediaAsset } from './editorMedia';
import {
  appendMediaItemToTimeline,
  deleteClipFromProject,
  findFirstClipId,
  moveImageClipInProject,
  toTimeline,
  updateClipInProject,
} from './editorTimeline';

export function useEditorState() {
  const projectManager = useProject();
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(
    projectManager.project.mediaItems[0]?.id ?? null,
  );

  const mediaAssets = useMemo(
    () => projectManager.project.mediaItems.flatMap(toMediaAsset),
    [projectManager.project.mediaItems],
  );
  const timeline = useMemo(() => toTimeline(projectManager.project), [projectManager.project]);
  const mediaStats = useMemo(
    () => ({
      audioCount: mediaAssets.filter((asset) => asset.type === 'audio').length,
      imageCount: mediaAssets.filter((asset) => asset.type === 'image').length,
      totalDuration: timeline.duration,
    }),
    [mediaAssets, timeline.duration],
  );
  const selectedMedia = useMemo(
    () => mediaAssets.find((asset) => asset.id === selectedMediaId) ?? null,
    [mediaAssets, selectedMediaId],
  );
  const [selectedClipId, setSelectedClipId] = useState<string | null>(() =>
    findFirstClipId(projectManager.project),
  );
  const [projectFilePath, setProjectFilePath] = useState<string | null>(null);
  const [projectFileMessage, setProjectFileMessage] = useState('');
  const selectedClip = useMemo(
    () => timeline.clips.find((clip) => clip.id === selectedClipId) ?? null,
    [selectedClipId, timeline.clips],
  );

  async function importFiles(files: FileList | File[]) {
    const importedItems = await Promise.all(
      Array.from(files)
      .filter((file) => file.type.startsWith('image/') || file.type.startsWith('audio/'))
        .map(createMediaItem),
    );

    if (importedItems.length === 0) {
      setProjectFileMessage('No supported media found. Import image or audio files.');
      return;
    }

    projectManager.updateProject((project) => ({
      ...project,
      mediaItems: [...project.mediaItems, ...importedItems],
    }));
    setProjectFileMessage(`Imported ${importedItems.length} media file${importedItems.length === 1 ? '' : 's'}.`);
    setSelectedMediaId(importedItems[0].id);
  }

  function addMediaToTimeline(mediaItemId: string) {
    const mediaItem = projectManager.project.mediaItems.find((item) => item.id === mediaItemId);

    if (!mediaItem || mediaItem.type === 'text') {
      setProjectFileMessage('Select an image or audio item before adding it to the timeline.');
      return;
    }

    const result = appendMediaItemToTimeline(projectManager.project, mediaItem);

    projectManager.updateProject(result.project);
    setProjectFileMessage(`Added ${mediaItem.name} to the timeline.`);
    setSelectedMediaId(mediaItem.id);
    setSelectedClipId(result.clipId);
  }

  function selectClip(clipId: string) {
    const clip = timeline.clips.find((item) => item.id === clipId);

    setSelectedClipId(clipId);

    if (clip?.mediaId) {
      setSelectedMediaId(clip.mediaId);
    }
  }

  function deleteClip(clipId: string) {
    projectManager.updateProject((project) => deleteClipFromProject(project, clipId));

    if (selectedClipId === clipId) {
      setSelectedClipId(null);
    }

    setProjectFileMessage('Clip deleted.');
  }

  function moveImageClip(clipId: string, direction: 'left' | 'right') {
    projectManager.updateProject((project) => moveImageClipInProject(project, clipId, direction));
    setSelectedClipId(clipId);
    setProjectFileMessage('Image clip order updated.');
  }

  function updateClip(clipId: string, updater: (clip: Clip) => Clip) {
    projectManager.updateProject((project) => updateClipInProject(project, clipId, updater));
  }

  function applyReviewPreset(aspectRatio: Extract<AspectRatio, '16:9' | '9:16'>) {
    projectManager.updateProject((project) => applyMangaReviewPreset(project, aspectRatio));
    setProjectFileMessage(aspectRatio === '9:16'
      ? 'Applied 9:16 Shorts/TikTok preset.'
      : 'Applied 16:9 YouTube preset.');
  }

  function applyReviewTemplate() {
    projectManager.updateProject((project) => applyMangaReviewTemplate(project));
    setProjectFileMessage('Applied manga review template.');
  }

  function createNewProject() {
    const nextProjectName = `Manga Review ${new Date().toLocaleDateString()}`;
    projectManager.createNewProject({ name: nextProjectName });
    setProjectFilePath(null);
    setProjectFileMessage('Created a new project.');
    setSelectedMediaId(null);
    setSelectedClipId(null);
  }

  function loadProjectFromJson(json: string) {
    const loadedProject = projectManager.loadProjectFromJson(json);
    setSelectedMediaId(loadedProject.mediaItems[0]?.id ?? null);
    setSelectedClipId(findFirstClipId(loadedProject));
    return loadedProject;
  }

  async function openProjectFile() {
    try {
      const file = await openProjectJsonFile();

      if (!file) {
        return;
      }

      const loadedProject = loadProjectFromJson(file.contents);
      setProjectFilePath(file.path);
      setProjectFileMessage(`Opened ${file.path}`);
      return loadedProject;
    } catch (error) {
      setProjectFileMessage(formatProjectFileError(error));
      return null;
    }
  }

  async function saveProjectFile() {
    try {
      const path = await saveProjectJsonFile(projectManager.project, projectFilePath);

      if (!path) {
        return null;
      }

      setProjectFilePath(path);
      setProjectFileMessage(`Saved ${path}`);
      return path;
    } catch (error) {
      setProjectFileMessage(formatProjectFileError(error));
      return null;
    }
  }

  return {
    project: projectManager.project,
    projectFileMessage,
    projectFilePath,
    projectJson: projectManager.projectJson,
    mediaStats,
    mediaAssets,
    selectedMedia,
    selectedMediaId,
    selectedClip,
    selectedClipId,
    timeline,
    createNewProject,
    addMediaToTimeline,
    applyReviewPreset,
    applyReviewTemplate,
    importFiles,
    loadProjectFromJson,
    openProjectFile,
    deleteClip,
    moveImageClip,
    saveProjectFile,
    selectClip,
    selectMedia: setSelectedMediaId,
    updateClip,
    updateProject: projectManager.updateProject,
  };
}

function formatProjectFileError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);

  if (message.includes('__TAURI') || message.includes('IPC') || message.includes('invoke')) {
    return 'Project files can be opened and saved from the Tauri desktop app. Start it with npm run tauri:dev after installing the Tauri prerequisites.';
  }

  return message;
}
