# Architecture

GroupMix is structured as a standalone desktop-first project with a Tauri shell, a React/Vite frontend, and a separate Node WebSocket collaboration server.

## Desktop Shell

The desktop shell lives in `src-tauri/` and uses Tauri 2.

- `src-tauri/tauri.conf.json` defines the native app metadata, `GroupMix Studio` window title, default 1440 x 900 window, 1180 x 720 minimum size, bundle metadata, icon paths, Vite dev URL, and production frontend output.
- `src-tauri/capabilities/default.json` grants only the desktop permissions currently used: core defaults, open/save dialogs, a narrow store permission set, and window-state persistence.
- `src-tauri/src/lib.rs` registers the dialog, store, and window-state plugins, plus two app commands: `read_project_file` and `write_project_file`.
- Project file commands write the current `.gmxp` extension and allow legacy `.groupmix` reads for migration. The frontend receives project contents as strings and owns project-format validation.

Desktop development is now the primary workflow through `npm run dev:desktop`. Browser development remains available through `npm run dev`.

## Client

The client lives in `src/` and is built with Vite, React, and TypeScript.

- `src/types/project.ts` defines project state, tracks, steps, presence, and sync envelopes.
- `src/state/project.ts` contains pure project operation helpers, default seed data, project normalization, and pitch-to-frequency conversion.
- `src/hooks/useLocalProject.ts` owns the local reducer, browser fallback persistence, desktop app-data autosave, and whole-project replacement.
- `src/hooks/useAudioEngine.ts` schedules step playback with the Web Audio API.
- `src/hooks/useSyncSocket.ts` connects to the WebSocket scaffold and sends/receives operation envelopes.
- `src/components/TopBar.tsx` contains the fresh top control bar.
- `src/desktop/tauri.ts` isolates Tauri runtime detection, native dialogs, custom command invocation, and app-data store access.
- `src/persistence/browserStorage.ts` keeps the old browser `localStorage` path available.
- `src/persistence/projectFile.ts` serializes and parses `.gmxp` project contents while keeping the internal format version independent from filename extension.

Project changes flow through `ProjectOperation` objects. That keeps local edits, tests, and future network sync aligned around the same event shape.

## UI Workspace

The UI has been reset to rebuild from the generated DAW reference one section at a time. The active surface is the top bar:

- left: logo placeholder, app name, session name, and menu row;
- middle: PAT/SONG, play, stop, record, BPM, metronome, snap, and song position;
- right: save status, connection status, and collaborator indicators.

Browser, Channel Rack, Playlist, Piano Roll, Mixer, and collaboration panels are planned next and should be rebuilt incrementally from this clean shell.

The File menu now exposes New, Open, Save, and Save As without changing the top bar's overall DAW-style layout.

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

The UI is already routed through `ProjectOperation` dispatches so WebSocket synchronization can evolve without rewriting individual controls.

## Audio Model

The prototype synchronizes project state, not rendered audio. Each client generates audio locally from the shared notes, tempo, and track settings. That keeps bandwidth low and matches the long-term direction for a collaborative DAW.

## Persistence

Persistence has three explicit layers:

- browser fallback: `localStorage` under `groupmix.project.v1`;
- desktop app data: Tauri Store in `groupmix-state.json`, used for desktop autosave and local continuity;
- project files: `.gmxp` JSON files selected through native dialogs and read/written through constrained Tauri commands. Legacy `.groupmix` files can be opened, then saved forward as `.gmxp` without renaming or overwriting the original legacy file.

The `.gmxp` file format currently wraps the existing `ProjectState` with app and format-version metadata. Future storage should include project metadata, operation logs, uploaded audio assets, user permissions, and version history.

Reserved GroupMix file extensions:

- `.gmxp` — GroupMix Project
- `.gmxsc` — GroupMix Score
- `.gmxst` — GroupMix State
