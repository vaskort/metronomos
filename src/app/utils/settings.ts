import type { SoundName } from '@audio/types';
import {
  INITIAL_BPM,
  INITIAL_VOLUME,
  MAX_BPM,
  MAX_VOLUME,
  MIN_BPM,
} from './constants';

export interface Settings {
  bpm: number;
  sound: SoundName;
  volume: number;
  visualFeedback: boolean;
  legendHidden: boolean;
}

const STORAGE_KEY = 'metronomos:settings';

export const DEFAULT_SETTINGS: Settings = {
  bpm: INITIAL_BPM,
  sound: 'low',
  volume: INITIAL_VOLUME,
  visualFeedback: true,
  legendHidden: false,
};

/**
 * Every storage access is wrapped: localStorage throws in Safari private mode,
 * when the quota is full, and when cookies are blocked. Losing a saved tempo
 * is fine; losing the metronome to an uncaught exception is not.
 */
function readRaw(): Record<string, unknown> | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/** True when a previous visit left settings behind. */
export function hasSavedSettings(): boolean {
  return readRaw() !== null;
}

/**
 * Stored values are validated field by field, so one bad entry (an old schema,
 * a hand-edited value) falls back to its default without discarding the rest.
 */
export function loadSettings(): Settings {
  const raw = readRaw();
  if (!raw) return { ...DEFAULT_SETTINGS };

  return {
    bpm: isNumber(raw.bpm)
      ? clamp(Math.round(raw.bpm), MIN_BPM, MAX_BPM)
      : DEFAULT_SETTINGS.bpm,
    sound:
      raw.sound === 'low' || raw.sound === 'high'
        ? raw.sound
        : DEFAULT_SETTINGS.sound,
    volume: isNumber(raw.volume)
      ? clamp(raw.volume, 0, MAX_VOLUME)
      : DEFAULT_SETTINGS.volume,
    visualFeedback:
      typeof raw.visualFeedback === 'boolean'
        ? raw.visualFeedback
        : DEFAULT_SETTINGS.visualFeedback,
    legendHidden:
      typeof raw.legendHidden === 'boolean'
        ? raw.legendHidden
        : DEFAULT_SETTINGS.legendHidden,
  };
}

/** Merges into what is stored, so independent callers don't clobber each other. */
export function saveSettings(patch: Partial<Settings>): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...loadSettings(), ...patch })
    );
  } catch {
    // Nothing useful to do: the app works the same, it just won't remember.
  }
}
