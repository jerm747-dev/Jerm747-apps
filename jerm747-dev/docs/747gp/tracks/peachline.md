# Peachline Speedway (`atlanta`)

Code `PL` · Priority **P2** · Oval, 2,419 m, clockwise in game, flat in data (banking comes from the oval settings) · Inspired by Atlanta Motor Speedway, Hampton, Georgia (about 50 km south of downtown Atlanta)

**Status:** layout draft, procedural oval look (`buildStands`, generic crowd, procedural ridges).

## Venue character

Queen City's southern cousin: a fast quad-oval in red-clay Georgia countryside, ringed by loblolly pines and peach orchards. Hot, bright, hazy summer; races end in a big orange sunset. The stands are long and steep, there are condos on the outside of turn one, and on clear days the Atlanta skyline sits as a small grey cluster far to the north.

Palette: peach and cream on the stands, deep pine green, terracotta red clay, and a teal accent on signage. No navy and yellow.

Signature landmark: a peach-coloured water tower outside turn two (a classic round tank, not a peach-shaped one; that is a real landmark elsewhere).

## Reuse (this venue is mostly the Queen City kit)

- Kit: `Covered_Grandstand_18m` and `Glazed_Suite_18m` along the frontstretch, `Open_Bleachers_18m` in the turns, `Outer_Concrete_Wall_With_SAFER_Visual_6m`, `Catch_Fence_6m`, `Open_Garage_Bay_8m`, `Pit_Wall_6m`. Palette: `navy` to cream, `yellow` to peach.
- Props: V01 floodlights, V02 marshal booths, V03 race control, V04 scoring pylon, V05 and V06, podium, media center.
- Track paint: Queen City pit paint (`qc/*.png`) as is.
- Shared: SH04 concession stands, SH05 campers in the infield, SH-C01, SH-C05 fence banners, SH-C06 flags, SH-C07 parked cars.

## New assets

| ID | Asset | Type | Source path (under `meshy-studio/C_Venues/PL_Peachline/`) | Game path (under `venues/atlanta/`) | Plugs in | Spec |
|---|---|---|---|---|---|---|
| PL01 | Ticket gate entrance arch | 3D Meshy | `02_Meshy_Props/PL01_Ticket_Gate/` | `props.js` key `PL01` | Outside the frontstretch stands, seen on the pace lap | 10 m wide, 6 m tall, brick piers and steel arch, blank panel for a name card; 8,000 faces |
| PL02 | Water tower (peach) | 3D Meshy | `02_Meshy_Props/PL02_Water_Tower/` | key `PL02` | Outside turn two, 300 m out | 40 m tall, four legs, round tank, blank band for a town name card; 5,000 |
| PL03 | Turn-one condo block | 3D Meshy | `02_Meshy_Props/PL03_Condo_Block/` | key `PL03` | Outside turn one above the wall, three instances | 5-storey block with balconies facing the track; 10,000 |
| PL-C01 | Peachline billboard set (two) | 2D card | `03_Cards/PL-C01_Billboard_<1-2>.png` | `cards/billboard-<1-2>.webp` | Backstretch | 1024 x 384, fictional peach farm and soda brands |
| PL-C02 | Crowd atlas | 2D card | `03_Cards/PL-C02_Crowd_Atlas.png` | `cards/crowd.webp` | `qcFans()` | Peach, white, teal and red shirts, sun hats |
| PL-C03 | Water tower town name | 2D card | `03_Cards/PL-C03_Tower_Name.png` | `cards/tower-name.webp` | On PL02's band | 1024 x 128, fictional town name |
| PL-S01 | Sky dome, hot day | 2D sky | `04_Sky/PL-S01_Dome_Day.png` | `sky/dome-day.webp` | GPSky | Pale hazy blue, towering cumulus far off |
| PL-S02 | Sky dome, sunset | 2D sky | `04_Sky/PL-S02_Dome_Sunset.png` | `sky/dome-sunset.webp` | GPSky, Day to Dusk | Deep orange and pink |
| PL-S03 | Skyline panorama (near) | 2D skyline | `04_Sky/PL-S03_Skyline_Near.png` | `bg/skyline-near.webp` | `buildRidges()` near | Pine treeline all round; small Atlanta cluster in a 15 degree arc to the north, low and hazy |

## Vegetation and ground

Loblolly pine 0.6, white oak 0.15, red maple 0.1, plus a new **peach orchard tree** card (`veg/tree-peach-orchard.webp`, 3 to 5 m, planted in straight rows outside the backstretch). Shrubs: wax myrtle and inkberry. Use `ground/red-clay.jpg` from Piedmont Run (PR-G01) for bare patches in the infield and parking areas.

## Research topics

- Atlanta skyline as a far silhouette: which towers stand out, and how small it should be from the Hampton area (compose, don't trace).
- Georgia summer haze and sunset colours.
- Peach orchard spacing, tree height and shape.
- Small-town Georgia water towers and entrance gates at Southern speedways.

## Done when

- Without reading the name, a player can tell Peachline from Queen City by colour, the orchard rows, the water tower and the sunset.
