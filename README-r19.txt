jerm747.games — update r19 (cumulative: includes everything in r18, on top of 013fd94)

You don't need r18 first. Extract this zip into the repo root (the folder that holds jerm747-games/), then:
  cd jerm747-games && npm run build
Upload dist/ to GoDaddy as usual (also upload public/api/games.php if your host serves it from there), then commit.

Optional cleanup: these old 747 GP screenshots are no longer used and can be deleted:
  jerm747-games/public/projects/747GP/screenshots/dirt-4x4(.webp, -thumb.webp), dirt-moto(...), dirt-truck(...)

Wave Run: Wicked Splash preview (no more URL secrets)
- On the Wave Run game page, scroll to Packs. Tap "Coming soon" on the Wicked Splash card 5 times and it
  becomes "Play preview" on that device (remembered). "Hide preview" locks it again. Everyone else still sees
  Coming soon.
- The preview opens straight on Story: Pelican Dock with Drift and Cold Snap racing you, the place readout,
  the rivals on the minimap, and the finish order.
- Pack models: seated Riptide/Skim/Drift/Cold Snap riders, Thundercraft and other skis, checkered buoys,
  yellow lane balls, and the start gantry.
- Start lights: the gantry's own four lamps fill red on 3-2-1, all flash green on GO, then go dark.
- The new title screen, tour map, weather panels and volcano art are in story/art.
- The regular Wave Run is unchanged for everyone and is still called 747 Wave Run on the shelf.

Encore and CD Man on the Pocket Player
- CD Man launched from inside Encore now gets CD Man's buttons: A jump, B lift, X throw, L or R speed.
  Before, it kept Encore's layout, so R fired, X did nothing and B did nothing.
- Start goes straight to the game: it opens the modes, starts the mode you've highlighted (not always
  On the Block), and pauses and resumes the game itself.

747 GP 1.3.24 (from r18, plus race controls)
- Picking the Pocket Player in the menus turns it on. Calmer steering, the Pocket D-pad reads as a D-pad,
  even linear brakes, top speed down about 9%.
- Pocket race controls: analog stick and pressure pedals (slide higher for more), View on L. Slide-on pedals.
- New liveries without cyan, yellow or magenta, and new screenshots.

747 Pocket Player
- Slide between buttons without lifting your thumb. Shoulder buttons can sit below the screen
  (HUD > 747 Pocket Player > Shoulder buttons). 747 GP and Redleaf open with the joystick.
- A small one-time tip shows where to hide the on-screen controls.

Nova Swarm 0.5.3
- Fixes the two ships at G-47. The boss is about 2.6 times tougher, with three phases, escorts, a ring burst
  and a swoop. Spiral, zigzag and missile guns in Swarm mode.
- Save & quit is explained. The top bar is tidied: icons are one size, scores don't overlap, and it stays
  clear of the cabinet HUD. The story screens have a Back button. A wasp is added to level 3.

Pulse Runner 0.4.1
- Dive and crawl animations for Vanguard, Striker and Scout. Hold B after a dive to crawl under rifle fire.

Games site
- On the game page, Play / Share / Open in new tab sit right under the title (no more scrolling to find Play).
  Packs strip for add-ons like Wicked Splash.
