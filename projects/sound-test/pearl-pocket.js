// Pearl White Pocket: the handheld's buttons drive the existing Game Music controls, and the
// screen shows the track info (number, title, stage, key/BPM, time and seek bar).
//   A ▶▶ next (plays the highlighted song while browsing) · B ◀◀ previous · Y repeat · X song list
//   Start play/pause · Select shuffle · D-pad up/down browse, left/right skip 10 s · L/R volume
// The grilles pulse with the music.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const pocket = $('pearlPocket'), audio = $('audio'), list = $('list');
  if (!pocket || !audio) return;
  const click = id => $(id)?.click();
  const seek = by => { if (isFinite(audio.duration)) audio.currentTime = Math.max(0, Math.min(audio.duration - 0.25, audio.currentTime + by)); };
  const fmt = s => { s = Math.max(0, Math.floor(isFinite(s) ? s : 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const text = (id, value) => { const n = $(id); if (n && n.textContent !== value) n.textContent = value; };

  // ---- Song rows (the list below the Pocket is the source of truth).
  let cursor = -1, browseTimer = 0;
  const rows = () => [...(list?.querySelectorAll('li.st-row') || [])].filter(li => !li.hidden);
  const playingRow = () => rows().findIndex(li => li.classList.contains('is-on'));
  function rowText(li) {
    const no = li?.querySelector('.st-row-no')?.textContent.trim() || '';
    const title = li?.querySelector('.st-row-title')?.textContent.trim() || '';
    const meta = li?.querySelector('.st-row-meta')?.textContent.trim() || '';
    const len = li?.querySelector('[data-len]')?.textContent.trim() || '';
    return {no, title, meta, len};
  }

  // ---- Little message in the middle of the screen (volume, shuffle, repeat).
  let toastTimer = 0;
  function toast(html) {
    const t = $('ppToast'); if (!t) return;
    t.innerHTML = html; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 1100);
  }

  // ---- Browsing the song list from the D-pad.
  function endBrowse() {
    clearTimeout(browseTimer); browseTimer = 0;
    pocket.classList.remove('is-browsing');
    rows().forEach(li => li.classList.remove('pp-cursor'));
    cursor = -1; if (screenOpen) markSongs(); sync();
  }
  function browse(dir) {
    const all = rows(); if (!all.length) return;
    if (cursor < 0) cursor = Math.max(0, playingRow());
    cursor = (cursor + dir + all.length) % all.length;
    all.forEach((li, i) => li.classList.toggle('pp-cursor', i === cursor));
    const t = rowText(all[cursor]);
    text('ppNext', 'Play'); $('ppNext')?.classList.remove('pp-ico');
    if (screenOpen) { markSongs(); songs.children[cursor]?.scrollIntoView({block: 'nearest'}); clearTimeout(browseTimer); return; }
    pocket.classList.add('is-browsing');
    text('ppState', '☰');
    text('ppNo', t.no + ' · press A');
    text('ppTitle', t.title);
    text('ppSub', t.meta || 'Jerm747');
    text('ppMeta', t.len && t.len !== '—' ? t.len : '');
    // Keep the highlighted row in view inside the list without dragging the handheld off screen.
    const side = list.closest('.st-side');
    if (side && side.scrollHeight > side.clientHeight + 4) all[cursor].scrollIntoView({block: 'nearest'});
    clearTimeout(browseTimer); browseTimer = setTimeout(endBrowse, 5000);
  }
  function playCursor() {
    const li = rows()[cursor];
    endBrowse();
    li?.querySelector('.st-row-play')?.click();
  }

  // ---- Songs on the screen (fixed-size screen; only the list scrolls).
  const songs = $('ppSongs'), listBtn = pocket.querySelector('.pp-listbtn');
  let screenOpen = false;
  function buildSongs() {
    songs.replaceChildren();
    rows().forEach(li => {
      const t = rowText(li), item = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      for (const value of [t.no.replace(/^No\.\s*/, ''), t.title, t.len]) { const sp = document.createElement('span'); sp.textContent = value; b.append(sp); }
      b.onclick = () => { li.querySelector('.st-row-play')?.click(); setTimeout(markSongs, 60); };
      item.append(b); songs.append(item);
    });
    markSongs();
  }
  function markSongs() {
    const now = playingRow();
    [...songs.children].forEach((item, i) => {
      item.classList.toggle('now', i === now);
      item.classList.toggle('cur', i === cursor);
    });
  }
  function setScreenList(on) {
    screenOpen = on;
    if (on) { buildSongs(); (songs.querySelector('.cur') || songs.querySelector('.now'))?.scrollIntoView({block: 'center'}); }
    songs.hidden = !on;
    pocket.classList.toggle('screen-list', on);
    listBtn.setAttribute('aria-pressed', String(on));
    listBtn.setAttribute('aria-label', on ? 'Show the track info' : 'Show songs on the screen');
    if (!on) endBrowse();
  }

  // ---- Full list as a slide-up sheet (opened on purpose from the handle).
  const sheet = $('ppSheet'), handle = $('ppHandle');
  function setSheet(open) {
    if (!sheet || !handle) return;
    sheet.classList.toggle('open', open);
    handle.setAttribute('aria-expanded', String(open));
    if (open) sheet.querySelector('.st-tab[aria-selected=true], .st-row-play')?.focus({preventScroll: true});
    else handle.focus({preventScroll: true});
  }
  handle?.addEventListener('click', () => setSheet(true));
  $('ppSheetClose')?.addEventListener('click', () => setSheet(false));
  let sy = null;
  sheet?.addEventListener('touchstart', e => { if (!e.target.closest('.st-list') || sheet.querySelector('.st-list').scrollTop <= 0) sy = e.touches[0].clientY; }, {passive: true});
  sheet?.addEventListener('touchend', e => { if (sy != null && e.changedTouches[0].clientY - sy > 70) setSheet(false); sy = null; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet?.classList.contains('open')) setSheet(false); });

  // ---- Volume on the shoulders: drives the player's own volume slider (saved like before).
  function volume(by) {
    const vol = $('vol'); if (!vol) return;
    const v = Math.round(Math.max(0, Math.min(1, Number(vol.value) + by)) * 20) / 20;
    vol.value = v;
    vol.dispatchEvent(new Event('input', {bubbles: true}));
    const bars = Math.round(v * 10);
    toast('VOL<b>' + '▮'.repeat(bars) + '▯'.repeat(10 - bars) + '</b> ' + Math.round(v * 100) + '%');
  }

  const actions = {
    screenlist: () => setScreenList(!screenOpen),
    prev: () => { endBrowse(); click('prev'); },
    next: () => (cursor >= 0 ? playCursor() : click('next')),
    play: () => click('play'),
    shuffle: () => { click('shuffle'); setTimeout(() => toast($('shuffle')?.getAttribute('aria-pressed') === 'true' ? 'SHUFFLE ON' : 'SHUFFLE OFF'), 30); },
    repeat: () => { click('repeat'); setTimeout(() => toast('REPEAT ' + repeatMode().toUpperCase()), 30); },
    rew: () => seek(-10), ff: () => seek(10),
    volup: () => volume(.1), voldown: () => volume(-.1),
    browseup: () => browse(-1), browsedown: () => browse(1)
  };
  pocket.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (b && actions[b.dataset.act]) actions[b.dataset.act]();
  });
  // Physical controllers and the keyboard reach the same actions through sound-test.js;
  // these let it borrow the Pocket's screen messages.
  window.Jerm747PearlPocket = {volume, toast, browse, actions};

  // ---- Seek bar on the screen: tap or drag along it.
  const prog = $('ppProg');
  function seekTo(clientX) {
    if (!isFinite(audio.duration) || !prog) return;
    const r = prog.getBoundingClientRect();
    audio.currentTime = Math.max(0, Math.min(audio.duration - .25, (clientX - r.left) / r.width * audio.duration));
    progress();
  }
  let scrub = false;
  prog?.addEventListener('pointerdown', e => { scrub = true; prog.setPointerCapture?.(e.pointerId); seekTo(e.clientX); });
  prog?.addEventListener('pointermove', e => { if (scrub) seekTo(e.clientX); });
  prog?.addEventListener('pointerup', () => { scrub = false; });
  prog?.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); seek(e.key === 'ArrowLeft' ? -10 : 10); } });
  function progress() {
    const d = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    const t = audio.currentTime || 0;
    prog?.style.setProperty('--p', (d ? Math.min(100, t / d * 100) : 0).toFixed(2) + '%');
    text('ppCur', fmt(t));
    text('ppDur', d ? fmt(d) : ($('tDur')?.textContent || '0:00'));
  }
  audio.addEventListener('timeupdate', progress);
  audio.addEventListener('durationchange', progress);

  // ---- The level meter moves into the screen's status bar; its brightness drives --lv.
  const meter = $('meter'), slot = $('ppMeterSlot');
  if (meter && slot) slot.replaceWith(meter);
  let ctx = null, lv = 0, raf = 0, silent = 0;
  try { ctx = meter?.getContext('2d', {willReadFrequently: true}); } catch {}
  function pulse() {
    raf = 0;
    if (audio.paused) { lv *= .85; } else if (ctx) {
      try {
        const d = ctx.getImageData(0, 0, meter.width, meter.height).data;
        let sum = 0;
        for (let i = 3; i < d.length; i += 16) sum += d[i] * (d[i - 1] + d[i - 2] + d[i - 3]) / 765;
        let level = Math.min(1, sum / (d.length / 16) / 90);
        // No level data while playing (some browsers block it): fall back to a gentle beat.
        silent = level < .01 ? silent + 1 : 0;
        if (silent > 90) { const t = performance.now() / 1000; level = .35 + .25 * Math.max(0, Math.sin(t * 7.5)) + .12 * Math.sin(t * 2.3); }
        lv = lv * .6 + level * .4;
      } catch { lv = .5 + Math.sin(performance.now() / 180) * .2; }
    }
    pocket.style.setProperty('--lv', lv.toFixed(3));
    if (!audio.paused || lv > .01) raf = requestAnimationFrame(pulse);
  }
  const startPulse = () => { if (!raf) raf = requestAnimationFrame(pulse); };

  // ---- Mirror player state onto the handheld and its screen.
  const repeatMode = () => ($('repeat')?.getAttribute('aria-label') || '').replace(/^Repeat:\s*/i, '').toLowerCase() || 'all';
  function sync() {
    const playing = !audio.paused;
    pocket.classList.toggle('is-playing', playing);
    if (playing) startPulse();
    const shuffleOn = $('shuffle')?.getAttribute('aria-pressed') === 'true';
    const rep = repeatMode();
    text('ppPlay', playing ? 'Pause' : 'Play');
    pocket.querySelector('.pp-sys[data-act=shuffle]')?.classList.toggle('on', shuffleOn);
    $('ppShuf')?.classList.toggle('on', shuffleOn);
    text('ppRpt', rep === 'one' ? 'RPT 1' : 'RPT');
    $('ppRpt')?.classList.toggle('on', rep !== 'off');
    text('ppRepeat', rep === 'one' ? 'Repeat 1' : rep === 'off' ? 'Rpt off' : 'Repeat');
    pocket.querySelector('.pp-face.y')?.classList.toggle('on', rep !== 'off');
    const all = rows(), at = playingRow();
    text('ppCount', all.length ? (at >= 0 ? String(at + 1).padStart(2, '0') + '/' : '') + String(all.length).padStart(2, '0') : '');
    if (cursor >= 0) return;
    text('ppNext', '▶▶'); $('ppNext')?.classList.add('pp-ico');
    text('ppState', playing ? '▶' : '❚❚');
    const title = ($('nowTitle')?.textContent || '').trim();
    const row = at >= 0 ? rowText(all[at]) : null;
    const stage = ($('nowNo')?.textContent || '').replace(/^Now playing\s*·?\s*/i, '').trim();
    text('ppNo', row?.no || 'No. —');
    text('ppTitle', title && title !== '—' ? title : 'Game Music');
    text('ppSub', stage || 'Jerm747');
    text('ppMeta', ($('nowMeta')?.textContent || '').trim());
    progress();
  }
  for (const type of ['play', 'pause', 'ended', 'loadedmetadata', 'emptied']) audio.addEventListener(type, sync);
  const watch = new MutationObserver(() => { sync(); if (screenOpen) markSongs(); });
  for (const id of ['nowTitle', 'nowNo', 'nowMeta', 'shuffle', 'repeat']) { const n = $(id); if (n) watch.observe(n, {attributes: true, childList: true, characterData: true, subtree: true}); }
  if (list) new MutationObserver(() => { sync(); if (screenOpen) buildSongs(); }).observe(list, {childList: true});
  if (list) new MutationObserver(() => { if (cursor < 0) sync(); if (screenOpen) markSongs(); }).observe(list, {attributes: true, subtree: true, attributeFilter: ['class']});
  sync();

  // ---- Fit the whole handheld on screen (phone landscape especially), so the page never scrolls.
  let fitRaf = 0;
  function fit() {
    fitRaf = 0;
    pocket.style.zoom = '';
    const h = pocket.offsetHeight;
    if (!h) return;
    const rest = document.documentElement.scrollHeight - h;
    const z = Math.max(.55, Math.min(1, (innerHeight - rest - 10) / h));
    if (z < .995) pocket.style.zoom = z.toFixed(3);
  }
  const refit = () => { if (!fitRaf) fitRaf = requestAnimationFrame(fit); };
  addEventListener('resize', refit);
  addEventListener('orientationchange', refit);
  document.fonts?.ready.then(refit);
  // Only width changes of the player re-fit (the fit itself changes its height).
  let lastW = -1;
  if (window.ResizeObserver) new ResizeObserver(([e]) => { const w = Math.round(e.contentRect.width); if (w !== lastW) { lastW = w; refit(); } }).observe(document.getElementById('app') || document.body);
  new MutationObserver(refit).observe(document.getElementById('app') || document.body, {attributes: true, attributeFilter: ['hidden']});
  addEventListener('load', refit);
  if (list) new MutationObserver(refit).observe(list, {childList: true});
  for (const ms of [300, 1200]) setTimeout(refit, ms);
  refit();
})();
