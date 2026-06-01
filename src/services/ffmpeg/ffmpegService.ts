import type { AudioClip, ExportPlan, ExportPlanInput, ImageClip, Project, TextClip } from '../../types';

interface RenderResolution {
  width: number;
  height: number;
}

export function generateFfmpegCommand(project: Project): string {
  return commandFromArgs('ffmpeg', generateFfmpegArgs(project));
}

export function generateFfmpegArgs(project: Project, outputPath?: string): string[] {
  const imageClips = getImageClips(project);
  const audioClips = getAudioClips(project);
  const textClips = getTextClips(project);
  const mediaById = new Map(project.mediaItems.map((item) => [item.id, item]));
  const resolution = getRenderResolution(project);
  const fps = project.exportSettings.fps ?? project.fps;
  const totalDuration = getTimelineDuration(project, imageClips, audioClips, textClips);
  const outputName = `${slugify(project.name)}.mp4`;
  const fontOption = getDrawTextFontOption(project);

  if (imageClips.length === 0) {
    return [];
  }

  const imageInputs = imageClips.flatMap((clip) => {
    const mediaItem = mediaById.get(clip.mediaItemId);
    return ['-loop', '1', '-t', formatSeconds(clip.duration), '-i', mediaItem?.source ?? clip.name];
  });
  const audioInputs = audioClips.flatMap((clip) => {
    const mediaItem = mediaById.get(clip.mediaItemId);
    return ['-i', mediaItem?.source ?? clip.name];
  });
  const filterComplex = buildFilterComplex({
    audioClips,
    audioInputOffset: imageClips.length,
    fps,
    fontOption,
    imageClips,
    resolution,
    textClips,
    totalDuration,
  });
  const audioArgs = audioClips.length > 0 ? ['-map', '[a]', '-c:a', 'aac', '-b:a', '192k'] : ['-an'];

  return [
    '-y',
    ...imageInputs,
    ...audioInputs,
    '-filter_complex',
    filterComplex,
    '-map',
    '[v]',
    ...audioArgs,
    '-t',
    formatSeconds(totalDuration),
    '-r',
    fps.toString(),
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '18',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    outputPath ?? outputName,
  ];
}

export function buildFfmpegExportPlan(input: ExportPlanInput): ExportPlan {
  const imageClipCount = getImageClips(input.project).length;
  const audioClipCount = getAudioClips(input.project).length;
  const textClipCount = getTextClips(input.project).length;
  const outputName = `${slugify(input.project.name)}.${input.settings.format}`;
  const project = {
    ...input.project,
    exportSettings: input.settings,
  };
  const args = generateFfmpegArgs(project, input.outputPath);
  const command = args.length > 0
    ? commandFromArgs('ffmpeg', args)
    : '# Add at least one image clip before exporting with FFmpeg.';

  return {
    args,
    outputName,
    summary: `${imageClipCount} image clips, ${audioClipCount} audio clips, ${textClipCount} text clips, ${formatResolution(getRenderResolution(input.project))}`,
    commandPreview: command,
  };
}

function buildFilterComplex({
  audioClips,
  audioInputOffset,
  fps,
  fontOption,
  imageClips,
  resolution,
  textClips,
  totalDuration,
}: {
  audioClips: AudioClip[];
  audioInputOffset: number;
  fps: number;
  fontOption: string;
  imageClips: ImageClip[];
  resolution: RenderResolution;
  textClips: TextClip[];
  totalDuration: number;
}) {
  const imageFilters = imageClips.map((clip, index) => {
    // TODO: Render manga motion effects (slow-zoom, panel-focus, webtoon-scroll-down) in FFmpeg with zoompan/crop filters.
    const fitFilter = getImageFitFilter(clip, resolution);
    const captionFilter = clip.caption ? `,${buildCaptionFilter(clip.caption, resolution, fontOption)}` : '';

    return `[${index}:v]${fitFilter},setsar=1,fps=${fps},format=yuv420p${captionFilter}[v${index}]`;
  });
  const concatInputs = imageClips.map((_, index) => `[v${index}]`).join('');
  const videoOutputLabel = textClips.length > 0 ? 'vbase' : 'v';
  const videoConcat = `${concatInputs}concat=n=${imageClips.length}:v=1:a=0[${videoOutputLabel}]`;
  const textFilters = buildTextClipFilters(textClips, resolution, fontOption, videoOutputLabel);
  const audioFilters = audioClips.map((clip, index) => {
    const inputIndex = audioInputOffset + index;
    const delay = Math.max(0, Math.round(clip.startTime * 1000));
    const volume = clip.isBackgroundMusic ? Math.min(clip.volume, 0.35) : clip.volume;

    return `[${inputIndex}:a]atrim=0:${formatSeconds(clip.duration)},asetpts=PTS-STARTPTS,adelay=${delay}|${delay},volume=${volume}[a${index}]`;
  });
  const audioMix =
    audioClips.length > 0
      ? `${audioClips.map((_, index) => `[a${index}]`).join('')}amix=inputs=${audioClips.length}:normalize=0,atrim=0:${formatSeconds(totalDuration)}[a]`
      : '';

  return [...imageFilters, videoConcat, ...textFilters, ...audioFilters, audioMix].filter(Boolean).join(';');
}

function getImageFitFilter(clip: ImageClip, resolution: RenderResolution) {
  if (clip.fit === 'cover') {
    return `scale=${resolution.width}:${resolution.height}:force_original_aspect_ratio=increase,crop=${resolution.width}:${resolution.height}`;
  }

  if (clip.fit === 'stretch') {
    return `scale=${resolution.width}:${resolution.height}`;
  }

  return `scale=${resolution.width}:${resolution.height}:force_original_aspect_ratio=decrease,pad=${resolution.width}:${resolution.height}:(ow-iw)/2:(oh-ih)/2:color=black`;
}

