# Burgwald Ring (`nordschleife`)

Code `BR` · Priority **P4** · Road course, 20,210 m, about 60 turns, counter-clockwise, 300 m of elevation · Inspired by the Nürburgring Nordschleife, in the Eifel hills of western Germany · *Burgwald* means castle forest

**Status:** layout draft. Already has its own flora mix in `race.html` (pine 0.65, birch, Meshy birch, maple) and 6,000 trees. At 20 km it needs the most placement work of any venue, so it comes last.

## Venue character

A narrow, endless ribbon of old asphalt through dark forest, over crests and into dips, with a ruined castle on a hilltop that keeps reappearing between the trees. Mist and drizzle are normal; the sun comes and goes. Fans camp for days at their favourite corners with grills and tents behind the fences, and generations of fan graffiti cover the road surface. Half-timbered villages sit in the valleys; stone and steel bridges carry roads over the track. Grey steel rails everywhere, hedges and overgrown banks right behind them.

Palette: dark spruce green, beech gold-green, grey Armco, half-timber white and dark brown, slate grey roofs, mossy stone.

Signature landmark: the hilltop castle ruin, visible from many points on the lap.

## Reuse

- Kit: a short `Covered_Grandstand_18m` run and `Open_Garage_Bay_8m` stacked as SH-K05 at the start area only; the rest of the lap has no grandstands. SH-K01 Armco is the main barrier (double and triple stacked). SH-K02 footbridge and SH-K04 fences at spectator spots.
- Props: V02 marshal booths at the start area, V05, V06, podium. MR05 team transporter in the paddock.
- Shared: SH01 to SH06 (SH05 campers at every spectator spot), SH-C02, SH-C03, SH-C07.
- Vegetation: Norway spruce, European beech, Scots pine and hedge rows are shared with Morava Ring.

## New assets

| ID | Asset | Type | Source path (under `meshy-studio/C_Venues/BR_Burgwald_Ring/`) | Game path (under `venues/nordschleife/`) | Plugs in | Spec |
|---|---|---|---|---|---|---|
| BR01 | Hilltop castle ruin | 3D Meshy | `02_Meshy_Props/BR01_Castle_Ruin/` | `props.js` key `BR01` | On the highest hill near the start, seen from many points | Keep, curtain-wall stubs, tower with broken top, 60 m across; 15,000 faces, far LOD is a card |
| BR02 | Half-timbered house | 3D Meshy | `02_Meshy_Props/BR02_Timber_House/` | key `BR02` | Village clusters in two valleys; instanced with tint | 12 x 9 m, slate roof; 6,000 |
| BR03 | Spectator grill hut | 3D Meshy | `02_Meshy_Props/BR03_Grill_Hut/` | key `BR03` | Each spectator spot, beside SH05 campers | Wooden sausage stand with chimney smoke point; 5,000 |
| BR04 | Hunter's high seat | 3D Meshy | `02_Meshy_Props/BR04_High_Seat/` | key `BR04` | Forest edges, instanced sparsely | 5 m wooden ladder stand with box; 3,000 |
| BR05 | Retro start-finish building | 3D Meshy | `02_Meshy_Props/BR05_Start_Building/` | key `BR05` | Start area | Long two-storey 1960s building, flat roof, timing windows; 12,000 |
| BR06 | Ridge TV tower | 3D Meshy | `02_Meshy_Props/BR06_TV_Tower/` | key `BR06` | One on a far ridge | 80 m concrete tower; 3,000 |
| BR-K01 | Stone road bridge over the track | Kit module (OBJ) | `06_Kit/BR-K01_Stone_Bridge.obj` | `venues/nordschleife/kit.js` | Four or five places along the lap where roads cross | Arch sized to the track width (`RW`), stone faces, steel railing |
| BR-K02 | Overgrown earth bank behind Armco | Kit module (OBJ) | `06_Kit/BR-K02_Earth_Bank_6m.obj` | same | Long stretches behind the barrier | 6 m, 2 m tall, takes the hedge cards on top |
| BR-C01 | Road graffiti decal atlas | 2D decal | `03_Cards/BR-C01_Road_Graffiti.png` | `cards/road-graffiti.webp` | Painted on the road surface; add as an extra decal sheet next to `visuals/surface.js` wear decals | 2048 x 2048, 16 tiles of fan names and drawings, all fictional, worn |
| BR-C02 | Billboard set (two) | 2D card | `03_Cards/BR-C02_Billboard_<1-2>.png` | `cards/billboard-<1-2>.webp` | Start area only | 1024 x 384, fictional |
| BR-C03 | Crowd atlas | 2D card | `03_Cards/BR-C03_Crowd_Atlas.png` | `cards/crowd.webp` | Start-area stand | Rain jackets, umbrellas |
| BR-C04 | Standing fans behind the fence | 2D card | `03_Cards/BR-C04_Fence_Fans.png` | `cards/fence-fans.webp` | Spectator spots, behind SH-K04 | 1024 x 256, two frames |
| BR-C05 | Castle ruin far card | 2D card | `03_Cards/BR-C05_Castle_Far.png` | `cards/castle-far.webp` | Far LOD of BR01 | 1024 x 512 alpha |
| BR-S01 | Sky dome, overcast | 2D sky | `04_Sky/BR-S01_Dome_Overcast.png` | `sky/dome-day.webp` | GPSky (fog density already 0.0006) | Low grey deck with brighter breaks |
| BR-S02 | Sky dome, sunny breaks | 2D sky | `04_Sky/BR-S02_Dome_Sunny.png` | `sky/dome-sunny.webp` | GPSky alternate | Showers clearing, big cumulus |
| BR-S03 | Eifel hills and villages (near) | 2D skyline | `04_Sky/BR-S03_Eifel_Near.png` | `bg/skyline-near.webp` | `buildRidges()` near | Forested hills, patches of fields, a village roofline |
| BR-S04 | Volcanic hills (far) | 2D skyline | `04_Sky/BR-S04_Volcanic_Far.png` | `bg/skyline-far.webp` | `buildRidges()` far | Rounded volcanic cones in haze |

**Integration note:** at 20 km, place props by rule rather than by hand: `venue.json` can list a prop with a repeat rule (for example every spectator spot gets SH05 x3, BR03 x1, BR-C04), and spectator spots are a list of `s` values. Cull props beyond about 600 m on phones.

## Vegetation and ground

Replace the current flora with: new `tree-norway-spruce` 0.45, new `tree-european-beech` 0.25, new `tree-scots-pine` 0.1, Meshy birch grove 0.1, river birch 0.1. Shrubs: new `shrub-hedge-row` 0.5, broomsedge 0.25, sumac 0.25. Darker, damper grass tint (`env.tint` about [0.85, 0.95, 0.85]).

## Research topics

- The Eifel landscape: forest species, volcanic hill shapes, villages in the valleys.
- Hilltop castle ruins in the Eifel and Rhineland: proportions, stone colour (compose a fictional ruin).
- Half-timbered house styles of the region.
- Road graffiti culture at the Nordschleife (make every name and drawing fictional).
- Fan camping at spectator spots: what is there, how dense.

## Done when

- The castle shows up again and again around the lap, the road carries graffiti, and the forest feels dark and old; frame rate holds on the Hover Deck over the full 20 km.
