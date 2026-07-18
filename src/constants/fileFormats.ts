export const GROUPMIX_PROJECT_EXTENSION = "gmxp";
export const LEGACY_GROUPMIX_PROJECT_EXTENSION = "groupmix";
export const GROUPMIX_SCORE_EXTENSION = "gmxsc";
export const GROUPMIX_STATE_EXTENSION = "gmxst";

export const GROUPMIX_FILE_FORMATS = {
  project: GROUPMIX_PROJECT_EXTENSION,
  score: GROUPMIX_SCORE_EXTENSION,
  state: GROUPMIX_STATE_EXTENSION
} as const;

export function isLegacyProjectPath(path: string): boolean {
  return path.toLowerCase().endsWith(`.${LEGACY_GROUPMIX_PROJECT_EXTENSION}`);
}

export function toCurrentProjectPath(path: string): string {
  if (isLegacyProjectPath(path)) {
    return path.replace(new RegExp(`\\.${LEGACY_GROUPMIX_PROJECT_EXTENSION}$`, "i"), `.${GROUPMIX_PROJECT_EXTENSION}`);
  }

  return path;
}
