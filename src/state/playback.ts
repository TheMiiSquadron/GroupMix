import type { Track } from "../types/project";
import type { PatternClip } from "../types/workspace";

export function isTrackAudible(track: Pick<Track, "muted">): boolean {
  return !track.muted;
}

export function getAudibleTracks<TTrack extends Pick<Track, "muted">>(tracks: TTrack[]): TTrack[] {
  return tracks.filter(isTrackAudible);
}

export function getAudibleClips<TClip extends Pick<PatternClip, "trackNumber">>(
  clips: TClip[],
  tracks: Pick<Track, "number" | "muted">[]
): TClip[] {
  const mutedTrackNumbers = new Set(tracks.filter((track) => track.muted).map((track) => track.number));

  return clips.filter((clip) => !mutedTrackNumbers.has(clip.trackNumber));
}
