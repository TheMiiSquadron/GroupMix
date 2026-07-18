import { useMemo, useRef, useState, type CSSProperties } from "react";
import type { HintContent } from "../types/hint";
import type { Track } from "../types/project";
import type { SnapOption } from "../types/ui";
import type { PatternClip, PatternItem } from "../types/workspace";

const MEASURE_COUNT = 96;
const DEFAULT_TRACK_HEIGHT = 52;
const MIN_TRACK_HEIGHT = 32;
const MAX_TRACK_HEIGHT = 96;
const DEFAULT_MEASURE_WIDTH = 96;
const MIN_MEASURE_WIDTH = 48;
const MAX_MEASURE_WIDTH = 240;
const DEFAULT_TRACK_HEADER_WIDTH = 250;
const MIN_TRACK_HEADER_WIDTH = 150;
const MAX_TRACK_HEADER_WIDTH = 420;
const HORIZONTAL_ZOOM_SENSITIVITY = 0.0018;

interface PlaylistPanelProps {
  activeStep: number;
  onPatternClipResize: (clipId: string, lengthMeasures: number) => void;
  onPatternDrop: (patternId: string, trackNumber: number, startMeasure: number) => void;
  onPatternOpen: (patternId: string) => void;
  onSeek: (step: number) => void;
  onTrackMuteToggle: (trackId: string) => void;
  onHint: (hint: HintContent) => void;
  onHintClear: () => void;
  patternClips: PatternClip[];
  patterns: PatternItem[];
  persistenceError: string | null;
  snap: SnapOption;
  stepsPerBar: number;
  tracks: Track[];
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

export function PlaylistPanel({
  activeStep,
  onPatternClipResize,
  onPatternDrop,
  onPatternOpen,
  onSeek,
  onTrackMuteToggle,
  onHint,
  onHintClear,
  patternClips,
  patterns,
  persistenceError,
  snap,
  stepsPerBar,
  tracks
}: PlaylistPanelProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const panStartRef = useRef({ x: 0, y: 0, scrollLeft: 0, scrollTop: 0 });
  const [trackHeights, setTrackHeights] = useState<Record<number, number>>({});
  const [trackHeaderWidth, setTrackHeaderWidth] = useState(DEFAULT_TRACK_HEADER_WIDTH);
  const [measureWidth, setMeasureWidth] = useState(DEFAULT_MEASURE_WIDTH);
  const [isPanning, setIsPanning] = useState(false);
  const measures = useMemo(() => Array.from({ length: MEASURE_COUNT }, (_, index) => index + 1), []);
  const snapWidth = Math.max(4, measureWidth / SNAP_GRID_DIVISOR[snap]);
  const playheadLeft = measureWidth * (activeStep / Math.max(1, stepsPerBar));
  const maxStep = MEASURE_COUNT * stepsPerBar;
  const patternsById = useMemo(() => new Map(patterns.map((pattern) => [pattern.id, pattern])), [patterns]);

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
      onHint({ title: "Zoom", detail: `${Math.round((nextMeasureWidth / DEFAULT_MEASURE_WIDTH) * 100)}%` });

      window.requestAnimationFrame(() => {
        scrollElement.scrollLeft = nextScrollLeft;
      });

      return;
    }

