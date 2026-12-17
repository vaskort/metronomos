import {
  DEFAULT_SETTINGS,
  hasSavedSettings,
  loadSettings,
  saveSettings,
} from './settings';
import { MAX_BPM, MAX_VOLUME } from './constants';

const KEY = 'metronomos:settings';

describe('settings', () => {
  it('returns the defaults on a first visit', () => {
    expect(hasSavedSettings()).toBe(false);
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('round-trips a partial save without losing the other fields', () => {
    saveSettings({ bpm: 132 });
    saveSettings({ sound: 'high' });

    expect(hasSavedSettings()).toBe(true);
    expect(loadSettings()).toEqual({
      ...DEFAULT_SETTINGS,
      bpm: 132,
      sound: 'high',
    });
  });

  it('falls back to the defaults when the stored value is not JSON', () => {
    window.localStorage.setItem(KEY, '{not json');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('clamps out-of-range numbers and rejects wrong types field by field', () => {
    window.localStorage.setItem(
      KEY,
      JSON.stringify({
        bpm: 9999,
        volume: 50,
        sound: 'cowbell',
        visualFeedback: 'yes',
        legendHidden: true,
        pattern: ['accent', 'loud'],
        subdivision: 7,
      })
    );

    expect(loadSettings()).toEqual({
      bpm: MAX_BPM,
      volume: MAX_VOLUME,
      sound: DEFAULT_SETTINGS.sound,
      pattern: DEFAULT_SETTINGS.pattern,
      subdivision: DEFAULT_SETTINGS.subdivision,
      visualFeedback: DEFAULT_SETTINGS.visualFeedback,
      legendHidden: true,
    });
  });

  it('survives storage that throws', () => {
    const spy = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('QuotaExceededError');
      });

    expect(() => saveSettings({ bpm: 100 })).not.toThrow();
    spy.mockRestore();
  });
});
