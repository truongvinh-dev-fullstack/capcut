import { invoke } from '@tauri-apps/api/core';
import { open, save } from '@tauri-apps/plugin-dialog';
import type { Project } from '../../../types';
import { saveProjectToJson } from './projectModel';

export interface ProjectFileResult {
  path: string;
  contents: string;
}

export async function openProjectJsonFile(): Promise<ProjectFileResult | null> {
  const path = await open({
    filters: [
      {
        name: 'Project JSON',
        extensions: ['json'],
      },
    ],
    multiple: false,
    title: 'Open Project',
  });

  if (!path || Array.isArray(path)) {
    return null;
  }

  const contents = await invoke<string>('read_project_file', { path });

  return { path, contents };
}

export async function saveProjectJsonFile(project: Project, currentPath: string | null): Promise<string | null> {
  const path = currentPath ?? (await save({
    defaultPath: `${slugify(project.name)}.json`,
    filters: [
      {
        name: 'Project JSON',
        extensions: ['json'],
      },
    ],
    title: 'Save Project',
  }));

  if (!path) {
    return null;
  }

  await invoke('write_project_file', {
    contents: saveProjectToJson(project),
    path,
  });

  return path;
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'project';
}
