export type TrackColor = "cyan" | "green" | "amber" | "violet" | "rose";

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
  | { type: "toggle-step"; trackId: string; stepId: string }
  | { type: "set-step-pitch"; trackId: string; stepId: string; pitch: string };

export interface SyncEnvelope {
  id: string;
  sessionId: string;
  clientId: string;
  createdAt: string;
  operation: ProjectOperation;
}
