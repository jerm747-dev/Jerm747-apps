// 747 GP — which way full screen holds the phone (shared). Races (race.html) and proving straight.
// ------------------------------------------------------------------
// One full screen button stays a plain on/off. Which way it turns the screen is a separate choice:
//   'landscape' (default, the old behaviour), 'portrait', or 'auto' (no lock: follows how you hold the phone).
// Saved in localStorage heavy-gp747screen. Until it is set, the Landscape/Portrait pick in controls.html
// (heavy-gp747.controls.v1 touch.orientation) is used, so a phone set up for portrait pads goes portrait.
//   GPScreen.get()            → 'landscape' | 'portrait' | 'auto'
//   GPScreen.set(v)           → saves it and, when already full screen, turns the screen right away
//   GPScreen.next()           → steps landscape → portrait → auto, returns the new value
//   GPScreen.label(v)         → 'LANDSCAPE' | 'PORTRAIT' | 'AUTO'
//   GPScreen.apply()          → locks (or unlocks) to the choice; call after entering full screen
//   GPScreen.enter()          → enters full screen, then apply()
//   GPScreen.auto(on?)        → get/set "full screen right away" (heavy-gp747autofs, on by default)
// Full screen right away: browsers only allow full screen from a tap or key, so every page that loads this
// file goes full screen on its first tap/key (phones and tablets only; leaving a page leaves full screen).
// If you back out of full screen, that page leaves you be until the next page.
// Browsers only lock while in full screen, and iPhone Safari can do neither, so the lock is best-effort.
// ------------------------------------------------------------------
(function (root) {
  'use strict';
  const KEY = 'heavy-gp747screen', CTL = 'heavy-gp747.controls.v1';
  const ORDER = ['landscape', 'portrait', 'auto'];
  const ok = v => ORDER.indexOf(v) >= 0;
  const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);

  function get() {
    try {
      const v = localStorage.getItem(KEY); if (ok(v)) return v;
      const c = JSON.parse(localStorage.getItem(CTL) || 'null'), o = c && c.touch && c.touch.orientation;
      if (o === 'portrait' || o === 'landscape') return o;
    } catch (_) {}
    return 'landscape';
  }
  function apply() {
    const so = screen.orientation; if (!so || !isFs()) return;
    const v = get();
    try {
      if (v === 'auto') { if (so.unlock) so.unlock(); return; }
      if (so.lock) so.lock(v).catch(() => {});
    } catch (_) {}
  }
  function set(v) {
    if (!ok(v)) return get();
    try { localStorage.setItem(KEY, v); } catch (_) {}
    apply(); return v;
  }
  function next() { return set(ORDER[(ORDER.indexOf(get()) + 1) % ORDER.length]); }
  function enter() {
    const de = document.documentElement, req = de.requestFullscreen || de.webkitRequestFullscreen;
    if (!req || isFs()) { apply(); return; }
    try { const p = req.call(de, { navigationUI: 'hide' }); if (p && p.then) p.then(apply).catch(() => {}); else setTimeout(apply, 300); } catch (_) {}
  }
  const AKEY = 'heavy-gp747autofs';
  function auto(on) {
    if (on === undefined) { try { return localStorage.getItem(AKEY) !== '0'; } catch (_) { return true; } }
    try { localStorage.setItem(AKEY, on ? '1' : '0'); } catch (_) {}
    if (on) arm(); else if (disarm) disarm(); return !!on;
  }
  let armed = false, done = false, disarm = null;
  function arm() {
    if (armed || done) return;
    const de = document.documentElement;
    if (!(de.requestFullscreen || de.webkitRequestFullscreen)) return;
    if (!matchMedia('(pointer:coarse)').matches) return;          // desktops keep their window
    try { if (window.top !== window) return; } catch (_) { return; } // inside play.html's player: it owns full screen
    armed = true;
    // the cue: a slanted pill at the bottom, "TAP ANYWHERE · FULL SCREEN"; the first tap anywhere does it
    let cue = null;
    const show = () => {
      if (!armed || isFs() || cue || !document.body) return;
      cue = document.createElement('div'); cue.id = 'gpFsCue'; cue.setAttribute('aria-hidden', 'true');
      cue.innerHTML = '<b>⛶</b> TAP ANYWHERE <i>·</i> FULL SCREEN';
      const st = document.createElement('style');
      st.textContent = '#gpFsCue{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));z-index:2147483000;transform:translateX(-50%) skewX(-12deg);' +
        'padding:9px 18px;background:rgba(10,12,14,.82);border:1px solid rgba(255,255,255,.28);border-left:3px solid #e8322b;color:#fff;' +
        'font:italic 600 13px/1 BarlowC,"Barlow Condensed",Arial,sans-serif;letter-spacing:.16em;white-space:nowrap;pointer-events:none;' +
        'box-shadow:0 6px 20px rgba(0,0,0,.45);animation:gpFsCue 1.6s ease-in-out infinite alternate}' +
        '#gpFsCue b{font-size:15px;margin-right:6px}#gpFsCue i{opacity:.55;margin:0 4px}' +
        '@keyframes gpFsCue{from{opacity:.95}to{opacity:.6}}';
      cue.appendChild(st); document.body.appendChild(cue);
    };
    if (document.body) show(); else addEventListener('DOMContentLoaded', show, { once: true });
    const go = e => {
      if (!e.isTrusted) return;
      if (e.type === 'keydown' && /^(Escape|F11|Tab)$/.test(e.key)) return;
      off(); done = true;
      if (auto() && !isFs()) enter();
    };
    const evs = ['click', 'touchend', 'keydown'];
    const off = () => { armed = false; if (cue) { cue.remove(); cue = null; } evs.forEach(t => removeEventListener(t, go, true)); };
    evs.forEach(t => addEventListener(t, go, true));
    disarm = () => { off(); };
  }
  if (auto()) arm();
  root.GPScreen = { get, set, next, apply, enter, isFs, auto, label: v => (v || get()).toUpperCase() };
})(window);
