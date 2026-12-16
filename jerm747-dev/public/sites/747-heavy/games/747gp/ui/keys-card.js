// 747 GP — keyboard card for pause screens (shared). Proving straight (ui/pause.js screen) and races (race.html #pauseOv).
// ------------------------------------------------------------------
// The page passes the keys that really drive it; this draws them as slanted HUD keycaps.
//   GPKeys.render(el, [['Gas', ['ArrowUp','KeyW']], ['Brake', ['ArrowDown','KeyS','Space']], ['Shift up', ['KeyE'], 'manual'], …]);
//   GPKeys.wanted(extra)  → true when Keyboard is the picked scheme in controls.html (heavy-gp747.controls.v1),
//                           when the page says so (extra), or when the keyboard has driven the car this visit.
//   GPKeys.saved()        → the saved controls object (or null), GPKeys.label('ArrowUp') → '↑'
// ------------------------------------------------------------------
(function (root) {
  'use strict';
  const KEY = 'heavy-gp747.controls.v1';
  const DRIVE = /^(Arrow(Up|Down|Left|Right)|Key[WASD])$/;
  let used = false;
  addEventListener('keydown', e => { if (e.isTrusted && DRIVE.test(e.code)) used = true; }, true);

  function saved() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } }
  function wanted(extra) { const s = saved(); return !!extra || used || !!(s && s.scheme === 'keyboard'); }
  // same names as controls.html's keyLabel
  function label(c) {
    const m = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', Escape: 'Esc', Enter: 'Enter', Backspace: 'Bksp', Tab: 'Tab',
      PageUp: 'PgUp', PageDown: 'PgDn', ShiftLeft: 'L Shift', ShiftRight: 'R Shift', ControlLeft: 'L Ctrl', ControlRight: 'R Ctrl', AltLeft: 'L Alt', AltRight: 'R Alt',
      CapsLock: 'Caps', Shift: 'Shift', Mouse: 'Mouse', Click: 'L Click', RClick: 'R Click' };
    if (m[c]) return m[c];
    if (c.startsWith('Key')) return c.slice(3);
    if (c.startsWith('Digit')) return c.slice(5);
    if (c.startsWith('Numpad')) return 'Num ' + c.slice(6);
    return c.replace(/([a-z])([A-Z])/g, '$1 $2');
  }

  const CSS = `
.gpk{--ka:var(--accent,#ffac54);--kk:#f4f4f2;--kd:#b9bcb6;--edge:rgba(255,255,255,.16) rgba(0,0,0,.35) rgba(0,0,0,.55) rgba(255,255,255,.07);
  color:var(--kk);font:italic 500 12px/1.2 HudLabel,BarlowC,Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase}
.gpk[hidden]{display:none!important}
.gpk-h{display:flex;align-items:baseline;gap:8px;margin:0 0 6px;padding-bottom:4px;border-bottom:1px solid rgba(255,255,255,.12);position:relative;color:var(--ka)}
.gpk-h::after{content:'';position:absolute;left:0;bottom:-2px;width:42px;height:3px;background:var(--ka);transform:skewX(-30deg)}
.gpk-h small{color:var(--kd);font-size:.85em;letter-spacing:.06em;margin-left:auto}
.gpk-g{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;align-items:center}
.gpk-a{color:var(--kd);white-space:nowrap}
.gpk-a i{font-style:normal;opacity:.6;font-size:.82em;margin-left:5px}
.gpk-k{display:flex;flex-wrap:wrap;gap:3px}
.gpk kbd{display:inline-block;min-width:1.9em;padding:3px 6px;text-align:center;font:500 13px/1 HudNum,BarlowC,'Arial Narrow',Arial;letter-spacing:.04em;font-style:normal;
  color:var(--kk);background:rgba(8,9,10,.45);border:1px solid;border-color:var(--edge);transform:skewX(-4deg);text-transform:none}
.gpk-n{margin-top:6px;color:var(--kd);font-size:.85em;letter-spacing:.06em;text-transform:none;opacity:.8}`;
  function css() {
    if (document.getElementById('gpk-css')) return;
    const s = document.createElement('style'); s.id = 'gpk-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  // rows: [[action, [codes…], tag?], …]; rows with no keys are skipped. opts: {title, sub, note}
  function render(el, rows, opts) {
    if (!el) return;
    css(); opts = opts || {};
    el.classList.add('gpk'); el.innerHTML = '';
    const h = document.createElement('div'); h.className = 'gpk-h';
    h.append(opts.title || 'Keyboard');
    if (opts.sub) { const s = document.createElement('small'); s.textContent = opts.sub; h.appendChild(s); }
    const g = document.createElement('div'); g.className = 'gpk-g';
    for (const [act, codes, tag] of rows) {
      const list = [...new Set((codes || []).filter(Boolean))];
      if (!list.length) continue;
      const a = document.createElement('span'); a.className = 'gpk-a'; a.textContent = act;
      if (tag) { const t = document.createElement('i'); t.textContent = tag; a.appendChild(t); }
      const k = document.createElement('span'); k.className = 'gpk-k';
      for (const c of list) { const b = document.createElement('kbd'); b.textContent = label(c); k.appendChild(b); }
      g.append(a, k);
    }
    el.append(h, g);
    if (opts.note) { const n = document.createElement('div'); n.className = 'gpk-n'; n.textContent = opts.note; el.appendChild(n); }
  }

  root.GPKeys = { saved, wanted, label, render, get used() { return used; } };
})(window);
