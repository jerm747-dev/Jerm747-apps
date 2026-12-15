# Coatl Canyon Raceway (`coatl_canyon`)

Code `CC` · Priority **P2** · Road course, 3,478 m, 11 turns, clockwise, 66 m of elevation · Fictional, inspired by the canyons and pine-oak highlands of central Mexico · Named corners: Tollan Hairpin, Jaguar Esses, Sun Climb, Serpent Drop, Obsidian Bend, Last Feather · Base layout of the dirt track Coatl Canyon Reverse

**Status:** prototype with a hand-tuned look in `race.html` (golden grass tint, oak-heavy flora, 2,600 trees). `TRACK_DB` already names slots `sky/coatl_afternoon.hdr`, `bg/coatl_ridges_360.webp`, `terrain/coatl_dem.png`.

## Venue character

A circuit dropped into a sun-baked canyon: the lap climbs out of a river bottom lined with giant cypress, runs along a ledge under ochre cliffs, and dives back down through the Serpent Drop. Golden dry grass, dark pine-oak forest on the high ground, agave and prickly pear on the rocky slopes. The paddock is built like a hacienda (cantera stone, terracotta roof tiles, arcades), and a stone aqueduct strides across the valley behind the start. Race day is colourful: papel picado strung over the paddock and painted tile signage.

Palette: ochre, terracotta, cantera pink-grey stone, talavera cobalt blue and white, with marigold orange accents.

Signature landmarks: the stone aqueduct, and an abstract serpent sculpture at Serpent Drop (modern public art, not a replica of any sacred figure).

## Reuse

- Kit: `Covered_Grandstand_18m` (two bays, palette terracotta and cream), `Open_Bleachers_18m` cut into the hillside at Sun Climb, `Open_Garage_Bay_8m`, `Pit_Wall_6m`.
- Props: V02 marshal booth at pit lane, V05, V06, podium.
- Shared: SH01, SH02, SH03, SH06, SH-K01 Armco, SH-K03 foam barrier at Obsidian Bend, SH-C02, SH-C03.

## New assets

| ID | Asset | Type | Source path (under `meshy-studio/C_Venues/CC_Coatl_Canyon/`) | Game path (under `venues/coatl_canyon/`) | Plugs in | Spec |
|---|---|---|---|---|---|---|
| CC01 | Hacienda race control with bell tower | 3D Meshy | `02_Meshy_Props/CC01_Hacienda_Control/` | `props.js` key `CC01` | Behind the pit building | Two storeys, arcade, terracotta roof, 14 m bell tower; 15,000 faces |
| CC02 | Serpent sculpture | 3D Meshy | `02_Meshy_Props/CC02_Serpent_Sculpture/` | key `CC02` | Outside Serpent Drop | 12 m tall abstract coil in weathered steel; 8,000 |
| CC03 | Cantera stone gateway | 3D Meshy | `02_Meshy_Props/CC03_Stone_Gateway/` | key `CC03` | Paddock entrance, seen from the start straight | 8 m tall carved arch; 8,000 |
| CC04 | Market food stall | 3D Meshy | `02_Meshy_Props/CC04_Food_Stall/` | key `CC04` | Behind the stands (venue version of SH04) | Striped awning, clay pots; 6,000 |
| CC05 | Canyon boulder cluster | 3D Meshy | `02_Meshy_Props/CC05_Boulders/` | key `CC05` | Instanced along cut slopes and run-offs | 3 to 6 m rocks, ochre sandstone; 4,000 |
| CC06 | Rock pinnacle | 3D Meshy | `02_Meshy_Props/CC06_Rock_Pinnacle/` | key `CC06` | Two or three on the canyon rim | 30 m tall eroded spire; 6,000 |
| CC-K01 | Stone aqueduct arch | Kit module (OBJ) | `06_Kit/CC-K01_Aqueduct_Arch_12m.obj` | `venues/coatl_canyon/kit.js` | 20 to 30 arches across the valley behind the start | 12 m per arch, 25 m tall at the centre, repeats |
| CC-C01 | Papel picado banner strings | 2D card | `03_Cards/CC-C01_Papel_Picado.png` | `cards/papel-picado.webp` | Strung over the paddock and pit exit | 1024 x 256 alpha, bright paper flags, generic cut patterns |
| CC-C02 | Talavera tile billboard set (two) | 2D card | `03_Cards/CC-C02_Billboard_<1-2>.png` | `cards/billboard-<1-2>.webp` | Start straight, Tollan Hairpin | 1024 x 384, fictional brands framed in blue and white tile |
| CC-C03 | Crowd atlas | 2D card | `03_Cards/CC-C03_Crowd_Atlas.png` | `cards/crowd.webp` | `qcFans()` | Sun hats, bright shirts, flags |
| CC-S01 | Sky dome, afternoon | 2D sky | `04_Sky/CC-S01_Dome_Afternoon.png` | `sky/dome-day.webp` | GPSky (sun at elev 34, az 235 in `TRACK_DB`) | Deep dry blue, few clouds |
| CC-S02 | Canyon walls (near) | 2D skyline | `04_Sky/CC-S02_Canyon_Near.png` | `bg/skyline-near.webp` | `buildRidges()` near | Ochre cliffs and mesas, pine on the rim, aqueduct line in one arc |
| CC-S03 | Volcano and ranges (far) | 2D skyline | `04_Sky/CC-S03_Ranges_Far.png` | `bg/skyline-far.webp` | `buildRidges()` far | Hazy ranges with one distant snow-capped volcano cone |
| CC-G01 | Canyon sandstone | Ground | `05_Ground/CC-G01_Sandstone.png` | `ground/sandstone.jpg` | Cut slopes and rocky verges | 1024 seamless |

## Vegetation and ground

Replace the current Coatl mix (`flora` with maple and birch, which don't belong). New mix: oak 0.35, Meshy oak 0.2, pine 0.25, new `tree-ahuehuete` (Montezuma cypress) 0.2 in the river bottom only. Shrubs: new `shrub-agave` 0.35, new `shrub-nopal` 0.25, sumac 0.2, purple plumes 0.2. Keep the golden grass tint. The cypresses cluster along the lowest part of the lap.

## Research topics

- Central Mexican highland canyons (Hidalgo, Querétaro, Guanajuato): rock colours, how pine-oak forest meets dry grassland.
- Colonial-era stone aqueducts: arch proportions and stone colour.
- Hacienda architecture: arcades, bell towers, cantera stone, terracotta roofs.
- Papel picado and talavera tile patterns (use generic patterns, not a specific artist's design).
- Montezuma cypress (ahuehuete) shape along rivers.

## Done when

- The canyon reads from every part of the lap (cliffs near, volcano far) and nothing looks like the Piedmont.
- Coatl Canyon Reverse (see [dirt-tracks.md](dirt-tracks.md)) reuses it all.
