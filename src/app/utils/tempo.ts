/** Upper bound (exclusive) of each conventional tempo marking, in BPM. */
const TEMPO_MARKINGS: [number, string][] = [
  [40, 'Grave'],
  [60, 'Largo'],
  [66, 'Larghetto'],
  [76, 'Adagio'],
  [108, 'Andante'],
  [120, 'Moderato'],
  [156, 'Allegro'],
  [176, 'Vivace'],
  [200, 'Presto'],
];

export function tempoName(bpm: number): string {
  const match = TEMPO_MARKINGS.find(([limit]) => bpm < limit);
  return match ? match[1] : 'Prestissimo';
}
