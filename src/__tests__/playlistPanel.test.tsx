import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PlaylistPanel } from "../components/PlaylistPanel";
import { createDefaultProject } from "../state/project";

function renderPlaylist(onTrackMuteToggle = vi.fn()) {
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
      onPatternDrop={vi.fn()}
      onPatternOpen={vi.fn()}
      onSeek={vi.fn()}
      onTrackMuteToggle={onTrackMuteToggle}
      onHint={vi.fn()}
      onHintClear={vi.fn()}
      patternClips={[]}
      patterns={[]}
      persistenceError={null}
      snap="Line"
      stepsPerBar={project.stepsPerBar}
      tracks={project.tracks.slice(0, 2)}
    />
  );

  return { project };
}

describe("PlaylistPanel track indicators", () => {
  it("clicking an indicator toggles the matching track", () => {
    const onTrackMuteToggle = vi.fn();
    const { project } = renderPlaylist(onTrackMuteToggle);

    fireEvent.click(screen.getByLabelText("Track 1 enabled"));

    expect(onTrackMuteToggle).toHaveBeenCalledWith(project.tracks[0].id);
    expect(onTrackMuteToggle).toHaveBeenCalledTimes(1);
  });

  it("supports keyboard toggling with Space and Enter", () => {
    const onTrackMuteToggle = vi.fn();
    const { project } = renderPlaylist(onTrackMuteToggle);
    const indicator = screen.getByLabelText("Track 1 enabled");

    fireEvent.keyDown(indicator, { key: " " });
    fireEvent.keyDown(indicator, { key: "Enter" });

    expect(onTrackMuteToggle).toHaveBeenNthCalledWith(1, project.tracks[0].id);
    expect(onTrackMuteToggle).toHaveBeenNthCalledWith(2, project.tracks[0].id);
  });
});
