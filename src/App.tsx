import { useCallback, useEffect, useMemo, useState } from "react";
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
import type { ProjectOperation } from "./types/project";
import type { MetronomeType, SnapOption } from "./types/ui";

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
  const transport = useAudioEngine(project, { enabled: metronomeEnabled, type: metronomeType });
  const { activeStep, isPlaying, pause, play, seek, stop } = transport;

  const applyRemoteOperation = useCallback((operation: ProjectOperation) => {
    dispatch(operation);
  }, [dispatch]);
  const sync = useSyncSocket(project.id, applyRemoteOperation);

  const dispatchSynced = useCallback((operation: ProjectOperation) => {
    dispatch(operation);
    sync.sendOperation(operation);
  }, [dispatch, sync]);
  const openProject = useCallback(async () => {
    if (!desktopRuntime) {
      setPersistenceError("Native project files are available in the desktop app.");
      return;
    }

    try {
      const path = await pickProjectToOpen();

      if (!path) {
        return;
      }

      const contents = await readProjectFile(path);
      replaceProject(parseProjectFile(contents), path);
    } catch (error) {
      setPersistenceError(error instanceof Error ? error.message : "Unable to open project.");
    }
  }, [desktopRuntime, replaceProject, setPersistenceError]);

  const saveProjectAs = useCallback(async () => {
    if (!desktopRuntime) {
      setPersistenceError("Native project files are available in the desktop app.");
      return null;
    }

    try {
      const path = await pickProjectSavePath(project.name.replace(/[^a-z0-9-_ ]/gi, "-") || "Untitled Session");

      if (!path) {
        return null;
      }

      const savedPath = await writeProjectFile(path, serializeProjectFile(project));
      setProjectPath(savedPath);
      setPersistenceError(null);
      return savedPath;
    } catch (error) {
      setPersistenceError(error instanceof Error ? error.message : "Unable to save project.");
      return null;
    }
  }, [desktopRuntime, project, setPersistenceError, setProjectPath]);

  const saveProject = useCallback(async () => {
    if (!desktopRuntime) {
      setPersistenceError("Native project files are available in the desktop app.");
      return;
    }

    if (!projectPath) {
      await saveProjectAs();
      return;
    }

    try {
      const savedPath = await writeProjectFile(projectPath, serializeProjectFile(project));
      setProjectPath(savedPath);
      setPersistenceError(null);
    } catch (error) {
      setPersistenceError(error instanceof Error ? error.message : "Unable to save project.");
    }
  }, [desktopRuntime, project, projectPath, saveProjectAs, setPersistenceError, setProjectPath]);

  useEffect(() => {
    const handleTransportShortcut = (event: KeyboardEvent) => {
      const target = event.target;
      const isTextInput =
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLElement && target.isContentEditable);

      if (event.code !== "Space" || isTextInput) {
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
      />
      <PlaylistPanel
        activeStep={activeStep}
        onSeek={seek}
        persistenceError={persistenceError}
        snap={snap}
        stepsPerBar={project.stepsPerBar}
      />
      <StatusBar collaboratorCount={presence.filter((user) => user.online).length} cpuLoad={cpuLoad} />
    </main>
  );
}
