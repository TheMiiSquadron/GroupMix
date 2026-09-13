import { GROUPMIX_PROJECT_EXTENSION, LEGACY_GROUPMIX_PROJECT_EXTENSION } from "../constants/fileFormats";
import type { ProjectState } from "../types/project";

type GroupMixDesktopApi = NonNullable<Window["groupmixDesktop"]>;

export const PROJECT_FILE_FILTER = {
  name: "GroupMix Project",
  extensions: [GROUPMIX_PROJECT_EXTENSION]
};
export const LEGACY_PROJECT_FILE_FILTER = {
  name: "Legacy GroupMix Project",
  extensions: [LEGACY_GROUPMIX_PROJECT_EXTENSION]
};

export function isDesktopRuntime(): boolean {
  return typeof window !== "undefined" && Boolean(window.groupmixDesktop);
}

function getDesktopApi(): GroupMixDesktopApi {
  if (!isDesktopRuntime() || !window.groupmixDesktop) {
    throw new Error("Native desktop APIs are available in the desktop app.");
  }

  return window.groupmixDesktop;
}

export async function pickProjectToOpen(): Promise<string | null> {
  return getDesktopApi().pickProjectToOpen();
}

export async function pickProjectSavePath(defaultName: string): Promise<string | null> {
  return getDesktopApi().pickProjectSavePath(defaultName);
}

export async function readProjectFile(path: string): Promise<string> {
  return getDesktopApi().readProjectFile(path);
}

export async function writeProjectFile(path: string, contents: string): Promise<string> {
  return getDesktopApi().writeProjectFile(path, contents);
}

export async function loadLastDesktopProject(): Promise<ProjectState | null> {
  return getDesktopApi().loadLastProject();
}

export async function saveLastDesktopProject(project: ProjectState): Promise<void> {
  await getDesktopApi().saveLastProject(project);
}
