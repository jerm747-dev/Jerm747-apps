# Glenhaven Circuit (`watkins_glen`)

Code `GH` · Priority **P2** · Road course, 5,310 m, about 10 turns, counter-clockwise, 30 m of elevation · Inspired by Watkins Glen International, in the Finger Lakes of upstate New York (above Seneca Lake)

**Status:** layout draft, default procedural look.

## Venue character

An old-school American road course on a wooded plateau above a long glacial lake. Fast, flowing, lined with double steel rails painted blue. The race is in autumn: sugar maples blaze red and orange, hemlocks stay dark, and fans camp in the woods with campfires smoking. A classic timing tower with a clock watches the start straight; down the hill there are vineyards and glimpses of the lake.

Palette: Armco blue, white, slate grey, weathered wood, and the autumn reds, oranges and golds of the trees.

Signature landmarks: the timing tower with a clock face, and the lake view with vineyard rows on the descent.

## Reuse

- Kit: `Covered_Grandstand_18m` (two bays), `Open_Bleachers_18m` at the main corners, `Open_Garage_Bay_8m`, `Pit_Wall_6m`. SH-K01 Armco with palette `steel` set to Armco blue. SH-K02 footbridge (two, one with a banner).
- Props: V02 marshal booth, V05, V06, podium.
- Shared: SH01 to SH06 (SH05 campers in the woods), SH-K04 spectator fence, SH-C01 to SH-C03, SH-C07 parked cars.

## New assets

| ID | Asset | Type | Source path (under `meshy-studio/C_Venues/GH_Glenhaven/`) | Game path (under `venues/watkins_glen/`) | Plugs in | Spec |
|---|---|---|---|---|---|---|
| GH01 | Timing tower with clock | 3D Meshy | `02_Meshy_Props/GH01_Timing_Tower/` | `props.js` key `GH01` | Infield side of the start straight | 18 m, four storeys, glazed top, clock face on two sides (blank for a card); 12,000 faces |
| GH02 | Wooden spectator platform | 3D Meshy | `02_Meshy_Props/GH02_Viewing_Platform/` | key `GH02` | Hillsides at two corners | 4 m tall timber deck with rail and steps; 6,000 |
| GH03 | Campsite set (tent, fire ring, picnic table) | 3D Meshy | `02_Meshy_Props/GH03_Campsite/` | key `GH03` | Instanced in the woods outside the back section | 6 x 6 m footprint; 5,000 |
| GH04 | Stone arch bridge over a creek | 3D Meshy | `02_Meshy_Props/GH04_Stone_Bridge/` | key `GH04` | Where an access road crosses a creek beside the track | 14 m long; 8,000 |
| GH-C01 | Billboard set (two: winery, maple syrup) | 2D card | `03_Cards/GH-C01_Billboard_<1-2>.png` | `cards/billboard-<1-2>.webp` | Start straight, back straight | 1024 x 384, fictional |
| GH-C02 | Crowd atlas | 2D card | `03_Cards/GH-C02_Crowd_Atlas.png` | `cards/crowd.webp` | `qcFans()` | Jackets, flannel, beanies |
| GH-C03 | Vineyard rows | 2D card | `03_Cards/GH-C03_Vineyard_Rows.png` | `cards/vineyard.webp` | Hillside below the descent, beyond 150 m | 2048 x 256 strip, alpha, autumn vines |
| GH-C04 | Timing tower clock face | 2D card | `03_Cards/GH-C04_Clock_Face.png` | `cards/clock.webp` | On GH01 | 512 x 512 |
| GH-S01 | Sky dome, autumn | 2D sky | `04_Sky/GH-S01_Dome_Autumn.png` | `sky/dome-day.webp` | GPSky | Crisp high blue with broken stratocumulus |
| GH-S02 | Lake and vineyard panorama (near) | 2D skyline | `04_Sky/GH-S02_Lake_Near.png` | `bg/skyline-near.webp` | `buildRidges()` near | Autumn woods, a long lake in one 60 degree arc, a village steeple at the lake head |
| GH-S03 | Hills (far) | 2D skyline | `04_Sky/GH-S03_Hills_Far.png` | `bg/skyline-far.webp` | `buildRidges()` far | Long rounded glacial ridges |

## Vegetation and ground

Autumn mix: new `tree-sugar-maple-fall` 0.35, red maple 0.15, new `tree-eastern-hemlock` 0.25, white oak 0.1, river birch 0.15. Shrubs: sumac (autumn red) 0.4, inkberry 0.3, broomsedge 0.3. Leaf-litter colour in the rough verge (tint warmer, `env.tint` about [1.15, 1.0, 0.8]).

## Research topics

- Finger Lakes landscape: glacial lakes, gorges, vineyards on slopes, village architecture.
- Autumn foliage in upstate New York: which species turn which colour, timing.
- Classic US road-course timing towers and blue double-rail Armco.
- Fan camping culture at autumn road races (campfires, tents, how dense).

## Done when

- The lap is unmistakably autumn and the lake shows on the descent; the timing tower anchors the start straight.
