import { describe, expect, it } from "vitest";
import {
  barsToTicks,
  BEATS_PER_BAR,
  DEFAULT_STEPS_PER_BAR,
  measuresToTicks,
  stepsToTicks,
  TICKS_PER_BAR,
  TICKS_PER_BEAT,
  ticksToBars,
  ticksToMeasures,
  ticksToSteps
} from "../core/timing";

describe("core timing", () => {
  it("defines the project-format tick resolution intentionally", () => {
    expect(TICKS_PER_BEAT).toBe(480);
    expect(BEATS_PER_BAR).toBe(4);
    expect(TICKS_PER_BAR).toBe(1920);
    expect(DEFAULT_STEPS_PER_BAR).toBe(16);
  });

  it("converts between bars, measures, steps, and ticks", () => {
    expect(barsToTicks(2)).toBe(3840);
    expect(measuresToTicks(1.5)).toBe(2880);
    expect(ticksToBars(960)).toBe(0.5);
    expect(ticksToMeasures(480)).toBe(0.25);
    expect(stepsToTicks(1)).toBe(120);
    expect(stepsToTicks(8)).toBe(960);
    expect(ticksToSteps(960)).toBe(8);
  });
});
