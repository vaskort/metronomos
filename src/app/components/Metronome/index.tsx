import { useCallback, useEffect, useRef, useState } from 'react';
import useMetronome from '@hooks/useMetronome';
import useWakeLock from '@hooks/useWakeLock';
import useHotkeys from '@hooks/useHotkeys';
import { Row, Col, Button, InputNumber, message, Slider, Checkbox } from 'antd';
import {
  PlayCircleOutlined,
  PauseCircleOutlined,
  MinusOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { MIN_BPM, MAX_BPM, COLOURS, INITIAL_VOLUME } from '@utils/constants';
import { loadSettings, saveSettings } from '@utils/settings';
import { tempoName } from '@utils/tempo';
import { trackEvent } from '@app/analytics';
import type { SoundName } from '@audio/types';
import SoundSelector from '@components/SoundSelector';
import VisualFeedback from '@components/VisualFeedback/VisualFeedback';
import VolumeControl from '@components/VolumeControl/VolumeControl';

/** Taps further apart than this start a new measurement. */
const TAP_TIMEOUT_MS = 2000;
/** Shift + arrow step. */
const BIG_STEP = 5;

interface MetronomeProps {
  /** Called by the `?` hotkey; the legend itself lives outside this component. */
  onToggleLegend?: () => void;
}

const Metronome = ({ onToggleLegend }: MetronomeProps) => {
  // Read once: what the last visit left behind, or the defaults.
  const [saved] = useState(loadSettings);
  const [inputBpm, setInputBpm] = useState(saved.bpm);
  const [sound, setSound] = useState<SoundName>(saved.sound);
  const [visualFeedback, setVisualFeedback] = useState(saved.visualFeedback);
  const {
    isPlaying,
    togglePlaying,
    updateBpm,
    updateSound,
    updateVolume,
    volume,
    beatIndex,
    error,
  } = useMetronome({
    bpm: saved.bpm,
    volume: saved.volume,
    sound: saved.sound,
  });
  const tapTimes = useRef<number[]>([]);
  const [messageApi, contextHolder] = message.useMessage();

  // beatIndex is -1 until the first beat lands, so the +1 keeps the resting
  // circle on the primary colour and lets the first beat flip it — matching
  // the desktop app, which seeded the colour and toggled from there.
  const color = (beatIndex + 1) % 2 === 0 ? COLOURS.PRIMARY : COLOURS.SECONDARY;

  // Mirrors inputBpm so the +/- buttons read the live tempo. Reading the state
  // variable instead means several clicks inside one render batch all see the
  // same stale value, and every click but the first is lost.
  const bpmRef = useRef(saved.bpm);

  useEffect(() => {
    saveSettings({ bpm: inputBpm, sound, volume, visualFeedback });
  }, [inputBpm, sound, volume, visualFeedback]);

  const handleInputBpmChange = useCallback(
    (value: number | null) => {
      if (value === null) return;
      const bpm = Math.min(Math.max(value, MIN_BPM), MAX_BPM);
      bpmRef.current = bpm;
      setInputBpm(bpm);
      updateBpm(bpm);
    },
    [updateBpm]
  );

  const nudgeBpm = useCallback(
    (delta: number) => handleInputBpmChange(bpmRef.current + delta),
    [handleInputBpmChange]
  );

  const handleSoundChange = useCallback(
    (value: SoundName) => {
      setSound(value);
      updateSound(value);
    },
    [updateSound]
  );

  const handleToggle = useCallback(() => {
    if (!isPlaying) trackEvent('metronome_start', { bpm: bpmRef.current });
    void togglePlaying();
  }, [isPlaying, togglePlaying]);

  const handleTapTempo = useCallback(() => {
    const now = performance.now();
    const taps = tapTimes.current;

    if (taps.length && now - taps[taps.length - 1] > TAP_TIMEOUT_MS) {
      taps.length = 0;
    }

    taps.push(now);
    // Average the last few intervals rather than using only the most recent
    // one, so a single uneven tap doesn't throw the tempo off.
    if (taps.length > 5) taps.shift();

    if (taps.length < 3) {
      messageApi.open({
        key: 'tap-tempo',
        type: 'info',
        content: 'Keep tapping to set the tempo...',
        duration: 2,
      });
      return;
    }

    // Once per run of taps, not once per tap.
    if (taps.length === 3) trackEvent('tap_tempo_used');

    const averageMs = (taps[taps.length - 1] - taps[0]) / (taps.length - 1);
    handleInputBpmChange(Math.round(60000 / averageMs));
  }, [handleInputBpmChange, messageApi]);

  // Mute is just volume 0, so the slider always tells the truth. The level to
  // come back to is kept here rather than in state: nothing renders from it.
  const volumeRef = useRef(volume);
  volumeRef.current = volume;
  const volumeBeforeMute = useRef<number | null>(null);

  const toggleMute = useCallback(() => {
    if (volumeRef.current > 0) {
      volumeBeforeMute.current = volumeRef.current;
      updateVolume(0);
    } else {
      updateVolume(volumeBeforeMute.current ?? INITIAL_VOLUME);
      volumeBeforeMute.current = null;
    }
  }, [updateVolume]);

  useEffect(() => {
    if (error) {
      messageApi.open({ key: 'audio-error', type: 'error', content: error });
    }
  }, [error, messageApi]);

  useHotkeys(
    {
      toggle: handleToggle,
      tempoUp: () => nudgeBpm(1),
      tempoDown: () => nudgeBpm(-1),
      tempoUpBig: () => nudgeBpm(BIG_STEP),
      tempoDownBig: () => nudgeBpm(-BIG_STEP),
      tap: handleTapTempo,
      mute: toggleMute,
      legend: () => onToggleLegend?.(),
    },
    (action) => trackEvent('hotkey_used', { key: action })
  );

  useWakeLock(isPlaying);

  return (
    <>
      {contextHolder}
      <VisualFeedback
        color={color}
        visualFeedback={visualFeedback}
        isPlaying={isPlaying}
      />
      <div className="bpm-hero">
        <InputNumber
          className="bpm-input"
          variant="borderless"
          controls={false}
          value={inputBpm}
          onChange={handleInputBpmChange}
          min={MIN_BPM}
          max={MAX_BPM}
          inputMode="numeric"
          aria-label="Beats per minute"
        />
        <p className="bpm-caption">
          <span>BPM</span>
          <span aria-hidden="true">·</span>
          <span>{tempoName(inputBpm)}</span>
        </p>
      </div>
      <Row gutter={[16, 16]} align="middle" wrap={false}>
        {/* flex, not span: the buttons are a fixed 40px (.tempo-step-btn),
            so their column needs a fixed width too — a percentage span
            narrows below 40px on wide screens and clips the button. */}
        <Col flex="56px" style={{ textAlign: 'center' }}>
          <Button
            className="tempo-step-btn"
            icon={<MinusOutlined />}
            onClick={() => nudgeBpm(-1)}
            aria-label="Decrease tempo"
            aria-keyshortcuts="ArrowDown"
          />
        </Col>
        <Col flex="auto">
          <Slider
            min={MIN_BPM}
            max={MAX_BPM}
            value={inputBpm}
            onChange={handleInputBpmChange}
            ariaLabelForHandle="Tempo"
          />
        </Col>
        <Col flex="56px" style={{ textAlign: 'center' }}>
          <Button
            className="tempo-step-btn"
            icon={<PlusOutlined />}
            onClick={() => nudgeBpm(1)}
            aria-label="Increase tempo"
            aria-keyshortcuts="ArrowUp"
          />
        </Col>
      </Row>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12}>
          <Button
            type="primary"
            onClick={handleToggle}
            icon={isPlaying ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
            size="large"
            aria-keyshortcuts="Space"
            block
          >
            {isPlaying ? 'Stop' : 'Start'}
          </Button>
        </Col>
        <Col xs={24} sm={12}>
          <Button
            size="large"
            className="tap-tempo"
            onPointerDown={handleTapTempo}
            aria-keyshortcuts="T"
            block
          >
            Tap Tempo
          </Button>
        </Col>
      </Row>
      <div className="settings">
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12}>
            <SoundSelector value={sound} onSoundChange={handleSoundChange} />
          </Col>
          <Col xs={24} sm={12}>
            <Checkbox
              checked={visualFeedback}
              onChange={(e) => setVisualFeedback(e.target.checked)}
            >
              Visual feedback
            </Checkbox>
          </Col>
          <Col span={24}>
            <VolumeControl updateVolume={updateVolume} volume={volume} />
          </Col>
        </Row>
      </div>
    </>
  );
};

export default Metronome;
