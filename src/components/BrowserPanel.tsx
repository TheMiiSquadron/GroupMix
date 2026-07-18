import type { HintContent } from "../types/hint";

interface BrowserPanelProps {
  onClose: () => void;
  onHint: (hint: HintContent) => void;
  onHintClear: () => void;
}

export function BrowserPanel({ onClose, onHint, onHintClear }: BrowserPanelProps) {
  const sections = ["Current Project", "Patterns", "Audio Files", "SoundFonts", "Scores", "States", "Dependencies"];

  return (
    <aside
      className="browser-panel"
      aria-label="Browser"
      onMouseEnter={() => onHint({ title: "Browser", detail: "Browse project resources." })}
      onMouseLeave={onHintClear}
    >
      <div className="workspace-panel-title">
        <strong>Browser</strong>
        <button
          type="button"
          onClick={onClose}
          aria-label="Hide Browser"
          title="Hide Browser (F8)"
          onFocus={() => onHint({ title: "Hide Browser", detail: "Press F8 to show or hide the Browser." })}
          onMouseEnter={() => onHint({ title: "Hide Browser", detail: "Press F8 to show or hide the Browser." })}
        >
          ×
        </button>
      </div>
      <div className="browser-tree">
        {sections.map((section) => (
          <button
            type="button"
            key={section}
            onFocus={() => onHint({ title: section, detail: "Project browser category." })}
            onMouseEnter={() => onHint({ title: section, detail: "Project browser category." })}
          >
            <span aria-hidden="true">▸</span>
            {section}
          </button>
        ))}
      </div>
    </aside>
  );
}
