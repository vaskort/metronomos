import type { BeatLevel } from '@audio/types';

interface BeatDotsProps {
  pattern: BeatLevel[];
  /** Beat of the bar now sounding, or -1 when stopped. */
  activeBeat: number;
  /** Changes on every beat; restarts the pulse even in a one-beat bar. */
  beatCount: number;
  /** When false the dots still show the pattern but do not light up. */
  animate: boolean;
  onCycle: (beat: number) => void;
}

const LEVEL_NAME: Record<BeatLevel, string> = {
  accent: 'accented',
  normal: 'normal',
  mute: 'silent',
};

/**
 * One dot per beat of the bar. Each is a button: it shows how that beat
 * sounds, lights up when it plays, and cycles normal → accent → silent when
 * pressed.
 */
const BeatDots = ({
  pattern,
  activeBeat,
  beatCount,
  animate,
  onCycle,
}: BeatDotsProps) => (
  <div className="beat-dots" role="group" aria-label="Beats in the bar">
    {pattern.map((level, beat) => {
      const active = animate && beat === activeBeat;

      return (
        <button
          // Keyed on the beat count while active so the element remounts and
          // the CSS pulse plays once per beat.
          key={active ? `${beat}-${beatCount}` : beat}
          type="button"
          className={`beat-dot beat-dot--${level}${active ? ' beat-dot--active' : ''}`}
          onClick={() => onCycle(beat)}
          aria-label={`Beat ${beat + 1}, ${LEVEL_NAME[level]}`}
          title="Click to change: normal, accent, silent"
        />
      );
    })}
  </div>
);

export default BeatDots;
