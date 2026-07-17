# Architecture

GroupMix is structured as a standalone project with a browser client and a separate Node WebSocket server.

## Client

The client lives in `src/` and is built with Vite, React, and TypeScript.

- `src/types/project.ts` defines project state, tracks, steps, presence, and sync envelopes.
- `src/state/project.ts` contains pure project operation helpers, default seed data, local persistence helpers, and pitch-to-frequency conversion.
- `src/hooks/useLocalProject.ts` owns the local reducer and autosaves to `localStorage`.
- `src/hooks/useAudioEngine.ts` schedules step playback with the Web Audio API.
- `src/hooks/useSyncSocket.ts` connects to the WebSocket scaffold and sends/receives operation envelopes.
- `src/components/` contains the landing screen, transport, presence, track list, timeline, and sequencer grid.

Project changes flow through `ProjectOperation` objects. That keeps local edits, tests, and future network sync aligned around the same event shape.

## Server

The server lives in `server/` and is built with TypeScript and `ws`.

`server/src/index.ts` starts a WebSocket server on port `8787`. Clients connect with:

```text
ws://localhost:8787?sessionId=<session-id>&clientId=<client-id>
```

The server currently validates a basic sync envelope and broadcasts accepted operations to other sockets in the same session.

## Sync Model

The current sync unit is:

```ts
interface SyncEnvelope {
  id: string;
  sessionId: string;
  clientId: string;
  createdAt: string;
  operation: ProjectOperation;
}
```

This is intentionally simple. The next architecture step is to introduce ordered operation logs and explicit conflict handling. Good candidate approaches include:

- server-assigned monotonically increasing operation numbers;
- optimistic local application with acknowledgement and rollback;
- CRDT-backed note and arrangement regions;
- track-level edit locks for simple early collaboration;
- periodic project snapshots plus operation replay.

## Audio Model

The prototype synchronizes project state, not rendered audio. Each client generates audio locally from the shared notes, tempo, and track settings. That keeps bandwidth low and matches the long-term direction for a collaborative DAW.

## Persistence

The first milestone uses browser `localStorage` for project state. Server persistence is intentionally not added yet. Future storage should include project metadata, operation logs, uploaded audio assets, user permissions, and version history.
