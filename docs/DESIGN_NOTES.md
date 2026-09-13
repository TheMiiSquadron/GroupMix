# GroupMix Design Notes

These notes describe the current long-term design vision for GroupMix. They are living design specifications for future implementation work.

This document is documentation only. It does not define completed functionality unless the relevant feature already exists elsewhere in the project.

1.
# GroupMix File Format Design

## Philosophy

GroupMix should adopt a modular file ecosystem similar to professional DAWs.

Rather than storing everything as a single project file, different types of reusable content should have their own dedicated file formats.

This makes projects easier to organize, encourages sharing, and provides a familiar workflow for users coming from FL Studio and similar DAWs.

---

## .gmxp — GroupMix Project

The primary GroupMix project format.

Contains:

- Project metadata
- Tempo
- Time signature
- Playlist / Arrangement
- Tracks
- Mixer routing
- Automation
- References to samples/audio
- Collaboration metadata
- Project settings

Equivalent role:
- FL Studio (.flp)

---

## .gmxsc — GroupMix Score

A reusable musical clip.

Contains only musical data, such as:

- MIDI notes
- Velocity
- Note lengths
- Automation associated with the score
- Optional scale/key metadata

Designed for:

- Sharing melodies
- Basslines
- Drum patterns
- Chord progressions
- Piano Roll drag-and-drop

Equivalent role:
- FL Studio (.fsc)

---

## .gmxst — GroupMix State

A reusable instrument, mixer, or effect state.

Examples:

- Instrument presets
- Effect chains
- Mixer channel configurations
- Synth settings
- Channel settings

Designed for:

- Saving favorite sounds
- Sharing presets
- Building preset libraries

Equivalent role:
- FL Studio (.fst)

---

## Future File Types

Possible additions:

.gmxt
GroupMix Template

- Starter projects
- Empty song templates
- Genre templates

---

.gmxb
GroupMix Backup

Automatic recovery and backups.

---

.gmxpk
GroupMix Package

Portable package containing:

- Project
- Samples
- Recorded audio
- Artwork
- Metadata

Designed for sharing complete projects.

---

## Design Principles

Every file type should have one clear responsibility.

Projects should reference reusable content instead of duplicating it whenever practical.

Users should be able to drag and drop Scores and States directly into a project.

The file ecosystem should encourage collaboration and sharing while remaining intuitive for users familiar with professional DAWs.

2.
# GroupMix Design Note

# Plugin Dependency & Sharing System

## Vision

GroupMix should make collaborating with plugin-heavy projects as painless as possible.

When a project is opened, GroupMix should automatically inspect every required plugin and determine whether the local machine satisfies the project's requirements.

Unlike many DAWs, missing plugins should not prevent a project from opening.

Instead, GroupMix should guide the user toward the best available solution.

---

# Plugin Dependency Types

Each plugin should fall into one of several categories.

## Portable Plugin

Plugins that are specifically designed to be portable and legally redistributed.

These may be transferred between collaborators.

Example workflow:

Alex opens a project.

Josh is missing the plugin.

GroupMix offers:

Install from Alex

The plugin is transferred, verified, and installed after user approval.

---

## System Plugin

Traditional VST2/VST3/AU plugins installed by an installer.

Project stores only:

- Plugin identifier
- Vendor
- Version
- State/Preset
- Compatibility information

If missing:

GroupMix may direct the user to the official download source.

---

## Unsupported Plugin

Plugin cannot be redistributed or automatically installed.

Fallbacks should be offered instead.

---

# Plugin Manifest

Each project should maintain metadata for every plugin.

Example:

Plugin Name

Vendor

Version

Plugin Format

Architecture

Platform

Identifier

Hash

Preset State

Redistribution Permission

Official Download URL

Portable Support

---

# Missing Plugin Workflow

When opening a project:

✔ Plugin Found

Load normally.

---

Plugin Missing

Determine the best available option.

Possible actions:

Install Automatically

Download From Official Source

Locate Existing Installation

Use Rendered Audio

Leave Offline

---

# Peer Plugin Sharing

For plugins that explicitly allow redistribution:

GroupMix may transfer the plugin package directly between collaborators.

Requirements:

- User confirmation
- Version verification
- Platform compatibility
- Architecture compatibility
- Hash verification
- Digital signature verification where available
- Malware scanning where practical

No silent installations.

---

# Rendered Audio Fallback

If editing is impossible:

Use rendered stems.

User can:

- Hear playback
- Mix
- Export

User cannot:

- Edit plugin parameters

The project remains usable.

---

# Project Health

Add a Project Health window.

Example:

Project Health

✔ Samples Found

✔ Tempo OK

✔ Mixer OK

⚠ Missing Plugin

✔ Collaboration Ready

Compatibility

Alex 100%

Josh 93%

Emma 100%

