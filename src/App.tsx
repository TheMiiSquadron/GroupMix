import {
  type CSSProperties,
  Fragment,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { BrowserPanel } from "./components/BrowserPanel";
import { ChannelRackPanel } from "./components/ChannelRackPanel";
import { MixerPanel } from "./components/MixerPanel";
import { PatternListPanel } from "./components/PatternListPanel";
import { PianoRollPanel } from "./components/PianoRollPanel";
import { PlaylistPanel } from "./components/PlaylistPanel";
import { StatusBar } from "./components/StatusBar";
import { TopBar } from "./components/TopBar";
import {
  isDesktopRuntime,
  pickProjectSavePath,
  pickProjectToOpen,
  readProjectFile,
  writeProjectFile
} from "./desktop";
import { isLegacyProjectPath, toCurrentProjectPath } from "./constants/fileFormats";
import { useAudioEngine } from "./hooks/useAudioEngine";
import { useCpuMeter } from "./hooks/useCpuMeter";
import { useLocalProject } from "./hooks/useLocalProject";
import { useSyncSocket } from "./hooks/useSyncSocket";
import { clampWorkspacePanelWidth, useWorkspaceLayout, type WorkspacePanel } from "./hooks/useWorkspaceLayout";
import { parseProjectFile, serializeProjectFile } from "./persistence/projectFile";
import { createPattern, getPatternIdAfterDeletion } from "./state/patterns";
import { createMockPresence } from "./state/project";
import type { HintContent } from "./types/hint";
import type { ProjectOperation, TrackColor } from "./types/project";
import type { MetronomeType, SnapOption } from "./types/ui";
import type { PatternClip } from "./types/workspace";

const PATTERN_COLORS = ["#eaa352", "#67df6c", "#5fb6d1", "#a879e6", "#dc5955", "#d9e45f"];
const TRACK_COLORS: TrackColor[] = ["cyan", "green", "amber", "violet", "rose"];
const DEFAULT_HINT: HintContent = { title: "Ready.", detail: "Hover a control for help." };
const SIDE_PANEL_LABELS: Record<"browser" | "channelRack" | "patternList", string> = {
  browser: "Browser",
  channelRack: "Channel Rack",
  patternList: "Patterns"
};
const HIDDEN_PANEL_LABELS: Record<WorkspacePanel, string> = {
  browser: "Browser",
  channelRack: "Channel Rack",
  patternList: "Patterns",
  pianoRoll: "Piano Roll",
  mixer: "Mixer"
};

function onHintForPanel(panel: WorkspacePanel, onHint: (hint: HintContent) => void) {
  onHint({
    title: HIDDEN_PANEL_LABELS[panel],
    detail: "Click to show this workspace panel."
  });
}

interface FragmentForPanelProps {
  children: ReactNode;
  label: string;
  panelKey: "browser" | "channelRack" | "patternList";
  beginPanelResize: (panel: "browser" | "channelRack" | "patternList", event: ReactPointerEvent) => void;
}

function FragmentForPanel({ children, label, panelKey, beginPanelResize }: FragmentForPanelProps) {
  return (
    <Fragment>
      {children}
      <button
        type="button"
        className="workspace-divider"
        aria-label={`Resize ${label}`}
        title={`Resize ${label}`}
        onPointerDown={(event) => beginPanelResize(panelKey, event)}
      />
    </Fragment>
  );
}

export default function App() {
  const {
    project,
    projectPath,
    persistenceError,
    createNewProject,
    dispatch,
    replaceProject,
    setPersistenceError,
    setProjectPath
  } = useLocalProject();
  const cpuLoad = useCpuMeter();
  const presence = useMemo(() => createMockPresence(), []);
  const desktopRuntime = isDesktopRuntime();
  const workspaceRef = useRef<HTMLElement | null>(null);
  const { layout, setPanelVisible, setPanelWidth, togglePanel } = useWorkspaceLayout();
  const [snap, setSnap] = useState<SnapOption>("Line");
  const [metronomeEnabled, setMetronomeEnabled] = useState(false);
  const [metronomeType, setMetronomeType] = useState<MetronomeType>("Tick");
  const [selectedPatternId, setSelectedPatternId] = useState<string>("pattern-1");
  const [openPianoRollPatternId, setOpenPianoRollPatternId] = useState<string | null>(null);
  const [hoverHint, setHoverHint] = useState<HintContent>(DEFAULT_HINT);
  const [systemHint, setSystemHint] = useState<HintContent | null>(null);
  const transport = useAudioEngine(project, { enabled: metronomeEnabled, type: metronomeType });
  const { activeStep, isPlaying, pause, play, seek, stop } = transport;
  const hint = systemHint ?? hoverHint;

  const applyRemoteOperation = useCallback((operation: ProjectOperation) => {
    dispatch(operation);
  }, [dispatch]);
  const sync = useSyncSocket(project.id, applyRemoteOperation);

  const dispatchSynced = useCallback((operation: ProjectOperation) => {
    dispatch(operation);
    sync.sendOperation(operation);
  }, [dispatch, sync]);
  const clearHint = useCallback(() => setHoverHint(DEFAULT_HINT), []);
  const showSystemHint = useCallback((nextHint: HintContent) => {
    setSystemHint(nextHint);
    window.setTimeout(() => setSystemHint(null), 1600);
  }, []);
  const addPattern = useCallback(() => {
    const pattern = createPattern(project.patterns.length, {
      color: PATTERN_COLORS[project.patterns.length % PATTERN_COLORS.length]
    });

    dispatchSynced({ type: "add-pattern", pattern });
    setSelectedPatternId(pattern.id);
  }, [dispatchSynced, project.patterns.length]);

  const addPatternClip = useCallback((patternId: string, trackNumber: number, startMeasure: number) => {
    dispatchSynced({
      type: "add-pattern-clip",
      clip: {
        id: `clip-${crypto.randomUUID()}`,
        patternId,
        trackNumber,
        startMeasure,
        lengthMeasures: 1
      }
    });
  }, [dispatchSynced]);

  const resizePatternClip = useCallback((clipId: string, lengthMeasures: number) => {
    dispatchSynced({ type: "resize-pattern-clip", clipId, lengthMeasures });
  }, [dispatchSynced]);

  const movePatternClips = useCallback((updates: Array<{ clipId: string; startMeasure: number; trackNumber: number }>) => {
    dispatchSynced({ type: "move-pattern-clips", updates });
  }, [dispatchSynced]);

  const deletePatternClips = useCallback((clipIds: string[]) => {
    dispatchSynced({ type: "delete-pattern-clips", clipIds });
  }, [dispatchSynced]);

  const duplicatePatternClips = useCallback((clips: PatternClip[]) => {
    dispatchSynced({ type: "duplicate-pattern-clips", clips });
  }, [dispatchSynced]);

  const renamePatternClip = useCallback((clipId: string, name: string) => {
    dispatchSynced({ type: "rename-pattern-clip", clipId, name });
  }, [dispatchSynced]);

  const recolorPatternClip = useCallback((clipId: string, color: string) => {
    dispatchSynced({ type: "set-pattern-clip-color", clipId, color });
  }, [dispatchSynced]);

  const renamePattern = useCallback((patternId: string, name: string) => {
    dispatchSynced({ type: "rename-pattern", patternId, name });
  }, [dispatchSynced]);

  const recolorPattern = useCallback((patternId: string, color: string) => {
    dispatchSynced({ type: "set-pattern-color", patternId, color });
  }, [dispatchSynced]);

  const randomizePatternColor = useCallback((patternId: string) => {
    const color = PATTERN_COLORS[Math.floor(Math.random() * PATTERN_COLORS.length)];
    recolorPattern(patternId, color);
  }, [recolorPattern]);

  const clonePattern = useCallback((patternId: string) => {
    const patternToClone = project.patterns.find((pattern) => pattern.id === patternId);

    if (!patternToClone) {
      return;
    }

    const pattern = {
      ...patternToClone,
      id: `pattern-${crypto.randomUUID()}`,
      name: `${patternToClone.name} copy`,
      notes: [...patternToClone.notes]
    };

    dispatchSynced({ type: "clone-pattern", sourcePatternId: patternId, pattern });
    setSelectedPatternId(pattern.id);
  }, [dispatchSynced, project.patterns]);

  const deletePattern = useCallback((patternId: string) => {
    const pattern = project.patterns.find((currentPattern) => currentPattern.id === patternId);

    if (!pattern) {
      return;
    }

    const dependentClipCount = project.patternClips.filter((clip) => clip.patternId === patternId).length;

    if (
      dependentClipCount > 0 &&
      !window.confirm(`Delete ${pattern.name} and its ${dependentClipCount} Playlist clips?`)
    ) {
      return;
    }

    const fallbackPattern = project.patterns.length === 1 ? createPattern(0) : undefined;
    const fallbackPatternId = fallbackPattern?.id ?? "pattern-1";

    dispatchSynced({ type: "delete-pattern", patternId, fallbackPattern });
    setSelectedPatternId((currentPatternId) =>
      getPatternIdAfterDeletion(currentPatternId, project.patterns, patternId, fallbackPatternId) ?? fallbackPatternId
    );
    setOpenPianoRollPatternId((currentPatternId) =>
      getPatternIdAfterDeletion(currentPatternId, project.patterns, patternId, fallbackPatternId)
    );
  }, [dispatchSynced, project.patternClips, project.patterns]);

  const movePattern = useCallback((patternId: string, direction: "up" | "down") => {
    dispatchSynced({ type: "move-pattern", patternId, direction });
  }, [dispatchSynced]);

  const effectiveSelectedPatternId = project.patterns.some((pattern) => pattern.id === selectedPatternId)
    ? selectedPatternId
    : project.patterns[0]?.id ?? "pattern-1";

  const openPianoRoll = useCallback((patternId: string) => {
    setSelectedPatternId(patternId);
    setOpenPianoRollPatternId(patternId);
    setPanelVisible("pianoRoll", true);
  }, [setPanelVisible]);

  const openChannelPianoRoll = useCallback(() => {
    setOpenPianoRollPatternId((currentPatternId) => currentPatternId ?? effectiveSelectedPatternId ?? null);
    setPanelVisible("pianoRoll", true);
  }, [effectiveSelectedPatternId, setPanelVisible]);

  const openPianoRollPattern = project.patterns.find((pattern) => pattern.id === openPianoRollPatternId) ?? null;
  const sidePanels = useMemo(
    () =>
      ([
        { key: "browser" as const, width: layout.widths.browser, visible: layout.visibility.browser },
        { key: "channelRack" as const, width: layout.widths.channelRack, visible: layout.visibility.channelRack },
        { key: "patternList" as const, width: layout.widths.patternList, visible: layout.visibility.patternList }
      ]).filter((panel) => panel.visible),
    [layout.visibility.browser, layout.visibility.channelRack, layout.visibility.patternList, layout.widths]
  );
  const workspaceGridColumns = useMemo(() => {
    const columns = sidePanels.flatMap((panel) => [`var(--${panel.key}-width)`, "6px"]);
    return [...columns, "minmax(0, 1fr)"].join(" ");
  }, [sidePanels]);
  const workspaceStyle = {
    "--browser-width": `${layout.widths.browser}px`,
    "--channelRack-width": `${layout.widths.channelRack}px`,
    "--patternList-width": `${layout.widths.patternList}px`,
    gridTemplateColumns: workspaceGridColumns
  } as CSSProperties;
  const hiddenPanels = (Object.entries(layout.visibility) as [WorkspacePanel, boolean][])
    .filter(([, visible]) => !visible)
    .map(([panel]) => panel);
  const hiddenPanelButtons = hiddenPanels.filter((panel) => panel !== "mixer" && panel !== "pianoRoll");

  const beginPanelResize = useCallback((panel: "browser" | "channelRack" | "patternList", event: React.PointerEvent) => {
    const workspace = workspaceRef.current;

    if (!workspace) {
      return;
    }

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);

    const startX = event.clientX;
    const startWidth = layout.widths[panel];
    let nextWidth = startWidth;
    let animationFrame = 0;

    const applyWidth = (width: number) => {
      nextWidth = clampWorkspacePanelWidth(panel, width);

      if (animationFrame) {
        return;
      }

      animationFrame = window.requestAnimationFrame(() => {
        workspace.style.setProperty(`--${panel}-width`, `${nextWidth}px`);
        animationFrame = 0;
      });
    };

    const handlePointerMove = (moveEvent: PointerEvent) => {
      applyWidth(startWidth + moveEvent.clientX - startX);
    };

    const finishResize = () => {
      if (animationFrame) {
        window.cancelAnimationFrame(animationFrame);
      }

      setPanelWidth(panel, nextWidth);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", finishResize);
      window.removeEventListener("pointercancel", finishResize);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", finishResize);
    window.addEventListener("pointercancel", finishResize);
  }, [layout.widths, setPanelWidth]);

  const togglePianoRoll = useCallback(() => {
    if (!layout.visibility.pianoRoll || !openPianoRollPatternId) {
      setOpenPianoRollPatternId(effectiveSelectedPatternId);
      setPanelVisible("pianoRoll", true);
      return;
    }

    setPanelVisible("pianoRoll", false);
  }, [effectiveSelectedPatternId, layout.visibility.pianoRoll, openPianoRollPatternId, setPanelVisible]);

  const showHiddenPanel = useCallback((panel: WorkspacePanel) => {
    if (panel === "pianoRoll" && !openPianoRollPatternId) {
      setOpenPianoRollPatternId(effectiveSelectedPatternId);
    }

    setPanelVisible(panel, true);
  }, [effectiveSelectedPatternId, openPianoRollPatternId, setPanelVisible]);

  const openProject = useCallback(async () => {
    if (!desktopRuntime) {
      setPersistenceError("Native project files are available in the desktop app.");
      showSystemHint({ title: "Native files unavailable.", detail: "Use the desktop app to open projects." });
      return;
    }

    try {
      const path = await pickProjectToOpen();

      if (!path) {
        return;
      }

      const contents = await readProjectFile(path);
      const nextProject = parseProjectFile(contents);
      replaceProject(nextProject, path);
      setSelectedPatternId(nextProject.patterns[0]?.id ?? "pattern-1");
      setOpenPianoRollPatternId(null);
      showSystemHint({ title: "Project opened.", detail: path.split(/[\\/]/).pop() ?? "Loaded project file." });
    } catch (error) {
      setPersistenceError(error instanceof Error ? error.message : "Unable to open project.");
      showSystemHint({ title: "Open failed.", detail: error instanceof Error ? error.message : "Unable to open project." });
    }
  }, [desktopRuntime, replaceProject, setPersistenceError, showSystemHint]);

  const saveProjectAs = useCallback(async () => {
    if (!desktopRuntime) {
      setPersistenceError("Native project files are available in the desktop app.");
      showSystemHint({ title: "Native files unavailable.", detail: "Use the desktop app to save project files." });
      return null;
    }

    try {
      showSystemHint({ title: "Saving...", detail: "Writing project file." });
      const path = await pickProjectSavePath(project.name.replace(/[^a-z0-9-_ ]/gi, "-") || "Untitled Session");

      if (!path) {
        showSystemHint({ title: "Save cancelled.", detail: "No project file was written." });
        return null;
      }

      const savedPath = await writeProjectFile(toCurrentProjectPath(path), serializeProjectFile(project));
      setProjectPath(savedPath);
      setPersistenceError(null);
      showSystemHint({ title: "Saved.", detail: savedPath.split(/[\\/]/).pop() ?? "Project file saved." });
      return savedPath;
    } catch (error) {
      setPersistenceError(error instanceof Error ? error.message : "Unable to save project.");
      showSystemHint({ title: "Save failed.", detail: error instanceof Error ? error.message : "Unable to save project." });
      return null;
    }
  }, [desktopRuntime, project, setPersistenceError, setProjectPath, showSystemHint]);

  const saveProject = useCallback(async () => {
    if (!desktopRuntime) {
      setPersistenceError("Native project files are available in the desktop app.");
      showSystemHint({ title: "Native files unavailable.", detail: "Use the desktop app to save project files." });
      return;
    }

    if (!projectPath) {
      await saveProjectAs();
      return;
    }

    try {
      showSystemHint({ title: "Saving...", detail: "Writing project file." });
      const savePath = toCurrentProjectPath(projectPath);
      const savedPath = await writeProjectFile(savePath, serializeProjectFile(project));
      setProjectPath(savedPath);
      setPersistenceError(null);
      showSystemHint({
        title: "Saved.",
        detail: `${savedPath.split(/[\\/]/).pop() ?? "Project file saved."}${isLegacyProjectPath(projectPath) ? " (migrated to .gmxp)" : ""}`
      });
    } catch (error) {
      setPersistenceError(error instanceof Error ? error.message : "Unable to save project.");
      showSystemHint({ title: "Save failed.", detail: error instanceof Error ? error.message : "Unable to save project." });
    }
  }, [desktopRuntime, project, projectPath, saveProjectAs, setPersistenceError, setProjectPath, showSystemHint]);

  useEffect(() => {
    const handleTransportShortcut = (event: KeyboardEvent) => {
      const target = event.target;
      const isTextInput =
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLElement && target.isContentEditable);

      if (event.code !== "Space" || isTextInput) {
        if (!isTextInput && event.code === "F8") {
          event.preventDefault();
          togglePanel("browser");
        }

        if (!isTextInput && event.code === "F6") {
          event.preventDefault();
          togglePanel("channelRack");
        }

        if (!isTextInput && event.code === "F7") {
          event.preventDefault();
          togglePianoRoll();
        }

        if (event.code === "F9" && !isTextInput) {
          event.preventDefault();
          togglePanel("mixer");
        }

        return;
      }

      event.preventDefault();

      if (isPlaying) {
        pause();
        return;
      }

      void play();
    };

    window.addEventListener("keydown", handleTransportShortcut);

    return () => {
      window.removeEventListener("keydown", handleTransportShortcut);
    };
  }, [isPlaying, pause, play, togglePanel, togglePianoRoll]);

  return (
    <main className="app-frame">
      <TopBar
        activeStep={activeStep}
        canUseNativeFiles={desktopRuntime}
        hint={hint}
        isPlaying={isPlaying}
        presence={presence}
        projectName={project.name}
        metronomeEnabled={metronomeEnabled}
        metronomeType={metronomeType}
        snap={snap}
        stepsPerBar={project.stepsPerBar}
        tempo={project.tempo}
        onNewProject={createNewProject}
        onOpenProject={openProject}
        onPlay={play}
        onSaveProject={saveProject}
        onSaveProjectAs={saveProjectAs}
        onMetronomeEnabledChange={setMetronomeEnabled}
        onMetronomeTypeChange={setMetronomeType}
        onStop={stop}
        onSnapChange={setSnap}
        onTempoChange={(tempo) => dispatchSynced({ type: "set-tempo", tempo })}
        onHint={setHoverHint}
        onHintClear={clearHint}
      />
      <section className="studio-workspace" ref={workspaceRef} style={workspaceStyle} aria-label="GroupMix workspace">
        {hiddenPanelButtons.length > 0 ? (
          <div className="workspace-visibility-rail" aria-label="Hidden panels">
            {hiddenPanelButtons.map((panel) => (
              <button
                type="button"
                key={panel}
                onClick={() => showHiddenPanel(panel)}
                onFocus={() => onHintForPanel(panel, setHoverHint)}
                onMouseEnter={() => onHintForPanel(panel, setHoverHint)}
                onMouseLeave={clearHint}
              >
                {HIDDEN_PANEL_LABELS[panel]}
              </button>
            ))}
          </div>
        ) : null}
        {sidePanels.map((panel) => (
          <FragmentForPanel
            key={panel.key}
            panelKey={panel.key}
            beginPanelResize={beginPanelResize}
            label={SIDE_PANEL_LABELS[panel.key]}
          >
            {panel.key === "browser" ? (
              <BrowserPanel
                onClose={() => setPanelVisible("browser", false)}
                onHint={setHoverHint}
                onHintClear={clearHint}
              />
            ) : null}
            {panel.key === "channelRack" ? (
              <ChannelRackPanel
                channels={project.channels}
                onClose={() => setPanelVisible("channelRack", false)}
                onCloneChannel={(channelId) => dispatchSynced({ type: "clone-channel", channelId })}
                onDeleteChannel={(channelId) => dispatchSynced({ type: "remove-channel", channelId })}
                onAddChannel={() => dispatchSynced({ type: "add-channel" })}
                onInsertChannelAfter={(channelId) => dispatchSynced({ type: "insert-channel-after", channelId })}
                onOpenPianoRoll={openChannelPianoRoll}
                onRandomizeChannelColor={(channelId) => {
                  const color = TRACK_COLORS[Math.floor(Math.random() * TRACK_COLORS.length)];
                  dispatchSynced({ type: "set-channel-color", channelId, color });
                }}
                onRenameChannel={(channelId, name) => dispatchSynced({ type: "rename-channel", channelId, name })}
                onChannelColorChange={(channelId, color) => dispatchSynced({ type: "set-channel-color", channelId, color })}
                onChannelPanChange={(channelId, pan) => dispatchSynced({ type: "set-channel-pan", channelId, pan })}
                onChannelVolumeChange={(channelId, volume) => dispatchSynced({ type: "set-channel-volume", channelId, volume })}
                onHint={setHoverHint}
                onHintClear={clearHint}
              />
            ) : null}
            {panel.key === "patternList" ? (
              <PatternListPanel
                patterns={project.patterns}
                selectedPatternId={effectiveSelectedPatternId}
                onAddPattern={addPattern}
                onClose={() => setPanelVisible("patternList", false)}
                onClonePattern={clonePattern}
                onDeletePattern={deletePattern}
                onMovePattern={movePattern}
                onPatternColorChange={recolorPattern}
                onPatternNameChange={renamePattern}
                onOpenPianoRoll={openPianoRoll}
                onPatternSelect={setSelectedPatternId}
                onRandomizePatternColor={randomizePatternColor}
                onHint={setHoverHint}
                onHintClear={clearHint}
              />
            ) : null}
          </FragmentForPanel>
        ))}
        <div className="editor-stack">
          <PlaylistPanel
            activeStep={activeStep}
            onPatternClipDelete={deletePatternClips}
            onPatternClipDuplicate={duplicatePatternClips}
            onPatternClipMove={movePatternClips}
            onPatternClipRename={renamePatternClip}
            onPatternClipResize={resizePatternClip}
            onPatternClipColorChange={recolorPatternClip}
            onPatternDrop={addPatternClip}
            onPatternOpen={openPianoRoll}
            onSeek={seek}
            onTrackMuteToggle={(trackId) => dispatchSynced({ type: "toggle-mute", trackId })}
            onHint={setHoverHint}
            onHintClear={clearHint}
            patternClips={project.patternClips}
            patterns={project.patterns}
            persistenceError={persistenceError}
            snap={snap}
            stepsPerBar={project.stepsPerBar}
            tracks={project.tracks}
          />
        </div>
        {layout.visibility.pianoRoll && openPianoRollPattern ? (
          <PianoRollPanel
            pattern={openPianoRollPattern}
            onClose={() => setPanelVisible("pianoRoll", false)}
            onHint={setHoverHint}
            onHintClear={clearHint}
          />
        ) : null}
        {layout.visibility.mixer ? (
          <MixerPanel onClose={() => setPanelVisible("mixer", false)} onHint={setHoverHint} onHintClear={clearHint} />
        ) : null}
      </section>
      <StatusBar collaboratorCount={presence.filter((user) => user.online).length} cpuLoad={cpuLoad} />
    </main>
  );
}
