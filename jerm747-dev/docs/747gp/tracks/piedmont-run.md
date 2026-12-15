# Piedmont Run (`vir`)

Code `PR` · Priority **P1** · Road course, 5,420 m, about 14 turns, counter-clockwise, 32 m of elevation · Inspired by Virginia International Raceway, Alton, Virginia (Dan River valley, on the North Carolina line) · Base layout of the dirt track Piedmont Red Clay

**Status** — First playable art pass in 1.3.31. The lodge, red barn, paired silos, hay bales and spreading oak use instanced shapes. Two runs of three-board fencing follow the terrain. The smaller bleachers, hardwood mix and cleared pasture replace the generic stadium treatment.

### Next art review

- Check the porch from the start, the lone oak before the first long bend and the barn beyond the pasture. Pick the landmark that should dominate the back section.
- Prioritize PR01, PR02 and PR05 for final models. Finish the fence module, billboard and spectator art, late-afternoon sky, distant farmland and clay banks after the sight lines are approved.
- Adjust [estate placements](../../../public/sites/747-heavy/games/747gp/venues/vir/venue.json) independently of Piedmont Red Clay.

## Venue character

A country-estate road course in rolling Southern farmland: the track climbs and dips through hardwood woods and open pasture, past white plank horse fences, a red barn, round hay bales and a lodge with a deep porch where people watch from rocking chairs. Relaxed and green, golden in the late afternoon. Feels like a weekend at a club, not a stadium.

Palette: barn red, fence white, deep forest green, cream and weathered cedar. Signature landmark: a lone giant oak on the inside of a fast corner, plus the farmhouse lodge above the start straight.

## Reuse

- Kit: `Open_Bleachers_18m` (small stands only, no big grandstand), `Open_Garage_Bay_8m` as a single-storey pit row, `Pit_Wall_6m`. Palette: cream walls, barn-red trims.
- Props: V02 marshal booth at pit entry and exit, V05 and V06 in garages, podium.
- Shared: SH01 to SH06, SH-K01 Armco, SH-K02 footbridge (one), SH-K04 spectator fence, SH-C01 to SH-C03, SH-C07 parked cars on the hillside.
- Vegetation: the whole Queen City Piedmont set already fits this region.

## New assets

| ID | Asset | Type | Source path (under `meshy-studio/C_Venues/PR_Piedmont_Run/`) | Game path (under `venues/vir/`) | Plugs in | Spec |
|---|---|---|---|---|---|---|
| PR01 | Farmhouse lodge with porch | 3D Meshy | `02_Meshy_Props/PR01_Lodge/` | `props.js` key `PR01` | On the hill above the start straight | Two-storey white clapboard, wrap-around porch, metal roof, 14 x 10 m; 12,000 faces |
| PR02 | Red barn | 3D Meshy | `02_Meshy_Props/PR02_Red_Barn/` | key `PR02` | Pasture on the outside of the back section | Gambrel roof, 10 m tall; 8,000 |
| PR03 | Grain silo pair | 3D Meshy | `02_Meshy_Props/PR03_Silos/` | key `PR03` | Beside the barn | 16 m tall, galvanized; 5,000 |
| PR04 | Round hay bale group (five bales) | 3D Meshy | `02_Meshy_Props/PR04_Hay_Bales/` | key `PR04` | Scattered in pastures, instanced | 1.5 m bales; 3,000 |
| PR05 | Landmark giant oak | 3D Meshy | `02_Meshy_Props/PR05_Giant_Oak/` | key `PR05` | One, inside the fast corner the lap is remembered by | 22 m wide crown; 15,000 faces, the only 3D tree; the cards cover the rest |
| PR-K01 | White plank horse fence | Kit module (OBJ) | `06_Kit/PR-K01_Plank_Fence_4m.obj` | `venues/vir/kit.js` | Along pasture edges, hundreds of metres | 4 m, 1.3 m tall, three boards |
| PR-C01 | Country billboard set (two: feed store, BBQ) | 2D card | `03_Cards/PR-C01_Billboard_<1-2>.png` | `cards/billboard-<1-2>.webp` | Start straight and the long back straight | 1024 x 384, fictional |
| PR-C02 | Crowd atlas | 2D card | `03_Cards/PR-C02_Crowd_Atlas.png` | `cards/crowd.webp` | `qcFans()` at the small stands | Casual: caps, plaid, sundresses |
| PR-S01 | Sky dome, late afternoon | 2D sky | `04_Sky/PR-S01_Dome_Afternoon.png` | `sky/dome-day.webp` | GPSky | Warm, soft cumulus, golden haze |
| PR-S02 | Farmland panorama (near) | 2D skyline | `04_Sky/PR-S02_Farmland_Near.png` | `bg/skyline-near.webp` | `buildRidges()` near | Pasture, tree lines, a far farmhouse and silo, no city |
| PR-S03 | Hills (far) | 2D skyline | `04_Sky/PR-S03_Hills_Far.png` | `bg/skyline-far.webp` | `buildRidges()` far | Gentle blue ridges |
| PR-G01 | Red clay bank | Ground | `05_Ground/PR-G01_Red_Clay.png` | `ground/red-clay.jpg` | Cut banks and farm tracks; shared with Piedmont Red Clay | 1024 seamless |

## Vegetation and ground

Hardwood-heavy Piedmont: white oak 0.3, Meshy oak 0.15, red maple 0.2, loblolly pine 0.25, river birch 0.1. Shrubs: sumac 0.3, wax myrtle 0.3, inkberry 0.2, broomsedge 0.2. Open pasture between groves (use `grass-rough-verge` and the plume grass), mown grass only at the paddock.

## Research topics

- The Dan River valley and Southside Virginia landscape: farm buildings, pasture, hardwood mix, how the hills roll.
- Southern farmhouse and lodge architecture (porches, metal roofs, clapboard).
- Horse-country fencing styles and colours.
- How club-style road courses handle spectators (hillside parking, small stands, porches).

## Done when

- The lodge, barn, fences and giant oak read from the track; no Queen City navy and yellow anywhere.
- Piedmont Red Clay (see [dirt-tracks.md](dirt-tracks.md)) can reuse all of it.
