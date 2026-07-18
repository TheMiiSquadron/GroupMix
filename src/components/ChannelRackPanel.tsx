import { useEffect, useRef, useState } from "react";
import type { HintContent } from "../types/hint";
import type { Track, TrackColor } from "../types/project";

interface ChannelRackPanelProps {
  tracks: Track[];
  onCloneTrack: (trackId: string) => void;
  onDeleteTrack: (trackId: string) => void;
  onInsertTrackAfter: (trackId: string) => void;
  onOpenPianoRoll: (trackId: string) => void;
  onRandomizeTrackColor: (trackId: string) => void;
  onRenameTrack: (trackId: string, name: string) => void;
  onTrackColorChange: (trackId: string, color: TrackColor) => void;
  onHint: (hint: HintContent) => void;
  onHintClear: () => void;
}

const TRACK_COLOR_HEX: Record<TrackColor, string> = {
  amber: "#eaa352",
  cyan: "#5fb6d1",
  green: "#67df6c",
  rose: "#dc5955",
  violet: "#a879e6"
};

export function ChannelRackPanel({
  tracks,
  onCloneTrack,
  onDeleteTrack,
  onInsertTrackAfter,
  onOpenPianoRoll,
  onRandomizeTrackColor,
  onRenameTrack,
  onTrackColorChange,
  onHint,
  onHintClear
}: ChannelRackPanelProps) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [menu, setMenu] = useState<{ trackId: string; x: number; y: number } | null>(null);
  const selectedTrack = tracks.find((track) => track.id === menu?.trackId) ?? null;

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

  const renameSelectedTrack = (track: Track) => {
    const nextName = window.prompt("Rename channel", track.name)?.trim();

    if (nextName) {
      onRenameTrack(track.id, nextName);
    }
  };

  return (
    <aside
      className="channel-rack-panel"
      aria-label="Channel Rack"
      onMouseEnter={() => onHint({ title: "Channel Rack", detail: "Manage instruments and step sequences." })}
      onMouseLeave={onHintClear}
    >
      <div className="workspace-panel-title">
        <strong>Channel Rack</strong>
      </div>
      <div className="channel-rack-list">
        {tracks.slice(0, 8).map((track) => (
          <div
            className="channel-row"
            key={track.id}
            onMouseEnter={() => onHint({ title: track.name, detail: "Channel Rack instrument row." })}
            onContextMenu={(event) => {
              event.preventDefault();
              setMenu({ trackId: track.id, x: event.clientX, y: event.clientY });
            }}
          >
            <span className={`channel-dot ${track.color}`} />
            <span>{track.name}</span>
            <div className="channel-steps" aria-hidden="true">
              {track.steps.slice(0, 16).map((step) => (
                <span className={step.active ? "active" : ""} key={step.id} />
              ))}
            </div>
          </div>
        ))}
      </div>
      {selectedTrack ? (
        <div
          className="channel-context-menu"
          ref={menuRef}
          role="menu"
          style={{ left: menu?.x ?? 0, top: menu?.y ?? 0 }}
        >
          <button type="button" role="menuitem" onClick={() => runMenuAction(() => onOpenPianoRoll(selectedTrack.id))}>
            <span className="menu-check">✓</span>
            <span>Piano roll</span>
            <kbd>F7</kbd>
          </button>
          <button type="button" role="menuitem" disabled>
            <span />
            <span>Graph editor</span>
          </button>
          <hr />
          <button type="button" role="menuitem" onClick={() => runMenuAction(() => renameSelectedTrack(selectedTrack))}>
            <span />
            <span>Rename, color and icon...</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => runMenuAction(() => onRandomizeTrackColor(selectedTrack.id))}
          >
            <span />
            <span>Random color</span>
          </button>
          <button type="button" role="menuitem" disabled>
            <span />
            <span>Change icon...</span>
          </button>
          <div className="channel-color-menu" role="group" aria-label="Change channel color">
            <span />
            <span>Change color...</span>
            <div>
              {(Object.keys(TRACK_COLOR_HEX) as TrackColor[]).map((color) => (
                <button
                  type="button"
                  key={color}
                  aria-label={`Set ${selectedTrack.name} color to ${color}`}
                  style={{ backgroundColor: TRACK_COLOR_HEX[color] }}
                  onClick={() => runMenuAction(() => onTrackColorChange(selectedTrack.id, color))}
                />
              ))}
            </div>
          </div>
          <hr />
          <button type="button" role="menuitem" disabled>
            <span className="menu-check">✓</span>
            <span>Cut itself</span>
          </button>
          <button type="button" role="menuitem" disabled>
            <span />
            <span>Show waveform preview</span>
          </button>
          <hr />
          <button type="button" role="menuitem" onClick={() => runMenuAction(() => onInsertTrackAfter(selectedTrack.id))}>
            <span />
            <span>Insert</span>
            <span>›</span>
          </button>
          <button type="button" role="menuitem" disabled>
            <span />
            <span>Replace</span>
            <span>›</span>
          </button>
          <button type="button" role="menuitem" disabled>
            <span />
            <span>Patcherize</span>
          </button>
          <button type="button" role="menuitem" onClick={() => runMenuAction(() => onCloneTrack(selectedTrack.id))}>
            <span />
            <span>Clone</span>
          </button>
          <button type="button" role="menuitem" onClick={() => runMenuAction(() => onDeleteTrack(selectedTrack.id))}>
            <span />
            <span>Delete...</span>
          </button>
          <hr />
          <button type="button" role="menuitem" disabled>
            <span />
            <span>Assign to new instrument track</span>
          </button>
        </div>
      ) : null}
    </aside>
  );
}
