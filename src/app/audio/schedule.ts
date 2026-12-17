import { MAX_BPM, MIN_BPM } from '@utils/constants';

/**
 * Pure scheduling maths, split out from the engine so it can be tested without
 * a Web Audio implementation.
 */

export const clampBpm = (bpm: number) =>
  Math.min(Math.max(bpm, MIN_BPM), MAX_BPM);

/**
 * Length of one scheduled click. With a subdivision the engine schedules
 * several "ticks" per beat; without one, a tick is a beat.
 */
export const secondsPerTick = (bpm: number, subdivision = 1) =>
  60 / clampBpm(bpm) / subdivision;

export const secondsPerBeat = (bpm: number) => secondsPerTick(bpm);

/**
 * Every beat time in [from, until), stepping by the beat length.
 *
 * `from` is the next unscheduled beat and `until` is `currentTime + lookahead`,
 * so this returns exactly the beats that need handing to the audio clock on
 * this tick — usually one, sometimes zero, occasionally several after the tab
 * has been throttled.
 */
export function beatTimesUntil(
  from: number,
  bpm: number,
  until: number,
  subdivision = 1
): number[] {
  const step = secondsPerTick(bpm, subdivision);
  const times: number[] = [];

  // Multiply rather than accumulate, so rounding error cannot build up across
  // the beats in a single batch.
  for (let i = 0; from + i * step < until; i += 1) {
    times.push(from + i * step);
  }

  return times;
}

/**
 * Where the next beat falls after a tempo change, keeping the pulse in phase
 * with the beat the listener last heard instead of restarting the bar.
 * Falls back to a small offset from `now` when the new interval has already
 * elapsed (a big jump upward in tempo).
 */
export function nextBeatAfterTempoChange(
  lastBeatTime: number | null,
  bpm: number,
  now: number,
  minOffset = 0.02,
  subdivision = 1
): number {
  const step = secondsPerTick(bpm, subdivision);

  if (lastBeatTime === null) return now + minOffset;

  let next = lastBeatTime + step;
  while (next < now + minOffset) next += step;

  return next;
}

/** Where a tick falls: which beat of the bar, and which click within it. */
export function tickPosition(
  tick: number,
  subdivision: number,
  beatsPerBar: number
): { beat: number; sub: number; beatCount: number } {
  const beatCount = Math.floor(tick / subdivision);

  return { beat: beatCount % beatsPerBar, sub: tick % subdivision, beatCount };
}

/**
 * Re-expresses the next tick after the subdivision changes. Ticks are counted
 * in the old subdivision, so the count has to be converted; and if the next
 * tick was part-way through a beat it is moved to the following whole beat, so
 * the new subdivision always starts on a beat and the bar keeps its place.
 */
export function resubdivide(
  next: { tick: number; time: number },
  bpm: number,
  from: number,
  to: number
): { tick: number; time: number } {
  const done = next.tick % from;
  const ticksToBeat = done === 0 ? 0 : from - done;

  return {
    tick: ((next.tick + ticksToBeat) / from) * to,
    time: next.time + ticksToBeat * secondsPerTick(bpm, from),
  };
}
