import type {
  Channel,
  PresenceUser,
  ProjectOperation,
  ProjectState,
  SequencerStep,
  Track,
  TrackColor
} from "../types/project";
import { createPattern, deletePatternDependencies, normalizeNoteEvents } from "./patterns";

export const NOTE_NAMES = ["C", "D", "E", "F", "G", "A", "B"];
export const TOTAL_STEPS = 16;
export const DEFAULT_PROJECT_TRACK_COUNT = 500;
export const DEFAULT_ENABLED_TRACK_COUNT = 30;
export const DEFAULT_CHANNEL_COLOR = "#485156";
export const DEFAULT_CHANNEL_PAN = 0;
export const DEFAULT_CHANNEL_VOLUME = 0.78;

const trackColors: TrackColor[] = ["cyan", "green", "amber", "violet", "rose"];

const seedPatterns: Record<string, number[]> = {
  "Kick Pulse": [0, 4, 8, 12],
  "Glass Keys": [0, 3, 6, 10, 14],
  "Warm Bass": [0, 8]
};

function getNextTrackIndex(tracks: Track[]): number {
  return Math.max(0, ...tracks.map((track) => track.number));
}

function getNextChannelIndex(channels: Channel[]): number {
  return Math.max(0, ...channels.map((channel) => channel.number));
}

export function createSteps(trackName: string, octave: number): SequencerStep[] {
  const activeSteps = new Set(seedPatterns[trackName] ?? []);

  return Array.from({ length: TOTAL_STEPS }, (_, index) => ({
    id: `step-${index}`,
    pitch: `${NOTE_NAMES[index % NOTE_NAMES.length]}${octave}`,
    active: activeSteps.has(index)
  }));
}

export function createTrack(index: number, name = `Track ${index + 1}`, muted = index >= DEFAULT_ENABLED_TRACK_COUNT): Track {
  return {
    id: crypto.randomUUID(),
    number: index + 1,
    name,
    color: trackColors[index % trackColors.length],
    muted,
    solo: false
  };
}