function buildCaptionFilter(caption: string, resolution: RenderResolution, fontOption: string) {
  const fontSize = Math.round(resolution.height * 0.045);
  const borderWidth = Math.max(3, Math.round(fontSize * 0.08));
  const y = `h-text_h-${Math.round(resolution.height * 0.08)}`;

  return buildDrawTextFilter({
    borderWidth,
    enable: null,
    fontOption,
    fontSize,
    text: caption,
    x: '(w-text_w)/2',
    y,
  });
}

function buildTextClipFilters(textClips: TextClip[], resolution: RenderResolution, fontOption: string, inputLabel: string) {
  let currentInputLabel = inputLabel;

  return textClips.map((clip, index) => {
    const outputLabel = index === textClips.length - 1 ? 'v' : `vtext${index}`;
    const fontSize = clampNumber(clip.fontSize, Math.round(resolution.height * 0.028), Math.round(resolution.height * 0.09));
    const borderWidth = Math.max(3, Math.round(fontSize * 0.08));
    const enable = `between(t\\,${formatSeconds(clip.startTime)}\\,${formatSeconds(clip.startTime + clip.duration)})`;
    const filter = `[${currentInputLabel}]${buildDrawTextFilter({
      borderWidth,
      enable,
      fontOption,
      fontSize,
      text: clip.text,
      x: '(w-text_w)/2',
      y: `h-text_h-${Math.round(resolution.height * 0.08)}`,
    })}[${outputLabel}]`;

    currentInputLabel = outputLabel;

    return filter;
  });
}

function buildDrawTextFilter({
  borderWidth,
  enable,
  fontOption,
  fontSize,
  text,
  x,
  y,
}: {
  borderWidth: number;
  enable: string | null;
  fontOption: string;
  fontSize: number;
  text: string;
  x: string;
  y: string;
}) {
  const enableOption = enable ? `:enable='${enable}'` : '';

  return `drawtext=${fontOption}:text='${escapeDrawText(text)}':fontcolor=white:fontsize=${fontSize}:borderw=${borderWidth}:bordercolor=black:x=${x}:y=${y}:fix_bounds=1${enableOption}`;
}

function getImageClips(project: Project) {
  return project.tracks
    .filter((track) => track.type === 'image' && track.visible)
    .flatMap((track) => track.clips)
    .filter((clip): clip is ImageClip => clip.type === 'image')
    .sort((first, second) => first.startTime - second.startTime);
}

function getAudioClips(project: Project) {
  return project.tracks
    .filter((track) => track.type === 'audio' && !track.muted)
    .flatMap((track) => track.clips)
    .filter((clip): clip is AudioClip => clip.type === 'audio' && !clip.muted)
    .sort((first, second) => first.startTime - second.startTime);
}

function getTextClips(project: Project) {
  return project.tracks
    .filter((track) => track.type === 'text' && track.visible)
    .flatMap((track) => track.clips)
    .filter((clip): clip is TextClip => clip.type === 'text' && !clip.muted)
    .sort((first, second) => first.startTime - second.startTime);
}

function getTimelineDuration(project: Project, imageClips: ImageClip[], audioClips: AudioClip[], textClips: TextClip[]) {
  const clipDuration = [...imageClips, ...audioClips, ...textClips].reduce(
    (duration, clip) => Math.max(duration, clip.startTime + clip.duration),
    0,
  );

  return Math.max(project.duration, clipDuration, 1);
}

function getRenderResolution(project: Project): RenderResolution {
  if (project.aspectRatio === '9:16') {
    return { width: 1080, height: 1920 };
  }

  if (project.aspectRatio === '16:9') {
    return { width: 1920, height: 1080 };
  }

  return project.resolution;
}

function formatResolution(resolution: RenderResolution) {
  return `${resolution.width}x${resolution.height}`;
}

function formatSeconds(value: number) {
  return Number.isInteger(value) ? value.toString() : value.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
}

function getDrawTextFontOption(project: Project) {
  const fontFile = typeof project.metadata?.captionFontFile === 'string' ? project.metadata.captionFontFile : '';

  if (fontFile) {
    return `fontfile='${escapeFilterPath(fontFile)}'`;
  }

  // TODO: Allow users to configure a bundled Unicode font file for fully reliable Vietnamese drawtext rendering.
  // Fallback: Arial works on many Windows/macOS installs through FFmpeg fontconfig; if FFmpeg cannot resolve it,
  // the Rust runner returns stderr so the UI can show a clear export error instead of silently producing bad output.
  return "font='Arial'";
}

function commandFromArgs(binary: string, args: string[]) {
  return [binary, ...args].map(quoteCommandArg).join(' ');
}

function quoteCommandArg(value: string) {
  if (/^[a-zA-Z0-9_./:=+\-[\]@]+$/.test(value)) {
    return value;
  }

  return `"${value.replaceAll('\\', '/').replaceAll('"', '\\"')}"`;
}
function escapeDrawText(value: string) {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll(':', '\\:')
    .replaceAll("'", "\\'")
    .replaceAll('%', '\\%')
    .replaceAll('\n', '\\n');
}

function escapeFilterPath(value: string) {
  return value
    .replaceAll('\\', '/')
    .replaceAll(':', '\\:')
    .replaceAll("'", "\\'");
}

function clampNumber(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'export';
}
