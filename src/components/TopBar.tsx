import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { PresenceUser } from "../types/project";
import { METRONOME_TYPES, SNAP_OPTIONS, type MetronomeType, type SnapOption } from "../types/ui";

interface TopBarProps {
  activeStep: number;
  isPlaying: boolean;
  metronomeEnabled: boolean;
  metronomeType: MetronomeType;
  presence: PresenceUser[];
  projectName: string;
  snap: SnapOption;
  stepsPerBar: number;
  tempo: number;
  canUseNativeFiles: boolean;
  onPlay: () => void;
  onStop: () => void;
  onNewProject: () => void;
  onOpenProject: () => void;
  onSaveProject: () => void;
  onSaveProjectAs: () => void;
  onMetronomeEnabledChange: (enabled: boolean) => void;
  onMetronomeTypeChange: (type: MetronomeType) => void;
  onSnapChange: (snap: SnapOption) => void;
  onTempoChange: (tempo: number) => void;
}

export function TopBar({
  activeStep,
  isPlaying,
  metronomeEnabled,
  metronomeType,
  presence,
  projectName,
  snap,
  stepsPerBar,
  tempo,
  canUseNativeFiles,
  onPlay,
  onStop,
  onNewProject,
  onOpenProject,
  onSaveProject,
  onSaveProjectAs,
  onMetronomeEnabledChange,
  onMetronomeTypeChange,
  onSnapChange,
  onTempoChange
}: TopBarProps) {
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [metronomeMenuOpen, setMetronomeMenuOpen] = useState(false);
  const [positionMode, setPositionMode] = useState<"time" | "musical">("time");
  const fileMenuRef = useRef<HTMLDivElement | null>(null);
  const metronomeMenuRef = useRef<HTMLDivElement | null>(null);
  const timePosition = `0:${String(Math.floor(activeStep / 4)).padStart(2, "0")}:${String(
    (activeStep % 4) * 15
  ).padStart(2, "0")}`;
  const bar = Math.floor(activeStep / stepsPerBar) + 1;
  const step = (activeStep % stepsPerBar) + 1;
  const tick = 1;
  const musicalPosition = `${bar}:${step}:${tick}`;
  const position = positionMode === "time" ? timePosition : musicalPosition;
  const positionLabel = positionMode === "time" ? "M:S:CS" : "B:S:T";
  const onlinePresence = presence.filter((user) => user.online);
  const scrubberPosition = `${Math.min(96, 8 + activeStep * 4)}%`;

  useEffect(() => {
    if (!fileMenuOpen && !metronomeMenuOpen) {
      return;
    }

    const closeMenusOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target;

      if (!(target instanceof Node)) {
        return;
      }

      if (fileMenuRef.current?.contains(target) || metronomeMenuRef.current?.contains(target)) {
        return;
      }

      setFileMenuOpen(false);
      setMetronomeMenuOpen(false);
    };

    const closeMenusOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setFileMenuOpen(false);
        setMetronomeMenuOpen(false);
      }
    };

    window.addEventListener("pointerdown", closeMenusOnOutsidePointer);
    window.addEventListener("keydown", closeMenusOnEscape);

    return () => {
      window.removeEventListener("pointerdown", closeMenusOnOutsidePointer);
      window.removeEventListener("keydown", closeMenusOnEscape);
    };
  }, [fileMenuOpen, metronomeMenuOpen]);

  return (
    <header className="top-shell">
      <section className="identity-zone" aria-label="Project identity">
        <div className="identity-main">
          <span className="logo-mark" aria-hidden="true">
            GM
          </span>
          <div>
            <strong>GroupMix</strong>
            <span>{projectName} *</span>
          </div>
        </div>
        <nav className="menu-row" aria-label="Application menu">
          <div className="menu-item" ref={fileMenuRef}>
            <button
              type="button"
              onClick={() => {
                setMetronomeMenuOpen(false);
                setFileMenuOpen((open) => !open);
              }}
            >
              File
            </button>
            {fileMenuOpen ? (
              <div className="file-menu" role="menu">
                <button type="button" role="menuitem" onClick={onNewProject}>
                  New
                </button>
                <button type="button" role="menuitem" onClick={onOpenProject} disabled={!canUseNativeFiles}>
                  Open
                </button>
                <button type="button" role="menuitem" onClick={onSaveProject} disabled={!canUseNativeFiles}>
                  Save
                </button>
                <button type="button" role="menuitem" onClick={onSaveProjectAs} disabled={!canUseNativeFiles}>
                  Save As
                </button>
              </div>
            ) : null}
          </div>
          {["Edit", "Add", "Patterns", "View", "Options", "Tools", "Help"].map((item) => (
            <button type="button" key={item}>
              {item}
            </button>
          ))}
        </nav>
      </section>

      <section className="transport-zone" aria-label="Transport controls">
        <div className="knob-pair" aria-label="Master controls">
          <label className="rotary-control">
            <input type="range" min="0" max="100" defaultValue="78" aria-label="Main Volume" />
            <span className="knob-face" style={{ "--knob-angle": "94deg" } as CSSProperties} />
            <strong>VOL</strong>
          </label>
          <label className="rotary-control">
            <input type="range" min="-12" max="12" defaultValue="0" aria-label="Master Pitch" />
            <span className="knob-face pitch" style={{ "--knob-angle": "0deg" } as CSSProperties} />
            <strong>PITCH</strong>
          </label>
        </div>

        <div className="mode-stack" aria-label="Playback mode">
          <button className="mode-button active" type="button">
            PAT
          </button>
          <button className="mode-button" type="button">
            SONG
          </button>
        </div>

        <button
          className="transport-button play"
          type="button"
          onClick={onPlay}
          disabled={isPlaying}
          title="Play"
          aria-label="Play"
        >
          {"\u25b6"}
        </button>
        <button className="transport-button" type="button" onClick={onStop} title="Stop" aria-label="Stop">
          {"\u25a0"}
        </button>
        <button className="transport-button record" type="button" title="Record" aria-label="Record">
          {"\u25cf"}
        </button>

        <label className="bpm-control">
          <input
            type="number"
            min="50"
            max="220"
            value={tempo}
            onChange={(event) => onTempoChange(Number(event.target.value))}
          />
          <span>BPM</span>
        </label>

        <div className="metronome-menu-wrap" ref={metronomeMenuRef}>
          <button
            className={metronomeEnabled ? "tool-square active" : "tool-square"}
            type="button"
            title="Metronome"
            aria-label={`Metronome: ${metronomeType}`}
            aria-pressed={metronomeEnabled}
            onClick={() => {
              setMetronomeMenuOpen(false);
              onMetronomeEnabledChange(!metronomeEnabled);
            }}
            onContextMenu={(event) => {
              event.preventDefault();
              setFileMenuOpen(false);
              setMetronomeMenuOpen((open) => !open);
            }}
          >
            {"\u25ec"}
          </button>
          {metronomeMenuOpen ? (
            <div className="metronome-context-menu" role="menu" aria-label="Metronome sound">
              <span>Metronome sound</span>
              {METRONOME_TYPES.map((type) => (
                <button
                  className={type === metronomeType ? "selected" : ""}
                  type="button"
                  role="menuitemradio"
                  aria-checked={type === metronomeType}
                  key={type}
                  onClick={() => {
                    onMetronomeTypeChange(type);
                    setMetronomeMenuOpen(false);
                  }}
                >
                  {type}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <label className="snap-control">
          <span>SNAP</span>
          <select value={snap} onChange={(event) => onSnapChange(event.target.value as SnapOption)} aria-label="Snap">
            {SNAP_OPTIONS.map((option) => (
              <option value={option} key={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <button
          className="song-position"
          type="button"
          aria-label={`Song position, ${position}. Click to show ${
            positionMode === "time" ? "bar step tick" : "minutes seconds centiseconds"
          }`}
          title={`Click to switch to ${positionMode === "time" ? "Bar/Step/Tick" : "time"} display`}
          onClick={() => setPositionMode((mode) => (mode === "time" ? "musical" : "time"))}
        >
          <strong>{position}</strong>
          <span>{positionLabel}</span>
        </button>
      </section>

      <section className="session-zone" aria-label="Collaborators">
        <div className="collaborator-stack">
          <strong>{onlinePresence.length} collaborators</strong>
          <div className="avatar-row">
            {presence.slice(0, 4).map((user) => (
              <span className={user.online ? "avatar online" : "avatar"} style={{ backgroundColor: user.color }} key={user.id}>
                {user.name.slice(0, 1)}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="song-scrubber" aria-label="Song overview scrubber">
        <button className="scrubber-back-button" type="button" title="Jump backward" aria-label="Jump backward">
          {"\u2039"}
        </button>
        <div className="scrubber-overview" role="img" aria-label="Song arrangement overview">
          <div className="scrubber-selection" />
          <span className="scrubber-playhead" style={{ left: scrubberPosition }} />
          <span className="scrubber-lane lane-1" />
          <span className="scrubber-lane lane-2" />
          <span className="scrubber-lane lane-3" />
          <span className="scrubber-lane lane-4" />
          <span className="scrubber-lane lane-5" />
          <span className="scrubber-lane lane-6" />
        </div>
      </section>
    </header>
  );
}
