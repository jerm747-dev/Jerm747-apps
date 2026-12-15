# Kasumi Circuit (`suzuka`)

Code `KC` · Priority **P3** · Road course, 5,650 m, clockwise, 40 m of elevation, figure-eight with a crossover · Inspired by Suzuka Circuit, Mie Prefecture, Japan (near Ise Bay, under the Suzuka mountains) · *Kasumi* means mist or haze

**Status:** layout draft, default procedural look. The figure-eight crossover needs a bridge where the lap passes over itself (check that the layout's elevation already separates the two levels).

## Venue character

A precise, immaculate circuit set among rice paddies, tea fields and dark cedar hills, with an amusement park on the infield edge whose Ferris wheel turns above the stands. Morning mist lifts off the paddies (the name). Industrial chimneys with red and white bands stand by the bay on the horizon. Everything is tidy: crisp kerbs, clean white and red grandstands, rows of vertical team banners, vending machines behind every stand.

Palette: white, signal red, deep cedar green, paddy green and gold, with a warm grey for concrete.

Signature landmarks: the crossover bridge (track over track) and the Ferris wheel (a generic design, not a copy of the real one).

## Reuse

- Kit: `Covered_Grandstand_18m` and `Glazed_Suite_18m` on the main straight (palette white and red), `Open_Bleachers_18m` at the esses and hairpin, `Open_Garage_Bay_8m` stacked as SH-K05, `Pit_Wall_6m`, `Catch_Fence_6m` at the grandstands.
- Props: V02, V05, V06, podium, media center.
- Shared: SH01 to SH04, SH06, SH-K01, SH-K02, SH-K03 foam barriers, SH-C02, SH-C03, SH-C06.

## New assets

| ID | Asset | Type | Source path (under `meshy-studio/C_Venues/KC_Kasumi/`) | Game path (under `venues/suzuka/`) | Plugs in | Spec |
|---|---|---|---|---|---|---|
| KC01 | Ferris wheel | 3D Meshy | `02_Meshy_Props/KC01_Ferris_Wheel/` | `props.js` key `KC01` | Amusement park beside the main straight; rotate the wheel part slowly in `venueFrame()` | 50 m tall, white spokes, coloured gondolas; 12,000 faces |
| KC02 | Roller coaster section | 3D Meshy | `02_Meshy_Props/KC02_Coaster/` | key `KC02` | Behind the Ferris wheel | 30 m lift hill and loop; 10,000 |
| KC03 | Race control tower | 3D Meshy | `02_Meshy_Props/KC03_Control_Tower/` | key `KC03` | Above the pit building | 6 storeys, red and white panels, glazed top; 12,000 |
| KC04 | Vending machine row | 3D Meshy | `02_Meshy_Props/KC04_Vending_Row/` | key `KC04` | Behind every stand, instanced | Four machines, 2 m tall; 3,000 |
| KC05 | Stone lantern garden set | 3D Meshy | `02_Meshy_Props/KC05_Lantern_Garden/` | key `KC05` | Hospitality garden behind the paddock | Two stone lanterns, rocks, pruned pine; 6,000 |
| KC06 | Farmhouse (tiled roof) | 3D Meshy | `02_Meshy_Props/KC06_Farmhouse/` | key `KC06` | Among the paddies outside the back of the lap | Traditional tiled hip roof, 12 m; 8,000 |
| KC-K01 | Crossover bridge | Kit module (OBJ) | `06_Kit/KC-K01_Crossover_Bridge.obj` | `venues/suzuka/kit.js` | Where the lap crosses itself | Concrete deck for the upper road plus abutments, sized from the layout's crossing; banner panel on both faces |
| KC-C01 | Billboard set (two) | 2D card | `03_Cards/KC-C01_Billboard_<1-2>.png` | `cards/billboard-<1-2>.webp` | Main straight, hairpin | 1024 x 384, fictional brands, Latin text only (no invented Japanese) |
| KC-C02 | Vertical banner flags (team colours) | 2D card | `03_Cards/KC-C02_Banners.png` | `cards/banners.webp` | Rows behind the stands and along the paddock | 256 x 1024 atlas of four designs |
| KC-C03 | Crowd atlas | 2D card | `03_Cards/KC-C03_Crowd_Atlas.png` | `cards/crowd.webp` | `qcFans()` | Team shirts, caps, small flags |
| KC-S01 | Sky dome, misty morning | 2D sky | `04_Sky/KC-S01_Dome_Morning.png` | `sky/dome-day.webp` | GPSky (raise fog near the paddies) | Soft pale sky, high thin cloud |
| KC-S02 | Paddies and bay panorama (near) | 2D skyline | `04_Sky/KC-S02_Paddies_Near.png` | `bg/skyline-near.webp` | `buildRidges()` near | Paddies, tea rows, cedar hills; banded factory chimneys in one 30 degree arc toward the bay |
| KC-S03 | Mountains (far) | 2D skyline | `04_Sky/KC-S03_Mountains_Far.png` | `bg/skyline-far.webp` | `buildRidges()` far | Steep blue-green range |
| KC-G01 | Rice paddy ground | Ground | `05_Ground/KC-G01_Paddy.png` | `ground/paddy.jpg` | Fields beyond the run-off | 1024 seamless, green rows with water glints |

## Vegetation and ground

New `tree-japanese-cedar` 0.45 on the hills, new `tree-japanese-black-pine` 0.25 around the paddock and gardens, white oak 0.15 (as a stand-in for evergreen oak), new `tree-cherry-blossom` 0.15 (optional spring variant; leave out for an autumn race). Shrubs: inkberry 0.5 (clipped look), broomsedge 0.5. Perfectly mown run-off grass.

## Research topics

- Mie Prefecture landscape: paddies, tea fields, cedar plantations, the Suzuka mountain range.
- Ise Bay industrial skyline (Yokkaichi area chimneys) as a silhouette.
- Japanese circuit grandstand and paddock style; vertical banner flags (nobori).
- Traditional farmhouse roofs and stone garden lanterns.

## Done when

- The crossover bridge works in the race (cars pass under it), the Ferris wheel turns, and the paddies and cedar make the venue read as Japan.
