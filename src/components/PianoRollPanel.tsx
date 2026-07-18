import type { HintContent } from "../types/hint";
import type { PatternItem } from "../types/workspace";

interface PianoRollPanelProps {
  pattern: PatternItem;
  onClose: () => void;
  onHint: (hint: HintContent) => void;
  onHintClear: () => void;
}

const PIANO_NOTES = ["C5", "B4", "A4", "G4", "F4", "E4", "D4", "C4"];

export function PianoRollPanel({ pattern, onClose, onHint, onHintClear }: PianoRollPanelProps) {
  return (
    <section
      className="piano-roll-panel"
      aria-label={`${pattern.name} Piano Roll`}
      onMouseEnter={() => onHint({ title: "Piano Roll", detail: `Editing ${pattern.name}.` })}
      onMouseLeave={onHintClear}
    >
      <div className="workspace-panel-title">
        <strong>Piano Roll — {pattern.name}</strong>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Piano Roll"
          onFocus={() => onHint({ title: "Close Piano Roll", detail: "Hide the docked Piano Roll panel." })}
          onMouseEnter={() => onHint({ title: "Close Piano Roll", detail: "Hide the docked Piano Roll panel." })}
        >
          ×
        </button>
      </div>
      <div className="piano-roll-grid">
        {PIANO_NOTES.map((note) => (
          <div className="piano-roll-row" key={note}>
            <span>{note}</span>
            <div />
          </div>
        ))}
      </div>
    </section>
  );
}
