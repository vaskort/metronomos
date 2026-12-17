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
import {
  MIN_BPM,
  MAX_BPM,
  INITIAL_VOLUME,
  MIN_BEATS_PER_BAR,
  MAX_BEATS_PER_BAR,
} from '@utils/constants';
import { loadSettings, saveSettings } from '@utils/settings';
import { tempoName } from '@utils/tempo';
import { trackEvent } from '@app/analytics';
import type { BeatLevel, SoundName } from '@audio/types';
import SoundSelector from '@components/SoundSelector';
import BeatDots from '@components/BeatDots/BeatDots';
import RhythmControls from '@components/RhythmControls/RhythmControls';
import VolumeControl from '@components/VolumeControl/VolumeControl';

/** Taps further apart than this start a new measurement. */
const TAP_TIMEOUT_MS = 2000;
/** What pressing a beat dot turns it into. */
const NEXT_LEVEL: Record<BeatLevel, BeatLevel> = {
  normal: 'accent',
  accent: 'mute',
  mute: 'normal',
};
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
  const [pattern, setPattern] = useState(saved.pattern);
  const [subdivision, setSubdivision] = useState(saved.subdivision);
  const [visualFeedback, setVisualFeedback] = useState(saved.visualFeedback);
  const {
    isPlaying,
    togglePlaying,
    updateBpm,
    updateSound,
    updateVolume,
    updateRhythm,
    volume,
    beat,
    beatCount,
    error,
  } = useMetronome({
    bpm: saved.bpm,
    volume: saved.volume,
    sound: saved.sound,
    rhythm: { pattern: saved.pattern, subdivision: saved.subdivision },
  });
  const tapTimes = useRef<number[]>([]);
  const [messageApi, contextHolder] = message.useMessage();

  // Mirrors inputBpm so the +/- buttons read the live tempo. Reading the state
  // variable instead means several clicks inside one render batch all see the
  // same stale value, and every click but the first is lost.
  const bpmRef = useRef(saved.bpm);

  useEffect(() => {
    saveSettings({
      bpm: inputBpm,
      sound,
      volume,
      pattern,
      subdivision,
      visualFeedback,
    });
  }, [inputBpm, sound, volume, pattern, subdivision, visualFeedback]);

  // The engine is told from the handlers, not from an effect, so a change is
  // heard on the very next click rather than a render later.
  // Mirrored in a ref for the same reason as bpmRef: rapid presses inside one
  // render batch must each build on the last, not on a stale render.
  const rhythmRef = useRef({ pattern, subdivision });

  const applyRhythm = useCallback(
    (nextPattern: BeatLevel[], nextSubdivision: number) => {
      rhythmRef.current = {
        pattern: nextPattern,
        subdivision: nextSubdivision,
      };
      setPattern(nextPattern);
      setSubdivision(nextSubdivision);
      updateRhythm({ pattern: nextPattern, subdivision: nextSubdivision });
    },
    [updateRhythm]
  );

  const handleBeatsPerBarStep = (delta: number) => {
    const count = Math.min(
      Math.max(rhythmRef.current.pattern.length + delta, MIN_BEATS_PER_BAR),
      MAX_BEATS_PER_BAR
    );
    // Existing beats keep their levels; new ones arrive as normal beats.
    const next = Array.from(
      { length: count },
      (_, beatNumber): BeatLevel =>
        rhythmRef.current.pattern[beatNumber] ?? 'normal'
    );
    applyRhythm(next, rhythmRef.current.subdivision);
  };

  const handleCycleBeat = (beatNumber: number) =>
    applyRhythm(
      rhythmRef.current.pattern.map((level, index) =>
        index === beatNumber ? NEXT_LEVEL[level] : level
      ),
      rhythmRef.current.subdivision
    );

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
    if (!isPlaying) {
      trackEvent('metronome_start', {
        bpm: bpmRef.current,
        beats_per_bar: pattern.length,
        subdivision,
      });
    }
    void togglePlaying();
  }, [isPlaying, togglePlaying, pattern.length, subdivision]);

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
      <BeatDots
        pattern={pattern}
        activeBeat={isPlaying ? beat : -1}
        beatCount={beatCount}
        animate={visualFeedback}
        onCycle={handleCycleBeat}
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
          <Col span={24}>
            <RhythmControls
              beatsPerBar={pattern.length}
              subdivision={subdivision}
              onBeatsPerBarStep={handleBeatsPerBarStep}
              onSubdivisionChange={(value) =>
                applyRhythm(rhythmRef.current.pattern, value)
              }
            />
          </Col>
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
