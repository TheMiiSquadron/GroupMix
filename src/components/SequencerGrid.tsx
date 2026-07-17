import type { Dispatch } from "react";
import { NOTE_NAMES } from "../state/project";
import type { PresenceUser, ProjectOperation, ProjectState } from "../types/project";

interface SequencerGridProps {
  project: ProjectState;
  activeStep: number;
  dispatch: Dispatch<ProjectOperation>;
  presence: PresenceUser[];
}

export function SequencerGrid({ project, activeStep, dispatch, presence }: SequencerGridProps) {
  return (
    <section className="sequencer" aria-label="Step sequencer">
      <div className="grid-header">
        <span>Arrangement</span>
        {Array.from({ length: project.stepsPerBar }, (_, index) => (
          <span className={index % 4 === 0 ? "beat strong" : "beat"} key={index}>
            {index + 1}
          </span>
        ))}
      </div>

      {project.tracks.map((track) => (
        <div className={`grid-row color-${track.color}`} key={track.id}>
          <div className="row-label">
            <strong>{track.name}</strong>
            <span>{track.muted ? "Muted" : "Live"}</span>
          </div>

          {track.steps.map((step, index) => (
            <button
              type="button"
              className={[
                "sequencer-step",
                step.active ? "on" : "",
                index === activeStep ? "playing" : "",
                index % 4 === 0 ? "bar-start" : ""
              ].join(" ")}
              onClick={() => dispatch({ type: "toggle-step", trackId: track.id, stepId: step.id })}
              key={step.id}
              aria-label={`${track.name} ${step.pitch} step ${index + 1}`}
            >
              <select
                value={step.pitch}
                aria-label={`Pitch for ${track.name} step ${index + 1}`}
                onClick={(event) => event.stopPropagation()}
                onChange={(event) =>
                  dispatch({
                    type: "set-step-pitch",
                    trackId: track.id,
                    stepId: step.id,
                    pitch: event.target.value
                  })
                }
              >
                {NOTE_NAMES.map((note) => (
                  <option value={`${note}${track.octave}`} key={note}>
                    {note}
                  </option>
                ))}
              </select>
              {presence
                .filter((user) => user.online && user.cursorStep === index)
                .map((user) => (
                  <span
                    className="mini-cursor"
                    style={{ backgroundColor: user.color }}
                    title={`${user.name} editing`}
                    key={user.id}
                  />
                ))}
            </button>
          ))}
        </div>
      ))}
    </section>
  );
}
