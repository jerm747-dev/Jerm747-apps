# 747 GP build tools (Node 18+)

`npm i meshoptimizer@0.22 sharp` in this folder, then:

- `node make-lod.mjs <747gp folder> hyper 20000 2500 1024` builds `cars/hyper-lod.js`, the race LOD of a car
  (body triangles, wheel triangles, texture size). Wheel triangles from the car's cut list are dropped first.
- `node obj2kit.mjs <meshy-studio>/B_Queen_City/02_Hand_Model_Kit <747gp folder>/qc/kit.js` packs the
  Queen City OBJ blockouts and their materials. Re-run it when the hand-modeled kit is updated.
- `node pack-props.mjs <747gp>/qc/props.js name=file.glb@tex[@maxTris] ...` packs Meshy Studio props with
  game-sized textures, reducing any prop over maxTris. Current command is in the 747gp README.
- `node mirror-glb.mjs in.glb out.glb` mirrors a single-mesh GLB across X (used for C08 from C07).
- `node assemble-model-e.mjs <747gp folder> <meshy-studio folder> [fit.json] [--stats]` builds `cars/model-e.js`, the
  Model E. It splits the doors, door glass and windshield out of the Wyvern body, drops the baked mirrors and wing, and
  packs the Meshy parts (C01-C14) with game-sized textures. `model-e.fit.json` holds every number: cut regions, door
  swing, wheel part sizes, and each part's size, position, rotation and whether it rides on a door. `--stats` prints
  the box of each cut region so you can check a change. Adding another car: copy the fit sheet, point `body.src` at
  that car's model, and set the regions and parts for it.
- `node assemble-car.mjs <747gp folder> <meshy-studio folder> <fit.json> [--stats] [--debug out.json]` builds a car straight
  from a raw Meshy Studio body and its parts (`velvet-fang.fit.json` -> `cars/velvet-fang.js`, `midnight-talon.fit.json` ->
  `cars/midnight-talon.js`); `cars/assembled-car.js` builds it in the game. The fit sheet turns and sizes the body (`axes`,
  `length`), places the wheels and cuts away fused Meshy wheels (`wheels`, `cut`), sorts body triangles into regions by
  box (`regions`: doors, door glass, windshield, lamps, baked mirrors to drop), sets the door swing (`swing` = front-hinged,
  `lift` = Model E style), the lamp and glass maps made from the albedo (`lamps`, `glass`), the cockpit cameras (`cam`),
  the dash screen (`cabin`) and every part (`parts`: `attach` wheel / corner / doorL / doorR, `end` front / rear). `--stats`
  prints each region's box and albedo brightness; `--debug` writes the regions for a viewer.
- The four Rev A trucks use the same tool: `truck-ss55.fit.json`, `truck-brb.fit.json`, `truck-pto.fit.json`,
  `truck-vipgt.fit.json` -> `cars/truck-<id>.js` (the older single-mesh race trucks keep `cars/ss55.js` etc.). Bodies are
  the TR01-TR04 studies in `output/40_Truck_Bodies` with their wheels fused on; `cut` removes them and the Rev A tire, rim
  and Shared01 brake (BRB, PTO, VIPGT; the S.S. 55 keeps hidden brakes) go on instead, plus seats, dash and steering wheel,
  and the B.R.B. coilovers. `paint.keep` keeps the navy and blue paint instead of the jet-black treatment.
  Loop: `for k in ss55 brb pto vipgt; do node assemble-car.mjs <747gp> <meshy-studio> truck-$k.fit.json; done`.
