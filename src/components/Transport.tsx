interface TransportProps {
  tempo: number;
  isPlaying: boolean;
  syncConnected: boolean;
  onPlay: () => void;
  onStop: () => void;
  onTempoChange: (tempo: number) => void;
}

export function Transport({
  tempo,
  isPlaying,
  syncConnected,
  onPlay,
  onStop,
  onTempoChange
}: TransportProps) {
  return (
    <header className="transport">
      <div className="transport-buttons" aria-label="Transport controls">
        <button
          className="icon-button play"
          type="button"
          onClick={onPlay}
          aria-label="Play"
          title="Play"
          disabled={isPlaying}
        >
          {"\u25b6"}
        </button>
        <button
          className="icon-button"
          type="button"
          onClick={onStop}
          aria-label="Stop"
          title="Stop"
        >
          {"\u25a0"}
        </button>
      </div>

      <label className="tempo-control">
        <span>Tempo</span>
        <input
          type="range"
          min="50"
          max="220"
          value={tempo}
          onChange={(event) => onTempoChange(Number(event.target.value))}
        />
        <strong>{tempo} BPM</strong>
      </label>

      <div className="sync-status">
        <span className={syncConnected ? "status-dot" : "status-dot offline"} />
        {syncConnected ? "WebSocket sync connected" : "Local mode"}
      </div>
    </header>
  );
}
