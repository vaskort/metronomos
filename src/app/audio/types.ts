export type SoundName = 'low' | 'high';

/** How one beat of the bar sounds. */
export type BeatLevel = 'accent' | 'normal' | 'mute';

export interface Rhythm {
  /** One entry per beat of the bar; its length is the beats per bar. */
  pattern: BeatLevel[];
  /** Clicks per beat: 1 is the beat alone, 2 eighths, 3 triplets, 4 sixteenths. */
  subdivision: number;
}

/** Emitted once per beat, at the moment the click is actually audible. */
export interface BeatEvent {
  /** Monotonically increasing beat counter since the last start(). */
  index: number;
  /** Position of this beat inside its bar, from 0. */
  beat: number;
  /** AudioContext timestamp the click was scheduled for, in seconds. */
  time: number;
}
