# GroupMix

GroupMix is a brand-new standalone collaborative music sequencer prototype. It is intentionally independent from Portal, Aether, Workbench, and any other existing Alex project.

The first milestone is a local web app that feels like the seed of a multiplayer DAW: a session landing screen, arrangement timeline, multiple editable tracks, a step sequencer, transport controls, local Web Audio playback, local autosave, mock presence, and a Node WebSocket server scaffold for future synchronized operations.

## Tech Stack

- Vite + React + TypeScript client
- Web Audio API for local synthesis
- Node + TypeScript + `ws` WebSocket server
- Vitest for basic state tests

## Run Locally

```bash
npm install
npm run dev
```

The client runs at `http://localhost:5173`.

The WebSocket sync scaffold runs at `ws://localhost:8787`.

You can also run each side separately:

```bash
npm run dev:client
npm run dev:server
```

## Scripts

- `npm run install:all` installs dependencies.
- `npm run dev` starts the client and WebSocket server together.
- `npm run build` type-checks and builds the client and server.
- `npm run test` runs the Vitest suite.
- `npm run preview` previews the production client build.

## Current Features

- Local session landing screen
- Dark DAW-inspired desktop layout
- Arrangement timeline with active playhead
- Multiple tracks with rename, add, remove, and mute controls
- Sixteenth-step sequencer grid with per-step pitch selection
- Play/stop transport with tempo control
- Local synthesis through the Web Audio API
- Project autosave in `localStorage`
- Mock multi-user presence and colored cursors
- WebSocket server and client hook shaped around project operation envelopes

## Limitations

- Collaboration is scaffolded, not production-ready. Operations can be broadcast, but conflict resolution, session recovery, authoritative ordering, and persistence are not complete.
- Audio is simple oscillator-based synthesis, not sample playback or plugin hosting.
- Recording, mixer effects, export, authentication, permissions, and project hosting are future work.
- The UI is tuned for desktop browsers first.

## License

See `LICENSE`. It is currently a placeholder and should be replaced with a final license before public release.
