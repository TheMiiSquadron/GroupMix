# Roadmap

## Milestone 0.1: Local Sequencer Prototype

- Session landing screen
- Basic arrangement timeline
- Multiple editable tracks
- Step sequencer grid
- Add, remove, rename, and mute tracks
- Play/stop transport with tempo control
- Web Audio API note playback
- Local project autosave
- Mock multi-user presence
- WebSocket operation scaffold
- Fresh DAW top bar reset with app/session identity, PAT/SONG mode, transport controls, BPM, metronome placeholder, song position, save status, connection status, and collaborator indicators
- Electron desktop shell with native window metadata
- `.gmxp` project file scaffolding through native dialogs, with legacy `.groupmix` read compatibility
- Desktop app-data autosave while preserving browser fallback data

## Milestone 0.1.1: Desktop-First Workspace Rebuild

- Browser panel
- Channel Rack
- Playlist
- Piano Roll
- Mixer
- Collaboration dock
- Keyboard-oriented shortcuts
- Desktop menu and keyboard accelerator polish
- Recent projects list backed by app data
- File dirty-state tracking tied to project files

## Milestone 0.2: Real Multi-Client Sessions

- Join/create named sessions
- Broadcast project operations between browsers
- Server-assigned operation ordering
- Presence updates from real clients
- Reconnect behavior and session resync
- Basic conflict policy for simultaneous edits
- Real remote cursors in playlist, channel rack, and piano roll
- Save status based on acknowledged operation sync

## Milestone 0.3: Musical Editing Depth

- Piano-roll view
- Variable clip lengths
- Quantize and duplicate tools
- Dedicated clip and pattern data model
- Editable playlist selection and zoom behavior
- Track volume and pan
- Better built-in instruments
- Undo/redo from operation history

## Milestone 0.4: Audio Assets

- Audio recording
- Waveform display
- Upload and share recorded takes
- Clip trimming
- Simple mixer effects
- Local media-file import/export policy for desktop

## Milestone 0.5: Native Audio and Plugin Planning

- Evaluate a native Rust audio engine boundary
- Decide whether Web Audio remains the arrangement sketch engine
- Research plugin-hosting options without committing to VST support yet
- Define audio-device selection and low-latency desktop requirements
- Prototype native render/export as a separate service boundary

## Milestone 0.6: Collaboration Workflow

- Comments on measures and clips
- Track ownership and permissions
- Version history
- Branches or alternate takes
- Export WAV, MIDI, and stems

## Milestone 1.0: Release Candidate

- Hosted projects
- Authentication
- Durable cloud persistence
- Cross-browser testing
- Accessibility pass
- Performance testing with larger sessions
- Final license, contribution guide, and release packaging
