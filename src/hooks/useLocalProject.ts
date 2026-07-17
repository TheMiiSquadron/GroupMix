import { useEffect, useReducer } from "react";
import { applyOperation, loadProject, saveProject } from "../state/project";
import type { ProjectOperation, ProjectState } from "../types/project";

function projectReducer(project: ProjectState, operation: ProjectOperation): ProjectState {
  return applyOperation(project, operation);
}

export function useLocalProject() {
  const [project, dispatch] = useReducer(projectReducer, undefined, loadProject);

  useEffect(() => {
    saveProject(project);
  }, [project]);

  return { project, dispatch };
}
