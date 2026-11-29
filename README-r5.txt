jerm747.games — update r5 (on top of commit 4d72dd6)

Extract into the repo root (the folder that holds jerm747-games/), then:
  cd jerm747-games && npm run build
Upload dist/ to GoDaddy as usual (include the new assets/ folders and the .htaccess files), then commit.

What's in it
- Pocket: Redleaf runs in the Pocket player (no side-loaded player) and fills the whole screen.
- Pocket: games that can draw to any shape now fill the Pocket screen instead of a 16:9 strip
  (Redleaf, 747 GP, Wave Run, Destination Chess, Nova Swarm, GS Fighter 2 & 3, Get Down).
- Pocket: Wave Run (and Flight Control Deck) default to the joystick; the setting is remembered per game.
- Red Pocket: joystick styled like Redleaf's.
- Get Down + GS Fighter 2: fights take the Pocket controller; on-screen fight controls hidden in the Pocket.
- Get Down select: big fighter cards, scrolls, logo back as an overlay; pick your fighter (A),
  then the opponent (A), START to fight; B steps back; Select opens the extra options.
- GS Fighter 2: Start launches from the match-ready screen.
- Nova Swarm: Start skips the intro movie and starts the run; no touch controls on the title.
- Nova Swarm, Destination Chess, Redleaf: built-in art moved to assets/ files so the pages are
  small (the big single pages were the likely cause of the GoDaddy 500).
- Caching: .html/.js/.css are now re-checked on every visit (root .htaccess), so uploads show up
  without a hard refresh; split-out art stays cached long-term. pocket.js is now ?v=216.

If Destination Chess still shows 500 after upload: check the folder is 755 and files 644,
and look at cPanel > Metrics > Errors for the exact reason.
