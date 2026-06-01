import type { MediaAsset } from './media';
import type { Project } from './editor';
import type { Timeline } from './timeline';
import type { ExportSettings } from './editor';

export interface ExportPlanInput {
  mediaAssets: MediaAsset[];
  project: Project;
  timeline: Timeline;
  settings: ExportSettings;
  outputPath?: string;
}

export interface ExportPlan {
  outputName: string;
  summary: string;
  commandPreview: string;
  args: string[];
}

export type { ExportSettings };
