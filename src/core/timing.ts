/**
 * GroupMix Core Timing v1.
 *
 * These constants are part of the serialized project model once note events are
 * written to project files. Change them only through an explicit file-format
 * migration.
 */
export const TICKS_PER_BEAT = 480;
export const BEATS_PER_BAR = 4;
export const TICKS_PER_BAR = TICKS_PER_BEAT * BEATS_PER_BAR;
export const DEFAULT_STEPS_PER_BAR = 16;

export function beatsToTicks(beats: number): number {
  return Math.round(beats * TICKS_PER_BEAT);
}

export function ticksToBeats(ticks: number): number {
  return ticks / TICKS_PER_BEAT;
}

export function barsToTicks(bars: number): number {
  return Math.round(bars * TICKS_PER_BAR);
}

export function ticksToBars(ticks: number): number {
  return ticks / TICKS_PER_BAR;
}

export function measuresToTicks(measures: number): number {
  return barsToTicks(measures);
}

export function ticksToMeasures(ticks: number): number {
  return ticksToBars(ticks);
}

export function stepsToTicks(steps: number, stepsPerBar = DEFAULT_STEPS_PER_BAR): number {
  return Math.round(steps * (TICKS_PER_BAR / stepsPerBar));
}

export function ticksToSteps(ticks: number, stepsPerBar = DEFAULT_STEPS_PER_BAR): number {
  return ticks / (TICKS_PER_BAR / stepsPerBar);
}
