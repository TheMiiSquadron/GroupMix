import { useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import type { HintContent } from "../types/hint";
import type { PatternItem } from "../types/workspace";

interface PianoRollPanelProps {
  pattern: PatternItem;
  onClose: () => void;
  onHint: (hint: HintContent) => void;
  onHintClear: () => void;
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const PIANO_NOTES = Array.from({ length: 121 }, (_, index) => {
  const midiNote = 132 - index;
  const octave = Math.floor(midiNote / 12) - 1;
  const note = NOTE_NAMES[midiNote % 12];

  return `${note}${octave}`;
});

function isBlackKey(note: string) {
  return note.includes("#");
}

export function PianoRollPanel({ pattern, onClose, onHint, onHintClear }: PianoRollPanelProps) {
  const [position, setPosition] = useState({ x: 78, y: 44 });

  const startWindowDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
      return;
    }

    event.preventDefault();

    const startX = event.clientX;
    const startY = event.clientY;
    const startPosition = position;

    const dragWindow = (moveEvent: PointerEvent) => {
      setPosition({
        x: Math.max(0, startPosition.x + moveEvent.clientX - startX),
        y: Math.max(0, startPosition.y + moveEvent.clientY - startY)
      });
    };

    const stopDrag = () => {
      window.removeEventListener("pointermove", dragWindow);
      window.removeEventListener("pointerup", stopDrag);
      window.removeEventListener("pointercancel", stopDrag);
    };

    window.addEventListener("pointermove", dragWindow);
    window.addEventListener("pointerup", stopDrag);
    window.addEventListener("pointercancel", stopDrag);
  };

  return (
    <section
      className="piano-roll-panel"
      aria-label={`${pattern.name} Piano Roll`}
      style={{ "--piano-roll-x": `${position.x}px`, "--piano-roll-y": `${position.y}px` } as CSSProperties}
      onMouseEnter={() => onHint({ title: "Piano Roll", detail: `Editing ${pattern.name}.` })}
      onMouseLeave={onHintClear}
    >
      <div
        className="workspace-panel-title piano-roll-titlebar"
        onPointerDown={startWindowDrag}
        onMouseEnter={() => onHint({ title: "Piano Roll Window", detail: "Drag the title bar to move this editor." })}
      >
        <div className="piano-roll-window-tools" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        <strong>Piano roll - {pattern.name}</strong>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Piano Roll"
          onPointerDown={(event) => event.stopPropagation()}
          onFocus={() => onHint({ title: "Close Piano Roll", detail: "Close this Piano Roll window." })}
          onMouseEnter={() => onHint({ title: "Close Piano Roll", detail: "Close this Piano Roll window." })}
        >
          ×
        </button>
      </div>
      <div className="piano-roll-grid">
        {PIANO_NOTES.map((note) => (
          <div className={isBlackKey(note) ? "piano-roll-row black-key" : "piano-roll-row"} key={note}>
            <span>{note.startsWith("C") ? note : ""}</span>
            <div />
          </div>
        ))}
      </div>
      <div className="piano-roll-control-lane">
        <span>Control</span>
        <div>Velocity</div>
      </div>
    </section>
  );
}
