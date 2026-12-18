747 GP - local build
====================
Run with Python 3 or Node.js. The WebGL renderer is bundled. The optional WebGPU renderer
and some race fonts load from the internet.

PC
  Windows: double-click start-windows.bat
  Mac/Linux: run ./start-mac-linux.sh
  Opens http://localhost:8747. Plug in or pair a controller, then press any button.

The path to a race
  1. Studio card, then the title. Press Start (Enter, Space, A or Start).
  2. Mode select: Arcade (race the field, 3 laps) or Time Trial (solo, best lap).
     Transmission: Automatic or Manual.
  3. Showroom: left/right to browse, A/Enter to choose your ride.
  4. Race setup: track, ride, mode, opponents (0-9) and gearbox, then START.
  5. Race. P / Esc / Start pauses (Resume, Restart, End session in Time Trial,
     Settings, Race setup, Main menu).
  6. Results: your car drives on behind the sheet. Lap times, best lap, top speed,
     race order and the leaderboard. Next race, Restart, Change ride, Race setup, Main menu.

  Menus: arrows / D-pad move, Enter / A choose, left/right change a setting,
  Esc / B go back.
  Manual shifting: Q / E, PageUp / PageDown, LB / RB, or the - / + paddles.
  Controller: R2/A gas, L2/B brake, left stick steer, right stick camera.
  Keyboard: arrows/WASD, Space brake, R reset, C camera, L racing line.

Racing line (1.2.18)
  Every track solves its own racing line when it loads (wide in, clip the apex, wide out)
  and a speed plan for your ride and drive mode. Green = power, yellow = ease off / at the
  grip limit, red = brake. Ahead of you, any part you can no longer slow down for at your
  current speed flashes bright red. Settings > RACING LINE (or L): Full, Braking only, Off.
  The rivals drive the same line as a "soft slot": a pass or a bump moves them off it, they
  ease back on, and a hit costs them a beat of pace while they shake it off.

Lighting and sky (proving straight)
  visuals/sky.js: a sky dome with a real sun (glare, lens ghosts), fog that matches the horizon,
  reflections baked from the same sky (paint and glass mirror the actual horizon and sun), sky-tinted
  fill light and filmic (ACES) tone mapping. Menu > SKY: Morning, Midday or Golden hour.
  Model E paint is jet black: the base coat goes deep black and the clearcoat carries the reflections;
  red trim and lamps keep their colour. The asphalt catches the sun.
  Post pass (visuals/render.js, now also on the proving straight): sun shafts through the stands and
  towers, and a Black depth setting in the colour grade (visuals/look.js). Shadows are separate work:
  sky.js never touches shadow settings; aim shadows from sky.sunDir.
  Races use the same sky now: each track's sky colour tints it, and Day to Dusk moves the sun through it
  (warmer light, longer shadows). Proving straight: Menu > SHADOWS = Sun (dynamic shadows that follow
  the car, same setup as the race) or Contact only.

1.3
  Touch controls: Pro is the default. Settings > TOUCH STYLE switches to Classic (original).
  GP points: every finished race pays out, win or lose (Arcade 100 GP a lap, Time Trial
  50 GP a full lap). Your total shows top-right from mode select on, and on the results;
  tap it for races, wins, podiums, credits and your best finish.
  Contacts and hazards: cars push each other, kerbs, grass, gravel and walls have their own
  sounds and controller rumble. hazards/747GP-Hazard-Test.html auditions them.
  S.S. 55 (the sleeper) now runs in the 1800 class.

1.3.22 (controller calibration)
  Controls > Controller > Calibrate: take each stick left, down, right and up, then press each
  D-pad arrow. Opens by itself the first time you pick Controller with a pad connected, and from
  the race's settings menu (CALIBRATE CONTROLLER). Steering, the camera and the menus follow it,
  so odd or off-brand controllers steer the right way.

1.3.21 (controls)
  Controls screen between the showroom and race setup (also from mode select and the pause menu):
  Touch, Keyboard, Controller or Pocket Player. Place controls opens a full-screen editor: drag and
  turn the stick, gas, brake and camera pads, separately for landscape and portrait. Keys and
  controller buttons can be remapped. The race uses what you set; changes from the pause menu apply
  straight away. Pocket Player hides the touch pads; Start Pocket Player opens the game in the
  jerm747.games cabinet (inside the cabinet it just hands over).

