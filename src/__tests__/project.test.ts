import { describe, expect, it } from "vitest";
import {
  GROUPMIX_FILE_FORMATS,
  GROUPMIX_PROJECT_EXTENSION,
  isLegacyProjectPath,
  toCurrentProjectPath
} from "../constants/fileFormats";
import { parseProjectFile, serializeProjectFile } from "../persistence/projectFile";
import { createPattern, getNearestPatternIdAfterDeletion, getPatternIdAfterDeletion } from "../state/patterns";
import { getAudibleClips, getAudibleTracks } from "../state/playback";
import { applyOperation, createChannel, createDefaultProject, createTrack, pitchToFrequency } from "../state/project";
import type { NoteEvent } from "../types/workspace";

const noteEvent: NoteEvent = {
  id: "note-1",
  pitch: 60,
  startTick: 0,
  durationTicks: 120,
  velocity: 0.8
};

describe("project operations", () => {
  it("defines current and reserved GroupMix file extensions", () => {
    expect(GROUPMIX_PROJECT_EXTENSION).toBe("gmxp");
    expect(GROUPMIX_FILE_FORMATS).toEqual({
      project: "gmxp",
      score: "gmxsc",
      state: "gmxst"
    });
    expect(isLegacyProjectPath("Song.groupmix")).toBe(true);
    expect(toCurrentProjectPath("Song.groupmix")).toBe("Song.gmxp");
  });

  it("clamps tempo changes into the supported range", () => {
    const project = createDefaultProject();

    expect(applyOperation(project, { type: "set-tempo", tempo: 20 }).tempo).toBe(50);
    expect(applyOperation(project, { type: "set-tempo", tempo: 260 }).tempo).toBe(220);
    expect(applyOperation(project, { type: "set-tempo", tempo: 128 }).tempo).toBe(128);
  });

  it("adds and removes tracks while allowing zero tracks", () => {
    const project = createDefaultProject();
    const withTrack = applyOperation(project, { type: "add-track" });
    const firstTrackId = withTrack.tracks[0].id;
    const secondTrackNumber = withTrack.tracks[1].number;

    expect(withTrack.tracks).toHaveLength(project.tracks.length + 1);

    const removed = applyOperation(withTrack, { type: "remove-track", trackId: firstTrackId });
    expect(removed.tracks.some((track) => track.id === firstTrackId)).toBe(false);
    expect(removed.tracks[0].number).toBe(secondTrackNumber);

    const addedAfterDeletion = applyOperation(removed, { type: "add-track" });
    const highestPreviousNumber = Math.max(...removed.tracks.map((track) => track.number));
    expect(addedAfterDeletion.tracks.at(-1)?.number).toBe(highestPreviousNumber + 1);

    const singleTrackProject = { ...project, tracks: [project.tracks[0]] };
    expect(
      applyOperation(singleTrackProject, {
        type: "remove-track",
        trackId: singleTrackProject.tracks[0].id
      }).tracks
    ).toHaveLength(0);
  });

  it("toggles a sequencer step without mutating the original project", () => {
    const project = createDefaultProject();
    const channel = project.channels[0];
    const step = channel.steps[1];
    const next = applyOperation(project, {
      type: "toggle-channel-step",
      channelId: channel.id,
      stepId: step.id
    });

    expect(next.channels[0].steps[1].active).toBe(!step.active);
    expect(project.channels[0].steps[1].active).toBe(step.active);
  });

  it("toggles track mute and solo states", () => {
    const project = createDefaultProject();
    const track = project.tracks[0];
    const muted = applyOperation(project, { type: "toggle-mute", trackId: track.id });
    const soloed = applyOperation(muted, { type: "toggle-solo", trackId: track.id });

    expect(muted.tracks[0].muted).toBe(true);
    expect(soloed.tracks[0].solo).toBe(true);
  });

  it("creates 500 playlist tracks with 30 enabled tracks by default", () => {
    const project = createDefaultProject();

    expect(project.tracks).toHaveLength(500);
    expect(project.channels).toHaveLength(1);
    expect(project.channels[0].name).toBe("Channel 1");
    expect(project.channels[0].color).toBe("#485156");
    expect(project.channels[0].pan).toBe(0);
    expect(project.channels[0].volume).toBe(0.78);
    expect(project.patterns[0].color).toBe("#485156");
    expect(project.tracks[0].muted).toBe(false);
    expect(project.tracks[0].number).toBe(1);
    expect(project.tracks.slice(0, 30).every((track) => track.muted === false)).toBe(true);
    expect(project.tracks.slice(30).every((track) => track.muted === true)).toBe(true);
  });

  it("updates channel pan and volume while clamping values", () => {
    const project = createDefaultProject();
    const channelId = project.channels[0].id;
    const adjusted = applyOperation(project, { type: "set-channel-pan", channelId, pan: -0.4 });
    const loud = applyOperation(adjusted, { type: "set-channel-volume", channelId, volume: 0.92 });
    const clampedPan = applyOperation(loud, { type: "set-channel-pan", channelId, pan: 3 });
    const clampedVolume = applyOperation(clampedPan, { type: "set-channel-volume", channelId, volume: -1 });

    expect(adjusted.channels[0].pan).toBe(-0.4);
    expect(loud.channels[0].volume).toBe(0.92);
    expect(clampedPan.channels[0].pan).toBe(1);
    expect(clampedVolume.channels[0].volume).toBe(0);
  });

  it("persists channel pan and volume through project files", () => {
    const project = createDefaultProject();
    const channelId = project.channels[0].id;
    const adjusted = applyOperation(
      applyOperation(project, { type: "set-channel-pan", channelId, pan: 0.35 }),
      { type: "set-channel-volume", channelId, volume: 0.64 }
    );
    const restored = parseProjectFile(serializeProjectFile(adjusted));

    expect(restored.channels[0].pan).toBe(0.35);
    expect(restored.channels[0].volume).toBe(0.64);
  });

  it("defaults older project channels without pan and volume to centered and 78%", () => {
    const project = createDefaultProject();
    const legacyProject = {
      ...project,
      channels: project.channels.map((channel) => ({
        id: channel.id,
        number: channel.number,
        name: channel.name,
        color: channel.color,
        muted: channel.muted,
        solo: channel.solo,
        octave: channel.octave,
        steps: channel.steps
      }))
    };
    const restored = parseProjectFile(JSON.stringify({
      app: "GroupMix",
      formatVersion: 1,
      savedAt: new Date().toISOString(),
      project: legacyProject
    }));

    expect(restored.channels[0].pan).toBe(0);
    expect(restored.channels[0].volume).toBe(0.78);
  });

  it("toggles one track without changing the others", () => {
    const project = {
      ...createDefaultProject(),
      tracks: [createTrack(0, undefined, false), createTrack(1, undefined, false), createTrack(2, undefined, false)],
      channels: [createChannel(0)]
    };
    const toggledTrack = project.tracks[1];
    const next = applyOperation(project, { type: "toggle-mute", trackId: toggledTrack.id });

    expect(next.tracks[1].muted).toBe(true);
    expect(next.tracks[0].muted).toBe(false);
    expect(next.tracks[2].muted).toBe(false);
  });

  it("creates a channel when enabling a disabled playlist track", () => {
    const project = createDefaultProject();
    const disabledTrack = project.tracks[30];
    const next = applyOperation(project, { type: "toggle-mute", trackId: disabledTrack.id });

    expect(next.tracks[30].muted).toBe(false);
    expect(next.channels).toHaveLength(project.channels.length + 1);
    expect(next.channels.at(-1)?.name).toBe("Channel 2");
  });

  it("persists muted track state through project files", () => {
    const project = createDefaultProject();
    const muted = applyOperation(project, { type: "toggle-mute", trackId: project.tracks[0].id });
    const restored = parseProjectFile(serializeProjectFile(muted));

    expect(restored.tracks[0].muted).toBe(true);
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
        solo: track.solo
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

  it("deletes an unused pattern without changing other patterns", () => {
    const project = {
      ...createDefaultProject(),
      patterns: [
        { id: "pattern-a", name: "Pattern A", color: "#111111", notes: [{ ...noteEvent, id: "note-a" }] },
        { id: "pattern-b", name: "Pattern B", color: "#222222", notes: [{ ...noteEvent, id: "note-b" }] },
        { id: "pattern-c", name: "Pattern C", color: "#333333", notes: [{ ...noteEvent, id: "note-c" }] }
      ],
      patternClips: []
    };
    const next = applyOperation(project, { type: "delete-pattern", patternId: "pattern-b" });

    expect(next.patterns).toEqual([project.patterns[0], project.patterns[2]]);
    expect(next.patterns.map((pattern) => pattern.id)).toEqual(["pattern-a", "pattern-c"]);
  });

  it("deletes a pattern and its playlist clips", () => {
    const project = {
      ...createDefaultProject(),
      patterns: [
        { id: "pattern-a", name: "Pattern A", color: "#111111", notes: [] },
        { id: "pattern-b", name: "Pattern B", color: "#222222", notes: [] }
      ],
      patternClips: [
        { id: "clip-a", patternId: "pattern-a", trackNumber: 1, startMeasure: 1, lengthMeasures: 1 },
        { id: "clip-b", patternId: "pattern-b", trackNumber: 2, startMeasure: 1, lengthMeasures: 1 }
      ]
    };
    const next = applyOperation(project, { type: "delete-pattern", patternId: "pattern-b" });

    expect(next.patterns.map((pattern) => pattern.id)).toEqual(["pattern-a"]);
    expect(next.patternClips).toEqual([project.patternClips[0]]);
  });

  it("selects the nearest remaining pattern after deleting the selected or open pattern", () => {
    const patterns = [
      { id: "pattern-a", name: "Pattern A", color: "#111111", notes: [] },
      { id: "pattern-b", name: "Pattern B", color: "#222222", notes: [] },
      { id: "pattern-c", name: "Pattern C", color: "#333333", notes: [] }
    ];

    expect(getNearestPatternIdAfterDeletion(patterns, "pattern-b")).toBe("pattern-c");
    expect(getNearestPatternIdAfterDeletion(patterns, "pattern-c")).toBe("pattern-b");
    expect(getPatternIdAfterDeletion("pattern-b", patterns, "pattern-b")).toBe("pattern-c");
    expect(getPatternIdAfterDeletion("pattern-a", patterns, "pattern-b")).toBe("pattern-a");
  });

  it("creates a new default pattern when deleting the final remaining pattern", () => {
    const fallbackPattern = createPattern(0, { id: "pattern-fallback" });
    const project = {
      ...createDefaultProject(),
      patterns: [{ id: "pattern-only", name: "Only Pattern", color: "#111111", notes: [noteEvent] }],
      patternClips: [{ id: "clip-only", patternId: "pattern-only", trackNumber: 1, startMeasure: 1, lengthMeasures: 1 }]
    };
    const next = applyOperation(project, {
      type: "delete-pattern",
      patternId: "pattern-only",
      fallbackPattern
    });

    expect(next.patterns).toEqual([fallbackPattern]);
    expect(next.patterns[0].name).toBe("Pattern 1");
    expect(next.patternClips).toEqual([]);
  });

  it("adds a new pattern after deletion without reusing existing IDs", () => {
    const project = createDefaultProject();
    const addedPattern = createPattern(project.patterns.length, { id: "pattern-new" });
    const deleted = applyOperation(project, { type: "delete-pattern", patternId: "pattern-1", fallbackPattern: createPattern(0) });
    const next = applyOperation(deleted, { type: "add-pattern", pattern: addedPattern });

    expect(next.patterns.some((pattern) => pattern.id === "pattern-new")).toBe(true);
    expect(new Set(next.patterns.map((pattern) => pattern.id)).size).toBe(next.patterns.length);
  });

  it("persists pattern deletion through save and reopen", () => {
    const project = {
      ...createDefaultProject(),
      patterns: [
        { id: "pattern-a", name: "Pattern A", color: "#111111", notes: [] },
        { id: "pattern-b", name: "Pattern B", color: "#222222", notes: [] }
      ],
      patternClips: [{ id: "clip-b", patternId: "pattern-b", trackNumber: 1, startMeasure: 1, lengthMeasures: 1 }]
    };
    const deleted = applyOperation(project, { type: "delete-pattern", patternId: "pattern-b" });
    const restored = parseProjectFile(serializeProjectFile(deleted));

    expect(restored.patterns.map((pattern) => pattern.id)).toEqual(["pattern-a"]);
    expect(restored.patternClips).toEqual([]);
  });

  it("normalizes real note events and drops legacy placeholder notes when loading", () => {
    const project = createDefaultProject();
    const restored = parseProjectFile(JSON.stringify({
      app: "GroupMix",
      formatVersion: 1,
      savedAt: new Date().toISOString(),
      project: {
        ...project,
        patterns: [
          {
            id: "pattern-a",
            name: "Pattern A",
            color: "#111111",
            notes: [
              { ...noteEvent, pitch: 130, startTick: 1.4, durationTicks: 0, velocity: 1.4 },
              "legacy-placeholder"
            ]
          }
        ]
      }
    }));

    expect(restored.patterns[0].notes).toEqual([
      { ...noteEvent, pitch: 127, startTick: 1, durationTicks: 1, velocity: 1 }
    ]);
  });

  it("moves, renames, and recolors playlist pattern clips without changing other clips", () => {
    const project = {
      ...createDefaultProject(),
      patternClips: [
        { id: "clip-a", patternId: "pattern-1", trackNumber: 1, startMeasure: 1, lengthMeasures: 1 },
        { id: "clip-b", patternId: "pattern-1", trackNumber: 2, startMeasure: 3, lengthMeasures: 2 }
      ]
    };
    const moved = applyOperation(project, {
      type: "move-pattern-clips",
      updates: [{ clipId: "clip-b", trackNumber: 4, startMeasure: 8.5 }]
    });
    const renamed = applyOperation(moved, { type: "rename-pattern-clip", clipId: "clip-b", name: "Chorus Clip" });
    const recolored = applyOperation(renamed, { type: "set-pattern-clip-color", clipId: "clip-b", color: "#67df6c" });

    expect(recolored.patternClips[0]).toEqual(project.patternClips[0]);
    expect(recolored.patternClips[1]).toMatchObject({
      id: "clip-b",
      trackNumber: 4,
      startMeasure: 8.5,
      name: "Chorus Clip",
      color: "#67df6c"
    });
  });

  it("duplicates and deletes selected playlist pattern clips", () => {
    const project = {
      ...createDefaultProject(),
      patternClips: [{ id: "clip-a", patternId: "pattern-1", trackNumber: 1, startMeasure: 1, lengthMeasures: 1 }]
    };
    const duplicatedClip = { ...project.patternClips[0], id: "clip-b", startMeasure: 2 };
    const duplicated = applyOperation(project, { type: "duplicate-pattern-clips", clips: [duplicatedClip] });
    const deleted = applyOperation(duplicated, { type: "delete-pattern-clips", clipIds: ["clip-a"] });

    expect(duplicated.patternClips.map((clip) => clip.id)).toEqual(["clip-a", "clip-b"]);
    expect(deleted.patternClips).toEqual([duplicatedClip]);
  });

  it("converts note names into Web Audio frequencies", () => {
    expect(Math.round(pitchToFrequency("A4"))).toBe(440);
    expect(Math.round(pitchToFrequency("C4"))).toBe(262);
  });
});
