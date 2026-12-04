import Phaser from 'phaser';

const STORAGE_KEY = 'droid-blaster-settings';

export type Settings = {
  music: number;
  sfx: number;
};

export const VOLUME_STEPS = [
  { value: 0, label: 'OFF' },
  { value: 0.34, label: 'LOW' },
  { value: 0.67, label: 'MID' },
  { value: 1, label: 'HIGH' },
] as const;

const DEFAULTS: Settings = { music: 1, sfx: 1 };

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULTS };
    }
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      music: clampVolume(parsed.music),
      sfx: clampVolume(parsed.sfx),
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(next: Settings): Settings {
  const settings = {
    music: clampVolume(next.music),
    sfx: clampVolume(next.sfx),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Private mode or a native webview without storage still plays with in-memory values.
  }
  return settings;
}

export function volumeLabel(value: number): string {
  const step = nearestStep(value);
  return step.label;
}

export function cycleVolume(value: number, direction: -1 | 1): number {
  const index = VOLUME_STEPS.indexOf(nearestStep(value));
  const next = (index + direction + VOLUME_STEPS.length) % VOLUME_STEPS.length;
  return VOLUME_STEPS[next].value;
}

export function applySound(sound: Phaser.Sound.BaseSoundManager): void {
  const settings = loadSettings();
  for (const key of ['title', 'overview', 'music-foundry', 'music-glass', 'music-core'] as const) {
    setVolume(sound.get(key), settings.music);
  }
  for (const key of ['laser', 'explode', 'shiphit', 'pickup-gold', 'pickup-power', 'pickup-cube'] as const) {
    setVolume(sound.get(key), settings.sfx);
  }
}

function setVolume(sound: Phaser.Sound.BaseSound | null, volume: number): void {
  if (sound && 'setVolume' in sound && typeof sound.setVolume === 'function') {
    sound.setVolume(volume);
  }
}

function nearestStep(value: number) {
  return VOLUME_STEPS.reduce((best, step) =>
    Math.abs(step.value - value) < Math.abs(best.value - value) ? step : best,
  );
}

function clampVolume(value: unknown): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return 1;
  }
  return Math.min(1, Math.max(0, value));
}