This provides immediate visibility into project readiness.

---

# Future Plugin Registry

Eventually build a GroupMix Plugin Registry.

Purpose:

Store metadata, not necessarily plugins.

Each registry entry may include:

Plugin Name

Vendor

Version

Supported Platforms

Plugin Format

Redistribution Allowed

Official Download URL

Portable Plugin Support

Known Hashes

Digital Signatures

Compatibility Notes

This allows GroupMix to intelligently determine how missing plugins should be resolved.

---

# Long-Term Goal

Opening a collaborative project should feel effortless.

If a required plugin is unavailable, GroupMix should:

1. Attempt legal automatic installation when permitted.

2. Otherwise guide the user to the official download source.

3. Otherwise use rendered audio.

The project should remain usable whenever possible.

Missing plugins should degrade gracefully instead of preventing collaboration.

3.
# GroupMix Design Note

# SoundFont Support & Dependency Management

## Vision

GroupMix should treat SoundFonts as first-class instruments, not simply imported files.

Users should be able to compose entire projects using SoundFonts while applying the same mixer routing, effects, automation, and collaboration workflows available to every other instrument.

The experience should feel identical regardless of whether the instrument is a plugin or a SoundFont.

---

# Supported Formats

Initial support:

- .sf2 (SoundFont 2)

Future support:

- .sfz
- Additional sampler formats as appropriate

---

# SoundFont Channel

A SoundFont channel behaves like any other instrument.

Each channel contains:

- SoundFont reference
- Selected bank
- Selected preset
- Volume
- Pan
- Pitch adjustments
- MIDI channel
- Mixer routing

---

# Mixer Integration

SoundFonts should route into the normal mixer.

Signal flow:

MIDI Notes

↓

SoundFont Instrument

↓

Channel Effects

↓

Mixer Insert

↓

Master

Users should be able to apply:

- EQ
- Compression
- Reverb
- Delay
- Chorus
- Distortion
- Automation
- Any future mixer effect

SoundFonts should not be treated differently from plugins during mixing.

---

# Saving States

SoundFont configurations may be stored inside:

.gmxst

This allows reusable presets such as:

- Grand Piano
- Vintage Strings
- 8-bit Lead
- General MIDI Drum Kit

Each state stores:

- SoundFont reference
- Bank
- Preset
- Mixer routing
- Channel settings
- Effect chain

---

# Missing SoundFont Workflow

Opening a project should inspect all SoundFont dependencies.

If available:

Load normally.

If missing:

Display:

Missing SoundFont

GeneralUser GS.sf2

Used by:

Piano

Strings

Drums

Available actions:

Install from Collaborator

Locate Existing File

Download From Official Source (if configured)

Use Rendered Audio

Leave Offline

Projects should continue loading even if SoundFonts are unavailable.

---

# SoundFont Manifest

Projects should store metadata such as:

Name

Format

Version (if available)

Hash

Bank

Preset

Redistribution Permission

Official Download URL (optional)

---

# Peer SoundFont Sharing

When legally permitted:

Collaborators may transfer SoundFonts directly.

Requirements:

- User approval
- Hash verification
- Version verification
- File integrity verification

GroupMix should never silently install files.

---

# Rendered Audio Fallback

If a SoundFont cannot be located:

Use rendered stems.

Users may:

- Listen
- Mix
- Export

Users may not:

- Edit the SoundFont instrument

Projects remain functional.

---

# Project Health Integration

SoundFonts should appear inside the Project Health window.

Example:

✔ Plugins Found

✔ Samples Found

⚠ Missing SoundFont

✔ Mixer Ready

✔ Collaboration Ready

---

# Long-Term Goal

To the user, plugins and SoundFonts should behave almost identically.

Both should:

- Load automatically
- Preserve state
- Support mixer effects
- Support collaboration
- Degrade gracefully when missing
- Offer intelligent recovery and installation options

The goal is that collaborators spend their time making music—not hunting for missing dependencies.

4.
# GroupMix Design Note

# Project Dependencies System

## Vision

Every GroupMix project should maintain a complete inventory of everything required for the project to function correctly.

Rather than treating plugins, SoundFonts, samples, and other assets as separate systems, GroupMix should unify them under a single concept:

Project Dependencies.

The goal is that collaborators spend their time making music—not hunting down missing files.

---

# What is a Project Dependency?

A Project Dependency is any external resource required by a GroupMix project.

Examples include:

Plugins

SoundFonts

Sample Libraries

Individual Samples

Impulse Responses

Instrument Libraries

Video Assets (future)

AI Models (future)

Scripts (future)

Any additional resource the project relies on.

---

# Dependency Categories

Dependencies should be organized into categories.

Example:

Plugins

SoundFonts

Samples

Sample Libraries

Impulse Responses

Video

AI

Other

The system should be designed so new dependency types can be added without redesigning the interface.

