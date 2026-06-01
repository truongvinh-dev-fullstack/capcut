import type { MediaAsset, MediaItem } from '../types';

export const DEFAULT_IMAGE_DURATION = 5;
export const DEFAULT_AUDIO_DURATION = 30;

export async function createMediaItem(file: File): Promise<MediaItem> {
  const isAudio = file.type.startsWith('audio/');
  const source = URL.createObjectURL(file);
  const importedAt = new Date().toISOString();
  const duration = isAudio ? await getAudioDuration(source) : DEFAULT_IMAGE_DURATION;
  const baseItem = {
    id: crypto.randomUUID(),
    name: file.name,
    sourceKind: 'local-file' as const,
    source,
    duration,
    importedAt,
    metadata: {
      fileSize: file.size,
      path: file.name,
    },
  };

  if (isAudio) {
    return {
      ...baseItem,
      type: 'audio',
      mimeType: file.type,
    };
  }

  return {
    ...baseItem,
    type: 'image',
    width: 1920,
    height: 1080,
    mimeType: file.type,
  };
}

export function toMediaAsset(item: MediaItem): MediaAsset[] {
  if (item.type === 'text') {
    return [];
  }

  return [
    {
      id: item.id,
      name: item.name,
      type: item.type,
      sourceUrl: item.type === 'image' ? resolveImageSource(item) : item.source,
      size: typeof item.metadata?.fileSize === 'number' ? item.metadata.fileSize : 0,
      duration: item.duration,
      importedAt: item.importedAt,
      path: typeof item.metadata?.path === 'string' ? item.metadata.path : item.source,
    },
  ];
}

function getAudioDuration(source: string) {
  return new Promise<number>((resolve) => {
    const audio = new Audio();
    const cleanup = () => {
      audio.removeAttribute('src');
      audio.load();
    };

    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const duration = Number.isFinite(audio.duration)
        ? Math.round(audio.duration * 10) / 10
        : DEFAULT_AUDIO_DURATION;

      cleanup();
      resolve(duration);
    };
    audio.onerror = () => {
      cleanup();
      resolve(DEFAULT_AUDIO_DURATION);
    };
    audio.src = source;
  });
}

function resolveImageSource(item: MediaItem) {
  if (item.source.startsWith('blob:') || item.source.startsWith('data:') || item.source.startsWith('http')) {
    return item.source;
  }

  // TODO: Replace this generated placeholder with persisted thumbnail metadata when project assets are stored natively.
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
      <rect width="640" height="360" fill="#101010"/>
      <rect x="24" y="24" width="592" height="312" rx="18" fill="#242424" stroke="#37c6b0" stroke-width="3"/>
      <text x="320" y="174" fill="#f2eee7" font-family="Arial" font-size="26" text-anchor="middle">Manga panel</text>
      <text x="320" y="212" fill="#a9a49b" font-family="Arial" font-size="18" text-anchor="middle">${escapeXml(item.name)}</text>
    </svg>
  `;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function escapeXml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}
