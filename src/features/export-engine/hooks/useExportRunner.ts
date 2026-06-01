import { invoke } from '@tauri-apps/api/core';
import { save } from '@tauri-apps/plugin-dialog';
import { useMemo, useState } from 'react';
import { buildFfmpegExportPlan } from '../../../services/ffmpeg';
import type { ExportSettings, MediaAsset, Project, Timeline } from '../../../types';

export type ExportStatus = 'idle' | 'exporting' | 'success' | 'error';

interface FfmpegRunResult {
  success: boolean;
  progress: number;
  code: number | null;
  stdout: string;
  stderr: string;
  log: string;
}

interface UseExportRunnerInput {
  mediaAssets: MediaAsset[];
  project: Project;
  selectedPreset: ExportSettings;
  timeline: Timeline;
}

export function useExportRunner({
  mediaAssets,
  project,
  selectedPreset,
  timeline,
}: UseExportRunnerInput) {
  const [outputPath, setOutputPath] = useState<string | null>(null);
  const [status, setStatus] = useState<ExportStatus>('idle');
  const [log, setLog] = useState('');
  const exportPlan = useMemo(
    () => buildFfmpegExportPlan({ mediaAssets, outputPath: outputPath ?? undefined, project, settings: selectedPreset, timeline }),
    [mediaAssets, outputPath, project, selectedPreset, timeline],
  );
  const canExport = exportPlan.args.length > 0 && status !== 'exporting';

  async function runExport() {
    const selectedOutputPath = outputPath ?? await chooseOutputPath(exportPlan.outputName);

    if (!selectedOutputPath) {
      return;
    }

    const nextPlan = buildFfmpegExportPlan({
      mediaAssets,
      outputPath: selectedOutputPath,
      project,
      settings: selectedPreset,
      timeline,
    });

    if (nextPlan.args.length === 0) {
      setStatus('error');
      setLog('Add at least one image clip before exporting.');
      return;
    }

    setOutputPath(selectedOutputPath);
    setStatus('exporting');
    setLog('Starting FFmpeg export...');

    try {
      // TODO: Stream FFmpeg stderr and parse time= progress instead of waiting for process completion.
      const result = await invoke<FfmpegRunResult>('run_ffmpeg', {
        request: {
          args: nextPlan.args,
        },
      });

      setStatus(result.success ? 'success' : 'error');
      setLog([result.log, result.stderr, result.stdout].filter(Boolean).join('\n\n'));
    } catch (error) {
      setStatus('error');
      setLog(formatExportError(error));
    }
  }

  return {
    canExport,
    exportPlan,
    log,
    outputPath,
    runExport,
    status,
  };
}

async function chooseOutputPath(defaultName: string) {
  try {
    return await save({
      defaultPath: defaultName,
      filters: [
        {
          name: 'MP4 video',
          extensions: ['mp4'],
        },
      ],
      title: 'Choose export output',
    });
  } catch {
    return window.prompt('Enter output path for FFmpeg export', defaultName);
  }
}

function formatExportError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);

  if (message.includes('__TAURI') || message.includes('IPC') || message.includes('invoke')) {
    return 'Export must run inside the Tauri desktop app. Start it with npm run tauri:dev after installing Rust, MSVC Build Tools, and FFmpeg.';
  }

  return message;
}