---

# Dependency Lifecycle

Every dependency follows the same workflow.

1.

Dependency detected.

↓

2.

Is it installed?

↓

YES

Load normally.

↓

NO

Determine available recovery options.

Possible actions:

Install from Collaborator

Download from Official Source

Locate Existing Installation

Use Rendered Audio

Ignore

The user experience should remain consistent regardless of dependency type.

---

# Dependency Manager

GroupMix should include a dedicated Dependency Manager.

Accessible from:

Toolbar

Project Menu

Project Health

The Dependency Manager displays every dependency used by the current project.

Example:

Plugins

✔ Vital

⚠ Serum Missing

✔ OTT

SoundFonts

✔ GeneralUser GS

⚠ Crisis Core.sf2 Missing

Samples

✔ Kick.wav

✔ Snare.wav

Impulse Responses

✔ Large Hall.wav

---

# Collaboration

During collaborative sessions, GroupMix should compare dependency inventories between collaborators.

Example:

Alex

100%

Josh

92%

Emma

100%

Sam

87%

Selecting a collaborator displays which dependencies are missing.

---

# Automatic Resolution

When possible, GroupMix should intelligently resolve missing dependencies.

Possible sources:

Collaborator

Official Download

Local Library

Project Package

Manual Selection

Every dependency type should use the same resolution system.

---

# Verification

Before installing any dependency, verify:

Identifier

Version

Platform

Architecture

Hash

Digital Signature (when available)

Redistribution Permission

Users must explicitly approve installations.

No silent installations.

---

# Graceful Degradation

Projects should remain usable whenever possible.

Examples:

Missing Plugin

↓

Use rendered audio.

Missing SoundFont

↓

Use rendered audio.

Missing Sample

↓

Flag missing audio.

Never prevent the project from opening unless absolutely necessary.

---

# Project Health Integration

Project Health should summarize dependency status.

Example:

Project Health

✔ Plugins

✔ SoundFonts

⚠ Samples

✔ Mixer

✔ Collaboration

Dependency Compatibility

Alex

100%

Josh

92%

Emma

100%

Sam

87%

Users should immediately understand whether a project is ready for collaboration.

---

# Future Expansion

The Dependency Manager should be generic.

Future GroupMix features should automatically integrate into this system rather than creating separate installers or managers.

Examples:

AI Models

Voice Packs

Themes

Plugin Collections

Expansion Packs

Cloud Assets

Everything becomes simply another dependency.

---

# Design Philosophy

The user should never have to ask:

"Why doesn't this project work?"

Instead, GroupMix should answer:

"This project needs these resources. Here's exactly what's missing, and here's how to fix it."

Project Dependencies should become one of GroupMix's defining features and the foundation of its collaborative workflow.

5.
# GroupMix Design Note

# Project Dependency Manager & Recovery Workflow

## Vision

Opening a GroupMix project should never feel intimidating.

If required resources are unavailable, the project should still open whenever possible while clearly explaining what is missing and how to resolve it.

The Dependency Manager should function as both a diagnostic tool and a recovery center.

The objective is to minimize interruptions to collaboration.

---

# Philosophy

Do not scare the user.

Avoid messages such as:

"Project failed."

"Critical error."

"Cannot continue."

Instead communicate:

"This project opened successfully."

"Some resources require attention."

"This track will temporarily use a fallback."

---

# Opening Workflow

User opens:

Summer Jam.gmxp

↓

GroupMix scans every dependency.

↓

Displays Dependency Manager.

Example:

Project Dependencies

Summer Jam

The project loaded successfully.

Some resources are unavailable.

Tracks using missing resources may temporarily use fallback playback until those resources are restored.

------------------------------------------------

CATEGORY

Plugin

Plugin

SoundFont

Samples

Impulse Response

------------------------------------------------

RESOURCE

Serum

OTT

GeneralUser GS.sf2

Drum Library

Large Hall IR

------------------------------------------------

STATUS

Missing

Installed

Missing

Installed

Installed

---

# Status Types

Installed

Missing

Available From Collaborator

Available Online

Rendered Audio Available

Version Mismatch

Unsupported Version

Corrupted

Disabled

---

# Dependency Actions

Every dependency should provide intelligent actions.

Possible actions:

Install from Collaborator

Locate Existing File

Download From Official Source

Use Rendered Audio

Ignore

View Details

Every dependency type should expose similar actions.

---

# Used By

Dependencies should indicate which project elements rely on them.

Example:

Serum

Used By:

Lead Synth

Pads

Bass Layer

GeneralUser GS

Used By:

Strings

Choir

Piano

This immediately communicates the impact of the missing resource.

---

# Collaborator Awareness

When in a collaborative session:

Available From

Alex

Emma

Josh

Users immediately know who already has the dependency.

---

# Compatibility

