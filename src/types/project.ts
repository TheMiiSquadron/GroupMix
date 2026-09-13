import type { PatternClip, PatternItem } from "./workspace";

export type TrackColor = "cyan" | "green" | "amber" | "violet" | "rose" | (string & {});

export interface SequencerStep {
  id: string;
  pitch: string;
  active: boolean;
}

export interface Track {
  id: string;
  number: number;
  name: string;
  color: TrackColor;
  muted: boolean;
  solo: boolean;
}

export interface Channel {
  id: string;
  number: number;
  name: string;
  color: TrackColor;
  muted: boolean;
  solo: boolean;
  pan: number;
  volume: number;
  octave: number;
  steps: SequencerStep[];
}

export interface PresenceUser {
  id: string;
  name: string;
  color: string;
  activity: string;
  cursorStep: number;
  online: boolean;
}

export interface ProjectState {
  id: string;
  name: string;
  tempo: number;
  bars: number;
  stepsPerBar: number;
  tracks: Track[];
  channels: Channel[];
  patterns: PatternItem[];
  patternClips: PatternClip[];
  updatedAt: string;
}

export type ProjectOperation =
  | { type: "replace-project"; project: ProjectState }
  | { type: "set-tempo"; tempo: number }
  | { type: "add-track" }
  | { type: "clone-track"; trackId: string }
  | { type: "insert-track-after"; trackId: string }
  | { type: "remove-track"; trackId: string }
  | { type: "rename-track"; trackId: string; name: string }
  | { type: "set-track-color"; trackId: string; color: TrackColor }
  | { type: "toggle-mute"; trackId: string }
  | { type: "toggle-solo"; trackId: string }
  | { type: "add-channel" }
  | { type: "clone-channel"; channelId: string }
  | { type: "insert-channel-after"; channelId: string }
  | { type: "remove-channel"; channelId: string }
  | { type: "rename-channel"; channelId: string; name: string }
  | { type: "set-channel-color"; channelId: string; color: TrackColor }
  | { type: "set-channel-pan"; channelId: string; pan: number }
  | { type: "set-channel-volume"; channelId: string; volume: number }
  | { type: "toggle-channel-step"; channelId: string; stepId: string }
  | { type: "set-channel-step-pitch"; channelId: string; stepId: string; pitch: string }
  | { type: "add-pattern"; pattern: PatternItem }
  | { type: "clone-pattern"; sourcePatternId: string; pattern: PatternItem }
  | { type: "delete-pattern"; patternId: string; fallbackPattern?: PatternItem }
  | { type: "rename-pattern"; patternId: string; name: string }
  | { type: "set-pattern-color"; patternId: string; color: string }
  | { type: "move-pattern"; patternId: string; direction: "up" | "down" }
  | { type: "add-pattern-clip"; clip: PatternClip }
  | { type: "resize-pattern-clip"; clipId: string; lengthMeasures: number }
  | {
      type: "move-pattern-clips";
      updates: Array<{ clipId: string; startMeasure: number; trackNumber: number }>;
    }
  | { type: "delete-pattern-clips"; clipIds: string[] }
  | { type: "duplicate-pattern-clips"; clips: PatternClip[] }
  | { type: "rename-pattern-clip"; clipId: string; name: string }
  | { type: "set-pattern-clip-color"; clipId: string; color: string };

export interface SyncEnvelope {
  id: string;
  sessionId: string;
  clientId: string;
  createdAt: string;
  operation: ProjectOperation;
}
