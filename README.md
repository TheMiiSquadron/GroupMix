# GroupMix

GroupMix is a brand-new standalone collaborative music studio prototype. It is intentionally independent from Portal, Aether, Workbench, and any other existing Alex project.

GroupMix is desktop-first. The interface intentionally favors familiar DAW workflows for users coming from tools such as FL Studio, while using original styling, controls, and collaboration-first interaction patterns. The current React/Vite frontend remains the UI foundation, and Tauri provides the native desktop shell.

The current UI has been reset to a fresh header-first prototype based on the generated DAW reference. The first rebuilt surface is the top control bar: GroupMix/session identity on the left, PAT/SONG and transport controls in the middle, and save/session/collaborator status on the right.

## Tech Stack

- Tauri 2 desktop shell
- Vite + React + TypeScript client
- Web Audio API for local synthesis
- Node + TypeScript + `ws` WebSocket server
- Vitest for basic state tests

## Desktop Prerequisites

- Node.js and npm
- Rust and Cargo
- Windows WebView2 Runtime
- Windows installer tooling if you want MSI/NSIS bundles

## Run Desktop

```bash
npm install
npm run dev:desktop
```

This starts the WebSocket sync scaffold and launches the Tauri desktop app. The Tauri shell starts the Vite client internally at `http://127.0.0.1:5173`.

The WebSocket sync scaffold runs at `ws://localhost:8787`.

## Build Desktop

```bash
npm run build:desktop
```

On Windows, the build outputs:

- `src-tauri/target/release/groupmix.exe`
- `src-tauri/target/release/bundle/msi/GroupMix_0.1.0_x64_en-US.msi`
- `src-tauri/target/release/bundle/nsis/GroupMix_0.1.0_x64-setup.exe`

## Browser Convenience

Browser development remains available as a secondary workflow:

```bash
npm run dev
```

The browser client runs at `http://127.0.0.1:5173`.

You can also run each side separately:

```bash
npm run dev:client
npm run dev:server
```

## Scripts

- `npm run install:all` installs dependencies.
- `npm run dev:desktop` starts the desktop app and WebSocket server together.
- `npm run dev` starts the browser client and WebSocket server together.
- `npm run build` type-checks and builds the browser client and server.
- `npm run build:desktop` builds the server, Tauri app, and desktop bundles.
- `npm run tauri:check` runs Rust/Tauri checks.
- `npm run typecheck` runs TypeScript project checks.
- `npm run lint` runs ESLint.
- `npm run test` runs the Vitest suite.
- `npm run preview` previews the production client build.

## Current Features

- Local session landing screen
- Fresh top bar inspired by dense desktop DAW workflows
- App name, session name, and logo placeholder
- File/Edit/Add/Patterns/View/Options/Tools/Help menu row, with desktop New/Open/Save/Save As project actions under File
- PAT/SONG mode controls
- Play/stop controls wired to the existing Web Audio transport
- Record, metronome, snap, and utility placeholders
- BPM control wired to project tempo
- Song-position readout driven by the active step
- Save, connection, and collaborator indicators
- Play/stop transport with tempo control
- Local synthesis through the Web Audio API
- Desktop-safe autosave through Tauri app data, with browser `localStorage` preserved as a fallback and migration source
- `.gmxp` project files with native open/save dialogs in the desktop shell; legacy `.groupmix` files remain readable for migration
- Mock multi-user presence and colored cursors
- WebSocket server and client hook shaped around project operation envelopes

## Limitations

- Collaboration is scaffolded, not production-ready. Operations can be broadcast, but conflict resolution, session recovery, authoritative ordering, and persistence are not complete.
- Audio is simple oscillator-based synthesis, not sample playback or plugin hosting.
- The WebSocket collaboration server is still a separate Node process during development and is not bundled as an embedded production service yet.
- Browser, Channel Rack, Playlist, Piano Roll, Mixer, and collaboration panels are intentionally cleared and will be rebuilt one section at a time.
- Record, metronome, snap, utility buttons, logo artwork, and collaborator controls are present as UI architecture placeholders.
- Recording, mixer effects, export, authentication, permissions, and project hosting are future work.

## License

See `LICENSE`. It is currently a placeholder and should be replaced with a final license before public release.