Each dependency should report compatibility.

Examples:

100%

Installed

97%

Version differs

85%

Older version

0%

Missing

Overall Project Compatibility should also be displayed.

Example:

Alex

100%

Josh

93%

Emma

100%

Sam

87%

---

# Continue Working

Missing resources should not stop creativity.

Fallbacks include:

Rendered audio

Placeholder instrument

Muted track

Offline plugin

Users should still be able to:

Listen

Mix

Collaborate

Export (where possible)

Projects should remain usable.

---

# Project Health

Dependency Manager integrates with Project Health.

Project Health summarizes:

Plugins

SoundFonts

Samples

Project Files

Collaboration

Overall Compatibility

Everything needed to determine whether the project is fully operational.

---

# Design Philosophy

The Dependency Manager should not merely report problems.

It should actively help users recover from them.

The user experience should feel like:

"We found something missing."

"...and here's exactly how to fix it."

rather than

"Good luck."

6.
# GroupMix Design Note

# User Profiles & Collaborator Identity

## Vision

Every GroupMix user should have a recognizable collaborator identity.

A profile should make it immediately clear who is present, who is editing, and which changes belong to whom.

User identity should remain visible throughout the application without overwhelming the music-production workspace.

---

# Core Profile Fields

Each user profile should include:

- Display name
- Profile picture
- Collaborator color
- Optional short status
- Unique internal user ID

The internal user ID should remain stable even when the display name or profile picture changes.

---

# Display Name

Users should be able to choose and update a display name.

Examples:

Alex

Josh

MiiSquadron

SynthWizard

The display name appears in:

- Collaboration panel
- Session participant list
- Edit indicators
- Comments
- Activity history
- Track ownership
- Notifications
- Invitations

Duplicate display names may be allowed, but the app should still distinguish users internally through unique IDs.

---

# Profile Picture

Users should be able to choose:

- Uploaded image
- Generated initials
- Default GroupMix avatar

Profile pictures should appear in:

- Top-right collaborator list
- Session lobby
- Comments
- Activity feed
- Invitations
- User profile card

If no profile picture is selected, GroupMix should display initials using the collaborator color.

---

# Collaborator Color

Each user selects a personal collaborator color.

This color represents the user across the entire application.

Examples:

Alex — Cyan

Josh — Green

Sam — Orange

Emma — Purple

The collaborator color may appear on:

- Remote cursors
- Selected notes
- Playlist clip outlines
- Active track indicators
- Piano Roll selections
- Timeline selections
- Comments
- Edit history
- Track ownership
- User avatars
- Presence badges

---

# Color Selection

Users should be able to select from:

- Curated GroupMix color palette
- Custom color picker, if practical
- Automatic color assignment

The curated palette should prioritize:

- Strong contrast
- Color-blind accessibility
- Visibility against the dark GroupMix theme
- Distinction between collaborators

When two users select very similar colors in the same session, GroupMix may suggest or temporarily assign a more distinct session color.

The user’s preferred color should not be permanently changed without permission.

---

# Profile Settings

Profile settings should be accessible from:

- User avatar
- Settings
- Collaboration menu
- First-launch setup

Editable fields:

Display name

Profile picture

Collaborator color

Optional status

---

# First Launch

On first launch, GroupMix should guide the user through a small profile setup.

Example:

Welcome to GroupMix

Choose how collaborators will see you.

Display Name

Profile Picture

Collaborator Color

[Continue]

This should be quick and skippable.

A default profile can be generated automatically.

---

# Presence States

Profiles should also communicate presence.

Possible states:

Online

Editing

Recording

Listening

Idle

Away

Offline

Example:

Alex

Editing Warm Bass

Josh

Recording Vocals

Sam

Listening

Emma

Away

---

# Active Editing Indicators

GroupMix should show what each collaborator is currently doing.

Examples:

Alex is editing Piano Roll

Josh is adjusting Mixer Track 4

Sam is moving a playlist clip

Emma is browsing SoundFonts

These indicators should update in real time but remain subtle.

---

# Profile Card

Selecting a collaborator may open a compact profile card.

Example:

Alex

Online

Editing Drums

Color: Cyan

Session permissions:

Can edit

Can record

Can invite users

Possible actions:

View activity

Follow playhead

Mute voice

Change permissions

---

# Local Profile vs Session Identity

The user should have one persistent local account profile.

A project or session may optionally allow temporary overrides such as:

- Session nickname
- Temporary collaborator color
- Role label

Examples:

Alex

Host

Josh

Drums

Emma

Vocals

The permanent profile should remain unchanged outside that session.

---

# Storage

Profile information should be stored outside individual project files.

Projects may store references to collaborators who previously edited them, including:

- Stable user ID
- Display name at time of edit
- Profile image reference or snapshot
- Collaborator color at time of edit

