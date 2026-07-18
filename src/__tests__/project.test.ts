import { describe, expect, it } from "vitest";
import { applyOperation, createDefaultProject, pitchToFrequency } from "../state/project";

describe("project operations", () => {
  it("clamps tempo changes into the supported range", () => {
    const project = createDefaultProject();

    expect(applyOperation(project, { type: "set-tempo", tempo: 20 }).tempo).toBe(50);
    expect(applyOperation(project, { type: "set-tempo", tempo: 260 }).tempo).toBe(220);
    expect(applyOperation(project, { type: "set-tempo", tempo: 128 }).tempo).toBe(128);
  });

  it("adds and removes tracks while keeping at least one track", () => {
    const project = createDefaultProject();
    const withTrack = applyOperation(project, { type: "add-track" });
    const firstTrackId = withTrack.tracks[0].id;

    expect(withTrack.tracks).toHaveLength(project.tracks.length + 1);

    const removed = applyOperation(withTrack, { type: "remove-track", trackId: firstTrackId });
    expect(removed.tracks.some((track) => track.id === firstTrackId)).toBe(false);

    const singleTrackProject = { ...project, tracks: [project.tracks[0]] };
    expect(
      applyOperation(singleTrackProject, {
        type: "remove-track",
        trackId: singleTrackProject.tracks[0].id
      }).tracks
    ).toHaveLength(1);
  });

  it("toggles a sequencer step without mutating the original project", () => {
    const project = createDefaultProject();
    const track = project.tracks[0];
    const step = track.steps[1];
    const next = applyOperation(project, {
      type: "toggle-step",
      trackId: track.id,
      stepId: step.id
    });

    expect(next.tracks[0].steps[1].active).toBe(!step.active);
    expect(project.tracks[0].steps[1].active).toBe(step.active);
  });

  it("toggles track mute and solo states", () => {
    const project = createDefaultProject();
    const track = project.tracks[0];
    const muted = applyOperation(project, { type: "toggle-mute", trackId: track.id });
    const soloed = applyOperation(muted, { type: "toggle-solo", trackId: track.id });

    expect(muted.tracks[0].muted).toBe(true);
    expect(soloed.tracks[0].solo).toBe(true);
  });

  it("converts note names into Web Audio frequencies", () => {
    expect(Math.round(pitchToFrequency("A4"))).toBe(440);
    expect(Math.round(pitchToFrequency("C4"))).toBe(262);
  });
});
