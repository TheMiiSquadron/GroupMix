import { useMemo, useRef, useState, type CSSProperties } from "react";
import type { SnapOption } from "../types/ui";

const DEFAULT_TRACK_COUNT = 500;
const MEASURE_COUNT = 96;
const DEFAULT_TRACK_HEIGHT = 52;
const MIN_TRACK_HEIGHT = 32;
const MAX_TRACK_HEIGHT = 96;
const DEFAULT_MEASURE_WIDTH = 96;
const MIN_MEASURE_WIDTH = 48;
const MAX_MEASURE_WIDTH = 240;
const HORIZONTAL_ZOOM_SENSITIVITY = 0.0018;

interface PlaylistPanelProps {
  activeStep: number;
  onSeek: (step: number) => void;
  persistenceError: string | null;
  snap: SnapOption;
  stepsPerBar: number;
}

const SNAP_GRID_DIVISOR: Record<SnapOption, number> = {
  Line: 8,
  Cell: 4,
  "(none)": 1,
  "1/6 step": 96,
  "1/4 step": 64,
  "1/3 step": 48,
  "1/2 step": 32,
  Step: 16,
  "1/6 beat": 24,
  "1/4 beat": 16,
  "1/3 beat": 12,
  "1/2 beat": 8,
  Beat: 4,
  Bar: 1
};

