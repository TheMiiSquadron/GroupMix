# GroupMix Design Notes

These notes describe the current long-term design vision for GroupMix. They are living design specifications for future implementation work.

This document is documentation only. It does not define completed functionality unless the relevant feature already exists elsewhere in the project.

## Design Note 1: File Format Ecosystem

GroupMix should use a small file format ecosystem:

- `.gmxp`: GroupMix Project
- `.gmxsc`: GroupMix Score
- `.gmxst`: GroupMix State

Future formats may be added as needed.

Related notes: SoundFont Support, Project Dependencies, Audio Clips.

## Design Note 2: Plugin Dependency System

Projects should detect missing plugins.

If a collaborator is missing a plugin, GroupMix should notify them and guide them through installation where possible.

Commercial plugins must never be redistributed.

Related notes: Project Dependencies, Dependency Manager.

## Design Note 3: SoundFont Support

SoundFonts should be treated as first-class citizens.

Users should be able to:

- Load SoundFonts
- Route them through mixer effects
- Save them in projects
- Detect missing SoundFonts
- Install missing SoundFonts from collaborators when licensing permits

Related notes: Project Dependencies, Dependency Manager, File Format Ecosystem.

## Design Note 4: Project Dependencies

Projects should maintain a dependency list including:

- Plugins
- SoundFonts
- Samples
- Future dependency types

Dependencies should be validated when opening a project.

Related notes: Plugin Dependency System, SoundFont Support, Audio Clips.

## Design Note 5: Dependency Manager

When dependencies are missing, GroupMix should present a recovery window.

Options include:

- Locate
- Install
- Transfer from collaborator
- Ignore
- Open project anyway

This should feel similar to modern IDE dependency management.

Related notes: Project Dependencies, Plugin Dependency System, SoundFont Support.

## Design Note 6: User Profiles

Each user has:

- Display Name
- Profile Picture
- Collaborator Color

These are used throughout collaboration.

Related notes: Presence Indicators, Friends & Rich Presence.

## Design Note 7: Presence Indicators

Live collaboration should visibly show where collaborators are working.

Examples:

- Track
- Playlist
- Piano Roll
- Mixer
- Automation

Use collaborator colors consistently.

Related notes: User Profiles, Friends & Rich Presence, Automation Philosophy.

## Design Note 8: Automation Philosophy

Automation should feel like editing notes.

Avoid paintbrush-style automation.

Favor:

- Points
- Selection
- Bezier handles
- Simple editing
- Consistent keyboard shortcuts
- Minimal friction

Related notes: Presence Indicators, Audio Clips.

## Design Note 9: Audio Clips

GroupMix should support:

- WAV
- MP3
- FLAC
- Additional formats later

Audio clip features should include:

- Move
- Trim
- Split
- Loop
- Stretch
- Mixer routing
- Waveform display

Missing audio should integrate with Project Dependencies.

Related notes: Project Dependencies, Dependency Manager, Playlist Decisions.

## Design Note 10: Friends & Rich Presence

Users can:

- Add friends
- View presence
- Join sessions
- Invite collaborators

Presence should display:

- Current project
- Current activity
- Recording status
- Collaborator count

Privacy controls are required.

Related notes: User Profiles, Presence Indicators.

## Design Note 11: Cross Platform QA

Primary development machines:

- Envy: Windows
- Orion: macOS
- Friend: CachyOS Linux

Every release should be validated on all supported platforms.

Maintain a release checklist for:

- Projects
- Audio
- MIDI
- Dependencies
- Collaboration
- Packaging
- Performance

Cross-platform consistency is a project goal.

## Design Note 12: Design Philosophy

Visual inspiration:

- FL Studio

Engineering inspiration:

- LMMS

GroupMix should not become a clone of either.

FL Studio informs:

- Layout
- Workflow
- Density
- User familiarity

LMMS informs:

- Engineering concepts
- Architecture
- Cross-platform ideas
- SoundFont implementation concepts

No unnecessary code copying.

GroupMix should develop its own identity.

## Additional Playlist Decisions

Playlist tracks:

- Default: 500 tracks
- Internal limit: unlimited, with only practical limits

Behavior:

- Track 1-500 exist in every new project.
- Using the last track automatically creates another.
- Users should never encounter a maximum track count.

Performance goal:

- Only visible tracks should be rendered.
- Empty tracks should consume negligible resources.

Related notes: Audio Clips, Automation Philosophy, Presence Indicators.

## Overall Philosophy

The recurring design principles throughout GroupMix are:

- Desktop-first
- Cross-platform
- Collaboration-first
- Minimal friction
- Professional power without unnecessary complexity

The project should feel immediately familiar to FL Studio users while offering unique collaborative capabilities unavailable in traditional DAWs.
