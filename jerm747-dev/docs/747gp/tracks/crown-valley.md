# Crown Valley Motor Club (`monticello`)

Code `CV` · Priority **P3** · Road course, 6,010 m, about 21 turns, counter-clockwise, 48 m of elevation · Inspired by Monticello Motor Club, a private members' circuit in the Catskills foothills of New York

**Status:** layout draft, default procedural look.

## Venue character

A private country club for cars. No big grandstands: members watch from a modern clubhouse terrace, park in their own garage condos, and arrive by the gatehouse or the helipad. Architecture is quiet and expensive: black steel, cedar, glass and fieldstone. The circuit winds through mixed hardwood forest and meadows with old stone walls, with the Catskill ridges behind. Spring or early summer, fresh green.

Palette: charcoal and black steel, cedar brown, glass, fieldstone grey, crisp white line paint. Very little signage, all minimal.

Signature landmark: the glass-and-cedar clubhouse cantilevered over the start straight.

## Reuse

- Kit: `Open_Garage_Bay_8m` for the pit row (palette charcoal), `Pit_Wall_6m`, one `Open_Bleachers_18m` only. SH-K01 Armco, SH-K03 foam barrier at the fastest corner.
- Props: V05 and V06, podium (restyle backdrop only). TC02 windsock from the 747 Test Circuit at the helipad.
- Shared: SH01, SH02, SH03 (one), SH06, SH-C02, SH-C03.
- Vegetation: Queen City maples, oaks and birches fit; add hemlock from Glenhaven.

## New assets

| ID | Asset | Type | Source path (under `meshy-studio/C_Venues/CV_Crown_Valley/`) | Game path (under `venues/monticello/`) | Plugs in | Spec |
|---|---|---|---|---|---|---|
| CV01 | Modern clubhouse | 3D Meshy | `02_Meshy_Props/CV01_Clubhouse/` | `props.js` key `CV01` | Above the start straight | 40 x 15 m, two storeys, glass front, cedar soffits, roof terrace; 15,000 faces |
| CV02 | Helipad with beacon | 3D Meshy | `02_Meshy_Props/CV02_Helipad/` | key `CV02` | Meadow inside the back section | 20 m concrete pad, light beacon mast; 3,000 |
| CV03 | Driving-school instructor tower | 3D Meshy | `02_Meshy_Props/CV03_Instructor_Tower/` | key `CV03` | Beside a skidpad area near the paddock | 7 m glazed box on legs; 6,000 |
| CV04 | Gatehouse | 3D Meshy | `02_Meshy_Props/CV04_Gatehouse/` | key `CV04` | Entrance road, visible from one straight | Fieldstone and cedar, barrier arm; 6,000 |
| CV05 | Lakeside pavilion | 3D Meshy | `02_Meshy_Props/CV05_Pavilion/` | key `CV05` | On a pond inside the lap | Open timber pavilion with deck; 6,000 |
| CV-K01 | Member garage condo | Kit module (OBJ) | `06_Kit/CV-K01_Garage_Condo_6m.obj` | `venues/monticello/kit.js` | Two rows of 12 behind the paddock | 6 m bay, two storeys (garage below, lounge above), flat roof |
| CV-K02 | Fieldstone wall | Kit module (OBJ) | `06_Kit/CV-K02_Stone_Wall_6m.obj` | same | Old field boundaries through the meadows | 6 m, 1 m tall, dry-stacked |
| CV-C01 | Club signage set (three: clubhouse, paddock, corner names) | 2D card | `03_Cards/CV-C01_Club_Signs.png` | `cards/club-<1-3>.webp` | Paddock, clubhouse, corners | 1024 x 384, minimal black and white, fictional crest |
| CV-C02 | Member crowd atlas | 2D card | `03_Cards/CV-C02_Crowd_Atlas.png` | `cards/crowd.webp` | Clubhouse terrace and the one bleacher | Sparse: 50 % empty seats, smart casual |
| CV-S01 | Sky dome, early summer | 2D sky | `04_Sky/CV-S01_Dome_Day.png` | `sky/dome-day.webp` | GPSky | Fresh blue, fair-weather cumulus |
| CV-S02 | Foothills (near) | 2D skyline | `04_Sky/CV-S02_Foothills_Near.png` | `bg/skyline-near.webp` | `buildRidges()` near | Wooded hills, meadows, a barn roof or two |
| CV-S03 | Catskill ridges (far) | 2D skyline | `04_Sky/CV-S03_Catskills_Far.png` | `bg/skyline-far.webp` | `buildRidges()` far | Taller layered blue ridges than Piedmont |

## Vegetation and ground

Red maple 0.25, white oak 0.2, river birch 0.15, Meshy birch grove 0.1, new `tree-eastern-hemlock` 0.3. Shrubs: inkberry 0.4, sumac 0.3, broomsedge 0.3. Very tidy mown grass near the paddock; meadow (`grass-rough-verge` with plumes) beyond.

## Research topics

- Catskills foothills landscape and Catskill ridge silhouettes from Sullivan County.
- Private motor-club architecture (clubhouses, garage condos) at US and European clubs.
- Northeastern dry-stone field walls.

## Done when

- The venue feels exclusive and quiet: few people, expensive architecture, lush green.
