export const SNAP_OPTIONS = [
  "Line",
  "Cell",
  "(none)",
  "1/6 step",
  "1/4 step",
  "1/3 step",
  "1/2 step",
  "Step",
  "1/6 beat",
  "1/4 beat",
  "1/3 beat",
  "1/2 beat",
  "Beat",
  "Bar"
] as const;

export type SnapOption = (typeof SNAP_OPTIONS)[number];

export const METRONOME_TYPES = ["Hi-Hat", "Tick", "Cowbell", "Beep"] as const;

export type MetronomeType = (typeof METRONOME_TYPES)[number];