export function createChannel(index: number, name = `Channel ${index + 1}`, muted = false): Channel {
  const octave = index === 0 ? 2 : index === 1 ? 4 : 3;

  return {
    id: crypto.randomUUID(),
    number: index + 1,
    name,
    color: index === 0 ? DEFAULT_CHANNEL_COLOR : trackColors[index % trackColors.length],
    muted,
    solo: false,
    pan: DEFAULT_CHANNEL_PAN,
    volume: DEFAULT_CHANNEL_VOLUME,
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
    channels: [createChannel(0)],
    patterns: [createPattern(0, { id: "pattern-1" })],
    patternClips: [],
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
      {
        const newTrack = createTrack(getNextTrackIndex(project.tracks), undefined, false);

        return withUpdate({
          ...project,
          tracks: [...project.tracks, newTrack]
        });
      }
    case "clone-track": {
      const trackIndex = project.tracks.findIndex((track) => track.id === operation.trackId);

      if (trackIndex < 0) {
        return project;
      }

      const trackToClone = project.tracks[trackIndex];
      const clonedTrack: Track = {
        ...trackToClone,
        id: crypto.randomUUID(),
        number: getNextTrackIndex(project.tracks) + 1,
        name: `${trackToClone.name} copy`
      };

      return withUpdate({
        ...project,
        tracks: [
          ...project.tracks.slice(0, trackIndex + 1),
          clonedTrack,
          ...project.tracks.slice(trackIndex + 1)
        ]
      });
    }
    case "insert-track-after": {
      const trackIndex = project.tracks.findIndex((track) => track.id === operation.trackId);

      if (trackIndex < 0) {
        return project;
      }

      const newTrack = createTrack(getNextTrackIndex(project.tracks), undefined, false);

      return withUpdate({
        ...project,
        tracks: [
          ...project.tracks.slice(0, trackIndex + 1),
          newTrack,
          ...project.tracks.slice(trackIndex + 1)
        ]
      });
    }
    case "remove-track":
      return withUpdate({
        ...project,
        tracks: project.tracks.filter((track) => track.id !== operation.trackId)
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
      {
        const track = project.tracks.find((currentTrack) => currentTrack.id === operation.trackId);
        const shouldCreateChannel = Boolean(track?.muted);

        return withUpdate({
          ...project,
          tracks: project.tracks.map((currentTrack) =>
            currentTrack.id === operation.trackId ? { ...currentTrack, muted: !currentTrack.muted } : currentTrack
          ),
          channels: shouldCreateChannel ? [...project.channels, createChannel(getNextChannelIndex(project.channels))] : project.channels
        });
      }
    case "add-channel":
      return withUpdate({
        ...project,
        channels: [...project.channels, createChannel(getNextChannelIndex(project.channels))]
      });
    case "clone-channel": {
      const channelIndex = project.channels.findIndex((channel) => channel.id === operation.channelId);

      if (channelIndex < 0) {
        return project;
      }

      const channelToClone = project.channels[channelIndex];
      const clonedChannel: Channel = {
        ...channelToClone,
        id: crypto.randomUUID(),
        number: getNextChannelIndex(project.channels) + 1,
        name: `${channelToClone.name} copy`,
        steps: channelToClone.steps.map((step) => ({ ...step, id: crypto.randomUUID() }))
      };

      return withUpdate({
        ...project,
        channels: [
          ...project.channels.slice(0, channelIndex + 1),
          clonedChannel,
          ...project.channels.slice(channelIndex + 1)
        ]
      });
    }
    case "insert-channel-after": {
      const channelIndex = project.channels.findIndex((channel) => channel.id === operation.channelId);

      if (channelIndex < 0) {
        return project;
      }

      const newChannel = createChannel(getNextChannelIndex(project.channels));

      return withUpdate({
        ...project,
        channels: [
          ...project.channels.slice(0, channelIndex + 1),
          newChannel,
          ...project.channels.slice(channelIndex + 1)
        ]
      });
    }
    case "remove-channel":
      return withUpdate({
        ...project,
        channels: project.channels.filter((channel) => channel.id !== operation.channelId)
      });
    case "rename-channel":
      return withUpdate({
        ...project,
        channels: project.channels.map((channel) =>
          channel.id === operation.channelId ? { ...channel, name: operation.name } : channel
        )
      });
    case "set-channel-color":
      return withUpdate({
        ...project,
        channels: project.channels.map((channel) =>
          channel.id === operation.channelId ? { ...channel, color: operation.color } : channel
        )
      });
    case "set-channel-pan":
      return withUpdate({
        ...project,
        channels: project.channels.map((channel) =>
          channel.id === operation.channelId
            ? { ...channel, pan: Math.min(1, Math.max(-1, operation.pan)) }
            : channel
        )
      });
    case "set-channel-volume":
      return withUpdate({
        ...project,
        channels: project.channels.map((channel) =>
          channel.id === operation.channelId
            ? { ...channel, volume: Math.min(1, Math.max(0, operation.volume)) }
            : channel
        )
      });
    case "toggle-solo":
      return withUpdate({
        ...project,
        tracks: project.tracks.map((track) =>
          track.id === operation.trackId ? { ...track, solo: !track.solo } : track
        )
      });
    case "toggle-channel-step":
      return withUpdate({
        ...project,
        channels: project.channels.map((channel) =>
          channel.id === operation.channelId
            ? {
                ...channel,
                steps: channel.steps.map((step) =>
                  step.id === operation.stepId ? { ...step, active: !step.active } : step
                )
              }
            : channel
        )
      });
    case "set-channel-step-pitch":
      return withUpdate({
        ...project,
        channels: project.channels.map((channel) =>
          channel.id === operation.channelId
            ? {
                ...channel,
                steps: channel.steps.map((step) =>
                  step.id === operation.stepId ? { ...step, pitch: operation.pitch } : step
                )
              }
            : channel
        )
      });
    case "add-pattern":
      return withUpdate({
        ...project,
        patterns: [...project.patterns, operation.pattern]
      });
    case "clone-pattern": {
      const sourceIndex = project.patterns.findIndex((pattern) => pattern.id === operation.sourcePatternId);

      if (sourceIndex < 0) {
        return project;
      }

      return withUpdate({
        ...project,
        patterns: [
          ...project.patterns.slice(0, sourceIndex + 1),
          operation.pattern,
          ...project.patterns.slice(sourceIndex + 1)
        ]
      });
    }
    case "delete-pattern": {
      const result = deletePatternDependencies(project.patterns, project.patternClips, operation.patternId, operation.fallbackPattern);

      return withUpdate({
        ...project,
        patterns: result.patterns,
        patternClips: result.patternClips
      });
    }
    case "rename-pattern":
      return withUpdate({
        ...project,
        patterns: project.patterns.map((pattern) =>
          pattern.id === operation.patternId ? { ...pattern, name: operation.name } : pattern
        )
      });
    case "set-pattern-color":
      return withUpdate({
        ...project,
        patterns: project.patterns.map((pattern) =>
          pattern.id === operation.patternId ? { ...pattern, color: operation.color } : pattern
        )
      });
    case "move-pattern": {
      const currentIndex = project.patterns.findIndex((pattern) => pattern.id === operation.patternId);
      const targetIndex = operation.direction === "up" ? currentIndex - 1 : currentIndex + 1;

      if (currentIndex < 0 || targetIndex < 0 || targetIndex >= project.patterns.length) {
        return project;
      }

      const nextPatterns = [...project.patterns];
      const [movedPattern] = nextPatterns.splice(currentIndex, 1);
      nextPatterns.splice(targetIndex, 0, movedPattern);

      return withUpdate({
        ...project,
        patterns: nextPatterns
      });
    }
    case "add-pattern-clip":
      return withUpdate({
        ...project,
        patternClips: [...project.patternClips, operation.clip]
      });
    case "resize-pattern-clip":
      return withUpdate({
        ...project,
        patternClips: project.patternClips.map((clip) =>
          clip.id === operation.clipId
            ? { ...clip, lengthMeasures: Math.max(0.25, operation.lengthMeasures) }
            : clip
        )
      });
    case "move-pattern-clips": {
      const updates = new Map(operation.updates.map((update) => [update.clipId, update]));

      return withUpdate({
        ...project,
        patternClips: project.patternClips.map((clip) => {
          const update = updates.get(clip.id);

          return update
            ? {
                ...clip,
                startMeasure: Math.max(1, update.startMeasure),
                trackNumber: Math.max(1, Math.round(update.trackNumber))
              }
            : clip;
        })
      });
    }
    case "delete-pattern-clips": {
      const clipIds = new Set(operation.clipIds);

      return withUpdate({
        ...project,
        patternClips: project.patternClips.filter((clip) => !clipIds.has(clip.id))
      });
    }
    case "duplicate-pattern-clips":
      return withUpdate({
        ...project,
        patternClips: [...project.patternClips, ...operation.clips]
      });
    case "rename-pattern-clip":
      return withUpdate({
        ...project,
        patternClips: project.patternClips.map((clip) =>
          clip.id === operation.clipId ? { ...clip, name: operation.name } : clip
        )
      });
    case "set-pattern-clip-color":
      return withUpdate({
        ...project,
        patternClips: project.patternClips.map((clip) =>
          clip.id === operation.clipId ? { ...clip, color: operation.color } : clip
        )
      });
    default:
      return project;
  }
}

export function normalizeProject(project: ProjectState): ProjectState {
  const patterns = (project.patterns ?? [createPattern(0, { id: "pattern-1" })]).map((pattern) => ({
    ...pattern,
    notes: normalizeNoteEvents(pattern.notes)
  }));
  const channels = (project.channels ?? [createChannel(0)]).map((channel, index) => ({
    ...channel,
    number: channel.number ?? index + 1,
    muted: channel.muted ?? false,
    solo: channel.solo ?? false,
    pan: channel.pan ?? DEFAULT_CHANNEL_PAN,
    volume: channel.volume ?? DEFAULT_CHANNEL_VOLUME,
    octave: channel.octave ?? 3,
    steps: channel.steps ?? createSteps(channel.name ?? `Channel ${index + 1}`, channel.octave ?? 3)
  }));

  return {
    ...project,
    tracks: project.tracks.map((track, index) => ({
      ...track,
      number: track.number ?? index + 1,
      muted: track.muted ?? false,
      solo: track.solo ?? false
    })),
    channels,
    patterns,
    patternClips: (project.patternClips ?? []).filter((clip) => patterns.some((pattern) => pattern.id === clip.patternId))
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
