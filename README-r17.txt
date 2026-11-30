jerm747.games — update r17 (on top of R7, commit 48ed51c). Includes everything from r8 to r16.

Extract into the repo root (the folder that holds jerm747-games/), then:
  cd jerm747-games && npm run build
Upload dist/ to GoDaddy as usual, then commit. This one changes React source
(src/Arcade.jsx, src/Visor.jsx), so the build step is required.

New: 747 Pocket game switcher
- With the Pocket on, press and hold the Pocket's body (the plastic, not a button or the screen)
  for about half a second. It glows slightly while you hold. Also: HUD > 747 Pocket Player >
  Game switcher (handy with a controller).
- Every open game shows as its own Pocket in its finish, with that game's art on the screen.
  Swipe left/right (dots along the bottom), tap the centered Pocket to jump back in where you left
  off. The last card, "New game", opens the Game launcher. ✕, swipe down, Esc or B closes it and
  your game resumes.
- Controller: d-pad/left stick to browse, A to play, B to close. Keyboard: arrows, Enter, Esc.
- Needs Preserve game state. If it's off, holding shows a short explanation with "Turn it on".
- A game that can't be kept in memory is marked "restarts if you leave" on its card.
- Files: pocket/pocket-switcher.js (new), pocket/themes/blank/*.webp (new, the Pocket renders
  used on the cards), pocket/pocket.js (hold gesture), arcade-hud (Game switcher row; the HUD can
  open straight to the Game launcher), src/Arcade.jsx + src/Visor.jsx (game list and switching). pocket-switcher.js is ?v=3.

Game switcher: New game picker
- The New game card now opens "Pick a game": every game as a scrolling grid of small Pockets, each
  in its Game default finish with that game's art on the screen. Tap one to play. ‹, Esc or B goes
  back to Open games. Controller: arrows/stick to move, A to play.
- Holding the Pocket now also works while the Pocket pause menu (START) is open; the menu closes
  and the switcher opens.
- Long-pressing the Pocket or the switcher no longer brings up the browser's menu ("Open in new
  tab", "Download image") or selects text. pocket-switcher.js ?v=5, pocket.js ?v=223.

Nova Swarm A.R.C. (projects/nova-swarm/index.html)
- Story intro waits for you: it no longer skips itself after a few seconds, and tapping the picture
  moves to the next line instead of skipping everything. Only Skip skips. The bridge dialogue fits
  the Pocket screen with the crew art showing; Skip moves to the top corner during dialogue. If you
  read it all, the lines aren't repeated as radio chatter in the game.
- Signal acquired: after each swarm wave the star appears; line up under it (or wait 8 s) and the
  fighter lifts off toward it, the camera closes in, and a flash carries you into the 3D corridor.
- Level break after each corridor: Level N clear, score, time to clear, total flight time, ships
  left, and five level pips. Progress is saved; "Next · Level N" (A / Enter) keeps going,
  "Save & quit" (B) returns to the title.
- Title screen: Continue (Level N · score · time) picks up a saved run. Start begins a new one.
- G-47 landing shows final score and total flight time.
- The Level 1/5 pill is now small and tucked at the very top, and hidden during 3D corridors.

Game Music: Pearl White Pocket
- The player's deck is a Pearl White 747 Pocket built from your approved render: slim amber-lit
  L/R shoulders (Prev / Next), a polished chrome-and-gold rim, a lit, textured screen bezel,
  the glowing cassette with reels that spin while music plays, a status bar (track name and
  level meter), the JERM747 GAME MUSIC logo, clocktower and jet decals (edges cleaned up).
- Controls use the Pocket's own parts: the approved D-pad on an amber-lit ring, and the
  chrome-ringed convex face buttons: Y Repeat, X Shuffle, B Stop, A Play/Pause.
- Picking songs: D-pad up/down browses the song list. The screen shows the song number, title and
  length in amber and the row lights up in the list; A plays it ("Play this"). Browsing ends after
  5 seconds. Left/right skip 10 s back/forward. Tapping a song in the list still plays it.
- Rewind/fast-forward are a mirrored pair of slanted pills, and the speakers are mirrored wings
  with chrome-gold trim whose outer corners follow the body's rounded bottom. Face-button rings
  are thinner, and the arc inside the D-pad well is softened. Their holes glow amber and swell with the music; the hangar light and cassette glow
  pulse too. (If the browser won't share levels, a gentle beat plays instead.)
- Songs on the screen: tap the cassette or the ☰ button on the status bar and the screen flips
  to a scrolling song list (number, title, length; the playing song in amber). D-pad up/down moves
  the highlight, A or a tap plays it. Tap ☰ again for the cassette.
- The Pocket stays put: in portrait (and on desktop) the page no longer scrolls. The full list,
  My Music and Load live in a sheet that slides up from the "▲ All songs · My Music" button under
  the Pocket; swipe it down, tap ✕ or press Esc to close. Phone landscape keeps its side list.
- Seek bar, volume, EQ and Punch stay under the Pocket and work as before. The big banner image
  above the deck is hidden so the handheld leads (one line in pearl-pocket.css to bring it back).
- Files (projects/sound-test): index.html, pearl-pocket.css, pearl-pocket.js, pearl-white/ art
  pieces cut from your render (cassette, jet, tower, hangar, logo). pearl-white.css is no longer
  linked.
- In the game switcher, Game Music's card is this handheld (pearl-white/switcher-card.webp).

Finish updates
- Brushed Aluminum, Black Steel, Satin Gold and Chess: your new styles and grain textures
  (aluminum-grain.webp, walnut-grain.webp). Chess keeps the thin board strip under Select/Start.
  Their thumbnails and Pocket Player page images are refreshed. Theme stylesheet now ?v=7.

From r8
- Game default: Returnity opens in Returnity Violet; Encore keeps Returnity Edition (orange).
- 747 GP ride select keeps the car clear on the Pocket screen, phone landscape and laptops.

pocket.js is now ?v=221.
