import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { HintContent } from "../types/hint";
import type { Track } from "../types/project";
import type { SnapOption } from "../types/ui";
import type { PatternClip, PatternItem } from "../types/workspace";

const MEASURE_COUNT = 96;
const RULER_HEIGHT = 31;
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
const CLIP_COLOR_CHOICES = ["#eaa352", "#67df6c", "#5fb6d1", "#a879e6", "#dc5955", "#d9e45f"];

interface PlaylistPanelProps {
  activeStep: number;
  onPatternClipColorChange: (clipId: string, color: string) => void;
  onPatternClipDelete: (clipIds: string[]) => void;
  onPatternClipDuplicate: (clips: PatternClip[]) => void;
  onPatternClipMove: (updates: Array<{ clipId: string; startMeasure: number; trackNumber: number }>) => void;
  onPatternClipRename: (clipId: string, name: string) => void;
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

interface MarqueeState {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

interface ClipContextMenuState {
  clipId: string;
  x: number;
  y: number;
}

interface PatternDropEventDetail {
  clientX: number;
  clientY: number;
  patternId: string;
}

const SNAP_GRID_DIVISOR: Record<SnapOption, number> = {
  Line: 8,
  Cell: 4,
  "(none)": 0,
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

function normalizeRect(rect: MarqueeState) {
  return {
    left: Math.min(rect.startX, rect.currentX),
    top: Math.min(rect.startY, rect.currentY),
    width: Math.abs(rect.currentX - rect.startX),
    height: Math.abs(rect.currentY - rect.startY)
  };
}

function rectsIntersect(
  first: { left: number; top: number; right: number; bottom: number },
  second: { left: number; top: number; right: number; bottom: number }
): boolean {
  return first.left < second.right && first.right > second.left && first.top < second.bottom && first.bottom > second.top;
}

export function PlaylistPanel({
  activeStep,
  onPatternClipColorChange,
  onPatternClipDelete,
  onPatternClipDuplicate,
  onPatternClipMove,
  onPatternClipRename,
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
  const clipMenuRef = useRef<HTMLDivElement | null>(null);
  const panStartRef = useRef({ x: 0, y: 0, scrollLeft: 0, scrollTop: 0 });
  const marqueeAdditiveRef = useRef(false);
  const [trackHeights, setTrackHeights] = useState<Record<number, number>>({});
  const [trackHeaderWidth, setTrackHeaderWidth] = useState(DEFAULT_TRACK_HEADER_WIDTH);
  const [measureWidth, setMeasureWidth] = useState(DEFAULT_MEASURE_WIDTH);
  const [isPanning, setIsPanning] = useState(false);
  const [selectedClipIds, setSelectedClipIds] = useState<string[]>([]);
  const [hoveredClipId, setHoveredClipId] = useState<string | null>(null);
  const [marquee, setMarquee] = useState<MarqueeState | null>(null);
  const [clipMenu, setClipMenu] = useState<ClipContextMenuState | null>(null);
  const measures = useMemo(() => Array.from({ length: MEASURE_COUNT }, (_, index) => index + 1), []);
  const snapWidth = Math.max(4, measureWidth / (SNAP_GRID_DIVISOR[snap] || 1));
  const playheadLeft = measureWidth * (activeStep / Math.max(1, stepsPerBar));
  const maxStep = MEASURE_COUNT * stepsPerBar;
  const patternsById = useMemo(() => new Map(patterns.map((pattern) => [pattern.id, pattern])), [patterns]);
  const clipsById = useMemo(() => new Map(patternClips.map((clip) => [clip.id, clip])), [patternClips]);
  const effectiveSelectedClipIds = useMemo(
    () => selectedClipIds.filter((clipId) => clipsById.has(clipId)),
    [clipsById, selectedClipIds]
  );
  const selectedClipSet = useMemo(() => new Set(effectiveSelectedClipIds), [effectiveSelectedClipIds]);

  const getTrackHeight = useCallback((trackNumber: number) => trackHeights[trackNumber] ?? DEFAULT_TRACK_HEIGHT, [trackHeights]);
  const getSnapMeasure = useCallback(() => {
    const divisor = SNAP_GRID_DIVISOR[snap];
    return divisor > 0 ? 1 / divisor : 0;
  }, [snap]);
  const snapMeasure = useCallback((measure: number) => {
    const grid = getSnapMeasure();

    if (!grid) {
      return measure;
    }

    return Math.round(measure / grid) * grid;
  }, [getSnapMeasure]);
  const getTrackTop = (trackNumber: number) => {
    let top = 0;

    for (const track of tracks) {
      if (track.number === trackNumber) {
        return top;
      }

      top += getTrackHeight(track.number);
    }

    return top;
  };
  const getTrackAtY = useCallback((timelineY: number) => {
    let top = 0;

    for (const track of tracks) {
      const height = getTrackHeight(track.number);

      if (timelineY >= top && timelineY < top + height) {
        return track;
      }

      top += height;
    }

    return tracks.at(-1) ?? null;
  }, [getTrackHeight, tracks]);
  const getTimelinePoint = useCallback((clientX: number, clientY: number) => {
    const gridElement = gridRef.current;

    if (!gridElement) {
      return { x: 0, y: 0 };
    }

    const gridRect = gridElement.getBoundingClientRect();

    return {
      x: Math.max(0, clientX - gridRect.left - trackHeaderWidth),
      y: Math.max(0, clientY - gridRect.top - RULER_HEIGHT)
    };
  }, [trackHeaderWidth]);
  const getClipRect = (clip: PatternClip) => {
    const top = getTrackTop(clip.trackNumber);
    const height = getTrackHeight(clip.trackNumber);

    return {
      left: (clip.startMeasure - 1) * measureWidth,
      right: (clip.startMeasure - 1 + clip.lengthMeasures) * measureWidth,
      top,
      bottom: top + height
    };
  };

  useEffect(() => {
    if (!clipMenu) {
      return;
    }

    const closeMenu = (event: PointerEvent) => {
      const target = event.target;

      if (target instanceof Node && clipMenuRef.current?.contains(target)) {
        return;
      }

      setClipMenu(null);
    };

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setClipMenu(null);
      }
    };

    window.addEventListener("pointerdown", closeMenu);
    window.addEventListener("keydown", closeOnEscape);

    return () => {
      window.removeEventListener("pointerdown", closeMenu);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [clipMenu]);

  const duplicateClips = useCallback((clipIds: string[]) => {
    const clipsToDuplicate = clipIds
      .map((clipId) => clipsById.get(clipId))
      .filter((clip): clip is PatternClip => Boolean(clip));

    if (clipsToDuplicate.length === 0) {
      return;
    }

    const duplicates = clipsToDuplicate.map((clip) => ({
      ...clip,
      id: `clip-${crypto.randomUUID()}`,
      startMeasure: Math.min(MEASURE_COUNT, clip.startMeasure + clip.lengthMeasures)
    }));

    onPatternClipDuplicate(duplicates);
    setSelectedClipIds(duplicates.map((clip) => clip.id));
  }, [clipsById, onPatternClipDuplicate, setSelectedClipIds]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      const isTextInput =
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLElement && target.isContentEditable);

      if (isTextInput) {
        return;
      }

      if (event.key === "Delete" && effectiveSelectedClipIds.length > 0) {
        event.preventDefault();
        onPatternClipDelete(effectiveSelectedClipIds);
        setSelectedClipIds([]);
      }

      if (event.ctrlKey && event.key.toLowerCase() === "d") {
        event.preventDefault();
        duplicateClips(effectiveSelectedClipIds);
      }

      if (event.ctrlKey && event.key.toLowerCase() === "a") {
        event.preventDefault();
        setSelectedClipIds(patternClips.map((clip) => clip.id));
      }

      if (event.key === "Escape") {
        setSelectedClipIds([]);
        setClipMenu(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [duplicateClips, effectiveSelectedClipIds, onPatternClipDelete, patternClips]);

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
    const timelineX = clientX - gridRect.left - trackHeaderWidth;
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

  const startRulerSeek = (pointerDownEvent: React.PointerEvent<HTMLDivElement>) => {
    if (pointerDownEvent.button !== 0) {
      return;
    }

    pointerDownEvent.preventDefault();
    pointerDownEvent.stopPropagation();
    seekFromPointer(pointerDownEvent.clientX);

    const dragRulerSeek = (pointerMoveEvent: PointerEvent) => {
      seekFromPointer(pointerMoveEvent.clientX);
    };

    const stopRulerSeek = () => {
      window.removeEventListener("pointermove", dragRulerSeek);
      window.removeEventListener("pointerup", stopRulerSeek);
      window.removeEventListener("pointercancel", stopRulerSeek);
    };

    window.addEventListener("pointermove", dragRulerSeek);
    window.addEventListener("pointerup", stopRulerSeek);
    window.addEventListener("pointercancel", stopRulerSeek);
  };

  const getDraggedPatternId = (dataTransfer: DataTransfer) => {
    const customPatternId = dataTransfer.getData("application/groupmix-pattern");
    const plainPatternId = dataTransfer.getData("text/plain");

    if (customPatternId && patternsById.has(customPatternId)) {
      return customPatternId;
    }

    if (plainPatternId && patternsById.has(plainPatternId)) {
      return plainPatternId;
    }

    return "";
  };

  const acceptPatternDrag = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "copy";
  };

  const handlePatternDrop = (event: React.DragEvent<HTMLDivElement>, trackNumber: number) => {
    const patternId = getDraggedPatternId(event.dataTransfer);

    if (!patternId) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    const timelinePoint = getTimelinePoint(event.clientX, event.clientY);
    const rawMeasure = timelinePoint.x / measureWidth + 1;
    const snappedMeasure = snapMeasure(rawMeasure);
    const droppedMeasure = Number.isFinite(snappedMeasure) ? snappedMeasure : rawMeasure;
    const startMeasure = Math.min(MEASURE_COUNT, Math.max(1, droppedMeasure));

    onPatternDrop(patternId, trackNumber, startMeasure);
  };

  useEffect(() => {
    const handleInternalPatternDrop = (event: Event) => {
      const detail = (event as CustomEvent<PatternDropEventDetail>).detail;
      const gridElement = gridRef.current;

      if (!detail || !gridElement || !patternsById.has(detail.patternId)) {
        return;
      }

      const gridRect = gridElement.getBoundingClientRect();
      const insideHorizontal = detail.clientX >= gridRect.left && detail.clientX <= gridRect.right;
      const insideVertical = detail.clientY >= gridRect.top + RULER_HEIGHT && detail.clientY <= gridRect.bottom;

      if (!insideHorizontal || !insideVertical) {
        return;
      }

      const timelinePoint = getTimelinePoint(detail.clientX, detail.clientY);
      const track = getTrackAtY(timelinePoint.y);

      if (!track) {
        return;
      }

      const rawMeasure = timelinePoint.x / measureWidth + 1;
      const snappedMeasure = snapMeasure(rawMeasure);
      const droppedMeasure = Number.isFinite(snappedMeasure) ? snappedMeasure : rawMeasure;
      const startMeasure = Math.min(MEASURE_COUNT, Math.max(1, droppedMeasure));

      onPatternDrop(detail.patternId, track.number, startMeasure);
    };

    window.addEventListener("groupmix:pattern-drop", handleInternalPatternDrop);

    return () => {
      window.removeEventListener("groupmix:pattern-drop", handleInternalPatternDrop);
    };
  }, [getTimelinePoint, getTrackAtY, measureWidth, onPatternDrop, patternsById, snapMeasure]);

  const startClipResize = (pointerDownEvent: React.PointerEvent<HTMLButtonElement>, clip: PatternClip) => {
    pointerDownEvent.preventDefault();
    pointerDownEvent.stopPropagation();

    const startX = pointerDownEvent.clientX;
    const startLength = clip.lengthMeasures;

    const resizeClip = (pointerMoveEvent: PointerEvent) => {
      const measureDelta = (pointerMoveEvent.clientX - startX) / measureWidth;
      const nextLength = Math.max(getSnapMeasure() || 0.25, snapMeasure(startLength + measureDelta));
      onPatternClipResize(clip.id, nextLength);
    };

    const stopResize = () => {
      window.removeEventListener("pointermove", resizeClip);
      window.removeEventListener("pointerup", stopResize);
    };

    window.addEventListener("pointermove", resizeClip);
    window.addEventListener("pointerup", stopResize);
  };

  const startMarqueeSelection = (pointerDownEvent: React.PointerEvent<HTMLDivElement>) => {
    if (pointerDownEvent.button !== 0) {
      return;
    }

    pointerDownEvent.preventDefault();

    const startPoint = getTimelinePoint(pointerDownEvent.clientX, pointerDownEvent.clientY);
    const startMarquee = {
      startX: startPoint.x,
      startY: startPoint.y,
      currentX: startPoint.x,
      currentY: startPoint.y
    };
    marqueeAdditiveRef.current = pointerDownEvent.ctrlKey || pointerDownEvent.metaKey;
    setClipMenu(null);

    if (!marqueeAdditiveRef.current) {
      setSelectedClipIds([]);
    }

    const initialSelectedIds = new Set(effectiveSelectedClipIds);
    setMarquee(startMarquee);

    const updateMarquee = (pointerMoveEvent: PointerEvent) => {
      const currentPoint = getTimelinePoint(pointerMoveEvent.clientX, pointerMoveEvent.clientY);
      const nextMarquee = {
        ...startMarquee,
        currentX: currentPoint.x,
        currentY: currentPoint.y
      };
      const marqueeRect = normalizeRect(nextMarquee);
      const selectionRect = {
        left: marqueeRect.left,
        right: marqueeRect.left + marqueeRect.width,
        top: marqueeRect.top,
        bottom: marqueeRect.top + marqueeRect.height
      };
      const marqueeIds = patternClips
        .filter((clip) => rectsIntersect(getClipRect(clip), selectionRect))
        .map((clip) => clip.id);

      setMarquee(nextMarquee);
      setSelectedClipIds(
        marqueeAdditiveRef.current ? Array.from(new Set([...initialSelectedIds, ...marqueeIds])) : marqueeIds
      );
    };

    const stopMarquee = () => {
      setMarquee(null);
      window.removeEventListener("pointermove", updateMarquee);
      window.removeEventListener("pointerup", stopMarquee);
    };

    window.addEventListener("pointermove", updateMarquee);
    window.addEventListener("pointerup", stopMarquee);
  };

  const startClipDrag = (pointerDownEvent: React.PointerEvent<HTMLDivElement>, clip: PatternClip) => {
    if (pointerDownEvent.button !== 0) {
      return;
    }

    pointerDownEvent.preventDefault();
    pointerDownEvent.stopPropagation();
    setClipMenu(null);

    const additive = pointerDownEvent.ctrlKey || pointerDownEvent.metaKey;
    const alreadySelected = selectedClipSet.has(clip.id);
    let dragClipIds = alreadySelected ? effectiveSelectedClipIds : [clip.id];

    if (additive) {
      dragClipIds = alreadySelected ? effectiveSelectedClipIds.filter((clipId) => clipId !== clip.id) : [...effectiveSelectedClipIds, clip.id];
      setSelectedClipIds(dragClipIds);
      return;
    }

    if (!alreadySelected) {
      setSelectedClipIds([clip.id]);
    }

    const startPoint = getTimelinePoint(pointerDownEvent.clientX, pointerDownEvent.clientY);
    const startTrack = getTrackAtY(startPoint.y) ?? tracks[0];
    const originalClips = dragClipIds
      .map((clipId) => clipsById.get(clipId))
      .filter((currentClip): currentClip is PatternClip => Boolean(currentClip));

    const dragClips = (pointerMoveEvent: PointerEvent) => {
      const currentPoint = getTimelinePoint(pointerMoveEvent.clientX, pointerMoveEvent.clientY);
      const currentTrack = getTrackAtY(currentPoint.y) ?? startTrack;
      const trackDelta = currentTrack.number - startTrack.number;
      const measureDelta = snapMeasure((currentPoint.x - startPoint.x) / measureWidth);

      onHint({ title: "Move Clips", detail: `${measureDelta >= 0 ? "+" : ""}${measureDelta.toFixed(2)} measures` });
      onPatternClipMove(
        originalClips.map((currentClip) => ({
          clipId: currentClip.id,
          startMeasure: Math.max(1, snapMeasure(currentClip.startMeasure + measureDelta)),
          trackNumber: Math.min(tracks.length, Math.max(1, currentClip.trackNumber + trackDelta))
        }))
      );
    };

    const stopDragging = () => {
      window.removeEventListener("pointermove", dragClips);
      window.removeEventListener("pointerup", stopDragging);
    };

    window.addEventListener("pointermove", dragClips);
    window.addEventListener("pointerup", stopDragging);
  };

  const openClipContextMenu = (event: React.MouseEvent<HTMLDivElement>, clip: PatternClip) => {
    event.preventDefault();
    event.stopPropagation();

    if (!selectedClipSet.has(clip.id)) {
      setSelectedClipIds([clip.id]);
    }

    setClipMenu({ clipId: clip.id, x: event.clientX, y: event.clientY });
  };

  const runClipMenuAction = (action: () => void) => {
    action();
    setClipMenu(null);
  };

  const selectedMenuClip = clipMenu ? clipsById.get(clipMenu.clipId) : null;
  const marqueeRect = marquee ? normalizeRect(marquee) : null;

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

          <div
            className="playlist-ruler"
            aria-label="Measure ruler"
            title="Click or drag to seek"
            onMouseEnter={() => onHint({ title: "Measure Ruler", detail: "Click or drag to move the playhead." })}
            onMouseLeave={onHintClear}
            onPointerDown={startRulerSeek}
          >
            {measures.map((measure) => (
              <div className="measure-cell" key={measure}>
                {measure}
              </div>
            ))}
          </div>

          <button className="playlist-playhead" type="button" aria-label="Drag playhead" onPointerDown={startPlayheadDrag} />

          {tracks.map((track) => (
            <div
              className="playlist-track-row"
              key={track.id}
              onDragEnter={acceptPatternDrag}
              onDragOver={acceptPatternDrag}
              onDrop={(event) => handlePatternDrop(event, track.number)}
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
                  onFocus={() =>
                    onHint({ title: track.name, detail: track.muted ? "Muted. Press Space to enable." : "Enabled. Press Space to mute." })
                  }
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
                onPointerDown={startMarqueeSelection}
                onDragEnter={acceptPatternDrag}
                onDragOver={acceptPatternDrag}
                onDrop={(event) => handlePatternDrop(event, track.number)}
              >
                {patternClips
                  .filter((clip) => clip.trackNumber === track.number)
                  .map((clip) => {
                    const pattern = patternsById.get(clip.patternId);

                    if (!pattern) {
                      return null;
                    }

                    const displayName = clip.name ?? pattern.name;
                    const clipColor = clip.color ?? pattern.color;
                    const selected = selectedClipSet.has(clip.id);

                    return (
                      <div
                        className={[
                          "playlist-pattern-clip",
                          selected ? "selected" : "",
                          hoveredClipId === clip.id ? "hovered" : ""
                        ].filter(Boolean).join(" ")}
                        role="button"
                        tabIndex={0}
                        key={clip.id}
                        aria-label={`Pattern clip ${displayName}`}
                        style={
                          {
                            "--clip-left": `${(clip.startMeasure - 1) * measureWidth}px`,
                            "--clip-width": `${Math.max(0.25, clip.lengthMeasures) * measureWidth}px`,
                            "--clip-color": clipColor
                          } as CSSProperties
                        }
                        aria-selected={selected}
                        onContextMenu={(event) => openClipContextMenu(event, clip)}
                        onDoubleClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          onPatternOpen(pattern.id);
                        }}
                        onMouseEnter={() => {
                          setHoveredClipId(clip.id);
                          onHint({ title: displayName, detail: "Click to select. Drag to move. Double-click for Piano Roll." });
                        }}
                        onMouseLeave={() => setHoveredClipId(null)}
                        onPointerDown={(event) => {
                          if (event.detail >= 2) {
                            event.preventDefault();
                            event.stopPropagation();
                            onPatternOpen(pattern.id);
                            return;
                          }

                          startClipDrag(event, clip);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            onPatternOpen(pattern.id);
                          }
                        }}
                      >
                        <span className="pattern-clip-caret" aria-hidden="true">
                          ▾
                        </span>
                        <span>{displayName}</span>
                        <button
                          className="clip-resize-handle"
                          type="button"
                          aria-label={`Resize ${displayName}`}
                          onPointerDown={(event) => startClipResize(event, clip)}
                        />
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}

          {marqueeRect ? (
            <div
              className="playlist-marquee"
              style={
                {
                  "--marquee-left": `${trackHeaderWidth + marqueeRect.left}px`,
                  "--marquee-top": `${RULER_HEIGHT + marqueeRect.top}px`,
                  "--marquee-width": `${marqueeRect.width}px`,
                  "--marquee-height": `${marqueeRect.height}px`
                } as CSSProperties
              }
            />
          ) : null}
        </div>
      </div>

      {selectedMenuClip ? (
        <div
          className="playlist-clip-context-menu"
          ref={clipMenuRef}
          role="menu"
          style={{ left: clipMenu?.x ?? 0, top: clipMenu?.y ?? 0 }}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() =>
              runClipMenuAction(() => {
                const currentName = selectedMenuClip.name ?? patternsById.get(selectedMenuClip.patternId)?.name ?? "Pattern Clip";
                const nextName = window.prompt("Rename clip", currentName)?.trim();

                if (nextName) {
                  onPatternClipRename(selectedMenuClip.id, nextName);
                }
              })
            }
          >
            <span>Rename</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() =>
              runClipMenuAction(() =>
                duplicateClips(selectedClipSet.has(selectedMenuClip.id) ? effectiveSelectedClipIds : [selectedMenuClip.id])
              )
            }
          >
            <span>Duplicate</span>
            <kbd>Ctrl+D</kbd>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() =>
              runClipMenuAction(() => {
                const clipIds = selectedClipSet.has(selectedMenuClip.id) ? effectiveSelectedClipIds : [selectedMenuClip.id];
                onPatternClipDelete(clipIds);
                setSelectedClipIds([]);
              })
            }
          >
            <span>Delete</span>
            <kbd>Del</kbd>
          </button>
          <hr />
          <div className="playlist-clip-color-menu" role="group" aria-label="Change clip color">
            <span>Change Color</span>
            <div>
              {CLIP_COLOR_CHOICES.map((color) => (
                <button
                  type="button"
                  key={color}
                  aria-label={`Set clip color to ${color}`}
                  style={{ backgroundColor: color }}
                  onClick={() => runClipMenuAction(() => onPatternClipColorChange(selectedMenuClip.id, color))}
                />
              ))}
            </div>
          </div>
          <hr />
          <button type="button" role="menuitem" disabled>
            <span>Properties</span>
          </button>
        </div>
      ) : null}

      {persistenceError ? <div className="playlist-status-error">{persistenceError}</div> : null}
    </section>
  );
}
