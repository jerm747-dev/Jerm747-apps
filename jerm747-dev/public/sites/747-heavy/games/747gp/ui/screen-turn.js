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
// Staying full screen between pages (2026-12-17): browsers drop full screen whenever the page changes, so on
// phones/tablets a page that loads this file swaps itself for shell.html?p=<page>, which shows the game in one
// full-window frame. Pages change inside the frame, the shell never navigates, so full screen and the screen
// lock hold all the way through. Inside the shell this file points full screen, the lock, fullscreenElement,
// exitFullscreen, requestFullscreen and fullscreenchange at the shell, so page code needs no changes.
// Add ?noshell to a URL to skip the shell. GPScreen.inShell tells a page it is inside it.
// Browsers only lock while in full screen, and iPhone Safari can do neither, so the lock is best-effort.
// ------------------------------------------------------------------
(function (root) {
  'use strict';
  const KEY = 'heavy-gp747screen', CTL = 'heavy-gp747.controls.v1';
  const ORDER = ['landscape', 'portrait', 'auto'];
  const ok = v => ORDER.indexOf(v) >= 0;
  const SELF = (document.currentScript && document.currentScript.src) || '';
  const IS_HOST = !!root.GP_SHELL;                                   // this page is shell.html
  const HOSTWIN = (() => { if (IS_HOST) return null; try { const p = window.parent; if (p && p !== window && p.GPScreen && p.GPScreen.isHost) return p; } catch (_) {} return null; })();
  const HOST = HOSTWIN && HOSTWIN.GPScreen;
  const ownFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const isFs = () => HOST ? HOST.isFs() : ownFs();

  function get() {
    try {
      const v = localStorage.getItem(KEY); if (ok(v)) return v;
      const c = JSON.parse(localStorage.getItem(CTL) || 'null'), o = c && c.touch && c.touch.orientation;
      if (o === 'portrait' || o === 'landscape') return o;
    } catch (_) {}
    return 'landscape';
  }
  function apply() {
    if (HOST) { HOST.apply(); return; }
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
    if (HOST) return HOST.enter();
    const de = document.documentElement, req = FSREQ || de.requestFullscreen || de.webkitRequestFullscreen;
    if (!req || isFs()) { apply(); return Promise.resolve(); }
    try {
      const p = req.call(de, { navigationUI: 'hide' });
      if (p && p.then) return p.then(apply, () => {});
      setTimeout(apply, 300);
    } catch (_) {}
    return Promise.resolve();
  }
  const FSREQ = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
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
    if (IS_HOST) return;                                             // the shell itself: taps land in its frame
    if (!HOST) { try { if (window.top !== window) return; } catch (_) { return; } } // inside play.html's player: it owns full screen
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
  // ---- inside the shell: this page's full screen is the shell's full screen ----
  if (HOST) {
    const hd = HOSTWIN.document, de = document.documentElement;
    const fsEl = () => (isFs() ? de : null);
    const def = (o, k, get) => { try { Object.defineProperty(o, k, { configurable: true, get }); } catch (_) {} };
    def(document, 'fullscreenElement', fsEl);
    def(document, 'webkitFullscreenElement', fsEl);
    def(document, 'webkitIsFullScreen', isFs);
    def(screen, 'orientation', () => HOSTWIN.screen.orientation);    // locks turn the real (top) screen
    document.exitFullscreen = document.webkitExitFullscreen = () => {
      try { const ex = hd.exitFullscreen || hd.webkitExitFullscreen, r = ex && (hd.fullscreenElement || hd.webkitFullscreenElement) ? ex.call(hd) : null; return r && r.then ? r : Promise.resolve(); }
      catch (e) { return Promise.reject(e); }
    };
    de.requestFullscreen = de.webkitRequestFullscreen = () => HOST.enter();
    const relay = e => { try { document.dispatchEvent(new Event(e.type, { bubbles: true })); } catch (_) {} };
    const evs = ['fullscreenchange', 'webkitfullscreenchange'];
    evs.forEach(t => hd.addEventListener(t, relay));
    addEventListener('pagehide', () => evs.forEach(t => hd.removeEventListener(t, relay)));
    // links that would leave the shell (Title page, target=_top) stay inside the frame
    addEventListener('click', e => {
      const a = e.target && e.target.closest && e.target.closest('a[target="_top"],a[target="_parent"]');
      if (a) a.target = '_self';
    }, true);
  }

  // ---- top-level page on a phone/tablet: move into the shell so full screen survives page changes ----
  function shellUrl() {
    if (!SELF) return null;
    const dir = new URL('../', SELF).href;                          // the 747gp folder
    if (location.href.indexOf(dir) !== 0) return null;
    return new URL('shell.html?p=' + encodeURIComponent(location.href.slice(dir.length)), dir).href;
  }
  let moving = false;
  if (!IS_HOST && !HOST && auto() && FSREQ && !/[?&]noshell\b/.test(location.search)) {
    let top = false; try { top = window.top === window; } catch (_) {}
    if (top && matchMedia('(pointer:coarse)').matches) {
      const u = shellUrl();
      if (u) { moving = true; try { location.replace(u); } catch (_) { moving = false; } }
    }
  }

  if (auto() && !moving) arm();
  root.GPScreen = { get, set, next, apply, enter, isFs, auto, isHost: IS_HOST, inShell: !!HOST, label: v => (v || get()).toUpperCase() };
})(window);
