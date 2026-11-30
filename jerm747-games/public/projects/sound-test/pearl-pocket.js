// Pearl White Pocket: the handheld's buttons drive the existing Game Music controls.
// D-pad up/down browses the song list (shown on the screen and highlighted in the list),
// A plays the highlighted song, left/right skip 10 seconds. The grilles pulse with the music.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const pocket = $('pearlPocket'), audio = $('audio'), list = $('list');
  if (!pocket || !audio) return;
  const click = id => $(id)?.click();
  const seek = by => { if (isFinite(audio.duration)) audio.currentTime = Math.max(0, Math.min(audio.duration - 0.25, audio.currentTime + by)); };

  // ---- Browsing the song list from the D-pad.
  let cursor = -1, browseTimer = 0;
  const rows = () => [...(list?.querySelectorAll('li.st-row') || [])].filter(li => !li.hidden);
  const playingRow = () => rows().findIndex(li => li.classList.contains('is-current') || li.classList.contains('playing') || li.getAttribute('aria-current') === 'true');
  function rowText(li) {
    const no = li.querySelector('.st-row-no')?.textContent.trim() || '';
    const title = li.querySelector('.st-row-title')?.textContent.trim() || '';
    const len = li.querySelector('[data-len]')?.textContent.trim() || '';
    return {no, title, len};
  }
  function endBrowse() {
    clearTimeout(browseTimer); browseTimer = 0;
    pocket.classList.remove('is-browsing');
    rows().forEach(li => li.classList.remove('pp-cursor'));
    cursor = -1; if (screenOpen) markSongs(); sync();
  }
  function browse(dir) {
    const all = rows(); if (!all.length) return;
    if (cursor < 0) {
      const titleNow = ($('nowTitle')?.textContent || '').trim();
      cursor = Math.max(0, all.findIndex(li => rowText(li).title === titleNow));
      if (cursor < 0) cursor = playingRow();
    }
    cursor = (Math.max(0, cursor) + dir + all.length) % all.length;
    all.forEach((li, i) => li.classList.toggle('pp-cursor', i === cursor));
    const t = rowText(all[cursor]);
    if (screenOpen) { markSongs(); songs.children[cursor]?.scrollIntoView({block: 'nearest'}); $('ppPlay').textContent = 'Play this'; clearTimeout(browseTimer); return; }
    pocket.classList.add('is-browsing');
    $('ppState').textContent = '☰';
    $('ppTitle').textContent = `${t.no} ▸ ${t.title}${t.len && t.len !== '—' ? '  ' + t.len : ''}`;
    $('ppPlay').textContent = 'Play this';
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

  // ---- Songs on the screen.
  const songs = $('ppSongs'), listBtn = pocket.querySelector('.pp-listbtn');
  let screenOpen = false;
  function buildSongs() {
    songs.replaceChildren();
    const titleNow = ($('nowTitle')?.textContent || '').trim();
    rows().forEach((li, i) => {
      const t = rowText(li), item = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      for (const text of [t.no.replace(/^No\.\s*/, ''), t.title, t.len]) { const sp = document.createElement('span'); sp.textContent = text; b.append(sp); }
      b.onclick = () => { li.querySelector('.st-row-play')?.click(); setTimeout(markSongs, 60); };
      if (t.title === titleNow) item.className = 'now';
      item.append(b); songs.append(item);
    });
  }
  function markSongs() {
    const titleNow = ($('nowTitle')?.textContent || '').trim();
    [...songs.children].forEach((item, i) => {
      item.classList.toggle('now', item.querySelector('span:nth-child(2)')?.textContent === titleNow);
      item.classList.toggle('cur', i === cursor);
    });
  }
  function setScreenList(on) {
    screenOpen = on;
    if (on) { buildSongs(); const now = songs.querySelector('.now'); now?.scrollIntoView({block: 'center'}); }
    songs.hidden = !on;
    pocket.classList.toggle('screen-list', on);
    listBtn.setAttribute('aria-pressed', String(on));
    listBtn.setAttribute('aria-label', on ? 'Show the cassette' : 'Show songs on the screen');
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

  const actions = {
    screenlist: () => setScreenList(!screenOpen),
    prev: () => click('prev'), next: () => click('next'),
    play: () => (cursor >= 0 ? playCursor() : click('play')),
    stop: () => { audio.pause(); audio.currentTime = 0; },
    shuffle: () => click('shuffle'), repeat: () => click('repeat'),
    rew: () => seek(-10), ff: () => seek(10),
    browseup: () => browse(-1), browsedown: () => browse(1)
  };
  pocket.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (b && actions[b.dataset.act]) actions[b.dataset.act]();
  });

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

  // ---- Mirror player state onto the handheld.
  function sync() {
    const playing = !audio.paused;
    pocket.classList.toggle('is-playing', playing);
    if (playing) startPulse();
    if (cursor >= 0) return;
    $('ppState').textContent = playing ? '▶' : '❚❚';
    $('ppPlay').textContent = playing ? 'Pause' : 'Play';
    $('ppTitle').textContent = ($('nowTitle')?.textContent || '').trim() || 'Game Music';
    pocket.querySelector('.pp-face.x').classList.toggle('on', $('shuffle')?.getAttribute('aria-pressed') === 'true');
    const rep = ($('repeat')?.getAttribute('aria-label') || '').replace(/^Repeat:\s*/i, '') || 'all';
    $('ppRepeat').textContent = rep === 'one' ? 'Repeat 1' : rep === 'off' ? 'Rpt off' : 'Repeat';
    pocket.querySelector('.pp-face.y').classList.toggle('on', rep !== 'off');
  }
  for (const type of ['play', 'pause', 'ended', 'loadedmetadata', 'emptied']) audio.addEventListener(type, sync);
  const watch = new MutationObserver(() => { if (cursor < 0) sync(); if (screenOpen) markSongs(); });
  for (const id of ['nowTitle', 'shuffle', 'repeat']) { const n = $(id); if (n) watch.observe(n, {attributes: true, childList: true, characterData: true, subtree: true}); }
  sync();
})();
