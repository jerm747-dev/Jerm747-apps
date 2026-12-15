# Pipeline, file layout and integration

How an item on a track list becomes a prop in the game. Everything here applies to every track file.

## 1. Track codes

Every venue has a two-letter code. It prefixes Meshy job names, so a GLB can always be traced to its venue.

| Code | Venue | Game id | Code | Venue | Game id |
|---|---|---|---|---|---|
| QC | Queen City (keeps its old `V01`..`V06` jobs) | `charlotte` | KC | Kasumi Circuit | `suzuka` |
| PS | Proving straight | `proving-straight.html` | DR | Duas Represas | `interlagos` |
| TC | 747 Test Circuit | `test` | MR | Morava Ring | `brno` |
| PR | Piedmont Run | `vir` | BR | Burgwald Ring | `nordschleife` |
| PL | Peachline Speedway | `atlanta` | DT | Dirt tracks (all three) | `test_dirt`, `coatl_dirt`, `piedmont_dirt` |
| CC | Coatl Canyon Raceway | `coatl_canyon` | SH | Shared, any venue | |
| GH | Glenhaven Circuit | `watkins_glen` | | | |
| CQ | Coquina Speedway | `daytona` | | | |
| CV | Crown Valley Motor Club | `monticello` | | | |

Asset ids inside a track file are `<CODE><NN>` for 3D (`PL01`), `<CODE>-C<NN>` for 2D cards (`PL-C01`), `<CODE>-S<NN>` for sky and skyline (`PL-S01`) and `<CODE>-G<NN>` for ground textures.

## 2. Where art lands

### Source art: `jerm747-dev/meshy-studio`

New venues go in a `C_Venues` folder, next to `A_Cinder_Wyvern` and `B_Queen_City`:

```
C_Venues/
  SH_Shared/            same layout as a venue
  PL_Peachline/
    00_Research/        notes.md with links; reference photos stay local, never ship them
    01_Concept/         PL_Overview.png (overhead or 3/4 venue board), PL_Mood.png
    02_Meshy_Props/     the Meshy pack (zip this folder for the cloud queue)
      Meshy_Queue.csv
      PL01_Ticket_Gate/
        PL01_Ticket_Gate_view1.png
        PL01_Ticket_Gate_view2.png   (optional)
    03_Cards/           2D masters: PL-C01_Billboard.png, PL-C02_Crowd_Atlas.png ...
    04_Sky/             PL-S01_Dome_Day.png, PL-S03_Skyline_Near.png ...
    05_Ground/          PL-G01_Infield_Grass.png ...
    06_Kit/             hand-model OBJ modules for long or repeating structures (packed by obj2kit.mjs into venues/<trackId>/kit.js)
```

Queen City keeps `B_Queen_City`; its missing crowd and sky land in `B_Queen_City/05_Crowd` and `B_Queen_City/06_Sky` (see [queen-city.md](queen-city.md)).

**Meshy queue.** Zip `02_Meshy_Props` and name the zip `<NN>_<CODE>_Props.zip`, where NN is the track's priority order (`03_PL_Props.zip`), so packs run in priority order. Drop it in `inbox/`. GLBs come back in `output/<NN>_<CODE>_Props/`. Columns of `Meshy_Queue.csv` follow `00_Meshy_Upload/Meshy_Queue.csv`:

```
order,job,images,multi_view,symmetry,target_faces,real_size_m,scale_after_import,notes
1,PL01_Ticket_Gate,1,off,on,8000,4 tall x 10 wide,yes,Entrance arch. Plain panel for the venue name.
```

### Game: `jerm747-dev/public/sites/747-heavy/games/747gp`

```
venues/
  <trackId>/            e.g. venues/atlanta/
    venue.json          palette, kit modules, prop placements, layers (schema below)
    kit.js              venue-only OBJ kit modules, if any (obj2kit.mjs)
    props.js            packed Meshy GLBs: window.__VENUE_PROPS['<trackId>']
    cards/              webp cards: billboards, signs, crowd atlas, flags, banners
    sky/                dome-day.webp, dome-sunset.webp, dome-night.webp
    bg/                 skyline-near.webp, skyline-far.webp
    ground/             venue-only tiling textures (jpg)
veg/                    shared vegetation cards, one species per file, any venue may use them
```

