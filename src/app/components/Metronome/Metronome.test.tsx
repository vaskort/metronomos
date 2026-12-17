import { act, fireEvent, render, screen } from '@testing-library/react';
import Metronome from './index';
import { COLOURS, INITIAL_BPM, MIN_BPM } from '@utils/constants';

// jsdom has no Web Audio; the engine is exercised in schedule.test.ts and in
// the browser. These cover the control wiring only.
const engine = vi.hoisted(() => ({
  togglePlaying: vi.fn(),
  updateVolume: vi.fn(),
  updateSound: vi.fn(),
  initial: vi.fn(),
}));

// Volume is real state so mute/unmute can be followed through a re-render.
vi.mock('@hooks/useMetronome', async () => {
  const { useState } = await import('react');
  const useMetronomeMock = (initial: {
    bpm: number;
    volume: number;
    sound: string;
  }) => {
    const [volume, setVolume] = useState(initial.volume);
    engine.initial(initial);
    return {
      isPlaying: false,
      togglePlaying: engine.togglePlaying,
      updateBpm: vi.fn(),
      updateSound: engine.updateSound,
      updateVolume: (value: number) => {
        engine.updateVolume(value);
        setVolume(value);
      },
      volume,
      beatIndex: -1,
      error: null,
    };
  };

  return { default: useMetronomeMock };
});

beforeEach(() => {
  Object.values(engine).forEach((mock) => mock.mockClear());
});

const press = (init: KeyboardEventInit, target: Element = document.body) =>
  fireEvent.keyDown(target, init);

const bpmField = () =>
  screen.getByLabelText('Beats per minute') as HTMLInputElement;

/**
 * Clicks synchronously inside one act() so React batches them into a single
 * render. Awaiting between clicks (as userEvent does) flushes state each time
 * and hides the stale-closure bug these tests exist to catch.
 */
const clickBatch = (element: HTMLElement, times: number) =>
  act(() => {
    for (let i = 0; i < times; i += 1) fireEvent.click(element);
  });

describe('Metronome tempo controls', () => {
  it('applies every increment when + is clicked rapidly', () => {
    render(<Metronome />);
    clickBatch(screen.getByLabelText('Increase tempo'), 5);

    // Reading inputBpm from the render closure leaves this at INITIAL_BPM + 1.
    expect(bpmField().value).toBe(String(INITIAL_BPM + 5));
  });

  it('applies every decrement when - is clicked rapidly', () => {
    render(<Metronome />);
    clickBatch(screen.getByLabelText('Decrease tempo'), 3);

    expect(bpmField().value).toBe(String(INITIAL_BPM - 3));
  });

  it('clamps to the minimum tempo', () => {
    render(<Metronome />);
    clickBatch(screen.getByLabelText('Decrease tempo'), INITIAL_BPM);

    expect(Number(bpmField().value)).toBe(MIN_BPM);
  });
});

describe('Metronome beat indicator', () => {
  it('rests on the primary colour before the first beat', () => {
    const { container } = render(<Metronome />);

    // beatIndex is -1 at rest; a plain `% 2 === 0` check lands on the
    // secondary colour there, because -1 % 2 is -1 in JavaScript.
    expect(container.querySelector('circle')?.getAttribute('fill')).toBe(
      COLOURS.PRIMARY
    );
  });
});

describe('Metronome hotkeys', () => {
  it('nudges the tempo with the arrow keys', () => {
    render(<Metronome />);

    press({ key: 'ArrowUp' });
    press({ key: 'ArrowUp' });
    press({ key: 'ArrowDown' });

    expect(bpmField().value).toBe(String(INITIAL_BPM + 1));
  });

  it('moves in steps of five with Shift', () => {
    render(<Metronome />);

    press({ key: 'ArrowUp', shiftKey: true });
    expect(bpmField().value).toBe(String(INITIAL_BPM + 5));

    press({ key: 'ArrowDown', shiftKey: true });
    press({ key: 'ArrowDown', shiftKey: true });
    expect(bpmField().value).toBe(String(INITIAL_BPM - 5));
  });

  it('starts and stops with the space bar', () => {
    render(<Metronome />);
    press({ code: 'Space', key: ' ' });

    expect(engine.togglePlaying).toHaveBeenCalledTimes(1);
  });

  it('mutes with M and restores the previous volume', () => {
    window.localStorage.setItem(
      'metronomos:settings',
      JSON.stringify({ volume: 0.6 })
    );
    render(<Metronome />);

    press({ key: 'm' });
    expect(engine.updateVolume).toHaveBeenLastCalledWith(0);
    expect(screen.getByText('Muted')).toBeInTheDocument();

    press({ key: 'm' });
    expect(engine.updateVolume).toHaveBeenLastCalledWith(0.6);
  });

  it('sets the tempo from taps on T', () => {
    const now = vi.spyOn(performance, 'now');
    render(<Metronome />);

    // Three taps 500ms apart is 120 BPM.
    [0, 500, 1000].forEach((time) => {
      now.mockReturnValue(time);
      act(() => {
        press({ key: 't' });
      });
    });
    now.mockRestore();

    expect(bpmField().value).toBe('120');
  });

  it('calls back for ? so the app can toggle the legend', () => {
    const onToggleLegend = vi.fn();
    render(<Metronome onToggleLegend={onToggleLegend} />);
    press({ key: '?', shiftKey: true });

    expect(onToggleLegend).toHaveBeenCalledTimes(1);
  });

  it('leaves keys alone while typing in the tempo field', () => {
    render(<Metronome />);

    // The field steps on ArrowUp by itself; ours must not add a second step.
    press({ key: 'ArrowUp' }, bpmField());
    press({ key: 'm' }, bpmField());
    press({ code: 'Space', key: ' ' }, bpmField());

    expect(bpmField().value).toBe(String(INITIAL_BPM + 1));
    expect(engine.updateVolume).not.toHaveBeenCalled();
    expect(engine.togglePlaying).not.toHaveBeenCalled();
  });

  it('ignores browser shortcuts that share a key', () => {
    render(<Metronome />);
    press({ key: 'm', metaKey: true });
    press({ key: 't', ctrlKey: true });

    expect(engine.updateVolume).not.toHaveBeenCalled();
  });
});

describe('Metronome remembered settings', () => {
  it('restores the last tempo, sound and volume', () => {
    window.localStorage.setItem(
      'metronomos:settings',
      JSON.stringify({ bpm: 132, sound: 'high', volume: 0.5 })
    );
    render(<Metronome />);

    expect(bpmField().value).toBe('132');
    expect(screen.getByRole('radio', { name: 'High Pitch' })).toBeChecked();
    expect(engine.initial).toHaveBeenCalledWith({
      bpm: 132,
      sound: 'high',
      volume: 0.5,
    });
  });

  it('saves changes for the next visit', () => {
    const { unmount } = render(<Metronome />);
    clickBatch(screen.getByLabelText('Increase tempo'), 4);
    fireEvent.click(screen.getByRole('radio', { name: 'High Pitch' }));
    unmount();

    render(<Metronome />);
    expect(bpmField().value).toBe(String(INITIAL_BPM + 4));
    expect(screen.getByRole('radio', { name: 'High Pitch' })).toBeChecked();
  });

  it('starts from the defaults when storage is corrupt', () => {
    window.localStorage.setItem('metronomos:settings', 'garbage');
    render(<Metronome />);

    expect(bpmField().value).toBe(String(INITIAL_BPM));
  });
});
