Patch Bay update · 2026-12-08 · MIDI Lane 1.1 · Beat Room 1.1.1 · Vox Lane 0.5.0

UPLOAD
Extract into the jerm747.dev web root (the folder that holds index.html and apps/). Upload over the top.
After upload you can delete the old Beat Room files it replaces:
  apps/beat-room/assets/index-OELVGXBF.js, index-BX2m3sRZ.css,
  splash-boombox-D1LWaNXA.jpg, splash-boombox-wide-DhepDyD0.jpg
The same files are in the repo under PatchBay/assets/apps for the next APK build.

MIDI LANE 1.1
- MIDI In: each track has an In switch beside Out. In on = your keyboard plays that track's sound
  (Avionyx or Drumway) on the main screen. Turn it on for Keys and Drums to play both.
  Keys tracks start with In on. MIDI sheet: pick the input device. MIDI reconnects on start.
- Fixed notes dropping out after about 27 live notes (9 triads). Held keys kept their voice booked
  for 30 s after release and the synth capped at 28. Now voices free up when they finish, and the
  oldest gives way (32 voices) instead of a new note going silent.
- Record screen: Overdub (hear the track while you record over it), Loop (Take mode repeats the
  bars, every pass layers), Add a layer after a take, Undo / Redo for takes and layers.
- Fixed: the Stop button covered the top of the Record screen while recording.
- File > Library (kept in the browser): Save to library (named projects), Restore points
  (automatic every few minutes and before New / Open / Demo), Exports (re-download any
  MIDI / MP3 / project you exported).

BEAT ROOM 1.1.1
- Redo next to Undo in the synth note lane.
- Note lane playback no longer runs out of voices on busy parts (oldest note gives way);
  live keys go up to 24 voices.
- Built with esbuild here (no npm access in my workspace). Source changes are in
  Jerm747-BeatRoom/beat-room-source (and the two other beat-room-source copies), so a normal
  `npm run build` gives you the same thing.

VOX LANE 0.5.0
- Live notes while you sing: dashed boxes show the notes being heard, snapped to the grid,
  before you stop. A tuner ladder on the right shows your pitch, the note and cents, and lights
  the row you're on (teal = within 15 cents).
- Timing passes: (1) find every attack in the audio, (2) pitch notes as before, (3) move each
  note start onto its attack and split strong re-attacks, (4) remove the take's steady push/drag
  against the grid. Settings > Attack align (on). The marks under the lane are the attacks.
- Velocity: Steady (100%) or 3 levels from how loud you sang (Soft 25 / Medium 50 / Loud 100).
- Modes: Melody / Rhythm / Beatbox in the strip.
  Rhythm: sing, clap or tap; every hit lands on one note (cowbell by default).
  Beatbox: buh = kick, ch / psh / chat = snare, t / ts = hi-hat. Fix a hit with up/down, then
  Learn, and your own sounds sort that way next time. Rhythm and Beatbox export on channel 10.
- Key menu now has chords (maj, m, 7, maj7, m7, sus4, sus2): notes snap or latch to chord tones.