Sensitive account information should not be embedded in project files.

---

# Offline Collaboration History

When a collaborator is offline, their past contributions should still retain their identity.

Example:

Pattern 4

Last edited by Josh

Yesterday at 9:42 PM

Comments and version history should not become anonymous when a user leaves the session.

---

# Accessibility

Collaborator identity must not rely on color alone.

Always combine color with at least one additional identifier:

- Name
- Initials
- Avatar
- Cursor label
- Pattern or icon

This ensures users with color-vision deficiencies can still distinguish collaborators.

---

# Privacy

Users should control what profile information is visible.

GroupMix should avoid exposing:

- Email addresses
- Real names unless chosen as display names
- Local file paths
- Device names by default
- Precise location
- Account identifiers

A public-facing collaborator profile should contain only information the user intentionally shares.

---

# Design Philosophy

A GroupMix collaboration should feel like several recognizable people working inside the same studio.

The user should never wonder:

“Who is moving that clip?”

“Who changed those notes?”

“Who is recording right now?”

Their collaborator identity should make the answer immediately clear.

7.
# GroupMix Design Note

# Presence Indicators & Live Collaboration

## Vision

GroupMix should make collaborators feel present inside the project.

Users should never wonder:

"Who moved that clip?"

"Who's editing this track?"

"Who's recording right now?"

Instead, collaborator activity should be immediately visible throughout the workspace.

This system should be called:

Presence Indicators

Not merely cursors.

The cursor is only one part of a much larger collaboration system.

---

# Presence Indicator Components

A collaborator's presence consists of:

- Colored cursor
- Display name
- Profile picture (optional)
- Current activity
- Active selection
- Editing indicators
- Presence status

Together these represent the collaborator throughout the application.

---

# Cursor Appearance

Each collaborator receives:

- Personal collaborator color
- Cursor
- Name label

Example:

🔵 Alex

🟢 Josh

🟠 Sam

🟣 Emma

Cursor colors come directly from the user's profile.

---

# Cursor Styles

Allow users to choose a preferred cursor style.

Possible styles:

Classic Arrow

Outline Arrow

Arrow + Activity Dot

Pointer + Name Label

Pointer + Activity Icon

The default should be:

Pointer + Name Label

This provides the best balance between visibility and minimal distraction.

---

# Smart Labels

Labels should not always be visible.

Suggested behavior:

Idle

Only cursor.

Moving

Cursor + Name

Editing

Cursor + Name + Activity

Examples:

Alex

Drawing Notes

Josh

Editing Playlist

Emma

Recording Vocals

Labels fade in and out smoothly.

---

# Activity Icons

Small icons may appear beside the collaborator's name.

Examples:

✏ Editing

🎙 Recording

🎧 Listening

🎹 Piano Roll

🎚 Mixer

🧩 Plugin

Icons should remain subtle.

---

# Active Selections

The cursor should not be the only visible indicator.

Whenever a collaborator selects something:

Playlist clips

Piano Roll notes

Automation points

Mixer channels

Track headers

Browser items

should receive a temporary outline using the collaborator's color.

This immediately communicates:

"Josh is working here."

---

# Editing Highlights

Objects currently being edited should glow using the collaborator color.

Examples:

Playlist clip outline

Selected notes

Automation points

Mixer insert

Track header

These highlights disappear once editing finishes.

---

# Follow Collaborator

Users should be able to follow another collaborator.

Example:

Follow Alex

The workspace automatically follows Alex's navigation.

Possible actions:

Camera movement

Panel changes

Playlist scrolling

Zoom level

Piano Roll navigation

Following should never prevent the local user from taking control.

Any interaction exits Follow mode.

This is useful for:

Teaching

Pair composing

Demonstrations

Collaborative reviews

---

# Presence States

Possible states include:

Online

Editing

Recording

Listening

Idle

Away

Offline

Status should update automatically.

---

# Hover Card

Hovering over a collaborator displays additional information.

Example:

Alex

Online

Editing Piano Roll

Current Track

Warm Bass

Editing for

12 seconds

Double-click to Follow

---

# Session Awareness

The collaboration panel should summarize activity.

Example:

Alex

Editing Drums

Josh

Recording Vocals

Emma

Listening

Sam

Away

Users should understand session activity without searching the interface.

---

# Accessibility

Presence should never rely solely on color.

Always pair color with:

Display name

Avatar

Initials

Icons

Cursor labels

This ensures accessibility for users with color-vision deficiencies.

---

# Animation

Presence should feel alive without becoming distracting.

Use:

Soft fade-ins

Subtle movement

Brief glow animations

Gentle transitions

Avoid:

Blinking

Flashing

Rapid color changes

Heavy particle effects

The goal is to create the feeling that collaborators are naturally working beside one another.

---

# Design Philosophy

