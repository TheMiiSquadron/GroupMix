import type { Dispatch } from "react";
import type { ProjectOperation, ProjectState } from "../types/project";

interface TrackListProps {
  project: ProjectState;
  dispatch: Dispatch<ProjectOperation>;
}

export function TrackList({ project, dispatch }: TrackListProps) {
  return (
    <section className="track-panel" aria-label="Tracks">
      <div className="panel-heading">
        <span>Tracks</span>
        <button type="button" className="small-button" onClick={() => dispatch({ type: "add-track" })}>
          Add
        </button>
      </div>

      <div className="track-list">
        {project.tracks.map((track) => (
          <article className={`track-strip color-${track.color}`} key={track.id}>
            <input
              aria-label={`Rename ${track.name}`}
              value={track.name}
              onChange={(event) =>
                dispatch({ type: "rename-track", trackId: track.id, name: event.target.value })
              }
            />
            <div className="track-actions">
              <button
                type="button"
                className={track.muted ? "small-button active" : "small-button"}
                onClick={() => dispatch({ type: "toggle-mute", trackId: track.id })}
              >
                Mute
              </button>
              <button
                type="button"
                className="small-button danger"
                onClick={() => dispatch({ type: "remove-track", trackId: track.id })}
                disabled={project.tracks.length === 1}
                aria-label={`Remove ${track.name}`}
              >
                Remove
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
