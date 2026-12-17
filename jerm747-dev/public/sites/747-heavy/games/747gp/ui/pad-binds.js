// 747 GP controller bindings, shared by race.html, proving-straight.html and controls.html.
// Saved by the Controls screen in heavy-gp747.controls.v1 as pad.binds (Gamepad API button numbers) and pad.bindsV.
//
// Defaults (bindsV 2, Dec 2026), by position on the face diamond so every pad agrees:
//   Shift up   = top button   (Xbox Y · PlayStation △ · Switch X · Retroid X)
//   Shift down = left button  (Xbox X · PlayStation □ · Switch Y · Retroid Y)
//   E-brake    = R1 / RB (hold). L3 and, in automatic, the left button stay as extra e-brakes.
//   Gas R2 (+ bottom button), brake L2 (+ right button), camera View/Select, pause Menu/Start: unchanged.
// bindsV 1 saves had shifting on the bumpers and no e-brake slot; load() moves untouched ones to the new defaults
// and keeps anything the player remapped.
window.GPPadBinds = (() => {
  const KEY = 'heavy-gp747.controls.v1', V = 2;
  const ACTIONS = ['gas', 'brake', 'cam', 'up', 'down', 'ebrake', 'pause'];
  // face slot (0 bottom, 1 right, 2 left, 3 top) -> physical button, after controller calibration
  function phys(i, ctl) {
    if (window.GPPad) return GPPad.phys(i);
    const f = ctl && ctl.pad && ctl.pad.cal && ctl.pad.cal.fb;
    return f && f[i] != null ? f[i] : i;
  }
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } }
  function defaults(ctl) { return {gas: 7, brake: 6, cam: 8, up: phys(3, ctl), down: phys(2, ctl), ebrake: 5, pause: 9}; }
  function migrate(binds, ver, ctl) {
    const d = defaults(ctl), out = {...d};
    if (!binds) return out;
    for (const k of ACTIONS) if (binds[k] != null) out[k] = binds[k];
    if ((ver || 1) < V) {
      if ((binds.up === 5 && binds.down === 4) || (binds.up == null && binds.down == null)) { out.up = d.up; out.down = d.down; }
      if (binds.ebrake == null) {
        const used = new Set(ACTIONS.filter(k => k !== 'ebrake').map(k => out[k]));
        out.ebrake = [5, 4, 11, 10].find(i => !used.has(i)) ?? 10;
      }
    }
    return out;
  }
  let cache = null, at = 0;
  function load() {   // re-reads at most once a second, so a change on the Controls screen shows up mid-race
    const now = Date.now(); if (cache && now - at < 1000) return cache; at = now;
    const c = read();
    cache = migrate(c && c.pad && c.pad.binds, c && c.pad && c.pad.bindsV, c);
    return cache;
  }
  return {V, ACTIONS, KEY, defaults: () => defaults(read()), migrate: (b, v) => migrate(b, v, read()), load, phys: i => phys(i, read())};
})();
