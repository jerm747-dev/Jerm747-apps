# Duas Represas (`interlagos`)

Code `DR` · Priority **P3** · Road course, 4,180 m, clockwise, 33 m of elevation, 765 m above sea level · Inspired by Autódromo José Carlos Pace (Interlagos), São Paulo, Brazil, which sits between two reservoirs (*duas represas*)

**Status:** layout draft, default procedural look.

## Venue character

A circuit in a natural bowl inside a megacity. Fans pack grass banks and steep stands with flags, drums and smoke; beyond the bowl, high-rise towers wrap almost all the way round, with colourful hillside housing climbing the slopes and radio masts on the ridges. Glimpses of reservoir water between the hills. Big tropical cumulus that can turn to a downpour in minutes. Loud, humid, passionate.

Palette: concrete grey and white architecture lit up by crowd colour (green, yellow, blue, red flags), terracotta housing, jacaranda purple, deep tropical green.

Signature landmark: the city skyline wrapping round the bowl.

## Reuse

- Kit: `Covered_Grandstand_18m` on the main straight, `Open_Bleachers_18m` on the banks, `Open_Garage_Bay_8m` stacked as SH-K05 for the pit building, `Pit_Wall_6m`, `Catch_Fence_6m` in front of the stands.
- Props: V02, V05, V06, podium, media center.
- Shared: SH01 to SH04, SH06, SH-K01, SH-K02, SH-K03, SH-K04 on the grass banks, SH-C01 to SH-C06. `tree-sabal-palm` from Coquina as a generic palm.

## New assets

| ID | Asset | Type | Source path (under `meshy-studio/C_Venues/DR_Duas_Represas/`) | Game path (under `venues/interlagos/`) | Plugs in | Spec |
|---|---|---|---|---|---|---|
| DR01 | Hillside housing cluster | 3D Meshy | `02_Meshy_Props/DR01_Hillside_Housing/` | `props.js` key `DR01` | On slopes just outside the circuit, instanced with rotation and palette tint | Stacked 2 to 4 storey brick and painted blocks, 20 x 20 m; 8,000 faces |
| DR02 | Mid-rise apartment block | 3D Meshy | `02_Meshy_Props/DR02_Apartment_Block/` | key `DR02` | Ring of buildings at 300 to 600 m, between the props and the skyline card | 12 storeys; 5,000 |
| DR03 | Lattice radio mast | 3D Meshy | `02_Meshy_Props/DR03_Radio_Mast/` | key `DR03` | Two or three on high ground | 60 m, red and white bands; 4,000 |
| DR04 | Street vendor cart | 3D Meshy | `02_Meshy_Props/DR04_Vendor_Cart/` | key `DR04` | Behind the stands, instanced | Cart with umbrella; 3,000 |
| DR05 | Big screen on scaffold | 3D Meshy | `02_Meshy_Props/DR05_Big_Screen/` | key `DR05` | Facing the main banks | 10 x 6 m screen, blank for a live card; 4,000 |
| DR06 | Tensile grandstand canopy | 3D Meshy | `02_Meshy_Props/DR06_Canopy/` | key `DR06` | On top of the main-straight grandstand bays | 18 m module matching `Covered_Grandstand_18m`; 4,000 |
| DR-C01 | Billboard set (two) | 2D card | `03_Cards/DR-C01_Billboard_<1-2>.png` | `cards/billboard-<1-2>.webp` | Main straight, the first-corner complex | 1024 x 384, fictional brands |
| DR-C02 | Crowd atlas | 2D card | `03_Cards/DR-C02_Crowd_Atlas.png` | `cards/crowd.webp` | `qcFans()` on stands and banks | Dense, flags in both frames, football-style shirts in generic colours |
| DR-C03 | Big waving flags | 2D card | `03_Cards/DR-C03_Waving_Flags.png` | `cards/flags.webp` | Over the crowd on the banks (two-frame like the crowd) | 1024 x 256, two frames |
| DR-S01 | Sky dome, tropical afternoon | 2D sky | `04_Sky/DR-S01_Dome_Day.png` | `sky/dome-day.webp` | GPSky | Big building cumulus, bright gaps |
| DR-S02 | Sky dome, storm | 2D sky | `04_Sky/DR-S02_Dome_Storm.png` | `sky/dome-storm.webp` | GPSky, for wet races when the chassis wet hooks are used | Dark anvil over the city |
| DR-S03 | City skyline (near) | 2D skyline | `04_Sky/DR-S03_City_Near.png` | `bg/skyline-near.webp` | `buildRidges()` near | High-rises across 270 degrees, hillside housing below them, masts on ridges |
| DR-S04 | Reservoir and hills (far) | 2D skyline | `04_Sky/DR-S04_Reservoir_Far.png` | `bg/skyline-far.webp` | `buildRidges()` far | Water glints in two gaps, green hills, far towers in haze |

## Vegetation and ground

Inside the bowl it is mostly grass banks. Trees: new `tree-jacaranda` 0.3, new `tree-eucalyptus` 0.3, new `tree-araucaria` 0.15, sabal palm 0.25. Shrubs: new `grass-pampas` 0.5, purple plumes 0.3, wax myrtle 0.2. Grass is a vivid tropical green; use `ground/red-clay.jpg` (PR-G01) for worn patches on the banks.

## Research topics

- São Paulo skyline as seen from the south zone: density, typical tower shapes, where the masts are.
- Hillside housing in São Paulo: materials, colours, how it stacks (paint it with respect; no caricature).
- The two reservoirs and how much water is visible from the circuit area.
- Brazilian trees: jacaranda flowering season, eucalyptus plantations, araucaria in the southeast.
- Fan culture on grass banks at Brazilian races: flags, drums, smoke.

## Done when

- The bowl feels packed and the city wraps round it; a storm dome is ready for wet racing.
