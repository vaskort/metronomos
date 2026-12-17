import { Button } from 'antd';
import { MinusOutlined, PlusOutlined } from '@ant-design/icons';
import {
  MAX_BEATS_PER_BAR,
  MIN_BEATS_PER_BAR,
  SUBDIVISIONS,
} from '@utils/constants';

interface RhythmControlsProps {
  beatsPerBar: number;
  subdivision: number;
  /** A step, not a value: the parent applies it to the live count. */
  onBeatsPerBarStep: (delta: number) => void;
  onSubdivisionChange: (subdivision: number) => void;
}

const SUBDIVISION_NAME: Record<number, string> = {
  1: 'Beat only',
  2: 'Eighth notes',
  3: 'Triplets',
  4: 'Sixteenth notes',
};

/**
 * Plain buttons rather than selects or radios on purpose: a focused button
 * does not swallow the space bar, so Space still starts and stops.
 */
const RhythmControls = ({
  beatsPerBar,
  subdivision,
  onBeatsPerBarStep,
  onSubdivisionChange,
}: RhythmControlsProps) => (
  <div className="rhythm-controls">
    <div>
      <span className="control-label" id="beats-per-bar-label">
        Beats per bar
      </span>
      <div className="rhythm-controls__row">
        <Button
          size="small"
          icon={<MinusOutlined />}
          disabled={beatsPerBar <= MIN_BEATS_PER_BAR}
          onClick={() => onBeatsPerBarStep(-1)}
          aria-label="Fewer beats per bar"
        />
        <output
          className="rhythm-controls__value"
          aria-labelledby="beats-per-bar-label"
        >
          {beatsPerBar}
        </output>
        <Button
          size="small"
          icon={<PlusOutlined />}
          disabled={beatsPerBar >= MAX_BEATS_PER_BAR}
          onClick={() => onBeatsPerBarStep(1)}
          aria-label="More beats per bar"
        />
      </div>
    </div>
    <div>
      <span className="control-label" id="clicks-per-beat-label">
        Clicks per beat
      </span>
      <div
        className="rhythm-controls__row"
        role="group"
        aria-labelledby="clicks-per-beat-label"
      >
        {SUBDIVISIONS.map((value) => (
          <Button
            key={value}
            size="small"
            type={value === subdivision ? 'primary' : 'default'}
            aria-pressed={value === subdivision}
            title={SUBDIVISION_NAME[value]}
            onClick={() => onSubdivisionChange(value)}
          >
            {value}
          </Button>
        ))}
      </div>
    </div>
  </div>
);

export default RhythmControls;
