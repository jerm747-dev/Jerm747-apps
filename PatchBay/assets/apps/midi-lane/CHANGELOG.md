# MIDI Lane changelog

Version lives in `js/model.js` (`VERSION`). Bump it there and add an entry here.

## 1.1 — 2026-12-08
- MIDI In: every track has an In switch beside Out. Tracks with In on play their own sound (Avionyx or Drumway) when you play your keyboard or pads, on the main screen. Turn it on for a keys and a drum track to layer both. Keys tracks start with In on. The MIDI sheet picks the input device.
- MIDI reconnects by itself on start once it has worked in that browser.
- Fixed notes dropping out after about 27 notes of live playing: a held key kept its voice booked for 30 seconds after you let go, and the synth stopped at 28. Voices now free up when they finish, and when all 32 are busy the oldest gives way instead of the new note going silent.
- Record screen: Overdub switch (hear the track's own notes while you record over it), Loop for Take mode (the bars repeat and every pass layers on), Add a layer after a take, and Undo / Redo for takes and layers.
- Fixed the Stop button covering the top of the Record screen while recording.
- Library in the File sheet, kept in this browser: Save to library (named projects, save again to update), Restore points (automatic snapshots every few minutes and before New / Open / Demo), and Exports (every MIDI, MP3 and project file you export, ready to download again).

## 1.0 — 2026-11-22
First release.
- Rhythm Lane (black step-key panel) and Key Lane (piano roll), sharing one view; up to 16 tracks, one colour per MIDI channel, Drum switch for channel 10
- Draw / Select, box select and group drag, snap 1/4 to 1/64 (off = 1/128), Quantize and Half Quantize, beat shift, Dup, octave, Clear
- Auto view, pinch zoom, scroll strip, full-screen lane with a per-note velocity lane
- Avionyx (3-osc FM keys synth) and Drumway (909-style drum synth), each through Black Box (tape) and 747 Drive, in fold-out racks
- Playback to the built-in sounds and USB MIDI out at once
- Record screen: take or free, click, count-in, play-along, review, send all or part of a take to a lane
- Live: MIDI routing board with routes, channel remap, test notes, monitor, presets, loop guard
- Files: .mlane projects (JSON), MIDI import with channel-to-track mapping, MIDI and MP3 export
