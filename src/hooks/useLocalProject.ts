import { useCallback, useEffect, useReducer, useState } from "react";
import { isDesktopRuntime, loadLastDesktopProject, saveLastDesktopProject } from "../desktop/tauri";
import { loadBrowserProject, saveBrowserProject } from "../persistence/browserStorage";
import { applyOperation, createDefaultProject, normalizeProject } from "../state/project";
import type { ProjectOperation, ProjectState } from "../types/project";

function projectReducer(project: ProjectState, operation: ProjectOperation): ProjectState {
  return applyOperation(project, operation);
}

function loadInitialProject(): ProjectState {
  const browserProject = loadBrowserProject();

  return browserProject ? normalizeProject(browserProject) : createDefaultProject();
}

export function useLocalProject() {
  const [project, dispatch] = useReducer(projectReducer, undefined, loadInitialProject);
  const [projectPath, setProjectPath] = useState<string | null>(null);
  const [persistenceError, setPersistenceError] = useState<string | null>(null);
  const [loadedDesktopStore, setLoadedDesktopStore] = useState(!isDesktopRuntime());

  useEffect(() => {
    if (!isDesktopRuntime()) {
      return;
    }

    let cancelled = false;

    loadLastDesktopProject()
      .then((storedProject) => {
        if (!cancelled && storedProject) {
          dispatch({ type: "replace-project", project: storedProject });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setPersistenceError(error instanceof Error ? error.message : "Unable to load desktop project state.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadedDesktopStore(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    saveBrowserProject(project);

    if (isDesktopRuntime() && loadedDesktopStore) {
      saveLastDesktopProject(project).catch((error: unknown) => {
        setPersistenceError(error instanceof Error ? error.message : "Unable to save desktop project state.");
      });
    }
  }, [loadedDesktopStore, project]);

  const replaceProject = useCallback((nextProject: ProjectState, nextPath: string | null = null) => {
    dispatch({ type: "replace-project", project: nextProject });
    setProjectPath(nextPath);
    setPersistenceError(null);
  }, []);

  const createNewProject = useCallback(() => {
    replaceProject(createDefaultProject(), null);
  }, [replaceProject]);

  return {
    project,
    projectPath,
    persistenceError,
    createNewProject,
    dispatch,
    replaceProject,
    setPersistenceError,
    setProjectPath
  };
}
