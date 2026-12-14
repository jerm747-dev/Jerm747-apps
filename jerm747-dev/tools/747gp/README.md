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