1.3.20 (playtest fixes)
  Bikes have a rider (the podium rider, posed for each bike) and lean into the turn.
  Race setup rebuilt like the showroom: the course turns on a studio table, light runs round START.
  Showroom: switch tick on the press, a light thud as the next ride lands.
  Rivals in monochrome (black, white, greys). Mode select is one tap per step.
  Pause: one press = one pause, the HUD steps back, Full screen on the pause menu.
  Driving: brakes half as strong (gentler in Comfort/Normal), the car coasts off the gas,
  rivals have a quarter less engine and corner a little slower.

Saved on this device
  Your choices (mode, gearbox, ride, track, opponents), every finished race, your
  best laps, GP points and boost credits. "Share times" on the results screen is an opt-in switch for the online
  boards when they open; nothing is sent yet. The other names on the leaderboard
  are made-up arcade rivals.

Phone on the same Wi-Fi
  Find your PC's IP (Windows: ipconfig -> IPv4, e.g. 192.168.1.20)
  On the phone open http://192.168.1.20:8747
  Allow Python through the Windows firewall if asked (Private networks).
  Note: over plain http on a LAN address the browser treats the page as "not secure", so
  WebGPU falls back to WebGL and TILT STEER shows NO SENSOR. Everything else works.
  For tilt + WebGPU on the phone, use the published artifact link or jerm747.games over https.

Files
  index.html     studio card, title, mode select
  showroom.html  ride selection
  controls.html  controls (touch layout editor, remapping, Pocket Player)
  tracks.html    race setup
  race.html      the race, pause menu and results
  finish.html    podium ceremony and rewards (Podium & rewards on the results)
  intro/         title art, logo, fonts, session (shared by every page)
  ui/            menu buttons, spinner and flag loader (shared by every page)
  vendor/        three.js (WebGL)
  sound/         synthesized engines and menu chimes (Sound Kit v1)
  visuals/       picture grading and speed blur (Menu > Display > Visual effects)
  finish/        podium stage, rider and rewards
  cars/          car + wheel models (base64 GLB in .js)
  veg/ tex/ scene/  trackside art
  hazards/       contact physics, hazard sounds, full-field results

1.3.34 (handling, pedal cluster, Talon engine)
  Brakes: a full pedal now bites ~1.5x harder (1.85x, was 1.22x), close to the e-brake, and comes on in
  ~0.3 s (was 0.5 s). The e-brake is unchanged.
  Steering: +30 deg of low-speed lock (about 61 deg, was 31.5), full lock reaches 1.5x the grip limit
  (was 1.35x), 24% more cornering grip for you (was 12%; rivals unchanged), and braking into a turn cuts
  the nose in harder. The touch steering circle is ~10% bigger for finer control.
  Touch pedals: brake and gas sit 2px apart, with an E-BRAKE bar across the top of both (reach it at speed)
  and another across the bottom. REV is a small pad low on the brake's outer side. Gas, brake, both e-brake
  bars and REV are one slide zone: one thumb glides between them; the other thumb steers. Placed layouts
  keep the bars and REV following the pedals (shown as guides in the Controls editor).
  Midnight Talon (F1) engine: an LFA-style V10. Revs to 7,600 (was 18,500), so the note sits about 1.3
  octaves lower, with rounder pulses, a darker muffler, less rasp, hiss and whine, and a sung tone layer.
  Rival engines: faint until they're within ~40 m, full only when they're right beside you (~9 m).
  Fix: the race could stop at "The race didn't start" (the grid-start code ran before $ was defined).

1.3.25
  Queen City Motor Speedway: feathered rubber on the racing asphalt and a concrete inner apron
  with sealed joints. The outer runoff retains its asphalt surface.

