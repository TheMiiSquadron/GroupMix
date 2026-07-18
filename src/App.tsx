import { useCallback, useMemo } from "react";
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
import { useLocalProject } from "./hooks/useLocalProject";
import { useSyncSocket } from "./hooks/useSyncSocket";
import { parseProjectFile, serializeProjectFile } from "./persistence/projectFile";
import { createMockPresence } from "./state/project";
import type { ProjectOperation } from "./types/project";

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
  const transport = useAudioEngine(project);
  const presence = useMemo(() => createMockPresence(), []);
  const desktopRuntime = isDesktopRuntime();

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

  return (
    <main className="app-frame">
      <TopBar
        activeStep={transport.activeStep}
        canUseNativeFiles={desktopRuntime}
        isPlaying={transport.isPlaying}
        presence={presence}
        projectName={project.name}
        tempo={project.tempo}
        onNewProject={createNewProject}
        onOpenProject={openProject}
        onPlay={transport.play}
        onSaveProject={saveProject}
        onSaveProjectAs={saveProjectAs}
        onStop={transport.stop}
        onTempoChange={(tempo) => dispatchSynced({ type: "set-tempo", tempo })}
      />
      <PlaylistPanel persistenceError={persistenceError} />
      <StatusBar collaboratorCount={presence.filter((user) => user.online).length} />
    </main>
  );
}
