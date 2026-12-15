# Morava Ring (`brno`)

Code `MR` · Priority **P4** · Road course, 5,520 m, about 15 turns, counter-clockwise, 71 m of elevation · Inspired by the Masaryk Circuit, in the wooded hills outside Brno, Moravia, Czechia

**Status:** layout draft, default procedural look.

## Venue character

A modern circuit laid into forested hills that form a natural amphitheatre: tens of thousands sit on grass banks above the stadium section, bikers camp in the woods, and beer gardens fill the paddock. Mixed Central European forest (spruce, beech, oak, pine) runs to the horizon, broken by villages with red-tiled roofs and a chapel spire. On a clear day the city's castle hill and cathedral spires show far to the east.

Palette: forest green, red roof tile, white render, warm timber, and a deep blue for the circuit's own branding.

Signature landmarks: the grass amphitheatre packed with people, and a wooden lookout tower on the highest hill.

## Reuse

- Kit: `Covered_Grandstand_18m` on the start straight (palette white and deep blue), `Open_Bleachers_18m` at the stadium section, `Open_Garage_Bay_8m` stacked as SH-K05, `Pit_Wall_6m`.
- Props: V02, V05, V06, podium, media center.
- Shared: SH01 to SH06 (lots of SH05 campers), SH-K01, SH-K02, SH-K03, SH-K04 on the banks, SH-C01 to SH-C07.
- Vegetation from Burgwald (spruce, beech, hedge rows) once made, plus Queen City white oak.

## New assets

| ID | Asset | Type | Source path (under `meshy-studio/C_Venues/MR_Morava_Ring/`) | Game path (under `venues/brno/`) | Plugs in | Spec |
|---|---|---|---|---|---|---|
| MR01 | Beer garden tent with benches | 3D Meshy | `02_Meshy_Props/MR01_Beer_Garden/` | `props.js` key `MR01` | Paddock and behind the banks | 12 x 8 m white tent, long tables and benches; 6,000 faces |
| MR02 | Village chapel with spire | 3D Meshy | `02_Meshy_Props/MR02_Chapel/` | key `MR02` | A village 400 m outside the back of the lap | White render, red roof, onion-domed spire; 6,000 |
| MR03 | Wooden lookout tower | 3D Meshy | `02_Meshy_Props/MR03_Lookout_Tower/` | key `MR03` | Highest hill in view | 25 m timber lattice with roofed platform; 6,000 |
| MR04 | Circuit control tower | 3D Meshy | `02_Meshy_Props/MR04_Control_Tower/` | key `MR04` | Above the pit building | Modern, glass and white; 10,000 |
| MR05 | Team transporter truck | 3D Meshy | `02_Meshy_Props/MR05_Transporter/` | key `MR05`, also offered to `_shared` | Paddock rows; any big circuit can reuse it | 16 m articulated truck, plain livery panels for cards; 8,000 |
| MR-K01 | Village house | Kit module (OBJ) | `06_Kit/MR-K01_Village_House.obj` | `venues/brno/kit.js` | Village clusters at 300 to 800 m | 10 x 8 m, red tile roof, three colour variants by palette |
| MR-C01 | Billboard set (two) | 2D card | `03_Cards/MR-C01_Billboard_<1-2>.png` | `cards/billboard-<1-2>.webp` | Start straight, stadium section | 1024 x 384, fictional |
| MR-C02 | Grandstand crowd atlas | 2D card | `03_Cards/MR-C02_Crowd_Atlas.png` | `cards/crowd.webp` | `qcFans()` | Biker jackets, team colours, flares of smoke |
| MR-C03 | Grass-bank crowd blanket | 2D card | `03_Cards/MR-C03_Bank_Crowd.png` | `cards/bank-crowd.webp` | Laid on the amphitheatre slope, tiled | 1024 x 512 alpha, people seen from the track sitting and standing on grass, two frames |
| MR-S01 | Sky dome, summer | 2D sky | `04_Sky/MR-S01_Dome_Day.png` | `sky/dome-day.webp` | GPSky | Continental summer cumulus |
| MR-S02 | Forest hills and village (near) | 2D skyline | `04_Sky/MR-S02_Hills_Near.png` | `bg/skyline-near.webp` | `buildRidges()` near | Forest, fields, red roofs, a spire |
| MR-S03 | City on the horizon (far) | 2D skyline | `04_Sky/MR-S03_City_Far.png` | `bg/skyline-far.webp` | `buildRidges()` far | Faint castle hill and two cathedral spires in one 20 degree arc to the east |

## Vegetation and ground

New `tree-norway-spruce` 0.3, new `tree-european-beech` 0.25, new `tree-scots-pine` 0.2, white oak 0.15, river birch 0.1. Shrubs: new `shrub-hedge-row` 0.4, sumac 0.2, broomsedge 0.4. Banks are long, slightly worn grass (`grass-rough-verge`, lightened).

## Research topics

- The forested hills northwest of Brno: species mix, how fields and villages sit between them.
- Moravian village architecture: house shapes, roof colour, chapels and spires.
- Brno's castle hill and cathedral silhouette from the west (compose, don't trace).
- Wooden lookout towers in Czech forests (a common local landmark).
- Grass-bank spectator areas at European circuits.

## Done when

- The amphitheatre reads as a sea of people and the forest and villages place the venue in Central Europe, distinct from Burgwald's darker, older feel.
