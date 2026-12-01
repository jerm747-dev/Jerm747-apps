/* Game Music · 747 Pocket view.
   Inside the arcade (?widget=1) Game Music now plays on the same 747 Pocket as every game:
   the shared shell (/pocket/pocket-shell.css) with the same geometry as pocket.js measure(),
   in the Pearl White finish. The screen shows the cassette and now playing; SELECT opens the
   volume / seek sliders and the song list on the screen, so nothing sits under the player and
   the page never scrolls. The standalone page (no ?widget) keeps its original layout. */
(() => {
  'use strict';
  const widget = new URLSearchParams(location.search).has('widget');
  const api = window.GameMusicAPI;
  if (!widget || !api) return;
  const doc = document, $ = id => doc.getElementById(id);
  const here = new URL('.', doc.currentScript.src).href;
  const shellCss = new URL('../../pocket/pocket-shell.css?v=gm1', here).href;
  const PAD = "<div class=\"dpad\" role=\"group\" aria-label=\"Eight-way direction pad. Slide toward a corner to combine two directions.\">\n        <svg class=\"controller-defs\" aria-hidden=\"true\" width=\"0\" height=\"0\"><defs>\n          <linearGradient id=\"padBevel\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop stop-color=\"#8c9196\"/><stop offset=\".18\" stop-color=\"#50565d\"/><stop offset=\".49\" stop-color=\"#252a30\"/><stop offset=\".72\" stop-color=\"#101419\"/><stop offset=\"1\" stop-color=\"#06080b\"/></linearGradient>\n          <linearGradient id=\"padFace\" x1=\"0\" y1=\"0\" x2=\".65\" y2=\"1\"><stop stop-color=\"#383d43\"/><stop offset=\".45\" stop-color=\"#272d33\"/><stop offset=\"1\" stop-color=\"#181d23\"/></linearGradient>\n          <linearGradient id=\"padLit\" x1=\"0\" y1=\"0\" x2=\".6\" y2=\"1\"><stop stop-color=\"#48655f\"/><stop offset=\".45\" stop-color=\"#2a4842\"/><stop offset=\"1\" stop-color=\"#182d2c\"/></linearGradient>\n          <filter id=\"padGrain\" x=\"0\" y=\"0\" width=\"100%\" height=\"100%\"><feTurbulence type=\"fractalNoise\" baseFrequency=\".85\" numOctaves=\"3\" seed=\"12\" result=\"noise\"/><feColorMatrix in=\"noise\" type=\"saturate\" values=\"0\"/><feComponentTransfer><feFuncA type=\"linear\" slope=\".48\"/></feComponentTransfer><feComposite in2=\"SourceGraphic\" operator=\"in\"/><feBlend in2=\"SourceGraphic\" mode=\"soft-light\"/></filter>\n        </defs></svg>\n        <svg class=\"direction-ring\" viewBox=\"0 0 200 200\" aria-hidden=\"true\"><path data-directions=\"up\" d=\"M70.95 10.60 A94 94 0 0 1 129.05 10.60\"/><path data-directions=\"up right\" d=\"M142.68 16.25 A94 94 0 0 1 183.75 57.32\"/><path data-directions=\"right\" d=\"M189.40 70.95 A94 94 0 0 1 189.40 129.05\"/><path data-directions=\"down right\" d=\"M183.75 142.68 A94 94 0 0 1 142.68 183.75\"/><path data-directions=\"down\" d=\"M129.05 189.40 A94 94 0 0 1 70.95 189.40\"/><path data-directions=\"down left\" d=\"M57.32 183.75 A94 94 0 0 1 16.25 142.68\"/><path data-directions=\"left\" d=\"M10.60 129.05 A94 94 0 0 1 10.60 70.95\"/><path data-directions=\"up left\" d=\"M16.25 57.32 A94 94 0 0 1 57.32 16.25\"/></svg>\n        <span class=\"pad-well\" aria-hidden=\"true\"></span>\n        <button class=\"pad-up\" data-key=\"up\" aria-label=\"Up\" aria-pressed=\"false\"><svg viewBox=\"0 0 100 116\" aria-hidden=\"true\" focusable=\"false\"><path class=\"cap-edge\" d=\"M17 4 Q3 5 3 21 L3 75 Q3 88 14 94 L43 111 Q50 115 57 111 L86 94 Q97 88 97 75 L97 21 Q97 5 83 4 Z\"/><path class=\"cap-face\" d=\"M19 10 Q11 11 11 23 L11 73 Q11 81 19 86 L46 101 Q50 104 54 101 L81 86 Q89 81 89 73 L89 23 Q89 11 81 10 Z\"/><path class=\"cap-sheen\" d=\"M18 13 Q13 15 13 24 L13 72 M20 12 L79 12 Q85 13 86 23\"/><path class=\"cap-foot\" d=\"M18 88 L44 104 Q50 108 56 104 L83 88\"/></svg></button>\n        <button class=\"pad-right\" data-key=\"right\" aria-label=\"Move right\" aria-pressed=\"false\"><svg viewBox=\"0 0 100 116\" aria-hidden=\"true\" focusable=\"false\"><path class=\"cap-edge\" d=\"M17 4 Q3 5 3 21 L3 75 Q3 88 14 94 L43 111 Q50 115 57 111 L86 94 Q97 88 97 75 L97 21 Q97 5 83 4 Z\"/><path class=\"cap-face\" d=\"M19 10 Q11 11 11 23 L11 73 Q11 81 19 86 L46 101 Q50 104 54 101 L81 86 Q89 81 89 73 L89 23 Q89 11 81 10 Z\"/><path class=\"cap-sheen\" d=\"M18 13 Q13 15 13 24 L13 72 M20 12 L79 12 Q85 13 86 23\"/><path class=\"cap-foot\" d=\"M18 88 L44 104 Q50 108 56 104 L83 88\"/></svg></button>\n        <button class=\"pad-down\" data-key=\"down\" aria-label=\"Down\" aria-pressed=\"false\"><svg viewBox=\"0 0 100 116\" aria-hidden=\"true\" focusable=\"false\"><path class=\"cap-edge\" d=\"M17 4 Q3 5 3 21 L3 75 Q3 88 14 94 L43 111 Q50 115 57 111 L86 94 Q97 88 97 75 L97 21 Q97 5 83 4 Z\"/><path class=\"cap-face\" d=\"M19 10 Q11 11 11 23 L11 73 Q11 81 19 86 L46 101 Q50 104 54 101 L81 86 Q89 81 89 73 L89 23 Q89 11 81 10 Z\"/><path class=\"cap-sheen\" d=\"M18 13 Q13 15 13 24 L13 72 M20 12 L79 12 Q85 13 86 23\"/><path class=\"cap-foot\" d=\"M18 88 L44 104 Q50 108 56 104 L83 88\"/></svg></button>\n        <button class=\"pad-left\" data-key=\"left\" aria-label=\"Move left\" aria-pressed=\"false\"><svg viewBox=\"0 0 100 116\" aria-hidden=\"true\" focusable=\"false\"><path class=\"cap-edge\" d=\"M17 4 Q3 5 3 21 L3 75 Q3 88 14 94 L43 111 Q50 115 57 111 L86 94 Q97 88 97 75 L97 21 Q97 5 83 4 Z\"/><path class=\"cap-face\" d=\"M19 10 Q11 11 11 23 L11 73 Q11 81 19 86 L46 101 Q50 104 54 101 L81 86 Q89 81 89 73 L89 23 Q89 11 81 10 Z\"/><path class=\"cap-sheen\" d=\"M18 13 Q13 15 13 24 L13 72 M20 12 L79 12 Q85 13 86 23\"/><path class=\"cap-foot\" d=\"M18 88 L44 104 Q50 108 56 104 L83 88\"/></svg></button>\n        <span class=\"pad-center\" aria-hidden=\"true\"></span>\n      </div>";
  const FACES = [['y','top','Repeat'],['x','left','Shuffle'],['a','right','Play'],['b','bottom','Stop']];

  // ---- The Pocket, in its own shadow root like pocket.js mount().
  doc.documentElement.classList.add('gm-pocket');
  const host = doc.createElement('gm-pocket');
  host.style.cssText = 'position:fixed;inset:0;z-index:5;display:block;overflow:hidden;pointer-events:none';
  const root = host.attachShadow({mode: 'open'});
  root.innerHTML = `
    <link rel="stylesheet" href="${shellCss}">
    <link rel="stylesheet" href="${here}pocket-pearl.css?v=1">
    <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="gmLit" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="#6b5435"/><stop offset=".45" stop-color="#46371f"/><stop offset="1" stop-color="#2a2114"/></linearGradient></defs></svg>
    <div class="safe">
      <section class="device deck ready" data-skin="pearl-white" aria-label="Game Music, Pearl White Pocket Player">
        <div class="shell-body" aria-hidden="true"></div>
        <img class="gm-jet" src="${here}pearl-white/jet.webp" alt="" aria-hidden="true">
        <div class="shoulders">
          <button type="button" class="shoulder shoulder-l" data-key="l" aria-label="L, previous track"><span>L</span><small>Prev</small></button>
          <button type="button" class="shoulder shoulder-r" data-key="r" aria-label="R, next track"><small>Next</small><span>R</span></button>
        </div>
        <div class="cartridge-slot"><div class="cartridge"><div class="cart-label"><img alt="" src="${here}cover.jpg?v=gm14"><strong>Game Music</strong></div>
          <button class="eject" type="button" data-key="cabinet" aria-label="Eject Game Music and return to the cabinet shelf" title="Cabinet shelf"><span aria-hidden="true">⏏</span></button></div></div>
        <div class="bezel">
          <div class="bezel-head">
            <span class="led-group" aria-hidden="true"><i class="led power"></i><b>PWR</b><i class="led sound"></i></span>
            <span class="bezel-title">GAME MUSIC</span>
            <button class="guide-button" type="button" data-key="help" aria-label="Game Music controls" title="Controls">?</button>
          </div>
          <div class="screen"><div class="gm">
            <div class="gm-now">
              <button type="button" class="gm-cassette" data-tap="songs" aria-label="Show the song list"><i class="gm-reel l"></i><i class="gm-reel r"></i></button>
              <div class="gm-bar"><span class="gm-state" id="gmState">▶</span><span class="gm-title" id="gmTitle">Game Music</span><span id="gmMeterSlot"></span></div>
              <div class="gm-time"><span id="gmCur">0:00</span><span class="gm-track"><i id="gmProg"></i></span><span id="gmDur">0:00</span></div>
              <div class="gm-meta"><span id="gmStage"></span><span id="gmMode"></span></div>
            </div>
            <section class="gm-panel" id="gmMenu" hidden aria-label="Select menu">
              <div class="gm-head"><span>Select</span><button type="button" class="gm-x" data-tap="close" aria-label="Close the menu">✕</button></div>
              <ul class="gm-rows gm-menu" id="gmMenuRows"></ul>
              <p class="gm-hint">▲▼ choose · ◀▶ adjust · A open · B back</p>
            </section>
            <section class="gm-panel" id="gmList" hidden aria-label="Songs">
              <div class="gm-head"><span id="gmListName">Soundtrack</span><small id="gmListCount"></small><button type="button" class="gm-x" data-tap="close" aria-label="Close the song list">✕</button></div>
              <ol class="gm-rows gm-songs" id="gmSongs"></ol>
              <p class="gm-empty" id="gmEmpty" hidden>No music loaded yet. Press SELECT, then Load.</p>
              <p class="gm-hint">▲▼ choose · A play · ◀▶ page · B back</p>
            </section>
            <p class="gm-toast" id="gmToast" role="status" hidden></p>
          </div></div>
        </div>
        <div class="wordmark" aria-hidden="true"><img src="${here}pearl-white/logo.webp" alt=""></div>
        <div class="direction-control">${PAD}</div>
        <div class="faces">${FACES.map(([k, pos, label]) => `<button type="button" class="face face-${pos}" data-key="${k}" style="--c:#ffcf8f" aria-label="${k.toUpperCase()}, ${label}"><span class="button-face"><span class="face-letter">${k.toUpperCase()}</span><span class="action-name" id="gmFace${k}">${label}</span></span></button>`).join('')}</div>
        <div class="system-row">
          <button class="system-btn" type="button" data-key="cabinet" aria-label="Return to the cabinet shelf"><i></i><span>CABINET</span></button>
          <button class="system-btn" type="button" data-key="select" aria-label="Select: volume, seek and songs"><i></i><span>SELECT</span></button>
          <button class="system-btn" type="button" data-key="start" aria-label="Start: play or pause"><i></i><span>START</span></button>
          <button class="system-btn" type="button" data-key="screen" aria-label="Close Game Music"><i></i><span>SCREEN</span></button>
        </div>
        <div class="grille" aria-hidden="true"></div>
      </section>
      <dialog class="guide" aria-label="Game Music controls"><h2>Game Music controls</h2><dl></dl><button type="button" data-tap="close-guide">Back to music</button></dialog>
    </div>`;
  doc.body.append(host);
  const g = id => root.getElementById(id);
  const q = sel => root.querySelector(sel);
  const shell = q('.safe'), device = q('.device'), guide = q('.guide');

  // Dialogs and notices from the original page must stay visible while its layout is hidden.
  for (const id of ['loadDialog', 'eqDialog']) { const d = $(id); if (d) doc.body.append(d); }

  // The arcade pop-up becomes full screen, like the Pocket around a game (same 4 px / safe-area edge).
  try {
    const pd = parent !== window ? parent.document : null;
    if (pd && !pd.getElementById('gm-pocket-frame')) {
      const st = pd.createElement('style');
      st.id = 'gm-pocket-frame';
      const edge = side => `max(0px,calc(env(safe-area-inset-${side}) - 4px))`;
      st.textContent = `.arcade-music-layer{padding:0!important}
.arcade-music-window{position:fixed!important;inset:${edge('top')} ${edge('right')} ${edge('bottom')} ${edge('left')}!important;width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:#060a14!important}
.arcade-music-scrim{background:#060a14!important;backdrop-filter:none!important}`;
      pd.head.append(st);
    }
  } catch { /* another origin: keep the pop-up as it is */ }

  // ---- Geometry: identical to pocket.js measure(), so the case meets the phone edges the same way.
  function setBox(el, x, y, w, h) { Object.assign(el.style, {left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px'}); }
  let lastSize = '';
  function measure() {
    const width = shell.clientWidth, height = shell.clientHeight;
    if (!width || !height) return;
    const wide = width > height;
    const u = wide ? Math.min(width / 202, height / 92, 6) : Math.min(width / 100, height / 150);
    const sw = wide ? Math.min(width - 86 * u, (height - 16 * u) * 4 / 3) : 90 * u, sh = sw * 3 / 4;
    const dw = wide ? sw + 86 * u : 100 * u, dh = wide ? sh + 16 * u : 150 * u;
    const sx = wide ? 43 * u : 5 * u, sy = wide ? 13 * u : 16 * u;
    const sig = [width, height].join(',');
    if (sig === lastSize) return;
    lastSize = sig;
    device.style.setProperty('--cart-lift', wide ? '0px' : Math.max(0, Math.min(14 * u, (height - dh) / 2 - 3 * u)) + 'px');
    device.classList.toggle('wide', wide);
    Object.assign(device.style, {width: dw + 'px', height: dh + 'px', fontSize: u + 'px'});
    setBox(q('.bezel'), sx - 2 * u, sy - 5 * u, sw + 4 * u, sh + 7 * u);
    setBox(q('.screen'), 2 * u, 5 * u, sw, sh);
    setBox(q('.direction-control'), wide ? 3 * u : 6 * u, wide ? dh / 2 - 16 * u : 98 * u, 36 * u, 36 * u);
    setBox(q('.faces'), wide ? dw - 41 * u : 52 * u, wide ? dh / 2 - 23 * u : 95 * u, 40 * u, 40 * u);
    setBox(q('.wordmark'), wide ? 2 * u : 7 * u, wide ? dh / 2 + 23 * u : 86 * u, wide ? 39 * u : 84 * u, 6 * u);
    setBox(q('.system-row'), wide ? dw - 42 * u : 15 * u, wide ? dh / 2 + 22 * u : 137 * u, wide ? 40 * u : 65 * u, 9 * u);
  }
  new ResizeObserver(measure).observe(shell);
  addEventListener('resize', measure);
  root.querySelector('link').addEventListener('load', () => { lastSize = ''; measure(); });

  // ---- Screen state.
  const audio = api.audio;
  let mode = '', listFrom = '', menuAt = 0, songAt = 0, seekDrag = false, toastTimer = 0;
  const pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, a / b * 100)) : 0) + '%';
  function track() { return api.tracks[api.cur]; }
  function duration() { return isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (track()?.seconds || 0); }
  function sync() {
    const t = track(), playing = !audio.paused, d = duration();
    device.classList.toggle('is-playing', playing);
    device.classList.toggle('sound-on', playing);
    g('gmState').textContent = playing ? '▶' : '❚❚';
    g('gmTitle').textContent = t?.title || 'Game Music';
    g('gmCur').textContent = api.fmt(audio.currentTime);
    g('gmDur').textContent = api.fmt(d);
    g('gmProg').style.setProperty('--p', pct(audio.currentTime, d));
    const rows = api.rows, pos = rows.indexOf(api.cur);
    g('gmStage').innerHTML = '';
    if (t) {
      const b = doc.createElement('b'); b.textContent = (pos >= 0 ? 'No. ' + String(pos + 1).padStart(2, '0') : 'My Music');
      g('gmStage').append(b, ' · ' + (t.stage || (t.local ? 'From this device' : 'Game theme')));
    }
    const rep = api.repeat;
    g('gmMode').textContent = [api.shuffle ? 'Shuffle' : '', rep === 'one' ? 'Repeat 1' : rep === 'all' ? 'Repeat' : ''].filter(Boolean).join(' · ');
    g('gmFacea').textContent = playing ? 'Pause' : 'Play';
    g('gmFacey').textContent = rep === 'one' ? 'Repeat 1' : rep === 'off' ? 'Rpt off' : 'Repeat';
    q('.face-left').classList.toggle('on', api.shuffle);
    q('.face-top').classList.toggle('on', rep !== 'off');
    if (mode === 'menu') paintMenu();
    if (mode === 'list') markSongs();
  }
  for (const type of ['play', 'pause', 'ended', 'loadedmetadata', 'emptied', 'timeupdate', 'volumechange', 'seeked']) audio.addEventListener(type, sync);
  setInterval(sync, 1000);

  // Level meter and the grille / D-pad glow follow the music (the page already measures it).
  const meter = $('meter'), old = $('pearlPocket');
  if (meter) g('gmMeterSlot').replaceWith(meter);
  (function glow() {
    requestAnimationFrame(glow);
    if (doc.hidden) return;
    device.style.setProperty('--lv', old?.style.getPropertyValue('--lv') || 0);
  })();

  // Notices (e.g. a track that will not load) show on the Pocket screen.
  const notice = $('notice');
  if (notice) new MutationObserver(() => {
    const text = notice.hidden ? '' : notice.textContent.trim();
    clearTimeout(toastTimer);
    g('gmToast').textContent = text; g('gmToast').hidden = !text;
    if (text) toastTimer = setTimeout(() => { g('gmToast').hidden = true; }, 5000);
  }).observe(notice, {attributes: true, childList: true, characterData: true, subtree: true});

  // ---- SELECT menu: sliders first, then the library.
  const menu = [
    {id: 'vol', label: 'Volume', range: true},
    {id: 'seek', label: 'Seek', range: true},
    {id: 'songs', label: 'Songs', value: () => api.rows.length + ' ›'},
    {id: 'lib', label: 'Library', text: () => (api.tab === 'mine' ? 'My Music' : 'Soundtrack'), value: () => '◀ ▶'},
    {id: 'load', label: 'Load', text: () => 'Songs from this device', value: () => '›'},
    {id: 'punch', label: 'Punch', text: () => 'Bass + warmth', value: () => (api.punch ? 'On' : 'Off')},
    {id: 'eq', label: 'Sound', text: () => 'Bass · Mid · Treble', value: () => '›'},
  ];
  const menuEls = [];
  for (const [i, item] of menu.entries()) {
    const li = doc.createElement('li');
    let el;
    if (item.range) {
      el = doc.createElement('label');
      const name = doc.createElement('span'); name.textContent = item.label;
      const input = doc.createElement('input'); input.type = 'range'; input.setAttribute('aria-label', item.label);
      if (item.id === 'vol') { input.min = 0; input.max = 100; input.step = 5; }
      else { input.min = 0; input.step = 1; }
      const out = doc.createElement('span');
      el.append(name, input, out);
      item.input = input; item.out = out;
      input.addEventListener('focus', () => { menuAt = i; markMenu(); });
      if (item.id === 'vol') input.addEventListener('input', () => { api.setVol(input.value / 100); if (audio.muted) api.toggleMute(); paintMenu(); });
      else {
        input.addEventListener('input', () => { seekDrag = true; out.textContent = api.fmt(+input.value); input.style.setProperty('--p', pct(+input.value, +input.max)); });
        input.addEventListener('change', () => { seekDrag = false; if (api.started) audio.currentTime = +input.value; paintMenu(); });
      }
    } else {
      el = doc.createElement('button'); el.type = 'button';
      for (let n = 0; n < 3; n++) el.append(doc.createElement('span'));
      el.children[0].textContent = item.label;
      el.addEventListener('click', () => { menuAt = i; markMenu(); menuKey('a'); });
    }
    li.append(el); g('gmMenuRows').append(li); menuEls.push(li);
  }
  function paintMenu() {
    for (const item of menu) {
      if (item.id === 'vol') {
        const v = Math.round((audio.muted ? 0 : audio.volume) * 100);
        item.input.value = v; item.input.style.setProperty('--p', v + '%'); item.out.textContent = audio.muted ? 'Mute' : v + '%';
      } else if (item.id === 'seek') {
        if (seekDrag) continue;
        const d = Math.max(1, Math.round(duration()));
        item.input.max = d; item.input.value = Math.min(d, Math.round(audio.currentTime));
        item.input.style.setProperty('--p', pct(audio.currentTime, d)); item.out.textContent = api.fmt(audio.currentTime);
      } else {
        const b = menuEls[menu.indexOf(item)].firstChild;
        b.children[1].textContent = item.text ? item.text() : '';
        b.children[2].textContent = item.value ? item.value() : '';
      }
    }
  }
  function markMenu(focus) {
    menuEls.forEach((li, i) => li.classList.toggle('cur', i === menuAt));
    const li = menuEls[menuAt];
    keepInView(g('gmMenuRows'), li);
    if (focus) (menu[menuAt].input || li.firstChild).focus({preventScroll: true});
  }
  function menuKey(key) {
    const item = menu[menuAt];
    if (key === 'up' || key === 'down') { menuAt = (menuAt + (key === 'up' ? -1 : 1) + menu.length) % menu.length; markMenu(true); return; }
    if (key === 'b') { setMode(''); return; }
    if (key === 'left' || key === 'right') {
      const dir = key === 'left' ? -1 : 1;
      if (item.id === 'vol') { api.setVol(Math.max(0, Math.min(1, Math.round(audio.volume * 20 + dir) / 20))); if (audio.muted) api.toggleMute(); }
      else if (item.id === 'seek') api.seekBy(dir * 10);
      else if (item.id === 'lib') { api.setTab(api.tab === 'mine' ? 'game' : 'mine'); }
      else if (item.id === 'punch') api.togglePunch();
      paintMenu(); return;
    }
    if (key !== 'a') return;
    if (item.id === 'songs') openList(0, 'menu');
    else if (item.id === 'lib') api.setTab(api.tab === 'mine' ? 'game' : 'mine');
    else if (item.id === 'load') api.openLoad();
    else if (item.id === 'punch') api.togglePunch();
    else if (item.id === 'eq') api.openEq();
    else if (item.id === 'vol') api.toggleMute();
    paintMenu();
  }

  // ---- Song list on the screen.
  function buildSongs() {
    const rows = api.rows, ol = g('gmSongs');
    ol.replaceChildren();
    rows.forEach((index, n) => {
      const t = api.tracks[index], li = doc.createElement('li'), b = doc.createElement('button');
      b.type = 'button';
      for (const text of [String(n + 1).padStart(2, '0'), t.title, api.fmt(t.seconds)]) { const s = doc.createElement('span'); s.textContent = text; b.append(s); }
      b.addEventListener('click', () => { songAt = n; playSong(); });
      li.append(b); ol.append(li);
    });
    g('gmListName').textContent = api.tab === 'mine' ? 'My Music' : 'Soundtrack';
    g('gmListCount').textContent = rows.length + (rows.length === 1 ? ' song' : ' songs');
    g('gmEmpty').hidden = rows.length > 0;
  }
  function markSongs() {
    const rows = api.rows;
    [...g('gmSongs').children].forEach((li, n) => { li.classList.toggle('cur', n === songAt); li.classList.toggle('now', rows[n] === api.cur); });
  }
  function moveSong(by) {
    const n = api.rows.length; if (!n) return;
    songAt = Math.max(0, Math.min(n - 1, songAt + by));
    markSongs();
    const li = g('gmSongs').children[songAt];
    keepInView(g('gmSongs'), li);
    li?.firstChild.focus({preventScroll: true});
  }
  function openList(by, from = '') {
    listFrom = from;
    setMode('list');
    const pos = api.rows.indexOf(api.cur);
    songAt = pos < 0 ? 0 : pos;
    moveSong(by);
  }
  function playSong() {
    const index = api.rows[songAt];
    if (index === undefined) return;
    api.playIndex(index);
    setMode('');
  }
  function listKey(key) {
    const page = Math.max(1, Math.floor(g('gmSongs').clientHeight / (g('gmSongs').firstElementChild?.offsetHeight || 20)) - 1);
    if (key === 'up' || key === 'down') moveSong(key === 'up' ? -1 : 1);
    else if (key === 'left' || key === 'right') moveSong(key === 'left' ? -page : page);
    else if (key === 'a') playSong();
    else if (key === 'b') setMode(listFrom === 'menu' ? 'menu' : '');
  }
  function keepInView(box, el) {
    if (!box || !el) return;
    const top = el.offsetTop - box.offsetTop, bottom = top + el.offsetHeight;
    if (top < box.scrollTop) box.scrollTop = top;
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight;
  }

  function setMode(next) {
    mode = next;
    g('gmMenu').hidden = mode !== 'menu';
    g('gmList').hidden = mode !== 'list';
    q('[data-key="select"]').classList.toggle('on', mode === 'menu');
    if (mode === 'menu') { paintMenu(); markMenu(true); }
    if (mode === 'list') buildSongs();
    if (!mode) host.focus?.();
  }

  // ---- Guide.
  function openGuide() {
    const dl = q('.guide dl'); dl.replaceChildren();
    for (const [k, v] of [['D-pad ▲▼', 'Song list on the screen'], ['D-pad ◀▶', 'Back / forward 10 seconds'], ['A', 'Play or pause'], ['B', 'Stop, or back out of a menu'],
      ['X', 'Shuffle'], ['Y', 'Repeat: all, one, off'], ['L / R', 'Previous / next track'], ['SELECT', 'Volume, seek, songs, library, sound'],
      ['START', 'Play or pause'], ['SCREEN', api.inGame ? 'Back to your game' : 'Close Game Music'], ['CABINET / ⏏', 'Cabinet shelf'],
      ['Keyboard', 'Arrows, Enter = A, Esc = back, Tab = Select, Space = play']]) {
      const dt = doc.createElement('dt'), dd = doc.createElement('dd'); dt.textContent = k; dd.textContent = v; dl.append(dt, dd);
    }
    guide.showModal();
  }
  guide.addEventListener('cancel', e => { e.preventDefault(); guide.close(); });

  // ---- Input: touch, keyboard, controller all end up here.
  function stop() { audio.pause(); try { audio.currentTime = 0; } catch {} sync(); }
  function press(key) {
    if (guide.open) { if (key !== 'help') guide.close(); return; }
    if (key === 'help') { openGuide(); return; }
    if (key === 'cabinet') { setMode(''); api.requestClose('shelf'); return; }
    if (key === 'screen') { setMode(''); api.requestClose(api.inGame ? 'game' : undefined); return; }
    if (!api.ready || api.dialogOpen) return;
    if (key === 'select') { setMode(mode === 'menu' ? '' : 'menu'); return; }
    if (key === 'start') { api.toggle(); return; }
    if (key === 'l' || key === 'r') { api.step(key === 'l' ? -1 : 1); return; }
    if (mode === 'menu') { menuKey(key); return; }
    if (mode === 'list') { listKey(key); return; }
    if (key === 'up' || key === 'down') openList(key === 'up' ? -1 : 1);
    else if (key === 'left' || key === 'right') api.seekBy(key === 'left' ? -10 : 10);
    else if (key === 'a') api.toggle();
    else if (key === 'b') stop();
    else if (key === 'x') api.setShuffle(!api.shuffle);
    else if (key === 'y') api.cycleRepeat();
    sync();
  }
  const DIRS = ['up', 'down', 'left', 'right'];
  const buttonFor = key => q(`.device [data-key="${key}"]`);
  function flash(key) { const b = buttonFor(key); if (!b) return; b.classList.add('held'); setTimeout(() => b.classList.remove('held'), 110); }
  function haptic() {
    let level = 'normal';
    try { level = JSON.parse(localStorage.getItem('jerm747.pocket.controls.v1') || '{}').level || 'normal'; } catch {}
    if (level === 'off') return;
    try { if (typeof window.EncoreAndroid?.rumble === 'function') window.EncoreAndroid.rumble(level === 'light' ? 12 : 28, level === 'light' ? 18 : 44); else navigator.vibrate?.(level === 'light' ? 12 : 28); } catch {}
  }
  // Hardware buttons react on press; held directions repeat like the Pocket's D-pad.
  let repeatTimer = 0, heldBtn = null;
  function release() { clearTimeout(repeatTimer); repeatTimer = 0; heldBtn?.classList.remove('held'); heldBtn = null; }
  root.addEventListener('pointerdown', e => {
    const b = e.target.closest('.device [data-key]');
    if (!b || e.button > 0) return;
    e.preventDefault();
    release();
    heldBtn = b; b.classList.add('held');
    if (e.pointerType !== 'mouse') haptic();
    const key = b.dataset.key;
    press(key);
    if (DIRS.includes(key)) {
      const again = () => { if (heldBtn !== b) return; press(key); repeatTimer = setTimeout(again, 135); };
      repeatTimer = setTimeout(again, 400);
    }
  });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, release, true);
  root.addEventListener('pointerleave', release, true);
  root.addEventListener('contextmenu', e => { if (e.target.closest('.device')) e.preventDefault(); });
  root.addEventListener('click', e => {
    const tap = e.target.closest('[data-tap]');
    if (tap) {
      const act = tap.dataset.tap;
      if (act === 'close-guide') guide.close();
      else if (act === 'songs') openList(0);
      else if (act === 'close') setMode(mode === 'list' && listFrom === 'menu' ? 'menu' : '');
      return;
    }
    // Assistive activation (no pointer) of the hardware buttons.
    const b = e.target.closest('.device [data-key]');
    if (b && e.detail === 0) press(b.dataset.key);
  });

  const KEYS = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'a', Tab: 'select', PageUp: 'l', PageDown: 'r', '[': 'l', ']': 'r'};
  window.GameMusicPocket = {
    // Return true when the Pocket handled the key, so the page's own shortcuts skip it.
    key(e) {
      if (!api.active || api.dialogOpen || e.ctrlKey || e.metaKey || e.altKey) return false;
      const k = e.key;
      if (guide.open) { if (k === 'Escape' || k === 'Enter') { e.preventDefault(); guide.close(); } return true; }
      if (k === 'Escape' || k === 'Backspace') {
        e.preventDefault();
        if (mode) press('b'); else press('screen');
        return true;
      }
      if (k === ' ') { e.preventDefault(); if (!e.repeat) { flash(mode ? 'a' : 'start'); press(mode ? 'a' : 'start'); } return true; }
      if (e.target?.type === 'range' && (k === 'ArrowLeft' || k === 'ArrowRight')) { e.preventDefault(); press(k === 'ArrowLeft' ? 'left' : 'right'); return true; }
      const key = KEYS[k];
      if (key) {
        e.preventDefault();
        if (e.repeat && !DIRS.includes(key)) return true;
        flash(key); press(key);
        return true;
      }
      if (k === 'i' || k === 'I') { e.preventDefault(); return true; }   // the song page is not part of the Pocket view
      if (k === 't' || k === 'T') { e.preventDefault(); api.setTab(api.tab === 'mine' ? 'game' : 'mine'); if (mode === 'list') buildSongs(); sync(); return true; }
      return false;   // S, R, M, D keep their page shortcuts
    },
    pad(action) {
      if (api.dialogOpen) return false;
      const key = {accept: 'a', back: 'b', alternate: 'x', tools: 'y', previous: 'l', next: 'r'}[action] || action;
      flash(key); press(key);
      return true;
    },
  };
  // Controller SELECT (button 8). START stays with the cabinet.
  let selectWas = false;
  (function pollSelect() {
    requestAnimationFrame(pollSelect);
    if (doc.hidden || !api.active) { selectWas = false; return; }
    let down = false;
    try { for (const p of navigator.getGamepads?.() || []) if (p?.connected !== false && p?.buttons?.[8]?.pressed) down = true; } catch {}
    if (down && !selectWas) { flash('select'); press('select'); }
    selectWas = down;
  })();
  addEventListener('arcade-visor-resume', () => { lastSize = ''; measure(); sync(); });
  addEventListener('message', e => { if (e.source === parent && e.data?.type === 'sound-test-visibility' && !e.data.visible) { setMode(''); if (guide.open) guide.close(); release(); } });

  measure();
  sync();
})();
