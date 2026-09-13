# Desktop Transition

GroupMix is now desktop-first. The existing React, TypeScript, Vite, Web Audio, and WebSocket work remains the foundation, but Electron is the primary app shell.

## What Changed

- `npm run dev:desktop` is the main development command.
- `electron/` contains the native shell, secure preload bridge, project-file IPC handlers, app-data persistence, and local sync scaffold.
- The File menu exposes New, Open, Save, and Save As.
- Project files use the current `.gmxp` extension. Legacy `.groupmix` files remain readable and save forward to `.gmxp`.
- Desktop autosave uses Electron app data through `groupmix-state.json`.
- Browser `localStorage` is still read and written so existing local browser data survives the transition.

## Boundaries

- UI belongs in React components.
- Project state transitions belong in `ProjectOperation` and `src/state/project.ts`.
- Project-file serialization belongs in `src/persistence/projectFile.ts`.
- Desktop-only native calls belong behind `src/desktop/index.ts`, `electron/preload.cjs`, and `electron/main.cjs`.
- Collaboration remains in `src/hooks/useSyncSocket.ts` and `server/src/index.ts`.
- Audio remains in `src/hooks/useAudioEngine.ts`.

## Remaining Work

- Add dirty-state tracking and save-status accuracy.
- Add recent files and project metadata.
- Continue reducing duplication between the standalone browser WebSocket server and Electron's embedded local sync scaffold.
- Add keyboard accelerators for common desktop file actions.
- Expand `.gmxp` beyond the current `ProjectState` wrapper when clips, assets, and operation logs exist.
