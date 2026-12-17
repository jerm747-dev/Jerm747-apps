// 747 GP — controller navigation for any screen (Gamepad API, standard mapping). Styling: ui/pad-nav.css.
// ------------------------------------------------------------------
// A page registers the panels a controller should be able to drive. Whichever registered panel is open
// (the last registered wins when several are) gets the controller:
//   D-pad / left stick  move to the nearest button in that direction (hold to repeat)
//                       on a slider or a select, left / right change the value instead
//   A                   press the highlighted button (menu confirm: bottom or right face button, set on the Controls screen)
//   B                   the panel's onBack (close / go back) (the other of the two)
//   START               the panel's onStart, if it has one
//   LB / RB             the panel's onTab(-1 / +1), if it has one
// The highlighted button gets .pad-lift: it rises, grows a touch and glows (no outline), see pad-nav.css.
//
//   GPPadNav.layer(el, {open: () => bool, onBack, onStart, onTab, first: () => element, z: number})
//   GPPadNav.pause(true|false)   stop / resume (e.g. while a controller button is being remapped)
//
// Buttons held when a panel opens don't count until they are let go, so the press that opened a
// pause screen (or the gas / brake held as a run ends) never picks anything on the new screen.
// The first press of any pad button fires a 'gp747:pad-input' window event, so the opening screen can treat
// it like a first tap. (Browsers don't count a controller press as a user gesture, so full screen
// still needs a tap or a key.)
// ------------------------------------------------------------------
(function (root) {
  'use strict';
  if (root.GPPadNav) return;
  const layers = [];
  const SEL = 'button,a[href],input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"])';
  let cur = null, active = null, changedAt = 0, prev = {}, padIdx = -1, held = null, nextRep = 0;
  let paused = false, announced = false, heldFresh = false;

  function visible(e) {
    if (!e.getClientRects().length || e.disabled || e.closest('[inert],[hidden]')) return false;
    const d = e.closest('details:not([open])');   // closed <details>: only its own summary counts
    if (d && !(e.tagName === 'SUMMARY' && e.parentElement === d)) return false;
    if (e.checkVisibility && !e.checkVisibility({checkOpacity: true, checkVisibilityCSS: true})) return false;
    const cs = getComputedStyle(e);
    return cs.visibility !== 'hidden' && cs.pointerEvents !== 'none' && +cs.opacity > 0.05;
  }
  function defaultOpen(el) { return () => !el.hidden && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'; }
  function items(L) { return [...L.el.querySelectorAll(SEL)].filter(e => !(L.skip && e.matches(L.skip)) && visible(e)); }
  function topLayer() {
    let best = null;
    for (const L of layers) { let o = false; try { o = L.open(); } catch (_) {} if (o && (!best || L.z >= best.z)) best = L; }
    return best;
  }
  // scroll only the panel's own scrolling boxes (never the page: the game view must not shift under a menu)
  function reveal(e) {
    const stop = active ? active.el : document.body;
    for (let p = e.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      const oy = getComputedStyle(p).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight + 1) {
        const a = p.getBoundingClientRect(), b = e.getBoundingClientRect(), pad = 14;
        if (b.top < a.top + pad) p.scrollTop -= a.top + pad - b.top;
        else if (b.bottom > a.bottom - pad) p.scrollTop += b.bottom - (a.bottom - pad);
      }
      if (p === stop) break;
    }
  }
  function lift(e) {
    if (cur && cur !== e) cur.classList.remove('pad-lift');
    cur = e;
    if (!e) return;
    e.classList.add('pad-lift');
    live(true);
    try { e.focus({preventScroll: true}); } catch (_) {}
    reveal(e);
    if (active) active.last = e;
  }
  function live(on) {
    document.documentElement.classList.toggle('pad-live', on);
    try { on ? sessionStorage.setItem('gp747padlive', '1') : sessionStorage.removeItem('gp747padlive'); } catch (_) {}
  }
  try { if (sessionStorage.getItem('gp747padlive')) document.documentElement.classList.add('pad-live'); } catch (_) {}
  function drop() { if (cur) cur.classList.remove('pad-lift'); cur = null; }
  function pickFirst(L) {
    const list = items(L); if (!list.length) return null;
    if (L.last && list.includes(L.last)) return L.last;
    const f = L.first && L.first();
    if (f && list.includes(f)) return f;
    return list.find(e => e.matches('.pri,.is-default,[autofocus]')) || list[0];
  }
  function center(r) { return [r.left + r.width / 2, r.top + r.height / 2]; }
  // nearest element in a direction: distance along the move, plus a heavy cost for drifting sideways
  function move(dir) {
    const list = items(active); if (!list.length) return;
    if (!cur || !list.includes(cur)) return lift(pickFirst(active));
    const r = cur.getBoundingClientRect(), [cx, cy] = center(r);
    const vert = dir === 'up' || dir === 'down', sgn = dir === 'up' || dir === 'left' ? -1 : 1;
    let best = null, bestS = Infinity;
    for (const e of list) {
      if (e === cur) continue;
      const q = e.getBoundingClientRect(), [ex, ey] = center(q);
      const along = vert ? (ey - cy) * sgn : (ex - cx) * sgn;
      // must sit past the current element's edge (half-overlap allowed for staggered rows)
      const edge = vert ? (sgn > 0 ? q.top - r.top : r.bottom - q.bottom) : (sgn > 0 ? q.left - r.left : r.right - q.right);
      if (along <= 2 || edge <= 0) continue;
      // same row (for up / down) or same column (for left / right): the lifted element sits a few px off its row
      const same = vert ? Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) : Math.min(r.right, q.right) - Math.max(r.left, q.left);
      if (same > 0.5 * Math.min(vert ? r.height : r.width, vert ? q.height : q.width)) continue;
      const overlap = vert ? Math.min(r.right, q.right) - Math.max(r.left, q.left) : Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
      const side = overlap > 0 ? 0 : (vert ? Math.abs(ex - cx) : Math.abs(ey - cy));
      const s = along + side * 3 + (e.matches('.on,[aria-pressed=true],[aria-selected=true]') ? -4 : 0);
      if (s < bestS) { bestS = s; best = e; }
    }
    if (best) lift(best);
    else if (vert) {   // wrap top <-> bottom, like a console menu
      const sorted = list.slice().sort((a, b) => (center(a.getBoundingClientRect())[1] - center(b.getBoundingClientRect())[1]) * sgn);
      if (sorted[0] !== cur) lift(sorted[0]);
    }
  }
  function nudge(e, d) {
    if (e.matches('input[type=range]')) {
      const min = +e.min || 0, max = e.max === '' ? 100 : +e.max, st = Math.max(+e.step || 1, (max - min) / 20);
      const v = Math.max(min, Math.min(max, (+e.value) + d * st));
      if (v === +e.value) return true;
      e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true}));
      return true;
    }
    if (e.matches('select')) {
      const i = Math.max(0, Math.min(e.options.length - 1, e.selectedIndex + d));
      if (i !== e.selectedIndex) { e.selectedIndex = i; e.dispatchEvent(new Event('change', {bubbles: true})); }
      return true;
    }
    if (typeof e.gpStep === 'function') { e.gpStep(d); return true; }
    return false;
  }
  function sfx(n) { try { if (root.GPUI && GPUI.sfx) GPUI.sfx(n); } catch (_) {} }
  function act(a) {
    if (a === 'up' || a === 'down' || a === 'left' || a === 'right') {
      if ((a === 'left' || a === 'right') && cur && nudge(cur, a === 'left' ? -1 : 1)) { sfx('click.up'); return; }
      const was = cur; move(a); if (cur !== was) sfx(a === 'up' || a === 'left' ? 'click.up' : 'click.down');
    } else if (a === 'confirm') {
      if (!cur || !items(active).includes(cur)) { lift(pickFirst(active)); return; }
      sfx('click.select');
      if (cur.matches('input[type=checkbox],input[type=radio]')) cur.click();
      else if (cur.matches('input,select,textarea')) cur.focus();
      else cur.click();
      // the click may have opened / closed something: keep the lift on a live element
      setTimeout(() => { if (active && cur && !visible(cur)) { drop(); const f = pickFirst(active); if (f) lift(f); } }, 60);
    } else if (a === 'back') { if (active.onBack) { sfx('chime.back'); active.onBack(); } }
    else if (a === 'start') { if (active.onStart) active.onStart(); }
    else if (a === 'lb' || a === 'rb') { if (active.onTab) active.onTab(a === 'lb' ? -1 : 1); }
  }
  // act after this frame's other pad readers (the race / proving loops) have run, so a press that closes
  // this panel can't also land on the screen underneath it in the same frame
  function later(a) { const L = active; setTimeout(() => { if (L === active && active) act(a); }, 0); }
  function read(pad) {
    const P = root.GPPad, b = i => !!(pad.buttons[i] && pad.buttons[i].pressed);
    const ph = i => (P && P.phys ? P.phys(i) : i);
    const dp = d => (P && P.dpad ? P.dpad(pad, d) : b({u: 12, d: 13, l: 14, r: 15}[d]));
    const st = (P && P.stick && P.stick(pad, 'ls')) || [pad.axes[0] || 0, pad.axes[1] || 0];
    const M = P && P.menu ? P.menu() : {ok: ph(0), back: ph(1)};   // confirm / back follow the Controls screen (intro/session.js)
    return {
      confirm: b(M.ok), back: b(M.back), start: b(9), lb: b(4), rb: b(5),
      up: dp('u') || st[1] < -0.6, down: dp('d') || st[1] > 0.6, left: dp('l') || st[0] < -0.6, right: dp('r') || st[0] > 0.6
    };
  }
  function poll(now) {
    requestAnimationFrame(poll);
    let pad = null;
    try { for (const g of (navigator.getGamepads ? navigator.getGamepads() : [])) if (g && g.connected) { pad = g; break; } } catch (_) {}
    if (!pad || document.hidden) { padIdx = -1; prev = {}; held = null; return; }
    if (!announced && pad.buttons.some(x => x && x.pressed)) { announced = true; dispatchEvent(new CustomEvent('gp747:pad-input')); }
    const L = paused ? null : topLayer();
    if (L !== active) {
      active = L; changedAt = now; held = null;
      if (cur && (!L || !L.el.contains(cur))) drop();
    }
    // lift the panel's first button as it opens (keep trying while it fades in)
    if (active && !cur && now - changedAt < 700 && document.documentElement.classList.contains('pad-live')) { const f = pickFirst(active); if (f) lift(f); }
    const s = read(pad);
    if (padIdx !== pad.index) { padIdx = pad.index; prev = s; return; }   // a new pad: whatever it holds now doesn't count
    if (Object.keys(s).some(k => s[k] && !prev[k]) && !document.documentElement.classList.contains('pad-live')) live(true);   // the pad is in use: show the lift
    if (active && now - changedAt > 220) {
      for (const k of ['confirm', 'back', 'start', 'lb', 'rb']) if (s[k] && !prev[k]) { live(true); later(k); break; }
      const dir = ['up', 'down', 'left', 'right'].find(k => s[k]);
      if (dir && dir !== held) { held = dir; nextRep = now + 380; heldFresh = !prev[dir]; if (heldFresh) { live(true); later(dir); } }
      else if (dir && heldFresh && now >= nextRep) { nextRep = now + 120; later(dir); }
      else if (!dir) held = null;
    }
    prev = s;
  }
  // a tap or a mouse move hands the screen back to touch: hide the lift until the pad is used again
  addEventListener('pointerdown', () => { live(false); drop(); }, true);

  function layer(el, o) {
    o = o || {};
    if (!el) return null;
    const L = {el, open: o.open || defaultOpen(el), onBack: o.onBack, onStart: o.onStart, onTab: o.onTab, first: o.first, skip: o.skip, z: o.z != null ? o.z : layers.length, last: null};
    layers.push(L);
    return L;
  }
  requestAnimationFrame(poll);
  root.GPPadNav = {layer, pause(v) { paused = !!v; if (paused) drop(); }, get current() { return cur; }};
})(window);
