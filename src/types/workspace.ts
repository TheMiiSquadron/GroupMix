export interface NoteEvent {
  id: string;
  pitch: number;
  startTick: number;
  durationTicks: number;
  velocity: number;
}

export interface PatternItem {
  id: string;
  name: string;
  color: string;
  notes: NoteEvent[];
}

export interface PatternClip {
  id: string;
  patternId: string;
  name?: string;
  color?: string;
  trackNumber: number;
  startMeasure: number;
  lengthMeasures: number;
}
