export type HotkeyAction =
  | 'toggle'
  | 'tempoUp'
  | 'tempoDown'
  | 'tempoUpBig'
  | 'tempoDownBig'
  | 'tap'
  | 'mute'
  | 'legend';

/** What the on-screen legend shows. Keep in step with resolveHotkey below. */
export const HOTKEY_LEGEND: { keys: string[]; label: string }[] = [
  { keys: ['Space'], label: 'Start / stop' },
  { keys: ['↑', '↓'], label: 'Tempo' },
  { keys: ['Shift', '↑', '↓'], label: '±5' },
  { keys: ['T'], label: 'Tap' },
  { keys: ['M'], label: 'Mute' },
  { keys: ['?'], label: 'Hide' },
];

const TEXT_ENTRY =
  'input:not([type="radio"]):not([type="checkbox"]), textarea, [contenteditable="true"]';

/**
 * Maps a keydown to an action, or null when the key is not ours or belongs to
 * whatever has focus.
 */
export function resolveHotkey(event: KeyboardEvent): HotkeyAction | null {
  // Leave browser and OS shortcuts (Cmd+T, Ctrl+M, Alt+Up…) alone.
  if (event.ctrlKey || event.metaKey || event.altKey) return null;

  const target = event.target instanceof Element ? event.target : null;
  // Typing in the BPM box must stay typing.
  if (target?.closest(TEXT_ENTRY)) return null;

  if (event.code === 'Space') {
    // On a radio or checkbox the space bar selects it.
    if (event.repeat || target?.closest('input')) return null;
    return 'toggle';
  }

  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    // Sliders and radio groups already use the arrows themselves. Repeats are
    // allowed here: holding an arrow to sweep the tempo is the point.
    if (target?.closest('[role="slider"], input[type="radio"]')) return null;
    const up = event.key === 'ArrowUp';
    if (event.shiftKey) return up ? 'tempoUpBig' : 'tempoDownBig';
    return up ? 'tempoUp' : 'tempoDown';
  }

  if (event.repeat) return null;

  // Some layouts and synthetic key events report Shift+/ as '/' rather than
  // '?', so the physical key is accepted too.
  if (event.code === 'Slash' && event.shiftKey) return 'legend';

  switch (event.key) {
    case 't':
    case 'T':
      return 'tap';
    case 'm':
    case 'M':
      return 'mute';
    case '?':
      return 'legend';
    default:
      return null;
  }
}
