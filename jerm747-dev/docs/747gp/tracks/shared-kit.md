# Shared kit: what every track can reuse

Code `SH`. Source art goes in `meshy-studio/C_Venues/SH_Shared/`. Game files stay where they are today; new shared files go in `747gp/venues/_shared/` (props, cards) or `747gp/veg/` (vegetation).

## Already built (reuse as is, or recolour)

### Queen City V4 kit modules (OBJ blockouts, `747gp/qc/kit.js`)

Source `meshy-studio/B_Queen_City/02_Hand_Model_Kit`, packed by `tools/747gp/obj2kit.mjs`. Snap rules in `Snap_Spec.md` there.

| Module | Size | Good for |
|---|---|---|
| `Covered_Grandstand_18m` | 18 m bay | Main grandstands on every oval and road-course start straight |
| `Glazed_Suite_18m` | 18 m bay | Hospitality tower over a grandstand (ovals, Kasumi, Duas Represas) |
| `Open_Bleachers_18m` | 18 m bay | Secondary stands, corner stands, club tracks |
| `Open_Garage_Bay_8m` | 8 m bay | Pit garages everywhere; stack two for a two-storey pit building |
| `Outer_Concrete_Wall_6m`, `Outer_Concrete_Wall_With_SAFER_Visual_6m` | 6 m | Oval walls; concrete-only for road-course pit walls and bridges |
| `Catch_Fence_6m` (+ `qc/fence-tile.png`) | 6 m | Oval catch fence; also debris fence at road-course grandstands |
| `Pit_Wall_6m` | 6 m | Pit wall on every track |

**Restyle, don't remodel.** The kit has named materials (`navy`, `yellow`, `concrete`, `steel`, `rubber`, `dark`). Each venue overrides them in `venue.json` `palette` so the same grandstand reads differently (peach and cream at Peachline, coral and sand at Coquina, red and white at Kasumi).

### Queen City Meshy props (`747gp/qc/props.js`, GLBs in `meshy-studio/output/747GP`)

| Key | Prop | Reuse notes |
|---|---|---|
| `floodlight` | V01 Floodlight Mast, 25 m | Ovals and any night race; road courses only near the paddock |
| `booth` | V02 Marshal Booth, 6 m | Ovals, pit entry and exit on road courses |
| `raceControl` | V03 Race Control | Any venue as a background building; restyle by palette only if it is close |
| `pylon` | V04 Scoring Pylon, 30 m | Ovals. Road courses use a lower leaderboard tower instead (venue-specific) |
| `tireRack` | V05 Tire Rack | Every garage |
| `toolChest` | V06 Tool Chest | Every garage |
| `podium` | Victory Lane Podium | Every venue; swap only the backdrop card |
| `mediaCenter` | Media Center | Ovals and big circuits, background only |

### Other shared pieces already in the game

- Start gantry: `scene/gantry.js` (`__SCENE.gantry`). Every track can use it; recolour the frame and swap the banner card.
- Vegetation cards in `veg/`: loblolly pine, white oak, red maple, river birch, Meshy oak, Meshy birch grove, wax myrtle, inkberry, sumac, broomsedge, purple plumes. Sizes in `FLORA` in `race.html`.
- Ground: `veg/asphalt-circuit.jpg`, `veg/asphalt-service-road.jpg`, `veg/grass-mown-infield.jpg`, `veg/grass-rough-verge.jpg`.
- Surface and trackside: `visuals/surface.js` (road normal map, wear decals, kerbs), `visuals/track-patina.js`, `visuals/turf.js` (3D grass ribbons), `tex/barrier.png`, `tex/curb.png`.
- Paint and signs: `qc/checkers.png`, `qc/stall-box.png`, `qc/speed-line.png`, `qc/zone-end-line.png`, `qc/blend-line.png`, `qc/chevron.png`, pit signs.

## New shared items (make once, every venue uses them)

Road courses need trackside furniture that Queen City, an oval, never had. These come first because every road-course file below lists them as reuse.

### 3D (Meshy), source `C_Venues/SH_Shared/02_Meshy_Props/`, game `venues/_shared/props.js`

| ID | Prop | Real size | Faces (Meshy / game) | Where it goes | Notes for the concept |
|---|---|---|---|---|---|
| SH01 | Tire barrier stack | 1.0 m tall x 1.4 m wide, 3 tyres high, 2 deep | 6,000 / 1,500 | Outside of every road-course corner, in rows | Strapped tyres, a conveyor-belt facing on the front, plain colour bands (palette tints them) |
| SH02 | Road-course marshal post | 2.6 m tall, 2 x 2 m | 8,000 / 2,500 | Every corner exit, behind the barrier | Small open hut with a roof, flag rack, fire extinguisher, number panel left blank for a card |
| SH03 | TV camera tower | 8 m tall | 8,000 / 2,500 | Corner apexes and long straights | Scaffold tower, platform, camera on a tripod, sun shade |
| SH04 | Concession stand | 3 m tall x 5 m wide | 8,000 / 3,000 | Behind grandstands, infield | Food stand with awning, blank sign panel for a venue card |
| SH05 | Spectator camper and pop-up tent | 3.5 m tall x 9 m long | 10,000 / 3,000 | Oval infields, Burgwald and Glenhaven hillsides | Camper van with an awning and a folding table; no brand marks |
| SH06 | Recovery truck | 3.2 m tall x 8 m long | 12,000 / 4,000 | Parked at marshal posts and pit exit | Flatbed tow truck with orange light bar, plain white cab |

