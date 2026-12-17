import { Slider } from 'antd';
import { MAX_VOLUME } from '@utils/constants';

interface VolumeControlProps {
  updateVolume: (value: number) => void;
  volume: number;
}

const percent = (value: number) => `${Math.round(value * 100)}%`;

const VolumeControl = ({ updateVolume, volume }: VolumeControlProps) => (
  <div className="volume-control">
    <div className="volume-control__head">
      <span className="control-label">Volume</span>
      <span className="volume-control__value">
        {volume === 0 ? 'Muted' : percent(volume)}
      </span>
    </div>
    <Slider
      min={0}
      max={MAX_VOLUME}
      step={0.01}
      value={volume}
      onChange={updateVolume}
      ariaLabelForHandle="Volume"
      tooltip={{ formatter: (value?: number) => percent(value ?? 0) }}
    />
  </div>
);

export default VolumeControl;
