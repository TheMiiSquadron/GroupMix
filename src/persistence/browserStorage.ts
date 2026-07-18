import type { ProjectState } from "../types/project";

export const STORAGE_KEY = "groupmix.project.v1";

export function loadBrowserProject(): ProjectState | null {
  const stored = window.localStorage.getItem(STORAGE_KEY);

  if (!stored) {
    return null;
  }

  try {
    return JSON.parse(stored) as ProjectState;
  } catch {
    return null;
  }
}

export function saveBrowserProject(project: ProjectState): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
}
