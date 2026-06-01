import type { Clip, ClipEffect } from '../../../types';

type ImageEffectOption =
  | 'none'
  | 'zoom-in'
  | 'zoom-out'
  | 'pan-down'
  | 'slow-zoom'
  | 'webtoon-scroll-down'
  | 'panel-focus';
type ActiveImageEffect = Exclude<ImageEffectOption, 'none'>;

interface ClipInspectorProps {
  clip: Clip;
  onUpdateClip: (clipId: string, updater: (clip: Clip) => Clip) => void;
}

export function ClipInspector({ clip, onUpdateClip }: ClipInspectorProps) {
  if (clip.type === 'image') {
    const effect = getImageEffect(clip.effects);

    return (
      <section className="inspector-section">
        <h2>Image Clip</h2>
        <label className="inspector-field">
          <span>Duration</span>
          <input
            min="0.5"
            step="0.5"
            type="number"
            value={clip.duration}
            onChange={(event) =>
              onUpdateClip(clip.id, (currentClip) =>
                currentClip.type === 'image'
                  ? { ...currentClip, duration: toPositiveNumber(event.target.value, currentClip.duration) }
                  : currentClip,
              )
            }
          />
        </label>
        <label className="inspector-field">
          <span>Effect</span>
          <select
            value={effect}
            onChange={(event) =>
              onUpdateClip(clip.id, (currentClip) =>
                currentClip.type === 'image'
                  ? { ...currentClip, effects: createImageEffects(event.target.value as ImageEffectOption, currentClip.duration) }
                  : currentClip,
              )
            }
          >
            <option value="none">none</option>
            <option value="zoom-in">zoom-in</option>
            <option value="zoom-out">zoom-out</option>
            <option value="pan-down">pan-down</option>
            <option value="slow-zoom">slow zoom</option>
            <option value="webtoon-scroll-down">webtoon scroll down</option>
            <option value="panel-focus">panel focus</option>
          </select>
        </label>
        <label className="inspector-field">
          <span>Caption</span>
          <textarea
            rows={3}
            value={clip.caption ?? ''}
            onChange={(event) =>
              onUpdateClip(clip.id, (currentClip) =>
                currentClip.type === 'image' ? { ...currentClip, caption: event.target.value } : currentClip,
              )
            }
          />
        </label>
      </section>
    );
  }

  if (clip.type === 'audio') {
    return (
      <section className="inspector-section">
        <h2>Audio Clip</h2>
        <label className="inspector-field">
          <span>Volume</span>
          <input
            max="2"
            min="0"
            step="0.05"
            type="range"
            value={clip.volume}
            onChange={(event) =>
              onUpdateClip(clip.id, (currentClip) =>
                currentClip.type === 'audio'
                  ? { ...currentClip, volume: toPositiveNumber(event.target.value, currentClip.volume) }
                  : currentClip,
              )
            }
          />
          <strong>{Math.round(clip.volume * 100)}%</strong>
        </label>
        <label className="inspector-field">
          <span>Start Time</span>
          <input
            min="0"
            step="0.5"
            type="number"
            value={clip.startTime}
            onChange={(event) =>
              onUpdateClip(clip.id, (currentClip) =>
                currentClip.type === 'audio'
                  ? { ...currentClip, startTime: toPositiveNumber(event.target.value, currentClip.startTime) }
                  : currentClip,
              )
            }
          />
        </label>
        <label className="inspector-check">
          <input
            checked={clip.isBackgroundMusic}
            type="checkbox"
            onChange={(event) =>
              onUpdateClip(clip.id, (currentClip) =>
                currentClip.type === 'audio'
                  ? { ...currentClip, isBackgroundMusic: event.target.checked }
                  : currentClip,
              )
            }
          />
          <span>Background music</span>
        </label>
      </section>
    );
  }

  return (
    <section className="inspector-section">
      <h2>Text Clip</h2>
      <label className="inspector-field">
        <span>Text</span>
        <textarea
          rows={4}
          value={clip.text}
          onChange={(event) =>
            onUpdateClip(clip.id, (currentClip) =>
              currentClip.type === 'text'
                ? { ...currentClip, text: event.target.value, name: event.target.value || currentClip.name }
                : currentClip,
            )
          }
        />
      </label>
      <label className="inspector-field">
        <span>Start Time</span>
        <input
          min="0"
          step="0.5"
          type="number"
          value={clip.startTime}
          onChange={(event) =>
            onUpdateClip(clip.id, (currentClip) =>
              currentClip.type === 'text'
                ? { ...currentClip, startTime: toPositiveNumber(event.target.value, currentClip.startTime) }
                : currentClip,
            )
          }
        />
      </label>
      <label className="inspector-field">
        <span>Duration</span>
        <input
          min="0.5"
          step="0.5"
          type="number"
          value={clip.duration}
          onChange={(event) =>
            onUpdateClip(clip.id, (currentClip) =>
              currentClip.type === 'text'
                ? { ...currentClip, duration: toPositiveNumber(event.target.value, currentClip.duration) }
                : currentClip,
            )
          }
        />
      </label>
      <label className="inspector-field">
        <span>Font Size</span>
        <input
          min="8"
          step="1"
          type="number"
          value={clip.fontSize}
          onChange={(event) =>
            onUpdateClip(clip.id, (currentClip) =>
              currentClip.type === 'text'
                ? { ...currentClip, fontSize: toPositiveNumber(event.target.value, currentClip.fontSize) }
                : currentClip,
            )
          }
        />
      </label>
    </section>
  );
}

function getImageEffect(effects: ClipEffect[]): ImageEffectOption {
  const effect = effects.find((item): item is ClipEffect & { type: ActiveImageEffect } =>
    item.type === 'zoom-in'
      || item.type === 'zoom-out'
      || item.type === 'pan-down'
      || item.type === 'slow-zoom'
      || item.type === 'webtoon-scroll-down'
      || item.type === 'panel-focus',
  );

  return effect?.type ?? 'none';
}

function createImageEffects(effect: ImageEffectOption, duration: number): ClipEffect[] {
  if (effect === 'none') {
    return [];
  }

  return [
    {
      id: crypto.randomUUID(),
      type: effect,
      enabled: true,
      startTime: 0,
      duration,
      parameters: {},
    },
  ];
}

function toPositiveNumber(value: string, fallback: number) {
  const parsedValue = Number(value);

  return Number.isFinite(parsedValue) && parsedValue >= 0 ? parsedValue : fallback;
}
