import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import type { HintContent } from "../types/hint";
import type { Channel, TrackColor } from "../types/project";

interface ChannelRackPanelProps {
  channels: Channel[];
  onClose: () => void;
  onCloneChannel: (channelId: string) => void;
  onDeleteChannel: (channelId: string) => void;
  onAddChannel: () => void;
  onInsertChannelAfter: (channelId: string) => void;
  onOpenPianoRoll: (channelId: string) => void;
  onRandomizeChannelColor: (channelId: string) => void;
  onRenameChannel: (channelId: string, name: string) => void;
  onChannelColorChange: (channelId: string, color: TrackColor) => void;
  onChannelPanChange: (channelId: string, pan: number) => void;
  onChannelVolumeChange: (channelId: string, volume: number) => void;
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

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function formatPan(pan: number) {
  if (Math.abs(pan) < 0.01) {
    return "Center";
  }

  return `${Math.round(Math.abs(pan) * 100)}% ${pan < 0 ? "L" : "R"}`;
}

function formatVolume(volume: number) {
  return `${Math.round(volume * 100)}%`;
}

interface ChannelKnobProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  formatValue: (value: number) => string;
  onChange: (value: number) => void;
  onHint: (hint: HintContent) => void;
  onHintClear: () => void;
}

function ChannelKnob({
  label,
  value,
  min,
  max,
  step,
  formatValue,
  onChange,
  onHint,
  onHintClear
}: ChannelKnobProps) {
  const startDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);

    const startX = event.clientX;
    const startY = event.clientY;
    const startValue = value;
    const dragScale = (max - min) / 140;

    const moveKnob = (moveEvent: PointerEvent) => {
      const delta = startX - moveEvent.clientX + startY - moveEvent.clientY;
      const nextValue = clamp(startValue + delta * dragScale, min, max);

      onChange(nextValue);
      onHint({ title: label, detail: formatValue(nextValue) });
    };

    const stopDrag = () => {
      window.removeEventListener("pointermove", moveKnob);
      window.removeEventListener("pointerup", stopDrag);
      window.removeEventListener("pointercancel", stopDrag);
    };

    window.addEventListener("pointermove", moveKnob);
    window.addEventListener("pointerup", stopDrag);
    window.addEventListener("pointercancel", stopDrag);
  };

  const nudge = (direction: number) => {
    const nextValue = clamp(value + step * direction, min, max);

    onChange(nextValue);
    onHint({ title: label, detail: formatValue(nextValue) });
  };

  const percent = (value - min) / (max - min);
  const angle = -135 + percent * 270;

  return (
    <button
      type="button"
      className="channel-knob"
      aria-label={`${label}: ${formatValue(value)}`}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      role="slider"
      title={`${label}: ${formatValue(value)}`}
      style={{ "--knob-angle": `${angle}deg` } as CSSProperties}
      onFocus={() => onHint({ title: label, detail: formatValue(value) })}
      onMouseEnter={() => onHint({ title: label, detail: formatValue(value) })}
      onMouseLeave={onHintClear}
      onPointerDown={startDrag}
      onWheel={(event) => {
        event.preventDefault();
        nudge(event.deltaY < 0 ? 1 : -1);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowUp" || event.key === "ArrowRight") {
          event.preventDefault();
          nudge(1);
        }

        if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
          event.preventDefault();
          nudge(-1);
        }

        if (event.key === "Home") {
          event.preventDefault();
          onChange(min);
        }

        if (event.key === "End") {
          event.preventDefault();
          onChange(max);
        }
      }}
    />
  );
}

