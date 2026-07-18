import { invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import { LazyStore } from "@tauri-apps/plugin-store";
import { GROUPMIX_PROJECT_EXTENSION, LEGACY_GROUPMIX_PROJECT_EXTENSION } from "../constants/fileFormats";
import type { ProjectState } from "../types/project";

export const PROJECT_FILE_FILTER = {
  name: "GroupMix Project",
  extensions: [GROUPMIX_PROJECT_EXTENSION]
};
export const LEGACY_PROJECT_FILE_FILTER = {
  name: "Legacy GroupMix Project",
  extensions: [LEGACY_GROUPMIX_PROJECT_EXTENSION]
};

const store = new LazyStore("groupmix-state.json");

export function isDesktopRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export async function pickProjectToOpen(): Promise<string | null> {
  const selected = await open({
    multiple: false,
    directory: false,
    filters: [PROJECT_FILE_FILTER, LEGACY_PROJECT_FILE_FILTER]
  });

  return typeof selected === "string" ? selected : null;
}

export async function pickProjectSavePath(defaultName: string): Promise<string | null> {
  return save({
    defaultPath: `${defaultName}.${GROUPMIX_PROJECT_EXTENSION}`,
    filters: [PROJECT_FILE_FILTER]
  });
}

export async function readProjectFile(path: string): Promise<string> {
  return invoke<string>("read_project_file", { path });
}

export async function writeProjectFile(path: string, contents: string): Promise<string> {
  return invoke<string>("write_project_file", { path, contents });
}

export async function loadLastDesktopProject(): Promise<ProjectState | null> {
  const value = await store.get<ProjectState>("lastProject");
  return value ?? null;
}

export async function saveLastDesktopProject(project: ProjectState): Promise<void> {
  await store.set("lastProject", project);
  await store.save();
}
