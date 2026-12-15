# Proving straight (`proving-straight.html`)

Code `PS` · Priority **P0** (the showcase) · Five miles of straight, then about two miles of chicanes that tighten (fast esses, a medium chicane, two tight ones, a sweeper) · Starts on the Queen City pit straight, then runs through Piedmont woods

**Status:** the showcase mode. The first stretch uses the full Queen City V4 kit and Meshy props (`buildQueenCity`, `buildQCProps`); the rest is woodland (`GPOverlook.woodland`) with the Piedmont tree mix. Mapping: proving station `s = 420 - QC east metres`, grandstand on the right, pit road on the left (`README.txt`).

## Venue character

Leave the stadium behind and it turns into a manufacturer's high-speed test road cut through pine and oak: a measured straight with mile markers and speed traps, then a technical chicane section with tyre walls and marshal posts. It should feel like a private test facility, quieter and more industrial than race day: timing equipment, cones, a lone camera tower, and the Queen City floodlights shrinking in the mirror.

Palette: Queen City navy and safety yellow at the stadium end, then 747 test-facility white, graphite and signal orange on the timing equipment.

## Reuse

- Everything Queen City has (kit modules, V01 to V06, podium, media center, gantry), as today.
- Shared kit: SH01 tyre stacks and SH02 marshal posts in the chicanes, SH03 camera tower at the sweeper, SH-C02 braking boards before each chicane, SH-C03 corner numbers.
- Queen City crowd and sky (QC-C01, QC-S01 to S05) once they exist.

## New assets

| ID | Asset | Type | Source path (meshy-studio) | Game path | Plugs in | Spec |
|---|---|---|---|---|---|---|
| PS01 | Speed trap timing gantry | 3D Meshy | `C_Venues/PS_Proving_Straight/02_Meshy_Props/PS01_Speed_Trap_Gantry/` | `venues/proving-straight/props.js` key `PS01` | Placed at miles 1, 3 and 5; the speed readout already exists in the HUD, this is the physical marker | 6 m tall, 16 m span, slim truss, two sensor heads, blank panel for a speed card; `target_faces` 8,000 |
| PS02 | Timing and telemetry hut | 3D Meshy | `.../PS02_Telemetry_Hut/` | same, key `PS02` | Beside each speed trap and at the end of the straight | 3 m tall portable cabin with antenna mast and satellite dish; 8,000 |
| PS-C01 | Mile marker boards 1 to 5 | 2D card | `.../03_Cards/PS-C01_Mile_Markers.png` | `venues/proving-straight/cards/mile-<n>.webp` | Every mile on the right verge | 256 x 512 each, 747 white on graphite |
| PS-C02 | Speed trap sign set | 2D card | `.../03_Cards/PS-C02_Speed_Trap.png` | `.../cards/speed-trap.webp` | On PS01's panel and 200 m before it | 1024 x 384 |
| PS-C03 | 747 Proving Ground billboard set (two designs) | 2D card | `.../03_Cards/PS-C03_Proving_Ground_<1-2>.png` | `.../cards/proving-<1-2>.webp` | Where the woods open at the chicane entry | 1024 x 384, fictional 747 facility branding |

## Vegetation and ground

Keep the Piedmont mix (pine, white oak, red maple, river birch, Meshy oak, wax myrtle, inkberry, broomsedge). Add a few gaps where the woods open onto a field so the long straight has rhythm: use `veg/grass-rough-verge.jpg` with the purple plume grass.

## Research topics

- Real manufacturer proving grounds (high-speed straights and handling tracks): timing equipment, signage, how sparse the trackside furniture is.
- How speed traps and timing lines are marked on test roads.

## Done when

- Speed traps and mile markers show along the five miles; the chicanes have tyre walls and marshal posts from the shared kit.
- Runs on the Hover Deck without dropping frames below the current build.
