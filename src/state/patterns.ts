import type { PatternClip, PatternItem } from "../types/workspace";

export const DEFAULT_PATTERN_COLOR = "#485156";

export function createPattern(index: number, overrides: Partial<PatternItem> = {}): PatternItem {
  return {
    id: `pattern-${crypto.randomUUID()}`,
    name: `Pattern ${index + 1}`,
    color: DEFAULT_PATTERN_COLOR,
    notes: [],
    ...overrides
  };
}

export function getNearestPatternIdAfterDeletion(patterns: PatternItem[], deletedPatternId: string): string | null {
  const deletedIndex = patterns.findIndex((pattern) => pattern.id === deletedPatternId);

  if (deletedIndex < 0) {
    return patterns[0]?.id ?? null;
  }

  return patterns[deletedIndex + 1]?.id ?? patterns[deletedIndex - 1]?.id ?? null;
}

export function getPatternIdAfterDeletion(
  currentPatternId: string | null,
  patterns: PatternItem[],
  deletedPatternId: string,
  fallbackPatternId: string | null = null
): string | null {
  if (currentPatternId !== deletedPatternId) {
    return currentPatternId;
  }

  return getNearestPatternIdAfterDeletion(patterns, deletedPatternId) ?? fallbackPatternId;
}

export function deletePatternDependencies(
  patterns: PatternItem[],
  clips: PatternClip[],
  patternId: string,
  fallbackPattern = createPattern(0)
): { patterns: PatternItem[]; patternClips: PatternClip[]; selectedPatternId: string } {
  const remainingPatterns = patterns.filter((pattern) => pattern.id !== patternId);
  const selectedPatternId = getNearestPatternIdAfterDeletion(patterns, patternId) ?? fallbackPattern.id;

  return {
    patterns: remainingPatterns.length > 0 ? remainingPatterns : [fallbackPattern],
    patternClips: clips.filter((clip) => clip.patternId !== patternId),
    selectedPatternId
  };
}
