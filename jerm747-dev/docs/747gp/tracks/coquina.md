# Coquina Speedway (`daytona`)

Code `CQ` · Priority **P2** · Oval, 4,100 m, clockwise in game, flat in data · Inspired by Daytona International Speedway and the beach-racing history of Florida's Atlantic coast · Coquina is the shell rock of that coast

**Status:** layout draft, procedural oval look.

## Venue character

The biggest, sunniest oval: a long high-banked tri-oval on the Atlantic coast with an infield lake ringed by palms, sea breeze, towering afternoon cumulus and beachfront hotels on the horizon. Heritage matters here: the track honours the old beach races with a coquina-stone monument at the entrance. The frontstretch grandstand is a wall of seats topped with glass hospitality towers.

Palette: coral, sea-foam green, sand, white and a bright sky blue. Weathered coquina stone (cream with shell fragments) for heritage pieces.

Signature landmarks: the infield lake with a palm island, and the coquina heritage monument.

## Reuse

- Kit: every Queen City module. Frontstretch = `Covered_Grandstand_18m` with `Glazed_Suite_18m` stacked twice (taller than Queen City); `Outer_Concrete_Wall_With_SAFER_Visual_6m`, `Catch_Fence_6m`, `Open_Garage_Bay_8m`, `Pit_Wall_6m`. Palette: `navy` to coral, `yellow` to sea-foam.
- Props: V01 to V06, podium, media center.
- Track paint: Queen City pit paint.
- Shared: SH04, SH05 (many campers in the infield), SH-C01, SH-C05, SH-C06, SH-C07.

## New assets

| ID | Asset | Type | Source path (under `meshy-studio/C_Venues/CQ_Coquina/`) | Game path (under `venues/daytona/`) | Plugs in | Spec |
|---|---|---|---|---|---|---|
| CQ01 | Coquina heritage monument | 3D Meshy | `02_Meshy_Props/CQ01_Heritage_Monument/` | `props.js` key `CQ01` | Outside the frontstretch, visible on the pace lap | 6 m stone plinth with a bronze vintage beach racer on top (generic 1950s car, no real model); 10,000 faces |
| CQ02 | Lifeguard-style marshal tower | 3D Meshy | `02_Meshy_Props/CQ02_Lifeguard_Tower/` | key `CQ02` | Infield edge, turn entries (replaces V02 here) | 5 m stilted hut, sea-foam paint; 5,000 |
| CQ03 | Lake dock with pontoon boat | 3D Meshy | `02_Meshy_Props/CQ03_Dock_Pontoon/` | key `CQ03` | Infield lake shore | 12 m dock; 8,000 |
| CQ04 | Tiki concession bar | 3D Meshy | `02_Meshy_Props/CQ04_Tiki_Bar/` | key `CQ04` | Infield fan zone, behind the stands | Thatched roof, 5 m; 6,000 |
| CQ05 | Infield fan-zone stage | 3D Meshy | `02_Meshy_Props/CQ05_Fan_Stage/` | key `CQ05` | Infield, facing the frontstretch | 14 m wide stage with tensile canopy, blank screen for a card; 10,000 |
| CQ-C01 | Billboard set (two: surf shop, sunscreen) | 2D card | `03_Cards/CQ-C01_Billboard_<1-2>.png` | `cards/billboard-<1-2>.webp` | Backstretch, turns | 1024 x 384, fictional |
| CQ-C02 | Crowd atlas | 2D card | `03_Cards/CQ-C02_Crowd_Atlas.png` | `cards/crowd.webp` | `qcFans()` | Tank tops, sun hats, coral and white |
| CQ-S01 | Sky dome, coastal afternoon | 2D sky | `04_Sky/CQ-S01_Dome_Day.png` | `sky/dome-day.webp` | GPSky | Towering cumulus building inland, clear toward the sea |
| CQ-S02 | Sky dome, sunset | 2D sky | `04_Sky/CQ-S02_Dome_Sunset.png` | `sky/dome-sunset.webp` | GPSky | Pink and violet |
| CQ-S03 | Beachfront panorama (near) | 2D skyline | `04_Sky/CQ-S03_Beachfront_Near.png` | `bg/skyline-near.webp` | `buildRidges()` near | Palms all round; beachfront hotel blocks in one 50 degree arc (east); a red-brick lighthouse far south |
| CQ-S04 | Ocean horizon (far) | 2D skyline | `04_Sky/CQ-S04_Ocean_Far.png` | `bg/skyline-far.webp` | `buildRidges()` far | Flat sea-haze line to the east, flat scrubland inland |
| CQ-G01 | Sand and shell ground | Ground | `05_Ground/CQ-G01_Sand_Shell.png` | `ground/sand-shell.jpg` | Infield paths, lake shore | 1024 seamless |

**Integration note:** the infield lake needs a water surface. Use a flat plane with the sky reflection from GPSky (`scene.environment`) and a slow normal map; no new art beyond CQ03.

## Vegetation and ground

New `tree-sabal-palm` 0.45, new `tree-live-oak-moss` 0.25, loblolly pine 0.3 (inland side only). Shrubs: new `shrub-saw-palmetto` 0.6, wax myrtle 0.4. Lawn is greener and coarser than Queen City (`env.grass` about [0.30, 0.55, 0.22]).

## Research topics

- The beach-racing era on Florida's Atlantic coast: what the cars and course looked like (for the monument, generic).
- Florida coastal vegetation: sabal palm, live oak with Spanish moss, saw palmetto.
- Atlantic coast summer convection: when and where cumulus builds.
- Coquina stone: colour and texture.
- Beachfront hotel skyline silhouettes along that coast (compose, don't trace).

## Done when

- The infield lake, palms and coral palette make Coquina impossible to confuse with Queen City or Peachline.
