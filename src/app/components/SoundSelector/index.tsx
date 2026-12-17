import { Radio, type RadioChangeEvent } from 'antd';
import type { SoundName } from '@audio/types';

interface SoundSelectorProps {
  value: SoundName;
  onSoundChange: (sound: SoundName) => void;
}

const sounds: { label: string; value: SoundName }[] = [
  { label: 'Low Pitch', value: 'low' },
  { label: 'High Pitch', value: 'high' },
];

const SoundSelector = ({ value, onSoundChange }: SoundSelectorProps) => (
  <Radio.Group
    className="sound-selector"
    options={sounds}
    onChange={(e: RadioChangeEvent) =>
      onSoundChange(e.target.value as SoundName)
    }
    value={value}
    optionType="button"
    aria-label="Click sound"
  />
);

export default SoundSelector;
