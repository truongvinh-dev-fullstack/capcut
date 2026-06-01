import { useMemo, useState } from 'react';
import { sampleProject } from '../../../types';
import type { Project } from '../../../types';
import {
  createProject,
  parseProjectJson,
  saveProjectToJson,
  type CreateProjectInput,
} from '../services/projectModel';

export type { CreateProjectInput } from '../services/projectModel';

export type ProjectUpdater = Project | ((project: Project) => Project);

export function useProject(initialProject: Project = sampleProject) {
  const [project, setProject] = useState<Project>(() => cloneProject(initialProject));
  const projectJson = useMemo(() => saveProjectToJson(project), [project]);

  function createNewProject(input: CreateProjectInput = {}) {
    setProject(createProject(input));
  }

  function loadProjectFromJson(json: string) {
    const loadedProject = parseProjectJson(json);
    setProject(loadedProject);
    return loadedProject;
  }

  function updateProject(updater: ProjectUpdater) {
    setProject((currentProject) => {
      const nextProject = typeof updater === 'function' ? updater(currentProject) : updater;

      return {
        ...nextProject,
        updatedAt: new Date().toISOString(),
      };
    });
  }

  function resetToSampleProject() {
    setProject(cloneProject(sampleProject));
  }

  return {
    project,
    projectJson,
    createNewProject,
    loadProjectFromJson,
    saveProjectToJson: () => saveProjectToJson(project),
    updateProject,
    resetToSampleProject,
  };
}

function cloneProject(project: Project): Project {
  return JSON.parse(JSON.stringify(project)) as Project;
}
