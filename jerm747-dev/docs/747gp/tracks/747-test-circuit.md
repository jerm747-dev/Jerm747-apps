# 747 Test Circuit (`test`)

Code `TC` · Priority **P1** · Road course, 3,710 m, 12 turns, clockwise, 36 m of elevation, one gravel trap · Fictional: the 747 proving ground · Base layout of the dirt track 747 Clay Short

**Status** — First playable art pass in 1.3.31. The control tower, eight hangars, tail sculpture, radar dome, three windsocks and runway use instanced shapes to test scale and placement. The stands use graphite and signal orange.

### Next art review

- Check the tower silhouette from the start and the white and orange hangars at racing speed. Review the tail fin at the hairpin and the view over the open airfield.
- Prioritize TC01, TC-K01 and TC04 for final models. TC03, ground texture, billboards, sky and dedicated spectator art remain open. Keep the runway markings fictional.
- Adjust [airfield placements](../../../public/sites/747-heavy/games/747gp/venues/test/venue.json) independently of 747 Clay Short.

## Venue character

The home of the 747 brand: a manufacturer's test circuit beside a private airfield, where the 747 Heavy name comes from. The pit building is a row of hangars, race control lives in an old airfield control tower, and the long back straight runs parallel to a disused runway. Clean, engineered and a little retro-aviation: painted concrete, riveted aluminium, hazard chevrons, windsocks. Set in the same Piedmont country as Queen City, so it can share the woods, but the open airfield grass makes it feel wide and bright.

Palette: 747 white, graphite, signal orange and a pale aviation blue. No Queen City navy and yellow.

Signature landmark: the airfield control tower at the start straight, and a giant fictional 747 tail-fin sculpture at the hairpin.

## Reuse

- Kit: `Covered_Grandstand_18m` (two bays at the start straight), `Open_Bleachers_18m` at the hairpin, `Pit_Wall_6m`, palette swap to white/graphite/orange.
- Props: V05 tire rack and V06 tool chest in the garages, V01 floodlights only around the paddock, podium.
- Shared: SH01 to SH04, SH06, SH-K01 Armco, SH-K02 footbridge (one, after the start), SH-C01 to SH-C03, SH-C06 flags.
- Gantry from `scene/gantry.js`, recoloured.

## New assets

| ID | Asset | Type | Source path (meshy-studio, under `C_Venues/TC_747_Test_Circuit/`) | Game path (under `venues/test/`) | Plugs in | Spec |
|---|---|---|---|---|---|---|
| TC01 | Airfield control tower (race control) | 3D Meshy | `02_Meshy_Props/TC01_Control_Tower/` | `props.js` key `TC01` | Infield behind the pit building at the start straight | 22 m tall, glazed octagonal cab, concrete shaft, stair core; 12,000 faces |
| TC02 | Windsock mast | 3D Meshy | `02_Meshy_Props/TC02_Windsock/` | key `TC02` | Three on the airfield side | 8 m mast, orange and white sock; 3,000 |
| TC03 | Airfield fuel bowser | 3D Meshy | `02_Meshy_Props/TC03_Fuel_Bowser/` | key `TC03` | Paddock, beside the hangars | 3 m tall tanker truck, plain white with orange bands; 10,000 |
| TC04 | 747 tail-fin sculpture | 3D Meshy | `02_Meshy_Props/TC04_Tail_Fin/` | key `TC04` | Outside the hairpin, visible from two corners | 18 m tall fictional tail fin on a plinth, blank face for a 747 GP logo card; 8,000 |
| TC05 | Radar dome on lattice tower | 3D Meshy | `02_Meshy_Props/TC05_Radar_Dome/` | key `TC05` | Highest point of the circuit (the 36 m crest) | 20 m tall; 6,000 |
| TC-K01 | Hangar pit garage | Kit module (OBJ) | `06_Kit/TC-K01_Hangar_Bay_12m.obj` | `venues/test/kit.js` | Pit building, 8 bays | 12 m bay, curved roof, roller door; based on `Open_Garage_Bay_8m` snap rules |
| TC-C01 | 747 brand billboard set (three) | 2D card | `03_Cards/TC-C01_747_Billboard_<1-3>.png` | `cards/billboard-<1-3>.webp` | Start straight, hairpin, back straight | 1024 x 384 |
| TC-C02 | Runway markings and hazard chevrons | 2D decal | `03_Cards/TC-C02_Runway_Marks.png` | `cards/runway-marks.webp` | Painted on the disused runway beside the back straight | 1024 x 1024 tile, alpha |
| TC-C03 | Crowd atlas | 2D card | `03_Cards/TC-C03_Crowd_Atlas.png` | `cards/crowd.webp` | `qcFans()` | 1024 x 256, two frames, 747 orange and white shirts, team staff in graphite |
| TC-S01 | Sky dome, day | 2D sky | `04_Sky/TC-S01_Dome_Day.png` | `sky/dome-day.webp` | GPSky cloud layer | Clear high sky with a few contrails |
| TC-S02 | Airfield skyline (near) | 2D skyline | `04_Sky/TC-S02_Skyline_Near.png` | `bg/skyline-near.webp` | `buildRidges()` near | Hangars, a water tower and treeline in one arc, pine woods elsewhere |
| TC-S03 | Hills (far) | 2D skyline | `04_Sky/TC-S03_Hills_Far.png` | `bg/skyline-far.webp` | `buildRidges()` far | Low blue Piedmont ridges |
| TC-G01 | Weathered runway concrete | Ground | `05_Ground/TC-G01_Runway_Concrete.png` | `ground/runway-concrete.jpg` | Runway strip and paddock | 1024 seamless, expansion joints, tyre marks |

## Vegetation and ground

Open airfield: mostly `grass-mown-infield` with wide rough verges. Trees only beyond 120 m on the woods side: loblolly pine 0.5, white oak 0.25, red maple 0.15, river birch 0.1. Shrubs: broomsedge and wax myrtle. Keep the runway side treeless so the sky reads big.

## Research topics

- Small regional airfields and 1960s-era control towers: cab shapes, materials.
- Manufacturer test circuits next to airfields (several European and US proving grounds share runways).
- Aviation ground markings and colours that read at speed without copying any airport.

## Done when

- The start straight has the hangar pits, control tower and grandstands; the airfield side has the runway, windsocks and radar.
- 747 Clay Short (see [dirt-tracks.md](dirt-tracks.md)) can reuse the woods, windsocks and radar without new art.
