import { describe, expect, it } from "vitest";
import { parseProjectFile, serializeProjectFile } from "../persistence/projectFile";
import { getAudibleClips, getAudibleTracks } from "../state/playback";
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

  it("creates 500 enabled tracks by default", () => {
    const project = createDefaultProject();

    expect(project.tracks).toHaveLength(500);
    expect(project.tracks.every((track) => track.muted === false)).toBe(true);
    expect(project.tracks.map((track) => track.number).slice(0, 3)).toEqual([1, 2, 3]);
  });

  it("toggles one track without changing the others", () => {
    const project = createDefaultProject();
    const toggledTrack = project.tracks[4];
    const next = applyOperation(project, { type: "toggle-mute", trackId: toggledTrack.id });

    expect(next.tracks[4].muted).toBe(true);
    expect(next.tracks[3].muted).toBe(false);
    expect(next.tracks[5].muted).toBe(false);
  });

  it("persists muted track state through project files", () => {
    const project = createDefaultProject();
    const muted = applyOperation(project, { type: "toggle-mute", trackId: project.tracks[1].id });
    const restored = parseProjectFile(serializeProjectFile(muted));

    expect(restored.tracks[1].muted).toBe(true);
    expect(restored.tracks[0].muted).toBe(false);
  });

  it("defaults older project tracks without muted state to enabled", () => {
    const project = createDefaultProject();
    const legacyProject = {
      ...project,
      tracks: project.tracks.map((track) => ({
        id: track.id,
        number: track.number,
        name: track.name,
        color: track.color,
        solo: track.solo,
        octave: track.octave,
        steps: track.steps
      }))
    };
    const restored = parseProjectFile(JSON.stringify({
      app: "GroupMix",
      formatVersion: 1,
      savedAt: new Date().toISOString(),
      project: legacyProject
    }));

    expect(restored.tracks.every((track) => track.muted === false)).toBe(true);
  });

  it("filters muted tracks and clips out of audible playback helpers", () => {
    const project = createDefaultProject();
    const muted = applyOperation(project, { type: "toggle-mute", trackId: project.tracks[0].id });
    const clips = [
      { id: "clip-1", patternId: "pattern-1", trackNumber: 1, startMeasure: 1, lengthMeasures: 1 },
      { id: "clip-2", patternId: "pattern-1", trackNumber: 2, startMeasure: 1, lengthMeasures: 1 }
    ];

    expect(getAudibleTracks(muted.tracks)).not.toContain(muted.tracks[0]);
    expect(getAudibleClips(clips, muted.tracks)).toEqual([clips[1]]);
  });

  it("converts note names into Web Audio frequencies", () => {
    expect(Math.round(pitchToFrequency("A4"))).toBe(440);
    expect(Math.round(pitchToFrequency("C4"))).toBe(262);
  });
});
