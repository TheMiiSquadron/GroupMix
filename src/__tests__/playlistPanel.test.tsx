import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PlaylistPanel } from "../components/PlaylistPanel";
import { createDefaultProject } from "../state/project";
import type { PatternClip, PatternItem } from "../types/workspace";

function renderPlaylist({
  onPatternOpen = vi.fn(),
  onPatternDrop = vi.fn(),
  onTrackMuteToggle = vi.fn(),
  patternClips = [],
  patterns = []
}: {
  onPatternOpen?: (patternId: string) => void;
  onPatternDrop?: (patternId: string, trackNumber: number, startMeasure: number) => void;
  onTrackMuteToggle?: (trackId: string) => void;
  patternClips?: PatternClip[];
  patterns?: PatternItem[];
} = {}) {
  const project = createDefaultProject();

  render(
    <PlaylistPanel
      activeStep={0}
      onPatternClipColorChange={vi.fn()}
      onPatternClipDelete={vi.fn()}
      onPatternClipDuplicate={vi.fn()}
      onPatternClipMove={vi.fn()}
      onPatternClipRename={vi.fn()}
      onPatternClipResize={vi.fn()}
      onPatternDrop={onPatternDrop}
      onPatternOpen={onPatternOpen}
      onSeek={vi.fn()}
      onTrackMuteToggle={onTrackMuteToggle}
      onHint={vi.fn()}
      onHintClear={vi.fn()}
      patternClips={patternClips}
      patterns={patterns}
      persistenceError={null}
      snap="Line"
      stepsPerBar={project.stepsPerBar}
      tracks={project.tracks.slice(0, 2)}
    />
  );

  return { onPatternDrop, onPatternOpen, project };
}

describe("PlaylistPanel track indicators", () => {
  it("clicking an indicator toggles the matching track", () => {
    const onTrackMuteToggle = vi.fn();
    const { project } = renderPlaylist({ onTrackMuteToggle });

    fireEvent.click(screen.getByLabelText("Track 1 enabled"));

    expect(onTrackMuteToggle).toHaveBeenCalledWith(project.tracks[0].id);
    expect(onTrackMuteToggle).toHaveBeenCalledTimes(1);
  });

  it("supports keyboard toggling with Space and Enter", () => {
    const onTrackMuteToggle = vi.fn();
    const { project } = renderPlaylist({ onTrackMuteToggle });
    const indicator = screen.getByLabelText("Track 1 enabled");

    fireEvent.keyDown(indicator, { key: " " });
    fireEvent.keyDown(indicator, { key: "Enter" });

    expect(onTrackMuteToggle).toHaveBeenNthCalledWith(1, project.tracks[0].id);
    expect(onTrackMuteToggle).toHaveBeenNthCalledWith(2, project.tracks[0].id);
  });
});

describe("PlaylistPanel pattern clips", () => {
  it("places a dragged pattern onto the target Playlist track", () => {
    const onPatternDrop = vi.fn<(patternId: string, trackNumber: number, startMeasure: number) => void>();
    const pattern = { id: "pattern-1", name: "Pattern 1", color: "#485156", notes: [] };

    renderPlaylist({ onPatternDrop, patterns: [pattern] });

    const lane = screen.getByLabelText("Track 2 arrangement lane");
    const row = lane.closest(".playlist-track-row");
    const playlistGrid = lane.closest(".playlist-grid");
    const rect = {
      x: 0,
      y: 0,
      width: 800,
      height: 52,
      top: 0,
      right: 800,
      bottom: 52,
      left: 0,
      toJSON: () => ({})
    };

    if (!row || !playlistGrid) {
      throw new Error("Expected Playlist row and grid to exist.");
    }

    row.getBoundingClientRect = () => rect;
    playlistGrid.getBoundingClientRect = () => rect;

    const dropEvent = createEvent.drop(row);
    Object.defineProperty(dropEvent, "clientX", { value: 206 });
    Object.defineProperty(dropEvent, "clientY", { value: 20 });
    Object.defineProperty(dropEvent, "dataTransfer", {
      value: {
        types: ["application/groupmix-pattern", "text/plain"],
        getData: (type: string) => type === "application/groupmix-pattern" ? pattern.id : ""
      }
    });
    fireEvent(row, dropEvent);

    expect(onPatternDrop).toHaveBeenCalledWith(pattern.id, 2, 1);
  });

  it("places an internally dragged pattern without relying on native browser drop", () => {
    const onPatternDrop = vi.fn<(patternId: string, trackNumber: number, startMeasure: number) => void>();
    const pattern = { id: "pattern-1", name: "Pattern 1", color: "#485156", notes: [] };

    renderPlaylist({ onPatternDrop, patterns: [pattern] });

    const lane = screen.getByLabelText("Track 2 arrangement lane");
    const playlistGrid = lane.closest(".playlist-grid");

    if (!playlistGrid) {
      throw new Error("Expected Playlist grid to exist.");
    }

    playlistGrid.getBoundingClientRect = () => ({
      x: 0,
      y: 0,
      width: 1200,
      height: 400,
      top: 0,
      right: 1200,
      bottom: 400,
      left: 0,
      toJSON: () => ({})
    });

    window.dispatchEvent(
      new CustomEvent("groupmix:pattern-drop", {
        detail: {
          clientX: 456,
          clientY: 103,
          patternId: pattern.id
        }
      })
    );

    expect(onPatternDrop).toHaveBeenCalledWith(pattern.id, 2, 3.125);
  });

  it("opens the source pattern Piano Roll when a placed clip is double-clicked", () => {
    const onPatternOpen = vi.fn<(patternId: string) => void>();
    const pattern = { id: "pattern-1", name: "Pattern 1", color: "#485156", notes: [] };
    const clip = {
      id: "clip-1",
      patternId: pattern.id,
      trackNumber: 1,
      startMeasure: 1,
      lengthMeasures: 1
    };

    renderPlaylist({ onPatternOpen, patternClips: [clip], patterns: [pattern] });

    fireEvent.doubleClick(screen.getByLabelText("Pattern clip Pattern 1"));

    expect(onPatternOpen).toHaveBeenCalledWith(pattern.id);
  });
});
