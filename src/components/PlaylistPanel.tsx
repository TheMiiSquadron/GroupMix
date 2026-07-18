import { useMemo, useState } from "react";

const DEFAULT_TRACK_COUNT = 500;
const MEASURE_COUNT = 96;
const DEFAULT_TRACK_HEIGHT = 52;
const MIN_TRACK_HEIGHT = 32;
const MAX_TRACK_HEIGHT = 96;

interface PlaylistPanelProps {
  persistenceError: string | null;
}

export function PlaylistPanel({ persistenceError }: PlaylistPanelProps) {
  const [trackHeight, setTrackHeight] = useState(DEFAULT_TRACK_HEIGHT);
  const tracks = useMemo(
    () =>
      Array.from({ length: DEFAULT_TRACK_COUNT }, (_, index) => {
        const number = index + 1;

        return {
          id: `track-${number}`,
          name: `Track ${number}`,
          number
        };
      }),
    []
  );

  const measures = useMemo(() => Array.from({ length: MEASURE_COUNT }, (_, index) => index + 1), []);

  const startTrackResize = (pointerDownEvent: React.PointerEvent<HTMLButtonElement>) => {
    pointerDownEvent.preventDefault();

    const startY = pointerDownEvent.clientY;
    const startHeight = trackHeight;

    const resizeTrack = (pointerMoveEvent: PointerEvent) => {
      const nextHeight = startHeight + pointerMoveEvent.clientY - startY;

      setTrackHeight(Math.min(MAX_TRACK_HEIGHT, Math.max(MIN_TRACK_HEIGHT, nextHeight)));
    };

    const stopResize = () => {
      window.removeEventListener("pointermove", resizeTrack);
      window.removeEventListener("pointerup", stopResize);
    };

    window.addEventListener("pointermove", resizeTrack);
    window.addEventListener("pointerup", stopResize);
  };

  return (
    <section className="playlist-panel" aria-label="Playlist">
      <div className="playlist-scroll" role="region" aria-label="Playlist tracks and timeline" tabIndex={0}>
        <div className="playlist-grid" style={{ "--track-height": `${trackHeight}px` } as React.CSSProperties}>
          <div className="playlist-corner">
            <span>Tracks</span>
          </div>

          <div className="playlist-ruler" aria-label="Measure ruler">
            {measures.map((measure) => (
              <div className="measure-cell" key={measure}>
                {measure}
              </div>
            ))}
          </div>

          {tracks.map((track) => (
            <div className="playlist-track-header" key={track.id}>
              <span className="track-color-strip" aria-hidden="true" />
              <span className="track-number">{track.number}</span>
              <span className="track-name">{track.name}</span>
              <span className="track-control-placeholders" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
              </span>
              <button
                className="track-resize-handle"
                type="button"
                aria-label={`Resize ${track.name}`}
                onPointerDown={startTrackResize}
              />
            </div>
          ))}

          {tracks.map((track) => (
            <div className="playlist-track-lane" aria-label={`${track.name} arrangement lane`} key={`${track.id}-lane`} />
          ))}
        </div>
      </div>

      {persistenceError ? <div className="playlist-status-error">{persistenceError}</div> : null}
    </section>
  );
}
