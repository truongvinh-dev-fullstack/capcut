import { Download } from 'lucide-react';
import { useState } from 'react';
import type { ExportSettings, MediaAsset, Project, Timeline } from '../../../types';
import { useExportRunner } from '../hooks/useExportRunner';

interface ExportPanelProps {
  mediaAssets: MediaAsset[];
  project: Project;
  timeline: Timeline;
}

const presets: ExportSettings[] = [
  { format: 'mp4', quality: 'youtube-1080p', videoCodec: 'libx264', audioCodec: 'aac' },
  { format: 'mp4', quality: 'draft-720p', videoCodec: 'libx264', audioCodec: 'aac' },
];

export function ExportPanel({ mediaAssets, project, timeline }: ExportPanelProps) {
  const [selectedPreset, setSelectedPreset] = useState(presets[0]);
  const { canExport, exportPlan, log, outputPath, runExport, status } = useExportRunner({
    mediaAssets,
    project,
    selectedPreset,
    timeline,
  });

  return (
    <section className="inspector-section">
      <h2>Export</h2>
      <div className="preset-row">
        {presets.map((preset) => (
          <button
            className={`preset-button ${preset.quality === selectedPreset.quality ? 'is-active' : ''}`}
            key={preset.quality}
            type="button"
            onClick={() => setSelectedPreset(preset)}
          >
            {preset.quality}
          </button>
        ))}
      </div>
      <div className={`export-status export-status--${status}`}>
        <span>Status: {status}</span>
        {exportPlan.args.length === 0 ? <span>Add at least one image clip before exporting.</span> : null}
        {outputPath ? <span>{outputPath}</span> : null}
      </div>
      <div className="export-plan">
        <span>{exportPlan.summary}</span>
        <pre>{exportPlan.commandPreview}</pre>
      </div>
      {log ? (
        <div className="export-log">
          <pre>{log}</pre>
        </div>
      ) : null}
      <button className="export-button" type="button" disabled={!canExport} onClick={runExport}>
        <Download size={16} />
        {status === 'exporting' ? 'Exporting...' : 'Export'}
      </button>
    </section>
  );
}