    if (event.shiftKey) {
      event.preventDefault();
      scrollElement.scrollLeft += event.deltaY + event.deltaX;
      onHint({ title: "Scroll", detail: `Bar ${Math.max(1, Math.floor(scrollElement.scrollLeft / measureWidth) + 1)}` });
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

      onHint({ title: "Track Height", detail: `${Math.round(clampedHeight)} px` });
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

  const startTrackHeaderResize = (pointerDownEvent: React.PointerEvent<HTMLButtonElement>) => {
    pointerDownEvent.preventDefault();
    pointerDownEvent.stopPropagation();

    const startX = pointerDownEvent.clientX;
    const startWidth = trackHeaderWidth;

    const resizeTrackHeader = (pointerMoveEvent: PointerEvent) => {
      const nextWidth = startWidth + pointerMoveEvent.clientX - startX;
      const clampedWidth = Math.min(MAX_TRACK_HEADER_WIDTH, Math.max(MIN_TRACK_HEADER_WIDTH, nextWidth));

      onHint({ title: "Tracks Width", detail: `${Math.round(clampedWidth)} px` });
      setTrackHeaderWidth(clampedWidth);
    };

    const stopResize = () => {
      window.removeEventListener("pointermove", resizeTrackHeader);
      window.removeEventListener("pointerup", stopResize);
    };

    window.addEventListener("pointermove", resizeTrackHeader);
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

  const handlePatternDrop = (event: React.DragEvent<HTMLDivElement>, trackNumber: number) => {
    const patternId = event.dataTransfer.getData("application/groupmix-pattern");

    if (!patternId) {
      return;
    }

    event.preventDefault();

    const laneRect = event.currentTarget.getBoundingClientRect();
    const droppedMeasure = Math.floor((event.clientX - laneRect.left) / measureWidth) + 1;
    const startMeasure = Math.min(MEASURE_COUNT, Math.max(1, droppedMeasure));

    onPatternDrop(patternId, trackNumber, startMeasure);
  };

  const startClipResize = (pointerDownEvent: React.PointerEvent<HTMLButtonElement>, clip: PatternClip) => {
    pointerDownEvent.preventDefault();
    pointerDownEvent.stopPropagation();

    const startX = pointerDownEvent.clientX;
    const startLength = clip.lengthMeasures;

    const resizeClip = (pointerMoveEvent: PointerEvent) => {
      const measureDelta = (pointerMoveEvent.clientX - startX) / measureWidth;
      onPatternClipResize(clip.id, startLength + measureDelta);
    };

    const stopResize = () => {
      window.removeEventListener("pointermove", resizeClip);
      window.removeEventListener("pointerup", stopResize);
    };

    window.addEventListener("pointermove", resizeClip);
    window.addEventListener("pointerup", stopResize);
  };

  return (
    <section
      className="playlist-panel"
      aria-label="Playlist"
      onMouseEnter={() => onHint({ title: "Playlist", detail: "Arrange patterns, audio, and automation." })}
      onMouseLeave={onHintClear}
    >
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
              "--snap-width": `${snapWidth}px`,
              "--track-header-width": `${trackHeaderWidth}px`
            } as CSSProperties
          }
        >
          <div className="playlist-corner">
            <span>Tracks</span>
            <button
              className="track-header-width-handle"
              type="button"
              aria-label="Resize track headers"
              title="Resize track headers"
              onFocus={() => onHint({ title: "Tracks Width", detail: "Drag to resize the track header area." })}
              onMouseEnter={() => onHint({ title: "Tracks Width", detail: "Drag to resize the track header area." })}
              onPointerDown={startTrackHeaderResize}
            />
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
              <div
                className={track.muted ? "playlist-track-header muted" : "playlist-track-header"}
                onMouseEnter={() =>
                  onHint({
                    title: track.name,
                    detail: "Playlist Track. Click indicator to mute/unmute."
                  })
                }
              >
                <span className="track-color-strip" aria-hidden="true" />
                <span className="track-number">{track.number}</span>
                <span className="track-name">{track.name}</span>
                <button
                  className={track.muted ? "track-enable-light muted" : "track-enable-light"}
                  type="button"
                  aria-label={`${track.name} ${track.muted ? "muted" : "enabled"}`}
                  title={track.muted ? "Enable Track" : "Mute Track"}
                  aria-pressed={track.muted}
                  onFocus={() => onHint({ title: track.name, detail: track.muted ? "Muted. Press Space to enable." : "Enabled. Press Space to mute." })}
                  onMouseEnter={() => onHint({ title: track.name, detail: track.muted ? "Muted. Click to enable." : "Enabled. Click to mute." })}
                  onClick={(event) => {
                    event.stopPropagation();
                    onTrackMuteToggle(track.id);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      event.stopPropagation();
                      onTrackMuteToggle(track.id);
                    }
                  }}
                  onPointerDown={(event) => event.stopPropagation()}
                />
                <button
                  className="track-resize-handle"
                  type="button"
                  aria-label={`Resize ${track.name}`}
                  onPointerDown={(event) => startTrackResize(event, track.number)}
                />
              </div>

              <div
                className="playlist-track-lane"
                aria-label={`${track.name} arrangement lane`}
                onDragOver={(event) => {
                  if (event.dataTransfer.types.includes("application/groupmix-pattern")) {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "copy";
                  }
                }}
                onDrop={(event) => handlePatternDrop(event, track.number)}
              >
                {patternClips
                  .filter((clip) => clip.trackNumber === track.number)
                  .map((clip) => {
                    const pattern = patternsById.get(clip.patternId);

                    if (!pattern) {
                      return null;
                    }

                    return (
                      <div
                        className="playlist-pattern-clip"
                        role="button"
                        tabIndex={0}
                        key={clip.id}
                        style={
                          {
                            "--clip-left": `${(clip.startMeasure - 1) * measureWidth}px`,
                            "--clip-width": `${clip.lengthMeasures * measureWidth}px`,
                            "--clip-color": pattern.color
                          } as CSSProperties
                        }
                        onDoubleClick={() => onPatternOpen(pattern.id)}
                        onMouseEnter={() => onHint({ title: pattern.name, detail: "Double-click to open Piano Roll." })}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            onPatternOpen(pattern.id);
                          }
                        }}
                      >
                        <span className="pattern-clip-caret" aria-hidden="true">
                          ▾
                        </span>
                        <span>{pattern.name}</span>
                        <button
                          className="clip-resize-handle"
                          type="button"
                          aria-label={`Resize ${pattern.name}`}
                          onPointerDown={(event) => startClipResize(event, clip)}
                        />
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {persistenceError ? <div className="playlist-status-error">{persistenceError}</div> : null}
    </section>
  );
}
