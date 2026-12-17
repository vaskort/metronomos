import { useCallback, useEffect, useRef, useState } from 'react';
import MetronomeEngine from '@audio/engine';
import type { Rhythm, SoundName } from '@audio/types';

interface InitialSettings {
  bpm: number;
  volume: number;
  sound: SoundName;
  rhythm: Rhythm;
}

/**
 * React wrapper around the audio engine. Deliberately thin: the engine owns
 * all timing state, so React re-renders can never affect the beat.
 */
function useMetronome(initial: InitialSettings) {
  const engineRef = useRef<MetronomeEngine | null>(null);
  if (engineRef.current === null) engineRef.current = new MetronomeEngine();
  const engine = engineRef.current;

  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(initial.volume);
  // Both halves matter: `beat` picks the dot, and `index` changes on every
  // beat even when `beat` does not (a one-beat bar), so the pulse can restart.
  const [current, setCurrent] = useState({ index: -1, beat: -1 });
  const [error, setError] = useState<string | null>(null);

  // Only the first render's values seed the engine; later renders are ignored.
  const initialRef = useRef(initial);

  useEffect(() => {
    engine.setBpm(initialRef.current.bpm);
    engine.setVolume(initialRef.current.volume);
    engine.setSound(initialRef.current.sound);
    engine.setRhythm(initialRef.current.rhythm);
    const unsubscribe = engine.beats.on(({ index, beat }) =>
      setCurrent({ index, beat })
    );

    if (import.meta.env.DEV) {
      (window as unknown as { __metronome?: MetronomeEngine }).__metronome =
        engine;
    }

    return () => {
      unsubscribe();
      engine.dispose();
    };
  }, [engine]);

  const togglePlaying = useCallback(async () => {
    try {
      if (engine.isRunning) {
        engine.stop();
        setIsPlaying(false);
        setCurrent({ index: -1, beat: -1 });
      } else {
        // Must stay inside the gesture that triggered it, or the browser
        // will refuse to start the AudioContext.
        await engine.start();
        setIsPlaying(true);
      }
      setError(null);
    } catch (cause) {
      setIsPlaying(false);
      setError(
        cause instanceof Error ? cause.message : 'Could not start audio.'
      );
    }
  }, [engine]);

  // No debouncing: re-laying the beat grid is a handful of object allocations,
  // so the slider can drive the tempo directly and feel immediate.
  const updateBpm = useCallback((bpm: number) => engine.setBpm(bpm), [engine]);

  const updateVolume = useCallback(
    (value: number) => {
      setVolume(value);
      engine.setVolume(value);
    },
    [engine]
  );

  const updateSound = useCallback(
    (sound: SoundName) => engine.setSound(sound),
    [engine]
  );

  const updateRhythm = useCallback(
    (rhythm: Rhythm) => engine.setRhythm(rhythm),
    [engine]
  );

  return {
    isPlaying,
    togglePlaying,
    updateBpm,
    updateSound,
    updateVolume,
    updateRhythm,
    volume,
    beat: current.beat,
    beatCount: current.index,
    error,
  };
}

export default useMetronome;