export function PlaylistPanel({ activeStep, onSeek, persistenceError, snap, stepsPerBar }: PlaylistPanelProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const panStartRef = useRef({ x: 0, y: 0, scrollLeft: 0, scrollTop: 0 });
  const [trackHeights, setTrackHeights] = useState<Record<number, number>>({});
  const [measureWidth, setMeasureWidth] = useState(DEFAULT_MEASURE_WIDTH);
  const [isPanning, setIsPanning] = useState(false);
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
  const snapWidth = Math.max(4, measureWidth / SNAP_GRID_DIVISOR[snap]);
  const playheadLeft = measureWidth * (activeStep / Math.max(1, stepsPerBar));
  const maxStep = MEASURE_COUNT * stepsPerBar;

  const getTrackHeight = (trackNumber: number) => trackHeights[trackNumber] ?? DEFAULT_TRACK_HEIGHT;

  const handlePlaylistWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    const scrollElement = scrollRef.current;

    if (!scrollElement) {
      return;
    }

    if (event.ctrlKey) {
      event.preventDefault();

      const zoomMultiplier = Math.exp(-event.deltaY * HORIZONTAL_ZOOM_SENSITIVITY);
      const nextMeasureWidth = Math.min(MAX_MEASURE_WIDTH, Math.max(MIN_MEASURE_WIDTH, measureWidth * zoomMultiplier));

      if (nextMeasureWidth === measureWidth) {
        return;
      }

      const viewportRect = scrollElement.getBoundingClientRect();
      const cursorX = event.clientX - viewportRect.left;
      const zoomRatio = nextMeasureWidth / measureWidth;
      const nextScrollLeft = (scrollElement.scrollLeft + cursorX) * zoomRatio - cursorX;

      setMeasureWidth(nextMeasureWidth);

      window.requestAnimationFrame(() => {
        scrollElement.scrollLeft = nextScrollLeft;
      });

      return;
    }

    if (event.shiftKey) {
      event.preventDefault();
      scrollElement.scrollLeft += event.deltaY + event.deltaX;
    }
  };

  const startPlaylistPan = (pointerDownEvent: React.PointerEvent<HTMLDivElement>) => {
    if (pointerDownEvent.button !== 1 || !scrollRef.current) {
      return;
    }

    pointerDownEvent.preventDefault();
    setIsPanning(true);

    panStartRef.current = {
      x: pointerDownEvent.clientX,
      y: pointerDownEvent.clientY,
      scrollLeft: scrollRef.current.scrollLeft,
      scrollTop: scrollRef.current.scrollTop
    };

    const panPlaylist = (pointerMoveEvent: PointerEvent) => {
      if (!scrollRef.current) {
        return;
      }

      scrollRef.current.scrollLeft = panStartRef.current.scrollLeft - (pointerMoveEvent.clientX - panStartRef.current.x);
      scrollRef.current.scrollTop = panStartRef.current.scrollTop - (pointerMoveEvent.clientY - panStartRef.current.y);
    };

    const stopPanning = () => {
      setIsPanning(false);
      window.removeEventListener("pointermove", panPlaylist);
      window.removeEventListener("pointerup", stopPanning);
    };

    window.addEventListener("pointermove", panPlaylist);
    window.addEventListener("pointerup", stopPanning);
  };

  const startTrackResize = (pointerDownEvent: React.PointerEvent<HTMLButtonElement>, trackNumber: number) => {
    pointerDownEvent.preventDefault();

    const startY = pointerDownEvent.clientY;
    const startHeight = getTrackHeight(trackNumber);

    const resizeTrack = (pointerMoveEvent: PointerEvent) => {
      const nextHeight = startHeight + pointerMoveEvent.clientY - startY;
      const clampedHeight = Math.min(MAX_TRACK_HEIGHT, Math.max(MIN_TRACK_HEIGHT, nextHeight));

      setTrackHeights((currentHeights) => ({
        ...currentHeights,
        [trackNumber]: clampedHeight
      }));
    };

    const stopResize = () => {
      window.removeEventListener("pointermove", resizeTrack);
      window.removeEventListener("pointerup", stopResize);
    };

    window.addEventListener("pointermove", resizeTrack);
    window.addEventListener("pointerup", stopResize);
  };

  const seekFromPointer = (clientX: number) => {
    const gridElement = gridRef.current;

    if (!gridElement) {
      return;
    }

    const gridRect = gridElement.getBoundingClientRect();
    const headerWidth = Number.parseFloat(getComputedStyle(gridElement).getPropertyValue("--track-header-width"));
    const timelineX = clientX - gridRect.left - headerWidth;
    const rawStep = (timelineX / measureWidth) * stepsPerBar;
    const nextStep = Math.min(maxStep, Math.max(0, Math.round(rawStep)));

    onSeek(nextStep);
  };

  const startPlayheadDrag = (pointerDownEvent: React.PointerEvent<HTMLButtonElement>) => {
    if (pointerDownEvent.button !== 0) {
      return;
    }

    pointerDownEvent.preventDefault();
    pointerDownEvent.stopPropagation();
    seekFromPointer(pointerDownEvent.clientX);

    const dragPlayhead = (pointerMoveEvent: PointerEvent) => {
      seekFromPointer(pointerMoveEvent.clientX);
    };

    const stopDragging = () => {
      window.removeEventListener("pointermove", dragPlayhead);
      window.removeEventListener("pointerup", stopDragging);
    };

    window.addEventListener("pointermove", dragPlayhead);
    window.addEventListener("pointerup", stopDragging);
  };

  return (
    <section className="playlist-panel" aria-label="Playlist">
      <div
        className={isPanning ? "playlist-scroll panning" : "playlist-scroll"}
        ref={scrollRef}
        role="region"
        aria-label="Playlist tracks and timeline"
        tabIndex={0}
        onWheel={handlePlaylistWheel}
        onPointerDown={startPlaylistPan}
        onAuxClick={(event) => {
          if (event.button === 1) {
            event.preventDefault();
          }
        }}
      >
        <div
          className="playlist-grid"
          ref={gridRef}
          style={
            {
              "--measure-width": `${measureWidth}px`,
              "--playhead-left": `${playheadLeft}px`,
              "--snap-width": `${snapWidth}px`
            } as CSSProperties
          }
        >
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

          <button
            className="playlist-playhead"
            type="button"
            aria-label="Drag playhead"
            onPointerDown={startPlayheadDrag}
          />

          {tracks.map((track) => (
            <div
              className="playlist-track-row"
              key={track.id}
              style={
                {
                  "--track-height": `${getTrackHeight(track.number)}px`
                } as CSSProperties
              }
            >
              <div className="playlist-track-header">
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
                  onPointerDown={(event) => startTrackResize(event, track.number)}
                />
              </div>

              <div className="playlist-track-lane" aria-label={`${track.name} arrangement lane`} />
            </div>
          ))}
        </div>
      </div>

      {persistenceError ? <div className="playlist-status-error">{persistenceError}</div> : null}
    </section>
  );
}
