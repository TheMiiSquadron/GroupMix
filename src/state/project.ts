import type {
  PresenceUser,
  ProjectOperation,
  ProjectState,
  SequencerStep,
  Track,
  TrackColor
} from "../types/project";

export const NOTE_NAMES = ["C", "D", "E", "F", "G", "A", "B"];
export const TOTAL_STEPS = 16;
export const DEFAULT_PROJECT_TRACK_COUNT = 500;

const trackColors: TrackColor[] = ["cyan", "green", "amber", "violet", "rose"];

const seedPatterns: Record<string, number[]> = {
  "Kick Pulse": [0, 4, 8, 12],
  "Glass Keys": [0, 3, 6, 10, 14],
  "Warm Bass": [0, 8]
};

function withTrackNumbers(tracks: Track[]): Track[] {
  return tracks.map((track, index) => ({
    ...track,
    number: index + 1
  }));
}

export function createSteps(trackName: string, octave: number): SequencerStep[] {
  const activeSteps = new Set(seedPatterns[trackName] ?? []);

  return Array.from({ length: TOTAL_STEPS }, (_, index) => ({
    id: `step-${index}`,
    pitch: `${NOTE_NAMES[index % NOTE_NAMES.length]}${octave}`,
    active: activeSteps.has(index)
  }));
}

export function createTrack(index: number, name = `Track ${index + 1}`): Track {
  const octave = index === 0 ? 2 : index === 1 ? 4 : 3;

  return {
    id: crypto.randomUUID(),
    number: index + 1,
    name,
    color: trackColors[index % trackColors.length],
    muted: false,
    solo: false,
    octave,
    steps: createSteps(name, octave)
  };
}

export function createDefaultProject(): ProjectState {
  return {
    id: crypto.randomUUID(),
    name: "Untitled Session",
    tempo: 112,
    bars: 1,
    stepsPerBar: 16,
    tracks: Array.from({ length: DEFAULT_PROJECT_TRACK_COUNT }, (_, index) => createTrack(index)),
    updatedAt: new Date().toISOString()
  };
}

export function applyOperation(project: ProjectState, operation: ProjectOperation): ProjectState {
  const withUpdate = (next: ProjectState): ProjectState => ({
    ...next,
    updatedAt: new Date().toISOString()
  });

  switch (operation.type) {
    case "replace-project":
      return normalizeProject(operation.project);
    case "set-tempo":
      return withUpdate({
        ...project,
        tempo: Math.min(220, Math.max(50, Math.round(operation.tempo)))
      });
    case "add-track":
      return withUpdate({
        ...project,
        tracks: withTrackNumbers([...project.tracks, createTrack(project.tracks.length)])
      });
    case "clone-track": {
      const trackIndex = project.tracks.findIndex((track) => track.id === operation.trackId);

      if (trackIndex < 0) {
        return project;
      }

      const trackToClone = project.tracks[trackIndex];
      const clonedTrack: Track = {
        ...trackToClone,
        id: crypto.randomUUID(),
        name: `${trackToClone.name} copy`,
        steps: trackToClone.steps.map((step) => ({ ...step, id: crypto.randomUUID() }))
      };

      return withUpdate({
        ...project,
        tracks: withTrackNumbers([
          ...project.tracks.slice(0, trackIndex + 1),
          clonedTrack,
          ...project.tracks.slice(trackIndex + 1)
        ])
      });
    }
    case "insert-track-after": {
      const trackIndex = project.tracks.findIndex((track) => track.id === operation.trackId);

      if (trackIndex < 0) {
        return project;
      }

      return withUpdate({
        ...project,
        tracks: withTrackNumbers([
          ...project.tracks.slice(0, trackIndex + 1),
          createTrack(project.tracks.length),
          ...project.tracks.slice(trackIndex + 1)
        ])
      });
    }
    case "remove-track":
      return withUpdate({
        ...project,
        tracks: project.tracks.length > 1
          ? withTrackNumbers(project.tracks.filter((track) => track.id !== operation.trackId))
          : project.tracks
      });
    case "rename-track":
      return withUpdate({
        ...project,
        tracks: project.tracks.map((track) =>
          track.id === operation.trackId ? { ...track, name: operation.name } : track
        )
      });
    case "set-track-color":
      return withUpdate({
        ...project,
        tracks: project.tracks.map((track) =>
          track.id === operation.trackId ? { ...track, color: operation.color } : track
        )
      });
    case "toggle-mute":
      return withUpdate({
        ...project,
        tracks: project.tracks.map((track) =>
          track.id === operation.trackId ? { ...track, muted: !track.muted } : track
        )
      });
    case "toggle-solo":
      return withUpdate({
        ...project,
        tracks: project.tracks.map((track) =>
          track.id === operation.trackId ? { ...track, solo: !track.solo } : track
        )
      });
    case "toggle-step":
      return withUpdate({
        ...project,
        tracks: project.tracks.map((track) =>
          track.id === operation.trackId
            ? {
                ...track,
                steps: track.steps.map((step) =>
                  step.id === operation.stepId ? { ...step, active: !step.active } : step
                )
              }
            : track
        )
      });
    case "set-step-pitch":
      return withUpdate({
        ...project,
        tracks: project.tracks.map((track) =>
          track.id === operation.trackId
            ? {
                ...track,
                steps: track.steps.map((step) =>
                  step.id === operation.stepId ? { ...step, pitch: operation.pitch } : step
                )
              }
            : track
        )
      });
    default:
      return project;
  }
}

export function normalizeProject(project: ProjectState): ProjectState {
  return {
    ...project,
    tracks: withTrackNumbers(project.tracks.map((track, index) => ({
      ...track,
      number: track.number ?? index + 1,
      muted: track.muted ?? false,
      solo: track.solo ?? false
    })))
  };
}

export function createMockPresence(): PresenceUser[] {
  return [
    {
      id: "alex",
      name: "Alex",
      color: "#42d9f5",
      activity: "editing drums",
      cursorStep: 2,
      online: true
    },
    {
      id: "josh",
      name: "Josh",
      color: "#8cff7a",
      activity: "sketching melody",
      cursorStep: 9,
      online: true
    },
    {
      id: "sam",
      name: "Sam",
      color: "#f8c35a",
      activity: "listening",
      cursorStep: 13,
      online: false
    }
  ];
}

export function pitchToFrequency(pitch: string): number {
  const match = pitch.match(/^([A-G])(\d)$/);

  if (!match) {
    return 261.63;
  }

  const [, note, octaveValue] = match;
  const octave = Number(octaveValue);
  const semitoneMap: Record<string, number> = {
    C: 0,
    D: 2,
    E: 4,
    F: 5,
    G: 7,
    A: 9,
    B: 11
  };
  const midi = 12 * (octave + 1) + semitoneMap[note];

  return 440 * 2 ** ((midi - 69) / 12);
}
