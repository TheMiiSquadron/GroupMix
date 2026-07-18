import type { ProjectState } from "../types/project";
import { normalizeProject } from "../state/project";

const FILE_FORMAT_VERSION = 1;

export interface GroupMixProjectFile {
  app: "GroupMix";
  formatVersion: number;
  savedAt: string;
  project: ProjectState;
}

export function serializeProjectFile(project: ProjectState): string {
  const file: GroupMixProjectFile = {
    app: "GroupMix",
    formatVersion: FILE_FORMAT_VERSION,
    savedAt: new Date().toISOString(),
    project
  };

  return `${JSON.stringify(file, null, 2)}\n`;
}

export function parseProjectFile(contents: string): ProjectState {
  const parsed = JSON.parse(contents) as Partial<GroupMixProjectFile>;

  if (parsed.app !== "GroupMix" || parsed.formatVersion !== FILE_FORMAT_VERSION || !parsed.project) {
    throw new Error("This is not a supported GroupMix project file.");
  }

  return normalizeProject(parsed.project);
}
