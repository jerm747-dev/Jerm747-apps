# 747 GP track art spec

One file per venue that lists what each track needs to look as finished as Queen City and the proving straight, where every piece of art lands, and how it gets into the game.

The pipeline is the one Queen City went through:

1. **List.** The track file in this folder (character, style, prop list, research topics).
2. **Concept images.** Drawn from the list, saved under the venue's folder in `meshy-studio`.
3. **3D.** Meshy runs the props marked 3D (cloud queue or Meshy Studio).
4. **Props in the game.** Packed and placed by the venue loader in `747gp/venues/<trackId>/`.

For one checklist of every 2D drawing across all venues, see [../art-batch-01.md](../art-batch-01.md).

Start with [pipeline.md](pipeline.md) (folders, file names, formats, sizes, and the code each asset plugs into), then [shared-kit.md](shared-kit.md) (what every track can reuse, and the few new shared props), then the track file.

## Tracks and priority

Priority weighs how often a track is seen, how much it can reuse, and how much it shows off. P0 is first.

| Pri | Track (game id) | File | Type | Inspired by | Reuse | New 3D | New 2D |
|---|---|---|---|---|---|---|---|
| P0 | Queen City Motor Speedway (`charlotte`) | [queen-city.md](queen-city.md) | Oval | Charlotte Motor Speedway, Concord NC | Kit owner | 0 | 8 (crowd, sky) |
| P0 | Proving straight (`proving-straight.html`) | [proving-straight.md](proving-straight.md) | Showcase straight | Queen City pit straight + Piedmont woods | Full QC kit | 2 | 3 |
| P0 | Shared kit | [shared-kit.md](shared-kit.md) | All | | | 6 + 5 kit | 8 + 3 sky |
| P1 | 747 Test Circuit (`test`) | [747-test-circuit.md](747-test-circuit.md) | Road | Fictional 747 proving ground | High | 5 + 1 kit | 7 |
| P1 | Piedmont Run (`vir`) | [piedmont-run.md](piedmont-run.md) | Road | Virginia International Raceway, Alton VA | High | 5 + 1 kit | 6 |
| P2 | Peachline Speedway (`atlanta`) | [peachline.md](peachline.md) | Oval | Atlanta Motor Speedway, Hampton GA | Very high | 3 | 6 |
| P2 | Coatl Canyon Raceway (`coatl_canyon`) | [coatl-canyon.md](coatl-canyon.md) | Road | Fictional central-Mexican canyon | Medium | 6 + 1 kit | 7 |
| P2 | Glenhaven Circuit (`watkins_glen`) | [glenhaven.md](glenhaven.md) | Road | Watkins Glen International, NY | High | 4 | 7 |
| P2 | Coquina Speedway (`daytona`) | [coquina.md](coquina.md) | Oval | Daytona International Speedway, FL | High | 5 | 7 |
| P3 | Crown Valley Motor Club (`monticello`) | [crown-valley.md](crown-valley.md) | Road | Monticello Motor Club, NY | Medium | 5 + 2 kit | 5 |
| P3 | Kasumi Circuit (`suzuka`) | [kasumi.md](kasumi.md) | Road | Suzuka Circuit, Mie, Japan | Medium | 6 + 1 kit | 7 |
| P3 | Duas Represas (`interlagos`) | [duas-represas.md](duas-represas.md) | Road | Interlagos, São Paulo, Brazil | Medium | 6 | 7 |
| P4 | Morava Ring (`brno`) | [morava-ring.md](morava-ring.md) | Road | Masaryk Circuit, Brno, Czechia | Medium | 5 + 1 kit | 6 |
| P4 | Burgwald Ring (`nordschleife`) | [burgwald-ring.md](burgwald-ring.md) | Road, 20 km | Nürburgring Nordschleife, Eifel, Germany | Medium | 6 + 2 kit | 9 |
| with base | Dirt: 747 Clay Short, Coatl Canyon Reverse, Piedmont Red Clay | [dirt-tracks.md](dirt-tracks.md) | Dirt | Their base road tracks | Very high | 3 | 4 |

"Kit" means a hand-modelled OBJ module (long or repeating structures), not Meshy. Counts are first-pass estimates for planning Meshy credits and drawing time, not limits.

### Why this order

