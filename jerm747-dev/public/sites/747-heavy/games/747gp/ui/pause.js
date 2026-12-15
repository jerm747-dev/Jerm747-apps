// 747 GP — Pause screen (shared). Styling: ui/pause.css. Built to drop into any 747 GP page.
// ------------------------------------------------------------------
// Markup the page provides (ids and option rows are the page's own; this only adds tabs and navigation):
//   <div id="menuP" class="panel gp-pause" hidden>
//     <div class="pz">
//       <header class="pz-head"> .pz-title … <div class="pz-stats"></div> </header>
//       <nav class="pz-side"> <button class="pz-btn pri">Resume</button> … </nav>
//       <section class="pz-body"> <div class="pz-tabs"></div>
//         <div class="pz-page" data-tab="drive" data-title="Drive"> …option rows… </div> …
//
//   const P = GPPause.mount(document.getElementById('menuP'), { onOpen: () => P.stats([['Run','1:02.33'], …]) });
//   Tabs: tap, Q / E, or LB / RB on a pad. Last tab is remembered per page.
// ------------------------------------------------------------------
(function (root) {
  'use strict';
  function mount(panel, opts) {
    opts = opts || {};
    const key = 'heavy-gp747pause-' + (opts.id || location.pathname.split('/').pop());
    const pages = [...panel.querySelectorAll('.pz-page')];
    const bar = panel.querySelector('.pz-tabs');
    const statsEl = panel.querySelector('.pz-stats');
    let cur = 0;
    try { const i = pages.findIndex(p => p.dataset.tab === localStorage.getItem(key)); if (i >= 0) cur = i; } catch (_) {}
    const tabs = pages.map((p, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'pz-tab'; b.textContent = p.dataset.title || p.dataset.tab;
      b.addEventListener('click', () => show(i));
      bar && bar.appendChild(b);
      return b;
    });
    function show(i) {
      cur = (i + pages.length) % pages.length;
      pages.forEach((p, j) => { p.hidden = j !== cur; });
      tabs.forEach((b, j) => b.classList.toggle('on', j === cur));
      pages[cur].scrollTop = 0;
      try { localStorage.setItem(key, pages[cur].dataset.tab); } catch (_) {}
      if (opts.onTab) opts.onTab(pages[cur].dataset.tab);
    }
    const open = () => !panel.hidden;
    addEventListener('keydown', e => {
      if (!open()) return;
      if (e.code === 'KeyQ' || e.code === 'BracketLeft') { show(cur - 1); e.preventDefault(); }
      else if (e.code === 'KeyE' || e.code === 'BracketRight') { show(cur + 1); e.preventDefault(); }
    });
    // shoulder buttons switch tabs while the screen is up (the page keeps Start for open / close)
    let prev = {}, polling = false;
    function poll() {
      if (!open()) { polling = false; prev = {}; return; }
      requestAnimationFrame(poll);
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      let pad = null; for (const g of pads) if (g && g.connected) { pad = g; break; }
      if (!pad) return;
      const lb = !!(pad.buttons[4] && pad.buttons[4].pressed), rb = !!(pad.buttons[5] && pad.buttons[5].pressed);
      if (lb && !prev.lb) show(cur - 1); if (rb && !prev.rb) show(cur + 1);
      prev = { lb, rb };
    }
    new MutationObserver(() => {
      if (!open()) return;
      if (opts.onOpen) opts.onOpen();
      if (!polling) { polling = true; requestAnimationFrame(poll); }
    }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
    // [[label, value, unit?], …] → slanted HUD chips in the header
    function stats(list) {
      if (!statsEl) return;
      statsEl.innerHTML = '';
      for (const [l, v, u] of list) {
        const d = document.createElement('div'); d.className = 'pz-chip';
        const a = document.createElement('span'); a.className = 'pz-l'; a.textContent = l;
        const b = document.createElement('b'); b.className = 'pz-n'; b.textContent = v;
        if (u) { const s = document.createElement('small'); s.textContent = ' ' + u; b.appendChild(s); }
        d.append(a, b); statsEl.appendChild(d);
      }
    }
    show(cur);
    return { show, stats, get tab() { return pages[cur].dataset.tab; } };
  }
  root.GPPause = { mount };
})(window);