1.3.24
  Pocket Player: picking it in Controls (or Start Pocket Player) now turns the Pocket on in the
  jerm747.games cabinet. Before, the race went full screen with no controls at all. Played outside
  the cabinet, the touch pedals stay on screen instead of vanishing.
  Pocket opens with the analog joystick for 747 GP (the D-pad is still one tap away in the HUD).
  Steering: calmer. Analog turns in at 8/s (was 14), keys / D-pad at 3/s and recentre at 7/s, and a
  held digital turn asks for less lock at speed. Full lock now sits at 1.2x the grip limit (was 1.45x),
  throttle-on power slides are about half as strong, and there's a bit more yaw weight (karts most:
  Chili Pup). The Pocket D-pad now counts as a D-pad; it used to read as a slammed stick.
  Brakes: an even pedal. Force follows the pedal in a straight line (full = 1.1x, was soft then a
  1.4x grab) and a button / key press fades the brake on over ~0.5 s.
  Speed: top speed about 9% lower, pick-up a little softer.
  Rival liveries: no more cyan, yellow or magenta paint in races. The nine rivals are now Azure, Verde,
  Ember, Pearl, Gunmetal, Bordeaux, Onyx, Violet and Steel (each with an accent and pinstripe), and the
  race-setup grid chips match. New screenshots on the site page.

1.3.23
  Brakes: progressive pedal (feather the top, dig in for 1.4x the old full brake); the brake
  presses in faster again. Steering: the last 40% of stick turns in more, and braking into a
  corner loads the front so the nose cuts in.
  Track Grip Assist (Settings): Off / Low / Medium / High. A light magnet toward the racing line;
  you can still slide and swerve off. Easy / Medium / Hard will pick High / Medium / Low.
  Rivals: colour-wheel liveries (body, twin pinstripes, curved side accent) instead of monochrome.
  Showroom: left/right plays only the landing thud. Select chimes unchanged.
  Controls > Controller: Steer with Stick + D-pad (new default), Left stick, or D-pad.
  Calibrate adds a slow roll of each stick (full range) and the four face buttons by position,
  so swapped A/B or X/Y pads line up in the race, the menus and the controller picture.

Proving Straight 0.1.0 (handling test, standalone)
  Open proving-straight.html. Cinder Wyvern only: 5 miles of straight, then ~2 miles of chicanes
  (fast esses, medium chicane, two tight chicanes, sweeper), finish at 7 miles.
  Slider gas/brake pedals, long coast, linear brakes, slot-car corner assist (Off/Low/Med/High),
  G / grip / speed-trace telemetry. Settings save under heavy-gp747proving.

Proving Straight 0.2.0 (Queen City + Wyvern LOD)
  Queen City Motor Speedway V4 frontstretch built from the meshy-studio hand-model kit and laid over
  the first 0.5 mi: 28-bay covered grandstand, 8 glazed suites raised behind its middle, SAFER-style
  wall with catch fence, Meshy start/finish gantry and checkers at QC station 0 (420 m), infield pit
  road (entry blend, 45 mph speed line, end-of-zone line, exit blend), pit wall, 12 stall boxes, two
  six-bay garage blocks, pit / billboard / victory lane signs. Open bleachers, wall and fence line the
  last 360 m to the finish. Chevron boards sit on the outside of every bend.
  Mapping: proving station s = 420 - QC east metres; grandstand on the right, pit road on the left.
  The pit road is scenery only; the track walls still keep the car on the straight.
  Cinder Wyvern models: high-poly (cars/hyper.js, 117k body tris after the wheel cut) for the player;
  race LOD (cars/hyper-lod.js, 20k body tris, ~3k per wheel, 1024 px textures) for rivals. Seven LOD
  rivals park in the pit stalls. Settings > CAR MODEL drives either one; Settings > QUEEN CITY hides
  the venue for a frame-rate comparison.
  Meshy props (0.2.1, qc/props.js, from meshy-studio/output/747GP): race control, media center and
  victory lane podium on the infield building line (84 m left), 30 m scoring pylon behind the garage
  gap, 15 floodlight masts, marshal booths at pit entry/exit and each chicane, a tool chest and tire
  rack in every garage bay. Textures 1024 px (512 for chest/rack); repeated props are reduced.
  Pack command (from meshy-studio/output/747GP): node pack-props.mjs qc/props.js
    floodlight=V01_Floodlight_Mast.glb@1024@3500 booth=V02_Marshal_Booth.glb@1024@5000
    raceControl=V03_Race_Control.glb@1024 pylon=V04_Scoring_Pylon.glb@1024 tireRack=V05_Tire_Rack.glb@512@2000
    toolChest=V06_Tool_Chest.glb@512@1200 podium=Victory_Lane_Podium.glb@1024 mediaCenter=Media_Center.glb@1024
  Not placed yet: Queen City's own start gantry and pit-exit cantilever, the infield tunnel (pass 2),
  crowd cards and sky domes.
  Rebuild: jerm747-dev/tools/747gp (make-lod.mjs, obj2kit.mjs, pack-props.mjs, assemble-model-e.mjs, assemble-car.mjs).
  Review: proving-straight.html?at=<metres> starts a full run part-way down; &debug=1 adds
  __proving.look(s,d,y, s2,d2,y2) for fixed camera shots.