### Kit modules (OBJ, hand model), source `C_Venues/SH_Shared/06_Kit/`, packed with `obj2kit.mjs` into `venues/_shared/kit.js`

| ID | Module | Size | Where it goes |
|---|---|---|---|
| SH-K01 | Armco double rail | 4 m, 0.75 m tall | Road-course edges, uses `tex/barrier.png` |
| SH-K02 | Steel truss footbridge | 24 m span, 6 m clearance | Over the track on road courses; the side panel takes a banner card |
| SH-K03 | Foam barrier block (soft wall) | 2 m | High-speed corners at modern circuits (Kasumi, Morava, Duas Represas) |
| SH-K04 | Chain-link spectator fence | 6 m, 2.5 m tall | Spectator banks on road courses (alpha tile like `qc/fence-tile.png`) |
| SH-K05 | Two-storey pit building | 8 m bay | `Open_Garage_Bay_8m` with a glazed hospitality floor and roof terrace on top |

### 2D, source `C_Venues/SH_Shared/03_Cards/` and `04_Sky/`, game `venues/_shared/`

| ID | Card | Size | Use |
|---|---|---|---|
| SH-C01 | Fictional sponsor billboard set (six designs in the 747 family: tyres, fuel, energy drink, watch, airline, oil) | 1024 x 384 each | Any venue; each venue also gets one or two of its own |
| SH-C02 | Braking boards 300 / 200 / 100 | 256 x 512 each | Before every heavy braking zone |
| SH-C03 | Corner number boards 1 to 20 | 256 x 256 atlas | Marshal posts and corner entries |
| SH-C04 | Generic crowd atlas (two frames) | 1024 x 256 | Fallback when a venue has no crowd of its own |
| SH-C05 | Fence banner wraps (three designs) | 1024 x 128 | Catch fences and footbridges |
| SH-C06 | Flags on poles (747 GP flag, checkered, three fictional venue flags) | 256 x 512 | Grandstand roofs, gantry |
| SH-C07 | Parked-car field (cars from above and 3/4 at distance) | 2048 x 256 strip | Car parks beyond 150 m |
| SH-C08 | Pit board and garage banner set | 512 x 256 | Garage backs, pit wall |
| SH-S01..S03 | Generic sky domes: clear day, scattered cumulus, overcast | 8192 x 4096 master | Fallback dome for any venue until it has its own |

## Vegetation library plan

New species are requested in the track files. They all land in `747gp/veg/` so any venue can reuse them. Current and planned species:

| Card file | Species | Height (m) | First venue | Also suits |
|---|---|---|---|---|
| `tree-loblolly-pine.webp` | Loblolly pine | 14 to 22 | Queen City | Piedmont Run, Peachline, Coquina (inland) |
| `tree-white-oak.webp`, `tree-meshy-oak.webp` | White oak | 9 to 16 | Queen City | All US venues, Morava |
| `tree-red-maple.webp` | Red maple | 10 to 16 | Queen City | Glenhaven, Crown Valley |
| `tree-river-birch.webp`, `tree-meshy-birch-grove.webp` | River birch | 8 to 15 | Queen City | Burgwald (as silver birch) |
| `tree-peach-orchard.webp` | Peach tree (orchard rows) | 3 to 5 | Peachline | |
| `tree-sabal-palm.webp` | Sabal (cabbage) palm | 8 to 15 | Coquina | |
| `tree-live-oak-moss.webp` | Live oak with Spanish moss | 10 to 15 | Coquina | Peachline outskirts |
| `tree-sugar-maple-fall.webp` | Sugar maple (autumn colour) | 15 to 22 | Glenhaven | Crown Valley |
| `tree-eastern-hemlock.webp` | Eastern hemlock | 15 to 25 | Glenhaven | Crown Valley |
| `tree-norway-spruce.webp` | Norway spruce | 20 to 35 | Burgwald | Morava |
| `tree-european-beech.webp` | European beech | 20 to 30 | Burgwald | Morava |
| `tree-scots-pine.webp` | Scots pine | 15 to 25 | Morava | Burgwald |
| `tree-japanese-cedar.webp` | Japanese cedar (sugi) | 20 to 35 | Kasumi | |
| `tree-cherry-blossom.webp` | Cherry in blossom (optional spring variant) | 6 to 10 | Kasumi | |
| `tree-japanese-black-pine.webp` | Japanese black pine | 6 to 15 | Kasumi | |
| `tree-jacaranda.webp` | Jacaranda | 8 to 14 | Duas Represas | |
| `tree-eucalyptus.webp` | Eucalyptus | 20 to 35 | Duas Represas | |
| `tree-araucaria.webp` | Paraná pine (araucaria) | 15 to 30 | Duas Represas | |
| `tree-ahuehuete.webp` | Montezuma cypress | 15 to 25 | Coatl Canyon | |
| `shrub-agave.webp`, `shrub-nopal.webp` | Agave, prickly pear | 1 to 2.5 | Coatl Canyon | |
| `shrub-saw-palmetto.webp` | Saw palmetto | 1 to 2 | Coquina | |
| `shrub-hedge-row.webp` | Field hedge (hawthorn/hazel) | 2 to 4 | Burgwald | Morava |
| `grass-pampas.webp` | Pampas-style plume grass | 1.5 to 3 | Duas Represas | |