Presence Indicators should make GroupMix feel less like a shared file and more like a shared studio.

Users should always know:

Who is here.

What they are doing.

Where they are working.

Without needing to ask.

8.
# GroupMix Design Note

# Unified Automation System

## Vision

Automation should be one of GroupMix's strongest features.

Creating automation should feel effortless, discoverable, and consistent throughout the application.

Users should never have to wonder:

"Can I automate this?"

If a value can change over time, it should be automatable.

---

# Universal Automation

Every adjustable parameter should support automation.

Examples:

Master Tempo (BPM)

Master Pitch

Master Volume

Track Volume

Track Pan

Track Pitch

Plugin Parameters

SoundFont Parameters

Mixer Effects

Effect Wet/Dry

EQ Bands

Compressor Threshold

Filter Cutoff

Reverb Mix

Delay Feedback

Instrument Parameters

Custom Plugin Parameters

Future Features

Everything should use the same automation engine.

---

# Automation Philosophy

Automation is not a special feature.

Automation is simply another timeline.

Every parameter owns its own automation lane.

---

# Creating Automation

Users should be able to automate any parameter by:

Right Click

Create Automation

or

Click automation icon beside the control

or

Drag parameter onto the Playlist

No hunting through menus.

---

# Automation Lanes

Automation lanes behave like Playlist tracks.

Users may:

Move

Resize

Collapse

Color

Rename

Group

Hide

Lock

Automation should never clutter the workspace.

---

# Smart Editing

Automation editing should feel modern.

Features include:

Bezier curves

Linear

Step

Hold

Smooth

Tension handles

Multi-point editing

Lasso selection

Copy

Paste

Duplicate

Stretch

Compress

Scale vertically

Scale horizontally

---

# Live Recording

Automation may also be recorded live.

Example:

Press Record.

Move the Tempo knob.

Tempo automation is automatically created.

Same for:

Mixer faders

Plugin knobs

Pitch

Pan

Effects

Any automatable parameter.

---

# Tempo Automation

Tempo changes should feel incredibly easy.

Example:

120 BPM

↓

128 BPM

↓

95 BPM

↓

140 BPM

Tempo automation should be visual, editable, and smooth where appropriate.

---

# Pitch Automation

Pitch automation should support:

Master Pitch

Track Pitch

Instrument Pitch

Octave

Fine Tune

Users should clearly see pitch ramps.

---

# Volume Automation

Support:

Master

Track

Bus

Plugin Output

Volume automation should integrate naturally with the mixer.

---

# Automation Browser

Projects should contain an Automation section.

Users can immediately see:

Tempo

Master Volume

Track Volume

Filter

Pitch

Reverb

Etc.

---

# Linking

Any parameter should support:

Link to Automation

Unlink Automation

Jump to Automation

Highlight Automation

Users should never lose track of which automation controls a parameter.

---

# Collaboration

Automation editing should support Presence Indicators.

Examples:

Alex editing Tempo Automation

Josh adjusting Filter Cutoff

Emma recording Volume Automation

Automation points being edited should glow using collaborator colors.

---

# Accessibility

Automation colors should remain readable.

Labels should always identify:

Parameter

Track

Owner

Users should not rely on color alone.

---

# Future Expansion

The automation engine should be generic.

Future features automatically gain automation support simply by exposing parameters.

No feature should require a separate automation implementation.

---

# Design Philosophy

Automation should feel like drawing ideas—not programming values.

Every adjustable parameter should be only one click away from becoming part of the music.

9.
Audio Clips & Track Audio
Support placing audio files directly on Playlist tracks, including WAV, MP3, FLAC, and other supported formats.
Key features:
Drag and drop audio onto tracks
Move, trim, split, duplicate, fade, loop, and stretch clips
Waveform display
Per-clip volume, pan, pitch, and time-stretch settings
Route audio clips through mixer tracks and effects
Preserve original files through project references or packaged assets
Detect missing audio through Project Dependencies
Offer Locate, Install/Transfer from Collaborator, or Rendered Fallback options
Keep audio clips synchronized during collaboration

10.
# GroupMix Design Note

# Friends & Rich Presence

## Vision

GroupMix should make collaboration feel natural before a project is even opened.

Users should be able to build a friends list, see what their friends are working on, join collaborative sessions, and communicate availability through Rich Presence.

The goal is to make GroupMix feel like a living music studio, not just a DAW.

---

# Friends List

Users can:

- Add friends
- Remove friends
- Block users
- Favorite friends
- Search friends
- View profiles

Friends appear in a dedicated sidebar.

---

# Rich Presence

Users may optionally share:

- Current project
- Current activity
- Editing location
- Recording status
- Collaborator count
- Session duration
- Availability

Examples:

Alex

Project:
Summer Jam

Editing:
Playlist

Bar:
42

Collaborators:
Josh
Emma

Recording:
No

