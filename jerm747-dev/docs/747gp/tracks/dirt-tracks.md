# Dirt tracks (`test_dirt`, `coatl_dirt`, `piedmont_dirt`)

Code `DT` · Priority: each one follows its base road track · Defined in `747gp/dirt-tracks.js` (`GPDirt.tracks`)

| Game id | Name | Base track | Scale | Length | Notes |
|---|---|---|---|---|---|
| `test_dirt` | 747 Clay Short | `test` ([747-test-circuit.md](747-test-circuit.md)) | 0.56 | 2,091 m | Colour `#a06139` |
| `coatl_dirt` | Coatl Canyon Reverse | `coatl_canyon` ([coatl-canyon.md](coatl-canyon.md)) | 0.84 | 2,918 m | Runs the lap in reverse, start line fixed |
| `piedmont_dirt` | Piedmont Red Clay | `vir` ([piedmont-run.md](piedmont-run.md)) | 0.64 | 3,468 m | Colour `#984f32` |

**Status:** dirt tracks copy their base track's settings but drop stands, pit wall, corners and gravel zones (`race.html`, the `GPDirt.tracks` loop after `TRACK_ORDER`). **No mud yet**, so nothing here depends on mud, puddles or spray.

## Venue character

Each dirt track is its base venue's back lot on a race weekend for trucks and bikes: the same sky, skyline and woods, but no grandstands or pit building. Instead a grassroots paddock: pickups with trailers, a wooden flag stand, square hay bales as barriers, a water truck that preps the clay, banners zip-tied to the fence, and fans watching from tailgates.

Each keeps its base venue's style:

- **747 Clay Short:** the 747 airfield (windsocks, radar dome, white and orange) with orange clay.
- **Coatl Canyon Reverse:** canyon cliffs and cypress, ochre clay, papel picado on the paddock fence.
- **Piedmont Red Clay:** Southern farm (red barn, plank fences, round bales) with deep red clay.

## Reuse

- Everything far from the track from the base venue: sky dome, skyline panoramas, vegetation mix, landmarks beyond 100 m (control tower, radar, aqueduct, barn, silos, giant oak).
- Base venue props are placed by lap fraction `s`, so they line up on the scaled layout; their lateral `offset` must be multiplied by the dirt track's `scale`, or they will sit too far out. The venue loader should do this automatically when it loads a base venue for a dirt track.
- Shared: SH01 tyre stacks, SH05 campers, SH06 recovery truck, SH-C01, SH-C05 banners, SH-C07 parked cars.

## New assets (shared by all three dirt tracks)

| ID | Asset | Type | Source path (under `meshy-studio/C_Venues/DT_Dirt/`) | Game path (under `venues/_dirt/`) | Plugs in | Spec |
|---|---|---|---|---|---|---|
| DT01 | Square hay bale barrier | 3D Meshy | `02_Meshy_Props/DT01_Hay_Bale_Wall/` | `props.js` key `DT01` | Outside of every turn, instanced in rows | Three bales stacked, 1.2 m tall x 2.4 m; 3,000 faces |
| DT02 | Water truck | 3D Meshy | `02_Meshy_Props/DT02_Water_Truck/` | key `DT02` | Parked by the paddock entrance | Tank truck with spray bar, plain paint; 8,000 |
| DT03 | Wooden flag stand | 3D Meshy | `02_Meshy_Props/DT03_Flag_Stand/` | key `DT03` | Start line, outside | 5 m timber tower with flag rack; 4,000 |
| DT-C01 | Fence banner set (three) | 2D card | `03_Cards/DT-C01_Fence_Banners.png` | `cards/banners.webp` | Zip-tied to the paddock and start fence | 1024 x 128 each, fictional local sponsors (tyre shop, diner, feed store) |
| DT-C02 | Tailgate crowd | 2D card | `03_Cards/DT-C02_Tailgate_Crowd.png` | `cards/tailgate-crowd.webp` | Row of pickups along the main straight | 1024 x 256 alpha, two frames, people standing in and around pickup beds |
| DT-C03 | Paddock pickup and trailer field | 2D card | `03_Cards/DT-C03_Paddock_Field.png` | `cards/paddock.webp` | Beyond 80 m on the paddock side | 2048 x 256 strip |
| DT-G01 | Dry packed clay verge | Ground | `05_Ground/DT-G01_Packed_Clay.png` | `ground/packed-clay.jpg` | Paddock and verges (tinted per track colour) | 1024 seamless, dry, tyre tracks, no puddles |

Per-track touches use the base venue's cards (papel picado for Coatl, plank fences for Piedmont, windsocks for 747) rather than new art.

## Vegetation

Same mix as the base track. Thin the trees inside 40 m of the track so the paddock has room, and add broomsedge and purple plumes along the fences.

## Research topics

- Grassroots dirt-track and short-course truck racing: paddock layout, barriers, how fans watch.
- Track-prep water trucks and flag stands.

## Done when

- Each dirt track reads as its base venue at first glance, with a paddock that says dirt racing, and nothing needs mud.
