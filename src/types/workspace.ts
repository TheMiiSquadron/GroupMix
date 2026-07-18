export interface PatternItem {
  id: string;
  name: string;
  color: string;
  notes: unknown[];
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
