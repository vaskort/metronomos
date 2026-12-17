import { render, screen } from '@testing-library/react';
import BeatDots from './BeatDots';
import type { BeatLevel } from '@audio/types';

const pattern: BeatLevel[] = ['accent', 'normal', 'mute'];
const active = () =>
  screen
    .getAllByRole('button')
    .map((dot) => dot.classList.contains('beat-dot--active'));

describe('BeatDots', () => {
  it('lights only the beat now sounding', () => {
    render(
      <BeatDots
        pattern={pattern}
        activeBeat={1}
        beatCount={4}
        animate
        onCycle={vi.fn()}
      />
    );

    expect(active()).toEqual([false, true, false]);
  });

  it('lights nothing while stopped', () => {
    render(
      <BeatDots
        pattern={pattern}
        activeBeat={-1}
        beatCount={-1}
        animate
        onCycle={vi.fn()}
      />
    );

    expect(active()).toEqual([false, false, false]);
  });

  it('keeps showing the pattern, unlit, with visual feedback off', () => {
    render(
      <BeatDots
        pattern={pattern}
        activeBeat={0}
        beatCount={0}
        animate={false}
        onCycle={vi.fn()}
      />
    );

    expect(active()).toEqual([false, false, false]);
    expect(screen.getAllByRole('button')).toHaveLength(3);
  });
});
