# Queen City Motor Speedway (`charlotte`)

Code `QC` · Priority **P0** (close the gaps) · Oval, 2,489 m, clockwise in game · Inspired by Charlotte Motor Speedway, Concord, North Carolina

**Status:** mostly done. The kit, the Meshy props and the Piedmont woods are in the proving straight. The race (`race.html`) draws Queen City with procedural stands, crowd and skyline (`GPOverlook`, `qcFans`, `speedwayWall`), and does not load the kit or props yet. Source art: `meshy-studio/B_Queen_City`.

## Venue character

A 1.5-mile banked quad-oval just outside the city: a long frontstretch grandstand with glazed suites, infield garages and media center, floodlights for night racing, and the Uptown skyline on the horizon past loblolly pine woods. Colours are navy, safety yellow, galvanized steel and concrete. Burgundy is retired (see `README_V4.md`).

## Gaps to close

These were in the V4 brief but never reached either repo (`README.md` in meshy-studio lists `04_Crowd` and `06_Sky` as left out).

| ID | Asset | Type | Source path (meshy-studio) | Game path | Plugs in | Spec |
|---|---|---|---|---|---|---|
| QC-C01 | Crowd atlas, idle and cheering | 2D card | `B_Queen_City/05_Crowd/QC-C01_Crowd_Atlas.png` | `venues/charlotte/cards/crowd.webp` | `qcFans()` in race.html loads it in place of the canvas atlas; proving straight stands too | 1024 x 256, left half idle, right half cheering, 4 rows x 10 seats, shirts in navy, yellow, white, red, teal |
| QC-C02 | Crowd shirt tint mask | 2D mask | `B_Queen_City/05_Crowd/QC-C02_Crowd_Shirt_Mask.png` | `venues/charlotte/cards/crowd-mask.webp` | Optional: lets other venues retint QC-C01 | Same layout as QC-C01, white = shirt |
| QC-C03 | Close-row spectator cards (eight people) | 2D cards | `B_Queen_City/05_Crowd/QC-C03_Front_Row_<1-8>.png` | `venues/charlotte/cards/fan-<1-8>.webp` | Front rows nearest the pit straight in the proving straight | 512 px tall, full body, alpha |
| QC-S01 | Sky dome, day | 2D sky | `B_Queen_City/06_Sky/QC-S01_Dome_Day.png` | `venues/charlotte/sky/dome-day.webp` | GPSky cloud layer | 8192 x 4096 master, scattered summer cumulus, warm haze band |
| QC-S02 | Sky dome, sunset | 2D sky | `B_Queen_City/06_Sky/QC-S02_Dome_Sunset.png` | `venues/charlotte/sky/dome-sunset.webp` | GPSky, Day to Dusk | Same orientation as QC-S01 |
| QC-S03 | Sky dome, night | 2D sky | `B_Queen_City/06_Sky/QC-S03_Dome_Night.png` | `venues/charlotte/sky/dome-night.webp` | GPSky, night races under the floodlights | City glow low in the Uptown direction |
| QC-S04 | Uptown skyline panorama (near) | 2D skyline | `B_Queen_City/06_Sky/QC-S04_Skyline_Near.png` | `venues/charlotte/bg/skyline-near.webp` | Replaces the procedural Uptown in `GPOverlook` at distance; `buildRidges()` near layer | 8192 x 1024, alpha, towers only in one 40 degree arc (Uptown direction, local +Z in `queen-city.js`), pine treeline everywhere else |
| QC-S05 | Wooded hills panorama (far) | 2D skyline | `B_Queen_City/06_Sky/QC-S05_Hills_Far.png` | `venues/charlotte/bg/skyline-far.webp` | `buildRidges()` far layer | Low rolling Piedmont hills, blue haze |

## Other open items

| ID | Item | Type | Where | Note |
|---|---|---|---|---|
| QC-T1 | Infield tunnel | 3D, Meshy pass 2 | `00_Meshy_Upload_Pass2/02_747GP_Pass2` | Pass 1 came back as a flat strip (`output/747GP/REVIEW.md`) |
| QC-T2 | Kit and props in the race | Integration | `race.html` charlotte branch | Move proving-straight `buildQueenCity()` / `buildQCProps()` into `visuals/venue.js` and use it in the race, so the race looks like the showcase |

## Research topics

- Uptown Charlotte skyline silhouette as seen from the Concord area (about 20 km away): which towers read at that distance, and their order left to right. Compose, don't trace.
- Summer evening sky over the North Carolina Piedmont: cumulus heights, haze colour at sunset.
- Night-race lighting at big ovals: colour temperature, how the floodlight glow reads on the sky dome.

## Done when

- Race and proving straight both use the crowd atlas and the day dome; the race skyline comes from QC-S04/S05 instead of the procedural ridges.
- The status table in [README.md](README.md) says Queen City is complete.