---

Emma

Recording Vocals

Take 5

---

Josh

Editing Piano Roll

Track:
Lead Synth

---

# Presence States

Online

Editing

Recording

Listening

Idle

Away

Offline

Custom Status

Examples:

"Mixing"

"Recording"

"Taking a break"

---

# Privacy

Users control exactly what is shared.

Visibility options:

Nobody

Friends

Session Members

Everyone

Individual presence items may also be hidden.

---

# Session Invitations

Friends may:

Invite to Session

Invite to Voice Chat (future)

Send Project

Watch Session (future)

Request Join

Accept / Decline invitations

---

# Join Session

When appropriate:

Join

The application handles connection details automatically.

No manual IP addresses.

No port forwarding.

No connection codes unless explicitly desired.

---

# Session Browser

Friends currently collaborating may display:

Project Name

Collaborator Count

Current Activity

Join Button

Users immediately see which sessions are active.

---

# Collaboration Awareness

Rich Presence should integrate with:

User Profiles

Presence Indicators

Project Dependencies

Project Health

The entire collaboration ecosystem should feel connected.

---

# Notifications

Examples:

Josh started recording.

Emma joined your project.

Alex invited you to Summer Jam.

Sam finished exporting.

Dependency installation completed.

Notifications should be informative without interrupting workflow.

---

# Future Expansion

Possible additions:

Direct Messages

Voice Chat

Project Comments

Shared Notes

Session Calendar

Version History

Cloud Presence

---

# Design Philosophy

Friends should not simply show who is online.

They should answer:

Who is making music?

What are they doing?

Can I join them?

GroupMix should make starting a collaborative music session feel as effortless as joining a friend in an online game.

11.
# GroupMix Design Note

# Cross-Platform QA & Release Checklist

## Vision

Every GroupMix release should provide a consistent experience across all supported desktop operating systems.

No feature should be considered complete until it has been validated on every supported platform.

---

# Test Platforms

Development Machines

💻 Windows laptop test machine
Windows

🍎 Orion
macOS

🐧 CachyOS
Linux

These machines serve as the primary alpha testing environment.

Future community testing may expand this matrix.

---

# Release Philosophy

Every version should pass the same checklist.

Never assume:

"It worked on Windows."

Cross-platform consistency is a core design goal.

---

# Core Checklist

Project

☐ Create Project

☐ Open Project

☐ Save Project

☐ Save As

☐ Autosave

☐ Recovery

Files

☐ .gmxp

☐ .gmxsc

☐ .gmxst

☐ Dependencies

☐ Drag & Drop

Audio

☐ Playback

☐ Recording

☐ Mixer

☐ Effects

☐ Automation

☐ Export WAV

☐ Export MP3 (future)

MIDI

☐ MIDI Devices

☐ Piano Roll

☐ Quantize

☐ Recording

Dependencies

☐ Plugins

☐ SoundFonts

☐ Samples

☐ Missing Dependency Recovery

☐ Dependency Manager

Collaboration

☐ Friends

☐ Rich Presence

☐ Presence Indicators

☐ Join Session

☐ Invite User

☐ Live Editing

☐ Project Sync

User Experience

☐ Keyboard Shortcuts

☐ Themes

☐ High DPI

☐ Window Scaling

☐ Dark Theme

☐ Performance

Packaging

Windows

☐ Installer

☐ Updates

☐ Icons

☐ File Associations

macOS

☐ .app

☐ .dmg

☐ Apple Silicon

☐ File Associations

☐ Permissions

Linux

☐ AppImage

☐ Flatpak (future)

☐ Package Testing

☐ File Associations

Performance

☐ Startup Time

☐ Memory Usage

☐ CPU Usage

☐ Large Projects

☐ Collaboration Stress Test

---

# Release Gates

A release should not be marked complete until:

✓ Windows passes

✓ macOS passes

✓ Linux passes

Critical regressions should block release.

---

# Design Philosophy

GroupMix should feel like the same application regardless of operating system.

Users should never feel like they are using a "better" or "worse" version because of their platform.

Cross-platform support is a first-class feature, not an afterthought.

12.
# GroupMix Design Note

# Keyboard Shortcut Philosophy

## Vision

GroupMix should be designed as a keyboard-friendly desktop application.

Keyboard shortcuts should become part of the application's identity and remain consistent across platforms whenever practical.

---

# General Principles

- Favor familiar desktop conventions.
- Avoid unnecessary shortcut conflicts.
- Keep related shortcuts logically grouped.
- Display shortcuts in menus, context menus, the Hint Panel, and tooltips where appropriate.
- Respect text-entry fields by disabling global shortcuts while typing.
- Allow future customization of shortcuts without changing the underlying command architecture.

---

# Current Planned Shortcuts

## General

Ctrl+N
New Project

Ctrl+O
Open Project

