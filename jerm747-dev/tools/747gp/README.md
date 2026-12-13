# 747 GP build tools (Node 18+)

`npm i meshoptimizer@0.22 sharp` in this folder, then:

- `node make-lod.mjs <747gp folder> hyper 20000 2500 1024` builds `cars/hyper-lod.js`, the race LOD of a car
  (body triangles, wheel triangles, texture size). Wheel triangles from the car's cut list are dropped first.
- `node obj2kit.mjs <meshy-studio>/B_Queen_City/02_Hand_Model_Kit <747gp folder>/qc/kit.js` packs the
  Queen City OBJ blockouts and their materials. Re-run it when the hand-modeled kit is updated.
