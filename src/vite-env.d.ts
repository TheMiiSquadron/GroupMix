/// <reference types="vite/client" />

import type { ProjectState } from "./types/project";

export interface GroupMixDesktopApi {
  isRuntime: () => Promise<boolean>;
  pickProjectToOpen: () => Promise<string | null>;
  pickProjectSavePath: (defaultName: string) => Promise<string | null>;
  readProjectFile: (path: string) => Promise<string>;
  writeProjectFile: (path: string, contents: string) => Promise<string>;
  loadLastProject: () => Promise<ProjectState | null>;
  saveLastProject: (project: ProjectState) => Promise<void>;
}

declare global {
  interface Window {
    groupmixDesktop?: GroupMixDesktopApi;
  }
}
