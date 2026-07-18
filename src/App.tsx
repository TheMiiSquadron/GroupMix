import { useCallback, useEffect, useMemo, useState } from "react";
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
} from "./desktop/tauri";
import { useAudioEngine } from "./hooks/useAudioEngine";
import { useCpuMeter } from "./hooks/useCpuMeter";
import { useLocalProject } from "./hooks/useLocalProject";
import { useSyncSocket } from "./hooks/useSyncSocket";
import { parseProjectFile, serializeProjectFile } from "./persistence/projectFile";
import { createMockPresence } from "./state/project";
import type { HintContent } from "./types/hint";
import type { ProjectOperation, TrackColor } from "./types/project";
import type { MetronomeType, SnapOption } from "./types/ui";
import type { PatternClip, PatternItem } from "./types/workspace";

const PATTERN_COLORS = ["#eaa352", "#67df6c", "#5fb6d1", "#a879e6", "#dc5955", "#d9e45f"];
const TRACK_COLORS: TrackColor[] = ["cyan", "green", "amber", "violet", "rose"];
const DEFAULT_HINT: HintContent = { title: "Ready.", detail: "Hover a control for help." };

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
  const [snap, setSnap] = useState<SnapOption>("Line");
  const [metronomeEnabled, setMetronomeEnabled] = useState(false);
  const [metronomeType, setMetronomeType] = useState<MetronomeType>("Tick");
  const [patterns, setPatterns] = useState<PatternItem[]>([
    { id: "pattern-1", name: "Pattern 1", color: PATTERN_COLORS[0] }
  ]);
  const [patternClips, setPatternClips] = useState<PatternClip[]>([]);
  const [openPianoRollPatternId, setOpenPianoRollPatternId] = useState<string | null>(null);
  const [mixerOpen, setMixerOpen] = useState(false);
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
    setPatterns((currentPatterns) => {
      const patternNumber = currentPatterns.length + 1;

      return [
        ...currentPatterns,
        {
          id: `pattern-${crypto.randomUUID()}`,
          name: `Pattern ${patternNumber}`,
          color: PATTERN_COLORS[currentPatterns.length % PATTERN_COLORS.length]
        }
      ];
    });
  }, []);

  const addPatternClip = useCallback((patternId: string, trackNumber: number, startMeasure: number) => {
    setPatternClips((currentClips) => [
      ...currentClips,
      {
        id: `clip-${crypto.randomUUID()}`,
        patternId,
        trackNumber,
        startMeasure,
        lengthMeasures: 1
      }
    ]);
  }, []);

  const resizePatternClip = useCallback((clipId: string, lengthMeasures: number) => {
    setPatternClips((currentClips) =>
      currentClips.map((clip) =>
        clip.id === clipId ? { ...clip, lengthMeasures: Math.max(1, Math.round(lengthMeasures)) } : clip
      )
    );
  }, []);

  const renamePattern = useCallback((patternId: string, name: string) => {
    setPatterns((currentPatterns) =>
      currentPatterns.map((pattern) => (pattern.id === patternId ? { ...pattern, name } : pattern))
    );
  }, []);

  const recolorPattern = useCallback((patternId: string, color: string) => {
    setPatterns((currentPatterns) =>
      currentPatterns.map((pattern) => (pattern.id === patternId ? { ...pattern, color } : pattern))
    );
  }, []);

  const randomizePatternColor = useCallback((patternId: string) => {
    const color = PATTERN_COLORS[Math.floor(Math.random() * PATTERN_COLORS.length)];
    recolorPattern(patternId, color);
  }, [recolorPattern]);

  const clonePattern = useCallback((patternId: string) => {
    setPatterns((currentPatterns) => {
      const patternToClone = currentPatterns.find((pattern) => pattern.id === patternId);

      if (!patternToClone) {
        return currentPatterns;
      }

      const cloneIndex = currentPatterns.findIndex((pattern) => pattern.id === patternId) + 1;
      const clonedPattern = {
        ...patternToClone,
        id: `pattern-${crypto.randomUUID()}`,
        name: `${patternToClone.name} copy`
      };

      return [
        ...currentPatterns.slice(0, cloneIndex),
        clonedPattern,
        ...currentPatterns.slice(cloneIndex)
      ];
    });
  }, []);

  const deletePattern = useCallback((patternId: string) => {
    setPatterns((currentPatterns) => {
      if (currentPatterns.length <= 1) {
        return currentPatterns;
      }

      return currentPatterns.filter((pattern) => pattern.id !== patternId);
    });
    setPatternClips((currentClips) => currentClips.filter((clip) => clip.patternId !== patternId));
    setOpenPianoRollPatternId((currentPatternId) => (currentPatternId === patternId ? null : currentPatternId));
  }, []);

  const movePattern = useCallback((patternId: string, direction: "up" | "down") => {
    setPatterns((currentPatterns) => {
      const currentIndex = currentPatterns.findIndex((pattern) => pattern.id === patternId);
      const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;

      if (currentIndex < 0 || targetIndex < 0 || targetIndex >= currentPatterns.length) {
        return currentPatterns;
      }

      const nextPatterns = [...currentPatterns];
      const [movedPattern] = nextPatterns.splice(currentIndex, 1);
      nextPatterns.splice(targetIndex, 0, movedPattern);
      return nextPatterns;
    });
  }, []);

  const openPianoRoll = useCallback((patternId: string) => {
    setOpenPianoRollPatternId(patternId);
  }, []);

  const openChannelPianoRoll = useCallback(() => {
    setOpenPianoRollPatternId((currentPatternId) => currentPatternId ?? patterns[0]?.id ?? null);
  }, [patterns]);

  const renameTrack = useCallback((trackId: string, name: string) => {
    dispatchSynced({ type: "rename-track", trackId, name });
  }, [dispatchSynced]);

  const recolorTrack = useCallback((trackId: string, color: TrackColor) => {
    dispatchSynced({ type: "set-track-color", trackId, color });
  }, [dispatchSynced]);

  const randomizeTrackColor = useCallback((trackId: string) => {
    const color = TRACK_COLORS[Math.floor(Math.random() * TRACK_COLORS.length)];
    dispatchSynced({ type: "set-track-color", trackId, color });
  }, [dispatchSynced]);

  const openPianoRollPattern = patterns.find((pattern) => pattern.id === openPianoRollPatternId) ?? null;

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
      replaceProject(parseProjectFile(contents), path);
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

      const savedPath = await writeProjectFile(path, serializeProjectFile(project));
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
      const savedPath = await writeProjectFile(projectPath, serializeProjectFile(project));
      setProjectPath(savedPath);
      setPersistenceError(null);
      showSystemHint({ title: "Saved.", detail: savedPath.split(/[\\/]/).pop() ?? "Project file saved." });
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
        if (event.code === "F9" && !isTextInput) {
          event.preventDefault();
          setMixerOpen((open) => !open);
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
  }, [isPlaying, pause, play]);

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
      <section className="studio-workspace" aria-label="GroupMix workspace">
        <BrowserPanel onHint={setHoverHint} onHintClear={clearHint} />
        <ChannelRackPanel
          tracks={project.tracks}
          onCloneTrack={(trackId) => dispatchSynced({ type: "clone-track", trackId })}
          onDeleteTrack={(trackId) => dispatchSynced({ type: "remove-track", trackId })}
          onInsertTrackAfter={(trackId) => dispatchSynced({ type: "insert-track-after", trackId })}
          onOpenPianoRoll={openChannelPianoRoll}
          onRandomizeTrackColor={randomizeTrackColor}
          onRenameTrack={renameTrack}
          onTrackColorChange={recolorTrack}
          onHint={setHoverHint}
          onHintClear={clearHint}
        />
        <PatternListPanel
          patterns={patterns}
          onAddPattern={addPattern}
          onClonePattern={clonePattern}
          onDeletePattern={deletePattern}
          onMovePattern={movePattern}
          onPatternColorChange={recolorPattern}
          onPatternNameChange={renamePattern}
          onOpenPianoRoll={openPianoRoll}
          onRandomizePatternColor={randomizePatternColor}
          onHint={setHoverHint}
          onHintClear={clearHint}
        />
        <div className="editor-stack">
          <PlaylistPanel
            activeStep={activeStep}
            onPatternClipResize={resizePatternClip}
            onPatternDrop={addPatternClip}
            onPatternOpen={openPianoRoll}
            onSeek={seek}
            onTrackMuteToggle={(trackId) => dispatchSynced({ type: "toggle-mute", trackId })}
            onHint={setHoverHint}
            onHintClear={clearHint}
            patternClips={patternClips}
            patterns={patterns}
            persistenceError={persistenceError}
            snap={snap}
            stepsPerBar={project.stepsPerBar}
            tracks={project.tracks}
          />
          {openPianoRollPattern ? (
            <PianoRollPanel
              pattern={openPianoRollPattern}
              onClose={() => setOpenPianoRollPatternId(null)}
              onHint={setHoverHint}
              onHintClear={clearHint}
            />
          ) : null}
        </div>
        {mixerOpen ? <MixerPanel onClose={() => setMixerOpen(false)} onHint={setHoverHint} onHintClear={clearHint} /> : null}
      </section>
      <StatusBar collaboratorCount={presence.filter((user) => user.online).length} cpuLoad={cpuLoad} />
    </main>
  );
}
