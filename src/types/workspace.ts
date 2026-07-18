export interface PatternItem {
  id: string;
  name: string;
  color: string;
}

export interface PatternClip {
  id: string;
  patternId: string;
  trackNumber: number;
  startMeasure: number;
  lengthMeasures: number;
}
