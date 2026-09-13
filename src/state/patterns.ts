import type { NoteEvent, PatternClip, PatternItem } from "../types/workspace";

export const DEFAULT_PATTERN_COLOR = "#485156";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isNoteEvent(value: unknown): value is NoteEvent {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.pitch === "number" &&
    Number.isFinite(value.pitch) &&
    typeof value.startTick === "number" &&
    Number.isFinite(value.startTick) &&
    typeof value.durationTicks === "number" &&
    Number.isFinite(value.durationTicks) &&
    typeof value.velocity === "number" &&
    Number.isFinite(value.velocity)
  );
}

export function normalizeNoteEvents(notes: unknown): NoteEvent[] {
  if (!Array.isArray(notes)) {
    return [];
  }

  return notes.filter(isNoteEvent).map((note) => ({
    ...note,
    pitch: Math.round(Math.min(127, Math.max(0, note.pitch))),
    startTick: Math.max(0, Math.round(note.startTick)),
    durationTicks: Math.max(1, Math.round(note.durationTicks)),
    velocity: Math.min(1, Math.max(0, note.velocity))
  }));
}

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