export function ChannelRackPanel({
  channels,
  onClose,
  onCloneChannel,
  onDeleteChannel,
  onAddChannel,
  onInsertChannelAfter,
  onOpenPianoRoll,
  onRandomizeChannelColor,
  onRenameChannel,
  onChannelColorChange,
  onChannelPanChange,
  onChannelVolumeChange,
  onHint,
  onHintClear
}: ChannelRackPanelProps) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [menu, setMenu] = useState<{ channelId: string; x: number; y: number } | null>(null);
  const selectedChannel = channels.find((channel) => channel.id === menu?.channelId) ?? null;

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

  const renameSelectedChannel = (channel: Channel) => {
    const nextName = window.prompt("Rename channel", channel.name)?.trim();

    if (nextName) {
      onRenameChannel(channel.id, nextName);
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
        <button
          type="button"
          onClick={onClose}
          aria-label="Hide Channel Rack"
          title="Hide Channel Rack (F6)"
          onFocus={() => onHint({ title: "Hide Channel Rack", detail: "Press F6 to show or hide the Channel Rack." })}
          onMouseEnter={() => onHint({ title: "Hide Channel Rack", detail: "Press F6 to show or hide the Channel Rack." })}
        >
          ×
        </button>
      </div>
      <div className="channel-rack-list">
        {channels.length === 0 ? <p className="channel-rack-empty">No channels.</p> : null}
        {channels.map((channel) => {
          const channelName = /^Channel \d+$/.test(channel.name) ? `Channel ${channel.number}` : channel.name;

          return (
            <div
              className="channel-row"
              key={channel.id}
              onMouseEnter={() => onHint({ title: channelName, detail: "Channel Rack instrument row." })}
              onContextMenu={(event) => {
                event.preventDefault();
                setMenu({ channelId: channel.id, x: event.clientX, y: event.clientY });
              }}
            >
              <span className={channel.muted ? "channel-enable-light muted" : "channel-enable-light"} aria-hidden="true" />
              <ChannelKnob
                label={`${channelName} Pan`}
                value={channel.pan}
                min={-1}
                max={1}
                step={0.05}
                formatValue={formatPan}
                onChange={(pan) => onChannelPanChange(channel.id, pan)}
                onHint={onHint}
                onHintClear={onHintClear}
              />
              <ChannelKnob
                label={`${channelName} Volume`}
                value={channel.volume}
                min={0}
                max={1}
                step={0.02}
                formatValue={formatVolume}
                onChange={(volume) => onChannelVolumeChange(channel.id, volume)}
                onHint={onHint}
                onHintClear={onHintClear}
              />
              <span className="channel-mixer-slot">{channel.number}</span>
              <span
                className={`channel-name-box ${channel.color.startsWith("#") ? "" : channel.color}`}
                style={channel.color.startsWith("#") ? { "--channel-color": channel.color } as CSSProperties : undefined}
              >
                {channelName}
              </span>
            </div>
          );
        })}
      </div>
      <button
        className="channel-add-button"
        type="button"
        onClick={onAddChannel}
        aria-label="Add channel"
        title="Add channel"
        onFocus={() => onHint({ title: "Add Channel", detail: "Create a new Channel Rack row." })}
        onMouseEnter={() => onHint({ title: "Add Channel", detail: "Create a new Channel Rack row." })}
        onMouseLeave={onHintClear}
      >
        +
      </button>
      {selectedChannel ? (
        <div
          className="channel-context-menu"
          ref={menuRef}
          role="menu"
          style={{ left: menu?.x ?? 0, top: menu?.y ?? 0 }}
        >
          <button type="button" role="menuitem" onClick={() => runMenuAction(() => onOpenPianoRoll(selectedChannel.id))}>
            <span className="menu-check">✓</span>
            <span>Piano roll</span>
            <kbd>F7</kbd>
          </button>
          <button type="button" role="menuitem" disabled>
            <span />
            <span>Graph editor</span>
          </button>
          <hr />
          <button type="button" role="menuitem" onClick={() => runMenuAction(() => renameSelectedChannel(selectedChannel))}>
            <span />
            <span>Rename, color and icon...</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => runMenuAction(() => onRandomizeChannelColor(selectedChannel.id))}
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
                  aria-label={`Set ${selectedChannel.name} color to ${color}`}
                  style={{ backgroundColor: TRACK_COLOR_HEX[color] }}
                  onClick={() => runMenuAction(() => onChannelColorChange(selectedChannel.id, color))}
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
          <button type="button" role="menuitem" onClick={() => runMenuAction(() => onInsertChannelAfter(selectedChannel.id))}>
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
          <button type="button" role="menuitem" onClick={() => runMenuAction(() => onCloneChannel(selectedChannel.id))}>
            <span />
            <span>Clone</span>
          </button>
          <button type="button" role="menuitem" onClick={() => runMenuAction(() => onDeleteChannel(selectedChannel.id))}>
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
