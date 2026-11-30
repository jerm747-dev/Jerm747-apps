// Arcade crew: a character cutout with a comic word bubble at the bottom of the
// Pocket Player page. Characters and lines live in crew.json; edit that file to
// change who shows up and what they say. ?crew=<id> picks a character and
// &say=... makes them say anything (handy for screenshots).
(() => {
  'use strict';
  const section = document.querySelector('.crew');
  if (!section) return;
  const img = section.querySelector('.crew-char');
  const line = section.querySelector('.crew-line');
  const nameEl = section.querySelector('.crew-name');
  const fromEl = section.querySelector('.crew-from');
  const tryBtn = section.querySelector('.crew-try');
  const nextBtn = section.querySelector('.crew-next');
  const pick = section.querySelector('.crew-pick');
  const params = new URLSearchParams(location.search);
  const said = (params.get('say') || '').trim().slice(0, 140);
  const safeImg = src => typeof src === 'string' && /^\/[A-Za-z0-9/_.-]+\.(webp|png|jpg)$/.test(src);
  let crew = [], who = null, index = 0;

  function finishLabel(id) {
    const button = document.querySelector('[data-finish="' + CSS.escape(id) + '"] span');
    return button ? button.textContent : '';
  }
  function show() {
    const entry = who.lines[index % who.lines.length] || {text: ''};
    const custom = said && index === 0 && params.get('crew') === who.id;
    line.textContent = custom ? said : entry.text;
    const finish = !custom && entry.finish && finishLabel(entry.finish) ? entry.finish : '';
    tryBtn.hidden = !finish;
    if (finish) { tryBtn.dataset.finish = finish; tryBtn.textContent = 'Try ' + finishLabel(finish) + ' ↑'; }
    nextBtn.hidden = who.lines.length < 2 && !custom;
  }
  function choose(id) {
    who = crew.find(c => c.id === id) || crew[0];
    index = 0;
    img.src = who.img;
    img.alt = who.name + ' from ' + who.from;
    nameEl.textContent = who.name;
    fromEl.textContent = who.from;
    for (const chip of pick.children) chip.setAttribute('aria-pressed', String(chip.dataset.crew === who.id));
    show();
  }
  nextBtn.addEventListener('click', () => { index++; show(); });
  tryBtn.addEventListener('click', () => {
    const target = document.querySelector('[data-finish="' + CSS.escape(tryBtn.dataset.finish) + '"]');
    if (!target) return;
    target.click();
    document.querySelector('.hero').scrollIntoView({behavior: 'smooth', block: 'start'});
  });

  fetch('crew.json?v=2', {headers: {Accept: 'application/json'}})
    .then(r => { if (!r.ok) throw new Error(); return r.json(); })
    .then(data => {
      crew = (data.characters || []).filter(c => c && /^[a-z0-9-]{1,32}$/.test(c.id) && safeImg(c.img)
        && typeof c.name === 'string' && Array.isArray(c.lines) && c.lines.length)
        .map(c => ({...c, from: String(c.from || ''), lines: c.lines.filter(l => l && typeof l.text === 'string')}));
      if (!crew.length) return;
      for (const c of crew) {
        const chip = document.createElement('button');
        chip.type = 'button'; chip.dataset.crew = c.id; chip.setAttribute('aria-pressed', 'false');
        chip.setAttribute('aria-label', c.name);
        const face = document.createElement('img');
        face.src = safeImg(c.face) ? c.face : c.img; face.alt = ''; face.decoding = 'async';
        chip.append(face);
        chip.addEventListener('click', () => choose(c.id));
        pick.append(chip);
      }
      const asked = params.get('crew');
      choose(crew.some(c => c.id === asked) ? asked : crew[Math.floor(Math.random() * crew.length)].id);
      section.hidden = false;
    })
    .catch(() => {});
})();
