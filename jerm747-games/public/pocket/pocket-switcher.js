// 747 Pocket game switcher. Hold the Pocket's body to open it (or HUD > 747 Pocket Player >
// Game switcher). Each open game shows as its own Pocket in its finish; swipe, then tap to jump
// back in where you left off. Needs Preserve game state so the other games stay paused in memory.
(() => {
  'use strict';
  const script = document.currentScript;
  const base = new URL('.', script?.src || location.href).href;
  // Where the screen sits on the blank Pocket renders in themes/blank/ (fractions of the image).
  const SCREEN = {left: .1145, top: .1135, width: .771, height: .4423};
  const css = `
  .j747-switch{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:stretch;
    padding:max(14px,env(safe-area-inset-top)) 0 max(14px,env(safe-area-inset-bottom));
    background:radial-gradient(ellipse at 50% 0%,rgba(44,80,104,.55),rgba(5,9,13,0) 60%),rgba(5,9,13,.86);
    -webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#eef6fa;font:15px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;
    opacity:0;transform:translateY(24px);transition:opacity .22s ease,transform .26s cubic-bezier(.2,.8,.2,1);touch-action:pan-x}
  .j747-switch.open{opacity:1;transform:none}
  .j747-switch[hidden]{display:none}
  .j747-switch header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:0 18px}
  .j747-switch h2{margin:0;font-size:20px;font-weight:800;letter-spacing:.01em}
  .j747-switch header p{margin:2px 0 0;font-size:13px;color:#a9c4d1}
  .j747-switch .x{flex:none;width:44px;height:44px;border-radius:50%;border:1px solid #ffffff2e;background:#ffffff12;color:#fff;font-size:20px;cursor:pointer}
  .j747-switch .track{flex:1;min-height:0;display:flex;align-items:center;gap:18px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;
    scrollbar-width:none;padding:10px calc(50% - var(--card)/2);--card:min(74vw,340px,calc((100dvh - 230px) * .74))}
  .j747-switch .track::-webkit-scrollbar{display:none}
  .j747-switch .card{flex:none;width:var(--card);scroll-snap-align:center;display:flex;flex-direction:column;align-items:center;gap:8px;
    padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;opacity:.6;transform:scale(.88);transition:opacity .2s,transform .2s}
  .j747-switch .card.on{opacity:1;transform:none}
  .j747-switch .card:focus-visible{outline:none}
  .j747-switch .card:focus-visible .pocket{outline:3px solid #6fdcff;outline-offset:4px;border-radius:18px}
  .j747-switch .pocket{position:relative;width:100%;aspect-ratio:440/576;filter:drop-shadow(0 16px 18px rgba(0,0,0,.6))}
  .j747-switch .pocket img{position:absolute;display:block}
  .j747-switch .pocket .body{inset:0;width:100%;height:100%}
  .j747-switch .pocket .art{left:${SCREEN.left*100}%;top:${SCREEN.top*100}%;width:${SCREEN.width*100}%;height:${SCREEN.height*100}%;object-fit:contain;background:#07080b}
  .j747-switch .pocket.art-card{aspect-ratio:440/576;display:flex;align-items:center;justify-content:center}
  .j747-switch .pocket.art-card img{position:relative;width:auto;height:auto;max-width:100%;max-height:100%}
  .j747-switch .card b{font-size:16px;font-weight:800;text-align:center}
  .j747-switch .card small{display:inline-block;padding:2px 9px;border-radius:999px;background:#ffffff14;border:1px solid #ffffff26;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#cfe6f0}
  .j747-switch .card.now small{background:#6fdcff;border-color:#6fdcff;color:#06232b}
  .j747-switch .card.add .pocket{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;border:2px dashed #a9c4d180;border-radius:22px;filter:none;color:#cfe6f0;font-weight:800}
  .j747-switch .card.add .pocket span{font-size:54px;line-height:1;font-weight:300}
  .j747-switch .lib{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(42vw,170px),1fr));gap:18px 14px;align-content:start;padding:14px 18px 8px}
  .j747-switch .lib .card{width:auto;transform:none;opacity:1;gap:6px}
  .j747-switch .lib .card b{font-size:13px}
  .j747-switch .lib .card small:empty{display:none}
  .j747-switch .lib .card:focus-visible .pocket{outline:3px solid #6fdcff;outline-offset:3px;border-radius:14px}
  .j747-switch nav{display:flex;justify-content:center;gap:8px;padding:6px 18px 0;flex-wrap:wrap}
  .j747-switch nav button{width:34px;height:34px;padding:0;border-radius:50%;overflow:hidden;border:2px solid #ffffff33;background:#0b1219;color:#cfe6f0;font-size:18px;cursor:pointer;opacity:.7}
  .j747-switch nav button img{width:100%;height:100%;object-fit:cover;display:block}
  .j747-switch nav button.on{opacity:1;border-color:#6fdcff;box-shadow:0 0 0 3px #6fdcff40}
  .j747-switch .hint{margin:8px 0 0;text-align:center;font-size:12px;color:#7d99a7}
  .j747-switch .off{margin:auto 18px;align-self:center;max-width:360px;padding:22px 20px;border-radius:20px;background:#0b1219e6;border:1px solid #ffffff22;text-align:center}
  .j747-switch .off p{margin:0 0 14px;color:#cfe6f0}
  .j747-switch .off .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
  .j747-switch .off button{min-height:44px;padding:0 18px;border-radius:12px;font:700 15px system-ui,sans-serif;cursor:pointer;border:1px solid #ffffff33;background:#ffffff12;color:#fff}
  .j747-switch .off button.primary{background:#6fdcff;border-color:#6fdcff;color:#06232b}
  .j747-switch .theme{display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 18px 2px}
  .j747-switch .theme-seg{position:relative;display:grid;grid-template-columns:1fr 1fr;width:min(100%,420px);padding:4px;border-radius:999px;background:#0b1219;border:1px solid #ffffff26}
  .j747-switch .theme-seg::before{content:"";position:absolute;top:4px;bottom:4px;left:4px;width:calc(50% - 4px);border-radius:999px;background:#6fdcff;box-shadow:0 0 14px #6fdcff66;transition:transform .22s cubic-bezier(.2,.8,.2,1)}
  .j747-switch .theme-seg[data-mode=keep]::before{transform:translateX(100%)}
  .j747-switch .theme-seg button{position:relative;z-index:1;min-height:40px;padding:4px 10px;border:0;border-radius:999px;background:none;color:#cfe6f0;font:700 13px/1.15 system-ui,sans-serif;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px}
  .j747-switch .theme-seg button small{display:block;padding:0;border:0;background:none;font-size:10px;font-weight:600;letter-spacing:.04em;text-transform:none;color:inherit;opacity:.8}
  .j747-switch .theme-seg button[aria-pressed=true]{color:#06232b}
  .j747-switch .theme-seg button:focus-visible{outline:2px solid #fff;outline-offset:2px}
  .j747-switch .theme p{margin:0;font-size:12px;color:#8fb0be;text-align:center}
  .j747-switch .lib .pocket img.body{transition:opacity .18s}
  @media (prefers-reduced-motion:reduce){.j747-switch,.j747-switch .card,.j747-switch .theme-seg::before{transition:none}}`;

  let root = null, state = null, raf = 0, pads = {};

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function ensure() {
    if (root) return root;
    const style = el('style'); style.textContent = css; document.head.append(style);
    root = el('section', 'j747-switch');
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Open games');
    document.body.append(root);
    root.addEventListener('click', e => { if (e.target === root || e.target.classList.contains('track')) close(); });
    root.addEventListener('keydown', onKey);
    // Swipe down on the background closes it.
    let down = null;
    root.addEventListener('pointerdown', e => { if (!e.target.closest('.card,nav,button')) down = {x: e.clientX, y: e.clientY}; });
    root.addEventListener('pointerup', e => {
      if (down && e.clientY - down.y > 80 && Math.abs(e.clientX - down.x) < 60) close();
      down = null;
    });
    return root;
  }
  const blank = id => base + 'themes/blank/' + (id || 'classic') + '.webp?v=1';
  function cards() { return [...root.querySelectorAll('.card')]; }
  function dots() { return [...root.querySelectorAll('nav button')]; }
  function setOn(index, scroll) {
    const all = cards();
    if (!all.length) return;
    index = Math.max(0, Math.min(all.length - 1, index));
    state.index = index;
    all.forEach((c, i) => c.classList.toggle('on', i === index));
    dots().forEach((d, i) => { d.classList.toggle('on', i === index); d.setAttribute('aria-current', String(i === index)); });
    if (scroll) all[index].scrollIntoView({behavior: scroll === 'jump' ? 'auto' : 'smooth', inline: 'center', block: 'nearest'});
  }
  function nearest() {
    const track = root.querySelector('.track');
    if (!track) return;
    const mid = track.getBoundingClientRect().left + track.clientWidth / 2;
    let best = 0, dist = Infinity;
    cards().forEach((c, i) => { const r = c.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - mid); if (d < dist) { dist = d; best = i; } });
    if (best !== state.index) setOn(best);
  }
  function pocketCard(game) {
    const card = el('button', 'card' + (game.current ? ' now' : ''));
    card.type = 'button';
    const label = game.lib ? '' : game.state || (game.current ? (game.keeps === false ? 'Now playing · restarts if you leave' : 'Now playing') : 'Paused');
    card.setAttribute('aria-label', game.title + (label ? ', ' + label : ', play'));
    // A card with its own art (Game Music's Pearl White player) shows that art as-is.
    const pocket = el('div', 'pocket' + (game.card ? ' art-card' : ''));
    const body = el('img', 'body'); body.alt = '';
    body.src = game.card || blank(game.finish || state.finishFor(game.id));
    pocket.append(body);
    if (game.cover && !game.card) { const art = el('img', 'art'); art.alt = ''; art.src = game.cover; art.decoding = 'async'; pocket.append(art); }
    card.append(pocket, el('b', '', game.title), el('small', '', label));
    card.addEventListener('click', () => { if (card.classList.contains('on')) pick(game.id); else setOn(cards().indexOf(card), true); });
    return card;
  }
  function render() {
    root.replaceChildren();
    const lib = state.mode === 'library';
    const head = el('header');
    const text = el('div');
    text.append(el('h2', '', lib ? 'Pick a game' : 'Open games'), el('p', '', lib ? 'Every game on its own Pocket. Scroll, then tap one to play.' : state.enabled ? 'Swipe, then tap a Pocket to jump back in.' : 'Swipe between the games you have open.'));
    const x = el('button', 'x', lib ? '‹' : '✕'); x.type = 'button';
    x.setAttribute('aria-label', lib ? 'Back to open games' : 'Close and keep playing');
    x.onclick = lib ? () => { state.mode = 'open'; render(); } : close;
    head.append(text, x);
    root.append(head);
    if (lib) { renderLibrary(); return; }
    if (!state.enabled) {
      const off = el('div', 'off');
      off.append(el('p', '', 'Turn on Preserve game state to keep your games paused in memory, so you can swipe between them and pick up right where you left off.'));
      const row = el('div', 'row');
      const on = el('button', 'primary', 'Turn it on'); on.type = 'button';
      on.onclick = () => { state.games = withMusic(state.onEnable() || state.games); state.enabled = true; render(); };
      const later = el('button', '', 'Not now'); later.type = 'button'; later.onclick = close;
      const music = el('button', '', '♫ Game Music'); music.type = 'button'; music.onclick = () => pick('__music');
      row.append(on, later, music); off.append(row); root.append(off);
      requestAnimationFrame(() => on.focus({preventScroll: true}));
      return;
    }
    renderCards(state.games, true);
  }
  // New game: every game as a scrolling list of small Pockets; one tap plays.
  // A switch at the top picks the finish the next game opens in: each game's own default, or
  // the finish you're playing in now. The previews follow the switch. The choice is saved as your
  // Pocket theme (the same setting as the HUD's theme picker) only when you open a game, and it
  // never repaints the games you already have open.
  const P = () => window.Jerm747Pocket;
  function libFinish(id) {
    if (state.themeMode === 'keep') return state.keepFinish;
    return P()?.gameDefault?.(id) || state.finishFor(id) || 'classic';
  }
  function setThemeMode(mode) {
    if (!state || state.mode !== 'library' || !state.keepFinish) return;
    state.themeMode = mode;
    const seg = root.querySelector('.theme-seg');
    if (seg) {
      seg.dataset.mode = mode;
      seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    }
    root.querySelectorAll('.lib .card').forEach(card => {
      const img = card.querySelector('img.body'), next = blank(libFinish(card.dataset.id));
      if (img && img.getAttribute('src') !== next) img.src = next;
    });
  }
  function themeSwitch() {
    const wrap = el('div', 'theme');
    const seg = el('div', 'theme-seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Theme for the next game');
    const label = P()?.finishLabel?.(state.keepFinish) || 'current theme';
    const opts = [['default', 'Game default', 'Each game\'s own finish'], ['keep', 'Keep ' + label, 'Current theme']];
    for (const [mode, text, sub] of opts) {
      const b = el('button'); b.type = 'button'; b.dataset.mode = mode;
      b.append(document.createTextNode(text), el('small', '', sub));
      b.onclick = () => setThemeMode(mode);
      seg.append(b);
    }
    seg.dataset.mode = state.themeMode;
    seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === state.themeMode)));
    wrap.append(seg, el('p', '', 'Applies to the game you open next. Open games keep their look.'));
    return wrap;
  }
  function renderLibrary() {
    if (state.keepFinish) root.append(themeSwitch());
    const grid = el('div', 'lib');
    state.library.forEach(game => {
      const card = pocketCard({...game, lib: true, finish: libFinish(game.id)});
      card.dataset.id = game.id;
      card.classList.add('on');
      grid.append(card);
    });
    root.append(grid, el('p', 'hint', 'Tap a Pocket to play · Controller: arrows to move · A to play · LB/RB theme · B to go back'));
    requestAnimationFrame(() => grid.querySelector('.card')?.focus({preventScroll: true}));
  }
  function renderCards(games, withAdd) {
    const track = el('div', 'track');
    const nav = el('nav'); nav.setAttribute('aria-label', withAdd ? 'Open games' : 'All games');
    games.forEach((game, i) => {
      track.append(pocketCard(game));
      const dot = el('button'); dot.type = 'button'; dot.setAttribute('aria-label', game.title);
      const icon = game.icon || game.cover;
      if (icon) { const img = el('img'); img.alt = ''; img.src = icon; dot.append(img); } else dot.textContent = game.title.slice(0, 1);
      dot.onclick = () => setOn(i, true);
      nav.append(dot);
    });
    if (withAdd) {
    const add = el('button', 'card add'); add.type = 'button'; add.setAttribute('aria-label', 'Browse games');
    const slot = el('div', 'pocket'); slot.append(el('span', '', '+'), el('div', '', 'Browse games'));
    add.append(slot, el('b', '', 'New game'), el('small', '', 'Game launcher'));
    add.addEventListener('click', () => { if (add.classList.contains('on')) browse(); else setOn(cards().indexOf(add), true); });
    track.append(add);
    const plus = el('button', '', '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'Browse games');
    plus.onclick = () => setOn(games.length, true);
    nav.append(plus);
    }
    let ticking = false;
    track.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; nearest(); }); } }, {passive: true});
    root.append(track, nav, el('p', 'hint', withAdd ? 'Controller: ◀ ▶ to browse · A to play · B to close' : 'Controller: ◀ ▶ to browse · A to play · B to go back'));
    const start = Math.max(0, games.findIndex(g => g.current));
    requestAnimationFrame(() => { setOn(start, 'jump'); cards()[start]?.focus({preventScroll: true}); });
  }
  function onKey(e) {
    if (!state) return;
    if (e.key === 'Escape') { e.preventDefault(); if (state.mode === 'library') { state.mode = 'open'; render(); } else close(); }
    else if (state.mode === 'library' && /^Arrow/.test(e.key)) { e.preventDefault(); libMove(e.key); }
    else if (state.mode === 'library' && (e.key === '[' || e.key === ']')) { e.preventDefault(); setThemeMode(e.key === '[' ? 'default' : 'keep'); }
    else if (state.enabled && e.key === 'ArrowRight') { e.preventDefault(); setOn(state.index + 1, true); cards()[state.index]?.focus({preventScroll: true}); }
    else if (state.enabled && e.key === 'ArrowLeft') { e.preventDefault(); setOn(state.index - 1, true); cards()[state.index]?.focus({preventScroll: true}); }
  }
  function libMove(key) {
    const all = [...root.querySelectorAll('.lib .card')]; if (!all.length) return;
    const i = Math.max(0, all.indexOf(document.activeElement));
    const cols = Math.max(1, Math.round(root.querySelector('.lib').clientWidth / all[0].getBoundingClientRect().width) - (all.length > 1 ? 0 : 0));
    const step = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols}[key] || 0;
    const n = all[Math.max(0, Math.min(all.length - 1, i + step))];
    n.focus(); n.scrollIntoView({block: 'nearest'});
  }
  function activate() {
    if (!state?.enabled) return;
    const list = state.mode === 'library' ? state.library : state.games;
    const game = list[state.index];
    if (game) pick(game.id); else browse();
  }
  // Controllers: d-pad or left stick to browse, A to play, B to close.
  function poll() {
    raf = requestAnimationFrame(poll);
    if (!state) return;
    for (const pad of (navigator.getGamepads?.() || [])) {
      if (!pad) continue;
      const prev = pads[pad.index] || {};
      const now = {
        left: !!pad.buttons[14]?.pressed || pad.axes[0] < -.6,
        right: !!pad.buttons[15]?.pressed || pad.axes[0] > .6,
        a: !!pad.buttons[0]?.pressed, b: !!pad.buttons[1]?.pressed
      };
      if (state.ready) {
        if (state.mode === 'library') {
          if (now.left && !prev.left) libMove('ArrowLeft');
          if (now.right && !prev.right) libMove('ArrowRight');
          const up = !!pad.buttons[12]?.pressed || pad.axes[1] < -.6, dn = !!pad.buttons[13]?.pressed || pad.axes[1] > .6;
          if (up && !prev.up) libMove('ArrowUp'); if (dn && !prev.dn) libMove('ArrowDown');
          now.up = up; now.dn = dn;
          now.lb = !!pad.buttons[4]?.pressed; now.rb = !!pad.buttons[5]?.pressed;
          if (now.lb && !prev.lb) setThemeMode('default');
          if (now.rb && !prev.rb) setThemeMode('keep');
          if (now.a && !prev.a) document.activeElement?.closest('.lib .card')?.click();
        } else {
        if (now.left && !prev.left) setOn(state.index - 1, true);
        if (now.right && !prev.right) setOn(state.index + 1, true);
        if (now.a && !prev.a) { if (state.enabled) activate(); else root.querySelector('.off .primary')?.click(); }
        }
        if (now.b && !prev.b) { if (state.mode === 'library') { state.mode = 'open'; render(); } else close(); }
      }
      pads[pad.index] = now;
    }
  }
  function finish(cb) {
    const s = state;
    state = null;
    cancelAnimationFrame(raf); raf = 0; pads = {};
    root.classList.remove('open');
    setTimeout(() => { if (!state) { root.hidden = true; root.replaceChildren(); } }, 230);
    cb?.(s);
  }
  function pick(id) {
    if (state?.mode === 'library' && state.keepFinish && P()?.setFinish) {
      P().setFinish(state.themeMode === 'keep' ? state.keepFinish : 'auto', {keepOpen: true});
    }
    finish(s => s.onPick?.(id));
  }
  function browse() {
    if (state.library?.length) { state.mode = 'library'; render(); return; }
    finish(s => s.onBrowse?.());
  }
  function close() { if (state) finish(s => s.onClose?.()); }
  // Game Music always has a card, even before it has been started: tap it to open the
  // Pearl White player (the game you're in pauses while it's open).
  function withMusic(list) {
    const games = [...(list || [])];
    if (!games.some(g => g.id === '__music')) games.unshift({id: '__music', title: 'Game Music', card: '/projects/sound-test/pearl-white/switcher-card.webp?v=4',
      icon: '/projects/sound-test/cover.jpg', state: 'Tap to open'});
    return games;
  }
  function open(options) {
    ensure();
    if (state) return;
    const games = withMusic(options.games);
    const finishFor = options.finishFor || (() => 'classic');
    const current = games.find(g => g.current && g.id !== '__music');
    const keepFinish = current ? (finishFor(current.id) || 'classic') : '';
    state = {
      games, library: options.library || [], mode: 'open', enabled: !!options.enabled, index: 0, ready: false,
      keepFinish, themeMode: P()?.getFinish?.() === 'auto' || !P()?.getFinish ? 'default' : 'keep',
      finishFor,
      onPick: options.onPick, onBrowse: options.onBrowse, onClose: options.onClose, onEnable: options.onEnable
    };
    // Buttons already held when it opens (A from the HUD, say) are ignored until released.
    for (const pad of (navigator.getGamepads?.() || [])) if (pad) pads[pad.index] = {left: true, right: true, a: true, b: true, lb: true, rb: true};
    setTimeout(() => { if (state) state.ready = true; }, 250);
    root.hidden = false;
    render();
    requestAnimationFrame(() => root.classList.add('open'));
    raf = requestAnimationFrame(poll);
  }
  window.Jerm747PocketSwitcher = {open, close, get isOpen() { return !!state; }};
})();
