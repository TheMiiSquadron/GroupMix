import type { HintContent } from "../types/hint";

interface BrowserPanelProps {
  onHint: (hint: HintContent) => void;
  onHintClear: () => void;
}

export function BrowserPanel({ onHint, onHintClear }: BrowserPanelProps) {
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
