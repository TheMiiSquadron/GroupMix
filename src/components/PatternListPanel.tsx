import { useEffect, useRef, useState } from "react";
import type { HintContent } from "../types/hint";
import type { PatternItem } from "../types/workspace";

interface PatternListPanelProps {
  patterns: PatternItem[];
  selectedPatternId: string;
  onAddPattern: () => void;
  onClose: () => void;
  onClonePattern: (patternId: string) => void;
  onDeletePattern: (patternId: string) => void;
  onMovePattern: (patternId: string, direction: "up" | "down") => void;
  onPatternColorChange: (patternId: string, color: string) => void;
  onPatternNameChange: (patternId: string, name: string) => void;
  onOpenPianoRoll: (patternId: string) => void;
  onPatternSelect: (patternId: string) => void;
  onRandomizePatternColor: (patternId: string) => void;
  onHint: (hint: HintContent) => void;
  onHintClear: () => void;
}

export function PatternListPanel({
  patterns,
  selectedPatternId,
  onAddPattern,
  onClose,
  onClonePattern,
  onDeletePattern,
  onMovePattern,
  onPatternColorChange,
  onPatternNameChange,
  onOpenPianoRoll,
  onPatternSelect,
  onRandomizePatternColor,
  onHint,
  onHintClear
}: PatternListPanelProps) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [menu, setMenu] = useState<{ patternId: string; x: number; y: number } | null>(null);
  const selectedPattern = patterns.find((pattern) => pattern.id === menu?.patternId) ?? null;

  useEffect(() => {
    if (!menu) {
      return;
    }

    const closeMenu = (event: PointerEvent) => {
      const target = event.target;

      if (target instanceof Node && menuRef.current?.contains(target)) {
        return;
      }

      setMenu(null);
    };

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenu(null);
      }
    };

    window.addEventListener("pointerdown", closeMenu);
    window.addEventListener("keydown", closeOnEscape);

    return () => {
      window.removeEventListener("pointerdown", closeMenu);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [menu]);

  const runMenuAction = (action: () => void) => {
    action();
    setMenu(null);
  };

  return (
    <aside
      className="pattern-list-panel"
      aria-label="Pattern List"
      onMouseEnter={() => onHint({ title: "Patterns", detail: "Create and manage patterns." })}
      onMouseLeave={onHintClear}
    >
      <div className="workspace-panel-title">
        <strong>Patterns</strong>
        <div className="workspace-panel-actions">
          <button
            type="button"
            onClick={onAddPattern}
            title="Add Pattern"
            aria-label="Add Pattern"
            onFocus={() => onHint({ title: "Add Pattern", detail: "Create a new pattern." })}
            onMouseEnter={() => onHint({ title: "Add Pattern", detail: "Create a new pattern." })}
          >
            +
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Hide Pattern List"
            aria-label="Hide Pattern List"
            onFocus={() => onHint({ title: "Hide Patterns", detail: "Hide the Pattern List panel." })}
            onMouseEnter={() => onHint({ title: "Hide Patterns", detail: "Hide the Pattern List panel." })}
          >
            ×
          </button>
        </div>
      </div>
      <div className="pattern-list">
        {patterns.map((pattern) => (
          <div
            className={pattern.id === selectedPatternId ? "pattern-list-item selected" : "pattern-list-item"}
            key={pattern.id}
            onClick={() => onPatternSelect(pattern.id)}
            onMouseEnter={() => onHint({ title: pattern.name, detail: "Double-click to open Piano Roll." })}
            onDoubleClick={() => onOpenPianoRoll(pattern.id)}
            onContextMenu={(event) => {
              event.preventDefault();
              onPatternSelect(pattern.id);
              setMenu({ patternId: pattern.id, x: event.clientX, y: event.clientY });
            }}
          >
            <span
              className="pattern-drag-handle"
              draggable
              title="Drag pattern to Playlist"
              aria-label={`Drag ${pattern.name} to Playlist`}
              role="button"
              tabIndex={0}
              onClick={(event) => event.stopPropagation()}
              onDragStart={(event) => {
                event.dataTransfer.setData("application/groupmix-pattern", pattern.id);
                event.dataTransfer.effectAllowed = "copy";
              }}
            >
              ▾
            </span>
            <input
              className="pattern-color-input"
              type="color"
              value={pattern.color}
              data-pattern-color-input={pattern.id}
              aria-label={`${pattern.name} color`}
              onChange={(event) => onPatternColorChange(pattern.id, event.target.value)}
              onClick={(event) => event.stopPropagation()}
              onDoubleClick={(event) => event.stopPropagation()}
            />
            <input
              className="pattern-name-input"
              type="text"
              value={pattern.name}
              aria-label={`${pattern.name} name`}
              onChange={(event) => onPatternNameChange(pattern.id, event.target.value)}
              onClick={(event) => event.stopPropagation()}
              onDoubleClick={(event) => event.stopPropagation()}
            />
          </div>
        ))}
      </div>
      {selectedPattern ? (
        <div
          className="pattern-context-menu"
          ref={menuRef}
          role="menu"
          style={{ left: menu?.x ?? 0, top: menu?.y ?? 0 }}
        >
          <button type="button" role="menuitem" disabled>
            <span>Find first empty...</span>
            <kbd>Shift+F4</kbd>
          </button>
          <button type="button" role="menuitem" disabled>
            <span>Find next empty...</span>
            <kbd>F4</kbd>
          </button>
          <button type="button" role="menuitem" disabled>
            <span>Find next empty (no naming)</span>
            <kbd>Ctrl+F4</kbd>
          </button>
          <hr />
          <button type="button" role="menuitem" disabled>
            <span>Select in playlist</span>
          </button>
          <button type="button" role="menuitem" onClick={() => runMenuAction(() => onOpenPianoRoll(selectedPattern.id))}>
            <span>Rename and color...</span>
            <kbd>F2</kbd>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => runMenuAction(() => onRandomizePatternColor(selectedPattern.id))}
          >
            <span>Random color</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const colorInput = document.querySelector<HTMLInputElement>(
                `[data-pattern-color-input="${selectedPattern.id}"]`
              );
              colorInput?.click();
              setMenu(null);
            }}
          >
            <span>Change color...</span>
          </button>
          <button type="button" role="menuitem" disabled>
            <span>Open in project browser</span>
            <kbd>Shift+Ctrl+P</kbd>
          </button>
          <button type="button" role="menuitem" disabled>
            <span>Group selected...</span>
          </button>
          <button type="button" role="menuitem" disabled>
            <span>Set time signature...</span>
          </button>
          <button type="button" role="menuitem" disabled>
            <span>Transpose...</span>
          </button>
          <hr />
          <button type="button" role="menuitem" onClick={() => runMenuAction(onAddPattern)}>
            <span>Insert one</span>
            <kbd>Shift+Ctrl+Ins</kbd>
          </button>
          <button type="button" role="menuitem" onClick={() => runMenuAction(() => onClonePattern(selectedPattern.id))}>
            <span>Clone</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={(event) => {
              event.stopPropagation();
              runMenuAction(() => onDeletePattern(selectedPattern.id));
            }}
          >
            <span>Delete</span>
          </button>
          <hr />
          <button type="button" role="menuitem" onClick={() => runMenuAction(() => onMovePattern(selectedPattern.id, "up"))}>
            <span>Move up</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => runMenuAction(() => onMovePattern(selectedPattern.id, "down"))}
          >
            <span>Move down</span>
          </button>
          <hr />
          <button type="button" role="menuitem" disabled>
            <span>Split by channel</span>
          </button>
          <button type="button" role="menuitem" disabled>
            <span>Quick render as audio clip</span>
          </button>
          <button type="button" role="menuitem" disabled>
            <span>Render as audio clip...</span>
          </button>
          <button type="button" role="menuitem" disabled>
            <span>Render and replace...</span>
          </button>
        </div>
      ) : null}
    </aside>
  );
}