Proving Straight 0.7.3 (Velvet Fang and Midnight Talon)
  Two more cars on the proving straight: Settings > CAR MODEL > VELVET FANG or MIDNIGHT TALON
  (or proving-straight.html?model=fang / ?model=talon). Both are assembled by script from the raw
  Meshy Studio bodies and parts, no Blender step: tools/747gp/assemble-car.mjs with
  tools/747gp/velvet-fang.fit.json and midnight-talon.fit.json. Output: cars/velvet-fang.js and
  cars/midnight-talon.js (about 13 MB each), built in the page by cars/assembled-car.js.
  Velvet Fang (GT coupe): VF01 body with its fused Meshy wheels cut away, scaled to the 2.65 m
  wheelbase. Front-hinged doors that swing out (O key or the door button), see-through glass whose
  edges follow the painted windows, VF02 rim + VF03 tyre + VF04 brake, VF05 mirrors on the doors,
  VF09 seats, VF10 dash with the live speed/gear screen in its centre display, VF11 steering wheel.
  Lamps: daytime running lights, headlights at golden hour (L flips them), tail lamps that flare
  under braking. Not fitted: VF06/VF07 lamp parts (the body's own lamps light up instead) and
  VF08 exhaust (came back as a muffler; the body's quad tips are used).
  Midnight Talon (open wheeler): MT01 shell, MT02 front wing, MT03 rear wing, MT04 diffuser,
  MT05 centrelock + MT06/MT07 slicks + MT08 brakes, MT09/MT10 suspension corners (mirrored),
  MT11 halo, MT12 steering wheel with the live read-out on its screen, MT13 seat, MT14 mirrors,
  and a red rain light that flares under braking. No doors.
  Both use the Model E chassis and engine sound for now. The races still use the original cars.
  To move or resize any part: edit the fit sheet and re-run
    node assemble-car.mjs <747gp folder> <meshy-studio folder> <fit.json> [--stats] [--debug out.json]

Proving Straight 0.3.0 (Model E)
  The Model E (Cinder Wyvern Rev E) is the default car: Settings > CAR MODEL > MODEL E.
  It is assembled by script, no Blender step: tools/747gp/assemble-model-e.mjs takes the Wyvern body
  (cars/hyper.js), splits out both doors and their windows and the windshield, removes the baked
  mirrors and wing, then fits the Meshy Studio parts from meshy-studio/output/747GP using
  tools/747gp/model-e.fit.json. Output: cars/model-e.js (about 15 MB).
  Fitted: C01 side mirrors (ride on the doors), C02 rear wing, C03 rim + C04 tyre (spin), C05 rotor and
  caliper (steer, do not spin), C11 two bucket seats, C12 steering wheel, C13 cabin mirror, C14 wipers,
  plus a cabin tub (floor, tunnel, dash with the MPH gauge art, rear bulkhead) and door cards with the
  orange pull strap.
  Doors: O key or the door button. Dihedral swing (up, forward and out) from a hinge at the top of the
  A-pillar. They only open when stopped and close as you pull away.
  Camera: new COCKPIT view (C or the camera button cycles to it).
  Queen City: pit-exit cantilever gantry with amber pit-control lamps, built in code, at the west
  end of the pit lane.
  Not fitted yet: C06 headlights, C07/C08 taillights, C09 centre brake lamp (the body's own lamps
  are used), C10 exhaust (needs Meshy pass 2), C15 engine and C16 coilovers (cutaway only).
  To move or resize any part: edit model-e.fit.json and re-run
    node assemble-model-e.mjs <747gp folder> <meshy-studio folder>
