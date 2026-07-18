import type { HintContent } from "../types/hint";

interface MixerPanelProps {
  onClose: () => void;
  onHint: (hint: HintContent) => void;
  onHintClear: () => void;
}

const MIXER_INSERTS = Array.from({ length: 50 }, (_, index) => index + 1);

export function MixerPanel({ onClose, onHint, onHintClear }: MixerPanelProps) {
  return (
    <section
      className="mixer-panel"
      aria-label="Mixer"
      onMouseEnter={() => onHint({ title: "Mixer", detail: "Adjust master and insert levels." })}
      onMouseLeave={onHintClear}
    >
      <div className="workspace-panel-title">
        <strong>Mixer</strong>
        <span>F9</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Mixer"
          onFocus={() => onHint({ title: "Close Mixer", detail: "Hide the Mixer. Press F9 to toggle." })}
          onMouseEnter={() => onHint({ title: "Close Mixer", detail: "Hide the Mixer. Press F9 to toggle." })}
        >
          ×
        </button>
      </div>
      <div className="mixer-strip-row">
        <div className="mixer-strip master">
          <strong>Master</strong>
          <div className="mixer-meter" />
          <input type="range" min="0" max="100" defaultValue="82" aria-label="Master volume" />
        </div>
        {MIXER_INSERTS.map((insert) => (
          <div className="mixer-strip" key={insert}>
            <strong>{insert}</strong>
            <div className="mixer-meter" />
            <input type="range" min="0" max="100" defaultValue="70" aria-label={`Mixer insert ${insert} volume`} />
          </div>
        ))}
      </div>
    </section>
  );
}