- **P0** finishes what is already the showcase. Queen City is missing its crowd cards and sky domes (`04_Crowd` and `06_Sky` never made it into either repo), and a small shared kit plus the venue loader make every later track cheaper.
- **P1** are the two tracks players see most: the 747 Test Circuit is the default road track and the base of 747 Clay Short, and Piedmont Run shares the Piedmont tree set the proving straight already uses and is the base of Piedmont Red Clay.
- **P2** are the next cheapest per result: Peachline is almost all Queen City kit with a new palette, Coatl Canyon already has a hand-tuned look to build on, and Glenhaven and Coquina are American venues the existing vegetation and kit mostly cover.
- **P3 and P4** need the most new research and new species (Japanese, Brazilian, Central European). Burgwald Ring is last because at 20 km it needs the most placement work.
- **Dirt tracks** ride along with their base track: do 747 Clay Short right after the 747 Test Circuit, and so on. Mud is not in the game yet, so dirt work is trees, fencing and paddock only.

## Rules that apply to every track

- **Fictional names and marks only.** Real circuits are inspiration for layout, landscape and architecture. Never copy a real track's logo, sponsor, signage wording or a trademarked building (for example the Suzuka ferris wheel's exact design). Skylines are silhouettes composed for the game, not surveys.
- **Reuse first, restyle second, model new last.** A Queen City module with a new palette counts as reuse. See [shared-kit.md](shared-kit.md).
- **Each venue gets its own look.** Every track file has a palette, a signature landmark and a vegetation set that no other track uses in the same mix.
- **Phones first.** Budgets in [pipeline.md](pipeline.md) are set so a venue loads on a phone through the 747 Hover Deck (app limit 75 MB for the whole game).
- **Dirt has no mud yet.** Dirt venues can get trees, fences and paddock props, but nothing that depends on mud.

## Status

Update this table as each venue moves through the pipeline.

| Track | List | Concepts | 3D | In game |
|---|---|---|---|---|
| [Queen City](queen-city.md) | done | crowd and sky masters pending | tunnel needs pass 2 | Race garage kit + selected Meshy props, shared procedural spectators. Mobile review pending |
| [747 Test Circuit](747-test-circuit.md) | done | airfield layout under review | TC01-05 built | Meshy tower, fin, radar, windsocks and fuel bowsers (`venues/test/props.js`); hangars and runway still blocks |
| [Piedmont Run](piedmont-run.md) | done | estate layout under review | PR01-05 built | Meshy lodge, barn, silos, hay bales and giant oak (`venues/vir/props.js`); fences still blocks |
| Proving straight | done | done | done | yes, plus PS01 speed trap gantries (miles 1, 3, 4.5) and PS02 telemetry huts (`venues/proving-straight/props.js`) |
| [Peachline](peachline.md) | done | | PL01-03 built | Ticket gate, three turn-one condos, water tower (`venues/atlanta/props.js`) |
| [Coatl Canyon](coatl-canyon.md) | done | | CC01-06 built | Hacienda, gateway, food stalls, serpent, boulders, two pinnacles (`venues/coatl_canyon/props.js`) |
| [Glenhaven](glenhaven.md) | done | | GH01-04 built | Timing tower, two viewing platforms, three campsites, stone bridge (`venues/watkins_glen/props.js`) |
| [Coquina](coquina.md) | done | | CQ01-05 built (CQ03 v2 redo) | Monument, fan stage, tiki bars, four marshal towers, dock with pontoon boat (no lake yet, it sits on the infield grass) |
| [Crown Valley](crown-valley.md) | done | | CV01-05 built | Clubhouse, gatehouse, instructor tower, helipad, pavilion (`venues/monticello/props.js`) |
| [Kasumi](kasumi.md) | done | | KC01-06 built | Ferris wheel and coaster by the main straight, control tower, vending rows, lantern garden, two farmhouses. Wheel doesn't turn yet |
| [Duas Represas](duas-represas.md) | done | | DR01-06 built | Big screen, vendor carts, five hillside housing clusters, ring of seven apartment blocks, two radio masts, and five Queen City covered grandstand modules (venue colours) with the DR06 canopy on top |
| [Morava Ring](morava-ring.md) | done | | MR01-05 built | Control tower, three transporters, two beer gardens, chapel, lookout tower |
| [Burgwald Ring](burgwald-ring.md) | done | | BR01-06 built | Start building, castle ruin, six grill huts, eight high seats, two four-house villages, TV tower |
| [Dirt tracks](dirt-tracks.md) | done | | DT01-02 built, DT03 rejected | Hay bale walls and a water truck on all three; the flag stand stays a block (Meshy made a lookout tower) |
| Shared kit | this PR | | | |
| All other tracks | this PR | | | |