Ctrl+S
Save

Ctrl+Shift+S
Save As

Ctrl+Z
Undo

Ctrl+Shift+Z
Redo

Ctrl+C
Copy

Ctrl+V
Paste

Ctrl+X
Cut

Delete
Delete Selection

Escape
Clear Selection

---

## Transport

Space
Play / Pause

Stop Button
Return playhead to the beginning (current temporary behavior)

---

## Workspace

F5
Playlist

F6
Channel Rack

F7
Piano Roll

F8
Browser

F9
Mixer

---

## Playlist

Ctrl+A
Select All Clips

Ctrl+D
Duplicate Selected Clips

---

# Future Shortcuts

Future shortcuts may include:

- Split
- Glue
- Quantize
- Nudge
- Zoom
- Grid options
- Piano Roll editing
- Mixer controls
- Browser navigation

---

# Future Philosophy

All shortcuts should trigger centralized application commands rather than directly manipulating UI components.

The long-term goal is for the same command system to support:

- Toolbar buttons
- Keyboard shortcuts
- Context menus
- Command Palette
- Macro recording
- Undo/Redo
- Collaboration operations
- Future scripting or automation

---

# Documentation

Cross-reference this note with:

- Workspace documentation
- Playlist documentation
- Piano Roll documentation
- Mixer documentation
- Overall design philosophy

This note is documentation only.

13.
# GroupMix Design Note

# Future Native Architecture Transition

## Vision

GroupMix may eventually move away from being a desktop WebView application while preserving the current visual direction and user experience.

The current React/Electron version should be treated as both a working prototype and a visual reference for the future native application.

The goal is not to throw away the look of GroupMix.

The goal is to make the underlying architecture more appropriate for a serious long-term DAW while keeping the interface familiar.

---

# Current Architecture

Current direction:

React UI

Electron desktop shell

Web Audio for early playback

WebSocket collaboration scaffold

This is useful for rapid iteration while the product shape is still changing.

The current interface is valuable and should not be discarded casually.

---

# Long-Term Direction

GroupMix should eventually separate:

UI

Project core

Audio engine

Collaboration engine

Persistence

Commands

The UI should be replaceable.

The core project, audio, and collaboration systems should become stable foundations.

---

# Migration Philosophy

Do not rewrite everything too early.

First, use React/Electron to:

- Prove the workflow
- Build the FL Studio-inspired layout
- Test the Playlist, Pattern List, Piano Roll, Mixer, and Browser concepts
- Validate keyboard shortcuts
- Explore collaboration UX

Once the interface and workflow stabilize, begin moving deeper systems out of the web layer.

---

# Suggested Migration Order

1.
Keep React/Electron for UI while GroupMix is still evolving.

2.
Separate the project model and command system from React components.

3.
Move audio processing out of Web Audio into a native audio engine.

4.
Keep the current UI as the visual reference.

5.
If needed, rebuild the UI in a native framework later.

---

# Native Audio Direction

The first serious native migration should likely be the audio engine rather than the UI.

Possible native audio directions:

JUCE

Rust audio engine

C++ custom engine

Hybrid Rust/C++ audio service

Native audio becomes important for:

- Lower latency
- MIDI devices
- Audio interfaces
- Recording
- Export/rendering
- Plugin hosting
- Native effects
- Future professional DAW behavior

---

# Native UI Possibilities

If GroupMix eventually stops using a WebView UI entirely, the existing look should be recreated in a native UI technology.

Possible options:

JUCE UI

Qt

Slint

egui

Iced

Custom renderer

The chosen framework should preserve:

- FL Studio-inspired density
- Top bar layout
- Browser
- Channel Rack
- Pattern List
- Playlist
- Piano Roll
- Mixer
- Dark theme
- Keyboard-focused workflow
- Collaboration presence concepts

---

# Visual Preservation

The current GroupMix interface should become the design source of truth.

Future native versions should keep:

- Layout proportions
- Panel hierarchy
- Color language
- Dense desktop feel
- Transport workflow
- Pattern/song workflow
- Playlist-centered arrangement style
- Familiar behavior for FL Studio users

The technology may change.

The user experience should remain recognizable.

---

# Architectural Rule

GroupMix UI is replaceable.

GroupMix project/audio/collaboration core is not.

Future implementation work should avoid locking important project logic directly inside UI components.

Commands should be centralized so they can be triggered by:

- UI controls
- Keyboard shortcuts
- Context menus
- Command Palette
- Collaboration operations
- Automation or scripting systems

---

# Design Philosophy

Do not migrate away from React/Electron just for purity.

Migrate only when the app needs capabilities that are difficult or limiting in the current WebView-based architecture.

The eventual goal is:

A native-feeling, professional, collaborative DAW that keeps the GroupMix look while gaining a deeper native audio and desktop foundation.
