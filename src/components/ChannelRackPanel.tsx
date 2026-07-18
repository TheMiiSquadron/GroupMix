import { useEffect, useRef, useState, type CSSProperties } from "react";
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
              <span className="channel-knob" aria-hidden="true" />
              <span className="channel-knob channel-knob-pan" aria-hidden="true" />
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
