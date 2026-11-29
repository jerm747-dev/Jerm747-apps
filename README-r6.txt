jerm747.games — update r6: Pocket Player theme pack (on top of commit 0a0f54e, R5)

Extract into the repo root (the folder that holds jerm747-games/), then:
  cd jerm747-games && npm run build
Upload dist/ to GoDaddy as usual (include the new pocket/themes/, pocket/theme-pack/
and pocket-player/handheld-*.webp files), then commit.

What's in it
- 12 new Pocket finishes (18 in all): Brushed Aluminum, Black Steel, Big Bowl Smash,
  Inkwave, 747 GP, Chess, Satin Gold, Frosted Translucent Smoke, Chameleon, Kiwi Green,
  Pocket Blue, Dandelion Yellow. Styles in pocket/pocket-theme-pack.css (?v=6) with art
  in pocket/theme-pack/. The six existing finishes are unchanged.
- Final fixes on top of the last pack: 747 GP flag centered in the face buttons (portrait),
  brighter Big Bowl Smash stamp, smaller Inkwave fern, thinner Chess strip under Select/Start.
- In-game Theme picker: HUD > 747 Pocket Player > Theme picker opens a grid of small
  previews of every finish. Tap one and the game resumes in that finish. Back returns to
  the Pocket menu. The quick Theme row still steps through finishes one tap at a time.
- Pocket Player page: the finish pills are now an 18-tile grid of mini Pockets that switches
  the big hero Pocket; a "Play <game>" link follows the selected finish (hidden if that
  game isn't in the catalog). "New" stickers on the 12 new finishes only.
- New: pocket/themes/<finish>.webp thumbnails (used by both pickers) and
  pocket-player/handheld-<finish>.webp hero renders for the 12 new finishes.
- pocket.js now ?v=217; it also exposes gameDefault() and thumbnail() for the pickers.

Not covered: the Android app (Jerm747-Arcade) and the Returnity site on jerm747.dev
have their own copies of pocket.js and still have the original six finishes.