`TRACK_DB` in `race.html` already names slots (`sky/<id>.hdr`, `bg/<id>_360.webp`). Point them at the `venues/<trackId>/...` paths above when the art arrives; nothing reads them yet.

Vegetation is shared on purpose: a species card lives once in `veg/` (named `tree-<species>.webp`, `shrub-<species>.webp`, `grass-<species>.webp`) and each venue picks its own mix by weight. Only a plant that is truly unique to one venue (Burgwald's hedge rows, for example) still goes in `veg/`, because another venue may want it later.

## 3. What to make 3D and what to make 2D

| Make it 3D (Meshy) when | Make it 2D when |
|---|---|
| The car passes within about 40 m and sees it from several sides | It is only seen from the track side, or beyond about 150 m |
| It has depth the camera reads (booths, gates, bridges, towers, fuel pumps) | It is flat by nature (billboards, signs, banners, flags, painted lines) |
| It repeats in instances (tire stacks, marshal posts) | It is crowd, a skyline, a far hill or a sky |
| It is a landmark the venue is remembered by | It is foliage (cards already look right at speed) |

Large architecture (grandstands, garages, walls, fences) stays as **kit modules** (OBJ blockouts packed by `tools/747gp/obj2kit.mjs`), not Meshy, as Queen City did: Meshy is poor at long, exact, repeating structures.

## 4. Formats and budgets

| Asset | Concept or master | In the game | Budget |
|---|---|---|---|
| Meshy prop concept | PNG, one prop isolated on a plain light grey background, 3/4 view, whole prop in frame, no text, no ground shadow. 1024 to 2048 px. `_view2` from the opposite 3/4 if one side differs | GLB packed into `props.js` by `pack-props.mjs` | Small prop 1,500 to 3,000 tris at 512 px; building 5,000 to 10,000 tris at 1024 px. Meshy `target_faces` 6,000 to 15,000, reduced at pack time |
| Vegetation card | PNG with alpha, plant centred, trunk or stem base on the bottom edge, no ground, lit from the upper left. 1024 px tall | webp, 512 px on the long side (see `veg/`) | One card per species. Add the species to `VEG_FILES` and `FLORA` in `race.html` |
| Billboard or sign | PNG, 1024 x 384 (8:3), as `qc/billboard.webp` | webp, same size | Fictional brands only |
| Crowd atlas | PNG with alpha, 1024 x 256: two frames of the same 4 rows x 10 seats, left half idle, right half cheering. Optional matching shirt mask (white = shirt) | `cards/crowd.webp`, same size | One per venue; the race shifts the UV offset 0 / 0.5 to animate |
| Sky dome | Equirectangular, 8192 x 4096 master, sky and clouds only, horizon at the vertical centre, sun removed (the game draws the sun) | `sky/dome-<time>.webp`, 4096 x 2048 | Day required, sunset and night optional |
| Skyline or hills panorama | PNG with alpha, 8192 x 1024, wraps 360 degrees left to right, horizon line at 80 % down. Near layer (city, nearest hills) and far layer (distant ridges, haze) | `bg/skyline-near.webp`, `bg/skyline-far.webp`, 4096 x 512 | Two layers per venue |
| Ground texture | Seamless 1024 x 1024 sRGB, about 2 m per repeat | `ground/<name>.jpg` | 0 to 2 per venue; reuse `veg/grass-*.jpg` first |

Orientation for any placed asset: units are metres, +Y up, the face the driver should see points at -Z, as in the Queen City kit.

## 5. Where each kind of asset plugs into the code

Line numbers are from `race.html` at the time of writing; search for the function name if they have moved.

| Asset | Hook today | What the integration step does |
|---|---|---|
| Venue palette and env (grass tint, flora mix, sky tint) | `Object.assign(TRACKS.<id>.env, ...)` after `fileTrack` (about line 610) | Move each track's env into `venues/<id>/venue.json` and read it in `fileTrack` |
| Vegetation cards | `VEG_FILES` and `FLORA` (about lines 961 to 966), `buildVegetation` (about line 1645) | Add the species; `env.flora` and `env.shrubs` weights pick them per venue |
| Skyline and hill panoramas | `buildRidges()` (about line 1709) draws two procedural canvas ridges | Load `bg/skyline-far.webp` and `bg/skyline-near.webp` in place of the canvas when present |
| Sky dome | `visuals/sky.js` (GPSky) is procedural | Add an optional cloud dome texture blended over the gradient; keep the sun, fog and reflections owned by GPSky |
| Crowd | `qcFans()` (about line 1429) paints a canvas atlas | Load `cards/crowd.webp` instead of the canvas when the venue has one |
| Billboards and signs | `signGP()` and `qcBox()` (about line 1331), proving straight `qcSign()` | Venue loader places `cards/*.webp` from `venue.json` |
| Kit modules (stands, suites, garages, walls, fence) | Proving straight only: `buildQueenCity()` reads `qc/kit.js`. Race uses procedural `buildStands()` | Venue loader places kit modules along stations with the venue's material palette |
| Meshy props | Proving straight only: `buildQCProps()` reads `qc/props.js` | Venue loader loads `venues/<id>/props.js` and places from `venue.json` |
| Venue-only scenery code | `GPOverlook` (`visuals/queen-city.js`) runs only when `TRK.id==='charlotte'` | Becomes one venue's `landmarks` entry; other venues get their own |

### First implementation of the loader `visuals/venue.js` (GPVenue)

Race 1.3.31 loads a manifest for charlotte, test and vir after building the base track. A missing manifest leaves the base track playable. The loader checks that the venue is still active after asynchronous requests and disposes the old group when the track changes. Queen City uses the existing shared kit and prop scripts. Test and Piedmont use instanced geometry for art review. The broader schema below remains the target for later passes.

```
GPVenue.load(THREE, trackGroup, trackId, {T, DS, terrainY, loadScript, parse, outer})   // returns a promise; missing files are skipped
```

`pack-props.mjs` writes `window.__QC_PROPS` today. Give it a `--global` option (for example `--global "__VENUE_PROPS.atlanta"`) so each venue packs to its own key. Bump the `?v=` on every changed script tag in `race.html` (phones cache hard).

The implemented fields are id, palette, kit and props. A kit row uses s for its midpoint, count for modules and length for metres per module. Repeated props use count and step in lap fractions. Height sets the Meshy model height in metres. PR-K01 uses length for the whole fence run in metres. Environment settings and vegetation clearings are still in code.

### Target `venue.json` schema

```json
{
  "id": "atlanta",
  "palette": {"navy": "#1d2a44", "yellow": "#e8682c", "concrete": "#9a968d", "steel": "#8d9499"},
  "env": {"grass": [0.30, 0.48, 0.20], "tint": [1.0, 1.0, 0.95], "sky": "#9fc3e6",
          "flora": {"pine": 0.6, "oak": 0.2, "maple": 0.2}, "shrubs": {"waxmyrtle": 0.5, "inkberry": 0.5}},
  "layers": {"skyNear": "bg/skyline-near.webp", "skyFar": "bg/skyline-far.webp",
             "dome": {"day": "sky/dome-day.webp"}, "crowd": "cards/crowd.webp"},
  "kit": [{"module": "Covered_Grandstand_18m", "from": 0.92, "to": 0.08, "side": "out", "offset": 14}],
  "props": [{"prop": "PL01", "s": 0.50, "side": "in", "offset": 40, "yaw": 90, "scale": 1}],
  "cards": [{"card": "cards/billboard-1.webp", "s": 0.25, "side": "out", "offset": 22, "w": 12, "h": 4.5}]
}
```

- `s` is the fraction of the lap from the start line (0 to 1), as `stands` already uses. `side` is `in`/`out` for ovals and `left`/`right` for road courses (driver's view). `offset` is metres from the centreline.
- `palette` keys are the Queen City kit material names (`navy`, `yellow`, `concrete`, `steel`, `rubber`, `dark`); a venue recolours the kit by overriding them.

## 6. Definition of done for a venue

1. The track file's tables are filled in with final file names, and the status table in [README.md](README.md) is updated.
2. Every 3D item has a GLB in `meshy-studio/output/` that passed review (`output/747GP/REVIEW.md` style: triangles, textures, thumbnail).
3. The venue folder in the game exists, loads on a phone in classic WebGL, and keeps the race above its current frame rate on the Hover Deck.
4. Nothing in the venue copies a real track's logo, sponsor or signage wording.
