# Venue art batch 01: every 2D drawing for the racing venues

One checklist of all the 2D art the per-track spec asks for: skies, skylines, crowd, billboards and signs, decals, ground textures and vegetation cards. Draw it all in one go, drop it in, and the next update can wire it in. This list is generated from the tables in [tracks/](tracks/README.md), so the track files have the full context for each item.

**118 items** (some are sets: a billboard set of three counts once). Venues are in priority order. Concept images for the Meshy 3D props are not on this list; they are in each track file's asset table, under rows marked "3D Meshy".

[Meshy Studio PR #5](https://github.com/jerm747-dev/meshy-studio/pull/5) contains 18 PNG masters for the first 11 checked items. A check marks artwork prepared for review. Game conversion and integration are tracked separately.

[Meshy Studio PR #6](https://github.com/jerm747-dev/meshy-studio/pull/6) adds 38 PNG masters across 14 more items. [Browse the illustrated index](https://github.com/jerm747-dev/meshy-studio/blob/431a7aab06f0700f861e8c3fe9e5981a8b735135/C_Venues/747GP_Venue_Art_02.jpg) to prioritize signs, flags, runway paint and ground textures. These 2D assets can be converted directly for the game without a Meshy generation job.

[Meshy Studio PR #7](https://github.com/jerm747-dev/meshy-studio/pull/7) adds the six sky and landscape masters for Test Circuit and Piedmont Run. [Compare both venues and four shared plant variants](https://github.com/jerm747-dev/meshy-studio/blob/2cd1c46f67b8a14e90a8fbab0c3b6acaa799dc48/C_Venues/747GP_Venue_Art_03.jpg). The alternate loblolly pine, white oak, wax myrtle and broomsedge cards supplement existing vegetation and do not add checklist entries.

[Meshy Studio PR #8](https://github.com/jerm747-dev/meshy-studio/pull/8) adds the six Peachline entries, a shared orchard tree, the parked-car strip and the three fallback sky domes. [Review the 12 PNG masters together](https://github.com/jerm747-dev/meshy-studio/blob/13d10eaecfaf0209cb58fbdf2b2fbd80e81062e1/C_Venues/747GP_Venue_Art_04.jpg). The three fallback domes count as one checklist item.

[Meshy Studio PR #11](https://github.com/jerm747-dev/meshy-studio/pull/11) adds seven entries each for Coatl Canyon and Glenhaven plus five shared vegetation cards. [Compare the two venues and 21 PNG masters](https://github.com/jerm747-dev/meshy-studio/blob/734ec0f1717f5a2d49322cd9c197e70a37af836b/C_Venues/747GP_Venue_Art_05.jpg).

[Meshy Studio PR #12](https://github.com/jerm747-dev/meshy-studio/pull/12) adds Coquina, Crown Valley and Kasumi plus six shared plant cards. [Compare the three venues and 29 PNG masters](https://github.com/jerm747-dev/meshy-studio/blob/a3bc794e237f74eb66dbe49d2a3a374af78e7560/C_Venues/747GP_Venue_Art_06.jpg).

[Meshy Studio PR #13](https://github.com/jerm747-dev/meshy-studio/pull/13) provides the [final 34 entries](https://github.com/jerm747-dev/meshy-studio/blob/4a0f4b0210519c00d4ccfc5f99ffe222ab008613/C_Venues/747GP_Venue_Art_07.jpg) including Duas Represas, Morava, Burgwald, the dirt kit and eight plants. [Browse all 118 entries](https://github.com/jerm747-dev/meshy-studio/blob/4a0f4b0210519c00d4ccfc5f99ffe222ab008613/C_Venues/747GP_Art_Index.md) across 163 PNG masters and four optional variants. All artwork is prepared for review. Conversion, placement and testing remain separate.

## How to deliver

- Save each master as a PNG at the **Save master as** path in the `jerm747-dev/meshy-studio` repo (create the folders). Queen City uses its existing `B_Queen_City` folder; every other venue uses `C_Venues/<CODE>_<Name>/`.
- You don't need to make the game files. The integration step converts each master to the **Game file** (webp or jpg, game size) under `jerm747-dev/public/sites/747-heavy/games/747gp/`.
- Commit straight to main or as a PR, whichever is easier. A partial batch is fine; tick the boxes as you go.
- All names, brands and logos must be fictional. Skylines are composed silhouettes, not traced from photos.

## Standard sizes (use these when a row doesn't say)

| Kind (ID letter) | Master size | Rules |
|---|---|---|
| Sky dome (`-S`, "Sky dome") | 8192 x 4096, equirectangular | Sky and clouds only, horizon on the middle line, no sun disc (the game draws it), no ground |
| Skyline or hills panorama (`-S`, "near"/"far") | 8192 x 1024, transparent background | Wraps 360 degrees left to right, horizon line 80 % down. Near = city, buildings, nearest hills. Far = distant ridges in haze |
| Billboard or sign (`-C`) | 1024 x 384 (8:3) | One design per file; sets are numbered `_1`, `_2`... |
| Crowd atlas (`-C`, "Crowd") | 1024 x 256, transparent | Left half idle, right half cheering, same seat positions in both halves, 4 rows x 10 seats |
| Banners, strips, decals (`-C`) | As the row says | Transparent background where it overlays something |
| Ground texture (`-G`) | 1024 x 1024 | Seamless tile, about 2 m of ground per tile, flat even lighting |
| Vegetation card | 1024 px tall, transparent | One plant, centred, trunk base on the bottom edge, no ground or shadow, lit from the upper left |

## Queen City (`charlotte`) · 8 items

Source folder: `meshy-studio/B_Queen_City/` · Game folder: `747gp/venues/charlotte/` · Details: [queen-city.md](tracks/queen-city.md)

| Done | ID | Draw | Size and notes | Save master as | Game file | Where it shows |
|---|---|---|---|---|---|---|
| ☑ | QC-C01 | Crowd atlas, idle and cheering | 1024 x 256, left half idle, right half cheering, 4 rows x 10 seats, shirts in navy, yellow, white, red, teal | `B_Queen_City/05_Crowd/QC-C01_Crowd_Atlas.png` | `venues/charlotte/cards/crowd.webp` | `qcFans()` in race.html loads it in place of the canvas atlas; proving straight stands too |
| ☑ | QC-C02 | Crowd shirt tint mask | Same layout as QC-C01, white = shirt | `B_Queen_City/05_Crowd/QC-C02_Crowd_Shirt_Mask.png` | `venues/charlotte/cards/crowd-mask.webp` | Optional: lets other venues retint QC-C01 |
| ☑ | QC-C03 | Close-row spectator cards (eight people) | 512 px tall, full body, alpha | `B_Queen_City/05_Crowd/QC-C03_Front_Row_<1-8>.png` | `venues/charlotte/cards/fan-<1-8>.webp` | Front rows nearest the pit straight in the proving straight |
| ☑ | QC-S01 | Sky dome, day | 8192 x 4096 master, scattered summer cumulus, warm haze band | `B_Queen_City/06_Sky/QC-S01_Dome_Day.png` | `venues/charlotte/sky/dome-day.webp` | GPSky cloud layer |
| ☑ | QC-S02 | Sky dome, sunset | Same orientation as QC-S01 | `B_Queen_City/06_Sky/QC-S02_Dome_Sunset.png` | `venues/charlotte/sky/dome-sunset.webp` | GPSky, Day to Dusk |
| ☑ | QC-S03 | Sky dome, night | City glow low in the Uptown direction | `B_Queen_City/06_Sky/QC-S03_Dome_Night.png` | `venues/charlotte/sky/dome-night.webp` | GPSky, night races under the floodlights |
| ☑ | QC-S04 | Uptown skyline panorama (near) | 8192 x 1024, alpha, towers only in one 40 degree arc (Uptown direction, local +Z in `queen-city.js`), pine treeline everywhere else | `B_Queen_City/06_Sky/QC-S04_Skyline_Near.png` | `venues/charlotte/bg/skyline-near.webp` | Replaces the procedural Uptown in `GPOverlook` at distance; `buildRidges()` near layer |
| ☑ | QC-S05 | Wooded hills panorama (far) | Low rolling Piedmont hills, blue haze | `B_Queen_City/06_Sky/QC-S05_Hills_Far.png` | `venues/charlotte/bg/skyline-far.webp` | `buildRidges()` far layer |

## Proving straight (`proving-straight`) · 3 items

Source folder: `meshy-studio/C_Venues/PS_Proving_Straight/` · Game folder: `747gp/venues/proving-straight/` · Details: [proving-straight.md](tracks/proving-straight.md)

| Done | ID | Draw | Size and notes | Save master as | Game file | Where it shows |
|---|---|---|---|---|---|---|
| ☑ | PS-C01 | Mile marker boards 1 to 5 | 256 x 512 each, 747 white on graphite | `C_Venues/PS_Proving_Straight/03_Cards/PS-C01_Mile_Markers_<1-5>.png` | `venues/proving-straight/cards/mile-<n>.webp` | Every mile on the right verge |
| ☑ | PS-C02 | Speed trap sign set | 1024 x 384 | `C_Venues/PS_Proving_Straight/03_Cards/PS-C02_Speed_Trap.png` | `venues/proving-straight/cards/speed-trap.webp` | On PS01's panel and 200 m before it |
| ☑ | PS-C03 | 747 Proving Ground billboard set (two designs) | 1024 x 384, fictional 747 facility branding | `C_Venues/PS_Proving_Straight/03_Cards/PS-C03_Proving_Ground_<1-2>.png` | `venues/proving-straight/cards/proving-<1-2>.webp` | Where the woods open at the chicane entry |

## Shared (any venue) (`_shared`) · 9 items

Source folder: `meshy-studio/C_Venues/SH_Shared/` · Game folder: `747gp/venues/_shared/` · Details: [shared-kit.md](tracks/shared-kit.md)

| Done | ID | Draw | Size and notes | Save master as | Game file | Where it shows |
|---|---|---|---|---|---|---|
| ☑ | SH-C01 | Fictional sponsor billboard set (six designs in the 747 family: tyres, fuel, energy drink, watch, airline, oil) | 1024 x 384 each | `C_Venues/SH_Shared/03_Cards/SH-C01_Sponsor_Billboard_<1-6>.png` | `venues/_shared/cards/billboard-<1-6>.webp` | Any venue; each venue also gets one or two of its own |
| ☑ | SH-C02 | Braking boards 300 / 200 / 100 | 256 x 512 each | `C_Venues/SH_Shared/03_Cards/SH-C02_Braking_Board_<300,200,100>.png` | `venues/_shared/cards/brake-<300,200,100>.webp` | Before every heavy braking zone |
| ☑ | SH-C03 | Corner number boards 1 to 20 | 256 x 256 atlas | `C_Venues/SH_Shared/03_Cards/SH-C03_Corner_Numbers.png` | `venues/_shared/cards/corner-numbers.webp` | Marshal posts and corner entries |
| ☑ | SH-C04 | Generic crowd atlas (two frames) | 1024 x 256 | `C_Venues/SH_Shared/03_Cards/SH-C04_Crowd_Atlas.png` | `venues/_shared/cards/crowd.webp` | Fallback when a venue has no crowd of its own |
| ☑ | SH-C05 | Fence banner wraps (three designs) | 1024 x 128 | `C_Venues/SH_Shared/03_Cards/SH-C05_Fence_Banner_<1-3>.png` | `venues/_shared/cards/fence-banner-<1-3>.webp` | Catch fences and footbridges |
| ☑ | SH-C06 | Flags on poles (747 GP flag, checkered, three fictional venue flags) | 256 x 512 | `C_Venues/SH_Shared/03_Cards/SH-C06_Flag_<name>.png` | `venues/_shared/cards/flag-<name>.webp` | Grandstand roofs, gantry |
| ☑ | SH-C07 | Parked-car field (cars from above and 3/4 at distance) | 2048 x 256 strip | `C_Venues/SH_Shared/03_Cards/SH-C07_Parked_Cars.png` | `venues/_shared/cards/parked-cars.webp` | Car parks beyond 150 m |
| ☑ | SH-C08 | Pit board and garage banner set | 512 x 256 | `C_Venues/SH_Shared/03_Cards/SH-C08_Pit_Board_<1-n>.png` | `venues/_shared/cards/pit-board-<1-n>.webp` | Garage backs, pit wall |
| ☑ | SH-S01..S03 | Generic sky domes: clear day, scattered cumulus, overcast | 8192 x 4096 master | `C_Venues/SH_Shared/04_Sky/SH-S0<1-3>_Dome_<Clear,Cumulus,Overcast>.png` | `venues/_shared/sky/dome-<clear,cumulus,overcast>.webp` | Fallback dome for any venue until it has its own |

## 747 Test Circuit (`test`) · 7 items

Source folder: `meshy-studio/C_Venues/TC_747_Test_Circuit/` · Game folder: `747gp/venues/test/` · Details: [747-test-circuit.md](tracks/747-test-circuit.md)

| Done | ID | Draw | Size and notes | Save master as | Game file | Where it shows |
|---|---|---|---|---|---|---|
| ☑ | TC-C01 | 747 brand billboard set (three) | 1024 x 384 | `C_Venues/TC_747_Test_Circuit/03_Cards/TC-C01_747_Billboard_<1-3>.png` | `venues/test/cards/billboard-<1-3>.webp` | Start straight, hairpin, back straight |
| ☑ | TC-C02 | Runway markings and hazard chevrons | 1024 x 1024 tile, alpha | `C_Venues/TC_747_Test_Circuit/03_Cards/TC-C02_Runway_Marks.png` | `venues/test/cards/runway-marks.webp` | Painted on the disused runway beside the back straight |
| ☑ | TC-C03 | Crowd atlas | 1024 x 256, two frames, 747 orange and white shirts, team staff in graphite | `C_Venues/TC_747_Test_Circuit/03_Cards/TC-C03_Crowd_Atlas.png` | `venues/test/cards/crowd.webp` | `qcFans()` |
| ☑ | TC-S01 | Sky dome, day | Clear high sky with a few contrails | `C_Venues/TC_747_Test_Circuit/04_Sky/TC-S01_Dome_Day.png` | `venues/test/sky/dome-day.webp` | GPSky cloud layer |
| ☑ | TC-S02 | Airfield skyline (near) | Hangars, a water tower and treeline in one arc, pine woods elsewhere | `C_Venues/TC_747_Test_Circuit/04_Sky/TC-S02_Skyline_Near.png` | `venues/test/bg/skyline-near.webp` | `buildRidges()` near |
| ☑ | TC-S03 | Hills (far) | Low blue Piedmont ridges | `C_Venues/TC_747_Test_Circuit/04_Sky/TC-S03_Hills_Far.png` | `venues/test/bg/skyline-far.webp` | `buildRidges()` far |
| ☑ | TC-G01 | Weathered runway concrete | 1024 seamless, expansion joints, tyre marks | `C_Venues/TC_747_Test_Circuit/05_Ground/TC-G01_Runway_Concrete.png` | `venues/test/ground/runway-concrete.jpg` | Runway strip and paddock |

## Piedmont Run (`vir`) · 6 items

Source folder: `meshy-studio/C_Venues/PR_Piedmont_Run/` · Game folder: `747gp/venues/vir/` · Details: [piedmont-run.md](tracks/piedmont-run.md)

| Done | ID | Draw | Size and notes | Save master as | Game file | Where it shows |
|---|---|---|---|---|---|---|
| ☑ | PR-C01 | Country billboard set (two: feed store, BBQ) | 1024 x 384, fictional | `C_Venues/PR_Piedmont_Run/03_Cards/PR-C01_Billboard_<1-2>.png` | `venues/vir/cards/billboard-<1-2>.webp` | Start straight and the long back straight |
| ☑ | PR-C02 | Crowd atlas | Casual: caps, plaid, sundresses | `C_Venues/PR_Piedmont_Run/03_Cards/PR-C02_Crowd_Atlas.png` | `venues/vir/cards/crowd.webp` | `qcFans()` at the small stands |
| ☑ | PR-S01 | Sky dome, late afternoon | Warm, soft cumulus, golden haze | `C_Venues/PR_Piedmont_Run/04_Sky/PR-S01_Dome_Afternoon.png` | `venues/vir/sky/dome-day.webp` | GPSky |
| ☑ | PR-S02 | Farmland panorama (near) | Pasture, tree lines, a far farmhouse and silo, no city | `C_Venues/PR_Piedmont_Run/04_Sky/PR-S02_Farmland_Near.png` | `venues/vir/bg/skyline-near.webp` | `buildRidges()` near |
| ☑ | PR-S03 | Hills (far) | Gentle blue ridges | `C_Venues/PR_Piedmont_Run/04_Sky/PR-S03_Hills_Far.png` | `venues/vir/bg/skyline-far.webp` | `buildRidges()` far |
| ☑ | PR-G01 | Red clay bank | 1024 seamless | `C_Venues/PR_Piedmont_Run/05_Ground/PR-G01_Red_Clay.png` | `venues/vir/ground/red-clay.jpg` | Cut banks and farm tracks; shared with Piedmont Red Clay |

## Peachline Speedway (`atlanta`) · 6 items

Source folder: `meshy-studio/C_Venues/PL_Peachline/` · Game folder: `747gp/venues/atlanta/` · Details: [peachline.md](tracks/peachline.md)

| Done | ID | Draw | Size and notes | Save master as | Game file | Where it shows |
|---|---|---|---|---|---|---|
| ☑ | PL-C01 | Peachline billboard set (two) | 1024 x 384, fictional peach farm and soda brands | `C_Venues/PL_Peachline/03_Cards/PL-C01_Billboard_<1-2>.png` | `venues/atlanta/cards/billboard-<1-2>.webp` | Backstretch |
| ☑ | PL-C02 | Crowd atlas | Peach, white, teal and red shirts, sun hats | `C_Venues/PL_Peachline/03_Cards/PL-C02_Crowd_Atlas.png` | `venues/atlanta/cards/crowd.webp` | `qcFans()` |
| ☑ | PL-C03 | Water tower town name | 1024 x 128, fictional town name | `C_Venues/PL_Peachline/03_Cards/PL-C03_Tower_Name.png` | `venues/atlanta/cards/tower-name.webp` | On PL02's band |
| ☑ | PL-S01 | Sky dome, hot day | Pale hazy blue, towering cumulus far off | `C_Venues/PL_Peachline/04_Sky/PL-S01_Dome_Day.png` | `venues/atlanta/sky/dome-day.webp` | GPSky |
| ☑ | PL-S02 | Sky dome, sunset | Deep orange and pink | `C_Venues/PL_Peachline/04_Sky/PL-S02_Dome_Sunset.png` | `venues/atlanta/sky/dome-sunset.webp` | GPSky, Day to Dusk |
| ☑ | PL-S03 | Skyline panorama (near) | Pine treeline all round; small Atlanta cluster in a 15 degree arc to the north, low and hazy | `C_Venues/PL_Peachline/04_Sky/PL-S03_Skyline_Near.png` | `venues/atlanta/bg/skyline-near.webp` | `buildRidges()` near |

## Coatl Canyon Raceway (`coatl_canyon`) · 7 items

Source folder: `meshy-studio/C_Venues/CC_Coatl_Canyon/` · Game folder: `747gp/venues/coatl_canyon/` · Details: [coatl-canyon.md](tracks/coatl-canyon.md)

| Done | ID | Draw | Size and notes | Save master as | Game file | Where it shows |
|---|---|---|---|---|---|---|
| ☑ | CC-C01 | Papel picado banner strings | 1024 x 256 alpha, bright paper flags, generic cut patterns | `C_Venues/CC_Coatl_Canyon/03_Cards/CC-C01_Papel_Picado.png` | `venues/coatl_canyon/cards/papel-picado.webp` | Strung over the paddock and pit exit |
| ☑ | CC-C02 | Talavera tile billboard set (two) | 1024 x 384, fictional brands framed in blue and white tile | `C_Venues/CC_Coatl_Canyon/03_Cards/CC-C02_Billboard_<1-2>.png` | `venues/coatl_canyon/cards/billboard-<1-2>.webp` | Start straight, Tollan Hairpin |
| ☑ | CC-C03 | Crowd atlas | Sun hats, bright shirts, flags | `C_Venues/CC_Coatl_Canyon/03_Cards/CC-C03_Crowd_Atlas.png` | `venues/coatl_canyon/cards/crowd.webp` | `qcFans()` |
| ☑ | CC-S01 | Sky dome, afternoon | Deep dry blue, few clouds | `C_Venues/CC_Coatl_Canyon/04_Sky/CC-S01_Dome_Afternoon.png` | `venues/coatl_canyon/sky/dome-day.webp` | GPSky (sun at elev 34, az 235 in `TRACK_DB`) |
| ☑ | CC-S02 | Canyon walls (near) | Ochre cliffs and mesas, pine on the rim, aqueduct line in one arc | `C_Venues/CC_Coatl_Canyon/04_Sky/CC-S02_Canyon_Near.png` | `venues/coatl_canyon/bg/skyline-near.webp` | `buildRidges()` near |
| ☑ | CC-S03 | Volcano and ranges (far) | Hazy ranges with one distant snow-capped volcano cone | `C_Venues/CC_Coatl_Canyon/04_Sky/CC-S03_Ranges_Far.png` | `venues/coatl_canyon/bg/skyline-far.webp` | `buildRidges()` far |
| ☑ | CC-G01 | Canyon sandstone | 1024 seamless | `C_Venues/CC_Coatl_Canyon/05_Ground/CC-G01_Sandstone.png` | `venues/coatl_canyon/ground/sandstone.jpg` | Cut slopes and rocky verges |

## Glenhaven Circuit (`watkins_glen`) · 7 items

Source folder: `meshy-studio/C_Venues/GH_Glenhaven/` · Game folder: `747gp/venues/watkins_glen/` · Details: [glenhaven.md](tracks/glenhaven.md)

| Done | ID | Draw | Size and notes | Save master as | Game file | Where it shows |
|---|---|---|---|---|---|---|
| ☑ | GH-C01 | Billboard set (two: winery, maple syrup) | 1024 x 384, fictional | `C_Venues/GH_Glenhaven/03_Cards/GH-C01_Billboard_<1-2>.png` | `venues/watkins_glen/cards/billboard-<1-2>.webp` | Start straight, back straight |
| ☑ | GH-C02 | Crowd atlas | Jackets, flannel, beanies | `C_Venues/GH_Glenhaven/03_Cards/GH-C02_Crowd_Atlas.png` | `venues/watkins_glen/cards/crowd.webp` | `qcFans()` |
| ☑ | GH-C03 | Vineyard rows | 2048 x 256 strip, alpha, autumn vines | `C_Venues/GH_Glenhaven/03_Cards/GH-C03_Vineyard_Rows.png` | `venues/watkins_glen/cards/vineyard.webp` | Hillside below the descent, beyond 150 m |
| ☑ | GH-C04 | Timing tower clock face | 512 x 512 | `C_Venues/GH_Glenhaven/03_Cards/GH-C04_Clock_Face.png` | `venues/watkins_glen/cards/clock.webp` | On GH01 |
| ☑ | GH-S01 | Sky dome, autumn | Crisp high blue with broken stratocumulus | `C_Venues/GH_Glenhaven/04_Sky/GH-S01_Dome_Autumn.png` | `venues/watkins_glen/sky/dome-day.webp` | GPSky |
| ☑ | GH-S02 | Lake and vineyard panorama (near) | Autumn woods, a long lake in one 60 degree arc, a village steeple at the lake head | `C_Venues/GH_Glenhaven/04_Sky/GH-S02_Lake_Near.png` | `venues/watkins_glen/bg/skyline-near.webp` | `buildRidges()` near |
| ☑ | GH-S03 | Hills (far) | Long rounded glacial ridges | `C_Venues/GH_Glenhaven/04_Sky/GH-S03_Hills_Far.png` | `venues/watkins_glen/bg/skyline-far.webp` | `buildRidges()` far |

## Coquina Speedway (`daytona`) · 7 items

Source folder: `meshy-studio/C_Venues/CQ_Coquina/` · Game folder: `747gp/venues/daytona/` · Details: [coquina.md](tracks/coquina.md)

| Done | ID | Draw | Size and notes | Save master as | Game file | Where it shows |
|---|---|---|---|---|---|---|
| ☑ | CQ-C01 | Billboard set (two: surf shop, sunscreen) | 1024 x 384, fictional | `C_Venues/CQ_Coquina/03_Cards/CQ-C01_Billboard_<1-2>.png` | `venues/daytona/cards/billboard-<1-2>.webp` | Backstretch, turns |
| ☑ | CQ-C02 | Crowd atlas | Tank tops, sun hats, coral and white | `C_Venues/CQ_Coquina/03_Cards/CQ-C02_Crowd_Atlas.png` | `venues/daytona/cards/crowd.webp` | `qcFans()` |
| ☑ | CQ-S01 | Sky dome, coastal afternoon | Towering cumulus building inland, clear toward the sea | `C_Venues/CQ_Coquina/04_Sky/CQ-S01_Dome_Day.png` | `venues/daytona/sky/dome-day.webp` | GPSky |
| ☑ | CQ-S02 | Sky dome, sunset | Pink and violet | `C_Venues/CQ_Coquina/04_Sky/CQ-S02_Dome_Sunset.png` | `venues/daytona/sky/dome-sunset.webp` | GPSky |
| ☑ | CQ-S03 | Beachfront panorama (near) | Palms all round; beachfront hotel blocks in one 50 degree arc (east); a red-brick lighthouse far south | `C_Venues/CQ_Coquina/04_Sky/CQ-S03_Beachfront_Near.png` | `venues/daytona/bg/skyline-near.webp` | `buildRidges()` near |
| ☑ | CQ-S04 | Ocean horizon (far) | Flat sea-haze line to the east, flat scrubland inland | `C_Venues/CQ_Coquina/04_Sky/CQ-S04_Ocean_Far.png` | `venues/daytona/bg/skyline-far.webp` | `buildRidges()` far |
| ☑ | CQ-G01 | Sand and shell ground | 1024 seamless | `C_Venues/CQ_Coquina/05_Ground/CQ-G01_Sand_Shell.png` | `venues/daytona/ground/sand-shell.jpg` | Infield paths, lake shore |

## Crown Valley Motor Club (`monticello`) · 5 items

Source folder: `meshy-studio/C_Venues/CV_Crown_Valley/` · Game folder: `747gp/venues/monticello/` · Details: [crown-valley.md](tracks/crown-valley.md)

| Done | ID | Draw | Size and notes | Save master as | Game file | Where it shows |
|---|---|---|---|---|---|---|
| ☑ | CV-C01 | Club signage set (three: clubhouse, paddock, corner names) | 1024 x 384, minimal black and white, fictional crest | `C_Venues/CV_Crown_Valley/03_Cards/CV-C01_Club_Signs_<1-3>.png` | `venues/monticello/cards/club-<1-3>.webp` | Paddock, clubhouse, corners |
| ☑ | CV-C02 | Member crowd atlas | Sparse: 50 % empty seats, smart casual | `C_Venues/CV_Crown_Valley/03_Cards/CV-C02_Crowd_Atlas.png` | `venues/monticello/cards/crowd.webp` | Clubhouse terrace and the one bleacher |
| ☑ | CV-S01 | Sky dome, early summer | Fresh blue, fair-weather cumulus | `C_Venues/CV_Crown_Valley/04_Sky/CV-S01_Dome_Day.png` | `venues/monticello/sky/dome-day.webp` | GPSky |
| ☑ | CV-S02 | Foothills (near) | Wooded hills, meadows, a barn roof or two | `C_Venues/CV_Crown_Valley/04_Sky/CV-S02_Foothills_Near.png` | `venues/monticello/bg/skyline-near.webp` | `buildRidges()` near |
| ☑ | CV-S03 | Catskill ridges (far) | Taller layered blue ridges than Piedmont | `C_Venues/CV_Crown_Valley/04_Sky/CV-S03_Catskills_Far.png` | `venues/monticello/bg/skyline-far.webp` | `buildRidges()` far |

## Kasumi Circuit (`suzuka`) · 7 items

Source folder: `meshy-studio/C_Venues/KC_Kasumi/` · Game folder: `747gp/venues/suzuka/` · Details: [kasumi.md](tracks/kasumi.md)

| Done | ID | Draw | Size and notes | Save master as | Game file | Where it shows |
|---|---|---|---|---|---|---|
| ☑ | KC-C01 | Billboard set (two) | 1024 x 384, fictional brands, Latin text only (no invented Japanese) | `C_Venues/KC_Kasumi/03_Cards/KC-C01_Billboard_<1-2>.png` | `venues/suzuka/cards/billboard-<1-2>.webp` | Main straight, hairpin |
| ☑ | KC-C02 | Vertical banner flags (team colours) | 256 x 1024 atlas of four designs | `C_Venues/KC_Kasumi/03_Cards/KC-C02_Banners.png` | `venues/suzuka/cards/banners.webp` | Rows behind the stands and along the paddock |
| ☑ | KC-C03 | Crowd atlas | Team shirts, caps, small flags | `C_Venues/KC_Kasumi/03_Cards/KC-C03_Crowd_Atlas.png` | `venues/suzuka/cards/crowd.webp` | `qcFans()` |
| ☑ | KC-S01 | Sky dome, misty morning | Soft pale sky, high thin cloud | `C_Venues/KC_Kasumi/04_Sky/KC-S01_Dome_Morning.png` | `venues/suzuka/sky/dome-day.webp` | GPSky (raise fog near the paddies) |
| ☑ | KC-S02 | Paddies and bay panorama (near) | Paddies, tea rows, cedar hills; banded factory chimneys in one 30 degree arc toward the bay | `C_Venues/KC_Kasumi/04_Sky/KC-S02_Paddies_Near.png` | `venues/suzuka/bg/skyline-near.webp` | `buildRidges()` near |
| ☑ | KC-S03 | Mountains (far) | Steep blue-green range | `C_Venues/KC_Kasumi/04_Sky/KC-S03_Mountains_Far.png` | `venues/suzuka/bg/skyline-far.webp` | `buildRidges()` far |
| ☑ | KC-G01 | Rice paddy ground | 1024 seamless, green rows with water glints | `C_Venues/KC_Kasumi/05_Ground/KC-G01_Paddy.png` | `venues/suzuka/ground/paddy.jpg` | Fields beyond the run-off |

## Duas Represas (`interlagos`) · 7 items

Source folder: `meshy-studio/C_Venues/DR_Duas_Represas/` · Game folder: `747gp/venues/interlagos/` · Details: [duas-represas.md](tracks/duas-represas.md)

| Done | ID | Draw | Size and notes | Save master as | Game file | Where it shows |
|---|---|---|---|---|---|---|
| ☑ | DR-C01 | Billboard set (two) | 1024 x 384, fictional brands | `C_Venues/DR_Duas_Represas/03_Cards/DR-C01_Billboard_<1-2>.png` | `venues/interlagos/cards/billboard-<1-2>.webp` | Main straight, the first-corner complex |
| ☑ | DR-C02 | Crowd atlas | Dense, flags in both frames, football-style shirts in generic colours | `C_Venues/DR_Duas_Represas/03_Cards/DR-C02_Crowd_Atlas.png` | `venues/interlagos/cards/crowd.webp` | `qcFans()` on stands and banks |
| ☑ | DR-C03 | Big waving flags | 1024 x 256, two frames | `C_Venues/DR_Duas_Represas/03_Cards/DR-C03_Waving_Flags.png` | `venues/interlagos/cards/flags.webp` | Over the crowd on the banks (two-frame like the crowd) |
| ☑ | DR-S01 | Sky dome, tropical afternoon | Big building cumulus, bright gaps | `C_Venues/DR_Duas_Represas/04_Sky/DR-S01_Dome_Day.png` | `venues/interlagos/sky/dome-day.webp` | GPSky |
| ☑ | DR-S02 | Sky dome, storm | Dark anvil over the city | `C_Venues/DR_Duas_Represas/04_Sky/DR-S02_Dome_Storm.png` | `venues/interlagos/sky/dome-storm.webp` | GPSky, for wet races when the chassis wet hooks are used |
| ☑ | DR-S03 | City skyline (near) | High-rises across 270 degrees, hillside housing below them, masts on ridges | `C_Venues/DR_Duas_Represas/04_Sky/DR-S03_City_Near.png` | `venues/interlagos/bg/skyline-near.webp` | `buildRidges()` near |
| ☑ | DR-S04 | Reservoir and hills (far) | Water glints in two gaps, green hills, far towers in haze | `C_Venues/DR_Duas_Represas/04_Sky/DR-S04_Reservoir_Far.png` | `venues/interlagos/bg/skyline-far.webp` | `buildRidges()` far |

## Morava Ring (`brno`) · 6 items

Source folder: `meshy-studio/C_Venues/MR_Morava_Ring/` · Game folder: `747gp/venues/brno/` · Details: [morava-ring.md](tracks/morava-ring.md)

| Done | ID | Draw | Size and notes | Save master as | Game file | Where it shows |
|---|---|---|---|---|---|---|
| ☑ | MR-C01 | Billboard set (two) | 1024 x 384, fictional | `C_Venues/MR_Morava_Ring/03_Cards/MR-C01_Billboard_<1-2>.png` | `venues/brno/cards/billboard-<1-2>.webp` | Start straight, stadium section |
| ☑ | MR-C02 | Grandstand crowd atlas | Biker jackets, team colours, flares of smoke | `C_Venues/MR_Morava_Ring/03_Cards/MR-C02_Crowd_Atlas.png` | `venues/brno/cards/crowd.webp` | `qcFans()` |
| ☑ | MR-C03 | Grass-bank crowd blanket | 1024 x 512 alpha, people seen from the track sitting and standing on grass, two frames | `C_Venues/MR_Morava_Ring/03_Cards/MR-C03_Bank_Crowd.png` | `venues/brno/cards/bank-crowd.webp` | Laid on the amphitheatre slope, tiled |
| ☑ | MR-S01 | Sky dome, summer | Continental summer cumulus | `C_Venues/MR_Morava_Ring/04_Sky/MR-S01_Dome_Day.png` | `venues/brno/sky/dome-day.webp` | GPSky |
| ☑ | MR-S02 | Forest hills and village (near) | Forest, fields, red roofs, a spire | `C_Venues/MR_Morava_Ring/04_Sky/MR-S02_Hills_Near.png` | `venues/brno/bg/skyline-near.webp` | `buildRidges()` near |
| ☑ | MR-S03 | City on the horizon (far) | Faint castle hill and two cathedral spires in one 20 degree arc to the east | `C_Venues/MR_Morava_Ring/04_Sky/MR-S03_City_Far.png` | `venues/brno/bg/skyline-far.webp` | `buildRidges()` far |

## Burgwald Ring (`nordschleife`) · 9 items

Source folder: `meshy-studio/C_Venues/BR_Burgwald_Ring/` · Game folder: `747gp/venues/nordschleife/` · Details: [burgwald-ring.md](tracks/burgwald-ring.md)

| Done | ID | Draw | Size and notes | Save master as | Game file | Where it shows |
|---|---|---|---|---|---|---|
| ☑ | BR-C01 | Road graffiti decal atlas | 2048 x 2048, 16 tiles of fan names and drawings, all fictional, worn | `C_Venues/BR_Burgwald_Ring/03_Cards/BR-C01_Road_Graffiti.png` | `venues/nordschleife/cards/road-graffiti.webp` | Painted on the road surface; add as an extra decal sheet next to `visuals/surface.js` wear decals |
| ☑ | BR-C02 | Billboard set (two) | 1024 x 384, fictional | `C_Venues/BR_Burgwald_Ring/03_Cards/BR-C02_Billboard_<1-2>.png` | `venues/nordschleife/cards/billboard-<1-2>.webp` | Start area only |
| ☑ | BR-C03 | Crowd atlas | Rain jackets, umbrellas | `C_Venues/BR_Burgwald_Ring/03_Cards/BR-C03_Crowd_Atlas.png` | `venues/nordschleife/cards/crowd.webp` | Start-area stand |
| ☑ | BR-C04 | Standing fans behind the fence | 1024 x 256, two frames | `C_Venues/BR_Burgwald_Ring/03_Cards/BR-C04_Fence_Fans.png` | `venues/nordschleife/cards/fence-fans.webp` | Spectator spots, behind SH-K04 |
| ☑ | BR-C05 | Castle ruin far card | 1024 x 512 alpha | `C_Venues/BR_Burgwald_Ring/03_Cards/BR-C05_Castle_Far.png` | `venues/nordschleife/cards/castle-far.webp` | Far LOD of BR01 |
| ☑ | BR-S01 | Sky dome, overcast | Low grey deck with brighter breaks | `C_Venues/BR_Burgwald_Ring/04_Sky/BR-S01_Dome_Overcast.png` | `venues/nordschleife/sky/dome-day.webp` | GPSky (fog density already 0.0006) |
| ☑ | BR-S02 | Sky dome, sunny breaks | Showers clearing, big cumulus | `C_Venues/BR_Burgwald_Ring/04_Sky/BR-S02_Dome_Sunny.png` | `venues/nordschleife/sky/dome-sunny.webp` | GPSky alternate |
| ☑ | BR-S03 | Eifel hills and villages (near) | Forested hills, patches of fields, a village roofline | `C_Venues/BR_Burgwald_Ring/04_Sky/BR-S03_Eifel_Near.png` | `venues/nordschleife/bg/skyline-near.webp` | `buildRidges()` near |
| ☑ | BR-S04 | Volcanic hills (far) | Rounded volcanic cones in haze | `C_Venues/BR_Burgwald_Ring/04_Sky/BR-S04_Volcanic_Far.png` | `venues/nordschleife/bg/skyline-far.webp` | `buildRidges()` far |

## Dirt tracks (all three) (`_dirt`) · 4 items

Source folder: `meshy-studio/C_Venues/DT_Dirt/` · Game folder: `747gp/venues/_dirt/` · Details: [dirt-tracks.md](tracks/dirt-tracks.md)

| Done | ID | Draw | Size and notes | Save master as | Game file | Where it shows |
|---|---|---|---|---|---|---|
| ☑ | DT-C01 | Fence banner set (three) | 1024 x 128 each, fictional local sponsors (tyre shop, diner, feed store) | `C_Venues/DT_Dirt/03_Cards/DT-C01_Fence_Banners_<1-3>.png` | `venues/_dirt/cards/banners.webp` | Zip-tied to the paddock and start fence |
| ☑ | DT-C02 | Tailgate crowd | 1024 x 256 alpha, two frames, people standing in and around pickup beds | `C_Venues/DT_Dirt/03_Cards/DT-C02_Tailgate_Crowd.png` | `venues/_dirt/cards/tailgate-crowd.webp` | Row of pickups along the main straight |
| ☑ | DT-C03 | Paddock pickup and trailer field | 2048 x 256 strip | `C_Venues/DT_Dirt/03_Cards/DT-C03_Paddock_Field.png` | `venues/_dirt/cards/paddock.webp` | Beyond 80 m on the paddock side |
| ☑ | DT-G01 | Dry packed clay verge | 1024 seamless, dry, tyre tracks, no puddles | `C_Venues/DT_Dirt/05_Ground/DT-G01_Packed_Clay.png` | `venues/_dirt/ground/packed-clay.jpg` | Paddock and verges (tinted per track colour) |

## Vegetation cards (shared by all venues) · 20 items

Source folder: `meshy-studio/C_Venues/SH_Shared/07_Vegetation/` · Game folder: `747gp/veg/` · Details: [shared-kit.md](tracks/shared-kit.md) (vegetation library). Draw these with the venue that uses them first.

| Done | File | Plant | Size | Save master as | Game file | First venue |
|---|---|---|---|---|---|---|
| ☑ | tree-peach-orchard | Peach tree (orchard rows) | 3 to 5 m tall in game | `C_Venues/SH_Shared/07_Vegetation/tree-peach-orchard.png` | `veg/tree-peach-orchard.webp` | Peachline first |
| ☑ | tree-sabal-palm | Sabal (cabbage) palm | 8 to 15 m tall in game | `C_Venues/SH_Shared/07_Vegetation/tree-sabal-palm.png` | `veg/tree-sabal-palm.webp` | Coquina first |
| ☑ | tree-live-oak-moss | Live oak with Spanish moss | 10 to 15 m tall in game | `C_Venues/SH_Shared/07_Vegetation/tree-live-oak-moss.png` | `veg/tree-live-oak-moss.webp` | Coquina first |
| ☑ | tree-sugar-maple-fall | Sugar maple (autumn colour) | 15 to 22 m tall in game | `C_Venues/SH_Shared/07_Vegetation/tree-sugar-maple-fall.png` | `veg/tree-sugar-maple-fall.webp` | Glenhaven first |
| ☑ | tree-eastern-hemlock | Eastern hemlock | 15 to 25 m tall in game | `C_Venues/SH_Shared/07_Vegetation/tree-eastern-hemlock.png` | `veg/tree-eastern-hemlock.webp` | Glenhaven first |
| ☑ | tree-norway-spruce | Norway spruce | 20 to 35 m tall in game | `C_Venues/SH_Shared/07_Vegetation/tree-norway-spruce.png` | `veg/tree-norway-spruce.webp` | Burgwald first |
| ☑ | tree-european-beech | European beech | 20 to 30 m tall in game | `C_Venues/SH_Shared/07_Vegetation/tree-european-beech.png` | `veg/tree-european-beech.webp` | Burgwald first |
| ☑ | tree-scots-pine | Scots pine | 15 to 25 m tall in game | `C_Venues/SH_Shared/07_Vegetation/tree-scots-pine.png` | `veg/tree-scots-pine.webp` | Morava first |
| ☑ | tree-japanese-cedar | Japanese cedar (sugi) | 20 to 35 m tall in game | `C_Venues/SH_Shared/07_Vegetation/tree-japanese-cedar.png` | `veg/tree-japanese-cedar.webp` | Kasumi first |
| ☑ | tree-cherry-blossom | Cherry in blossom (optional spring variant) | 6 to 10 m tall in game | `C_Venues/SH_Shared/07_Vegetation/tree-cherry-blossom.png` | `veg/tree-cherry-blossom.webp` | Kasumi first |
| ☑ | tree-japanese-black-pine | Japanese black pine | 6 to 15 m tall in game | `C_Venues/SH_Shared/07_Vegetation/tree-japanese-black-pine.png` | `veg/tree-japanese-black-pine.webp` | Kasumi first |
| ☑ | tree-jacaranda | Jacaranda | 8 to 14 m tall in game | `C_Venues/SH_Shared/07_Vegetation/tree-jacaranda.png` | `veg/tree-jacaranda.webp` | Duas Represas first |
| ☑ | tree-eucalyptus | Eucalyptus | 20 to 35 m tall in game | `C_Venues/SH_Shared/07_Vegetation/tree-eucalyptus.png` | `veg/tree-eucalyptus.webp` | Duas Represas first |
| ☑ | tree-araucaria | Paraná pine (araucaria) | 15 to 30 m tall in game | `C_Venues/SH_Shared/07_Vegetation/tree-araucaria.png` | `veg/tree-araucaria.webp` | Duas Represas first |
| ☑ | tree-ahuehuete | Montezuma cypress | 15 to 25 m tall in game | `C_Venues/SH_Shared/07_Vegetation/tree-ahuehuete.png` | `veg/tree-ahuehuete.webp` | Coatl Canyon first |
| ☑ | shrub-agave | Agave, prickly pear | 1 to 2.5 m tall in game | `C_Venues/SH_Shared/07_Vegetation/shrub-agave.png` | `veg/shrub-agave.webp` | Coatl Canyon first |
| ☑ | shrub-nopal | Agave, prickly pear | 1 to 2.5 m tall in game | `C_Venues/SH_Shared/07_Vegetation/shrub-nopal.png` | `veg/shrub-nopal.webp` | Coatl Canyon first |
| ☑ | shrub-saw-palmetto | Saw palmetto | 1 to 2 m tall in game | `C_Venues/SH_Shared/07_Vegetation/shrub-saw-palmetto.png` | `veg/shrub-saw-palmetto.webp` | Coquina first |
| ☑ | shrub-hedge-row | Field hedge (hawthorn/hazel) | 2 to 4 m tall in game | `C_Venues/SH_Shared/07_Vegetation/shrub-hedge-row.png` | `veg/shrub-hedge-row.webp` | Burgwald first |
| ☑ | grass-pampas | Pampas-style plume grass | 1.5 to 3 m tall in game | `C_Venues/SH_Shared/07_Vegetation/grass-pampas.png` | `veg/grass-pampas.webp` | Duas Represas first |
