import { useMemo } from "react";

const DEFAULT_TRACK_COUNT = 500;
const MEASURE_COUNT = 96;

interface PlaylistPanelProps {
  persistenceError: string | null;
}

export function PlaylistPanel({ persistenceError }: PlaylistPanelProps) {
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

  return (
    <section className="playlist-panel" aria-label="Playlist">
      <div className="playlist-scroll" role="region" aria-label="Playlist tracks and timeline" tabIndex={0}>
        <div className="playlist-grid">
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
