(() => {
  const byId = id => document.getElementById(id);
  const sections = ['studio', 'race-day', 'title', 'setup'];
  const card = byId('race-day');
  const skip = card.querySelector('button');
  const start = byId('start');
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  let warmed = false;
  let scene = 'studio';
  let readyToStart = false;
  let titleVisit = 0;
  let setupAt = 0;   // START on mode select waits a beat, so one press never skips the whole screen

  // Fetch the next screens while the player reads this one.
  function warmShowroom() {
    if (warmed || navigator.connection?.saveData) return;
    warmed = true;
    const car = GPLaunch.car || 'kart';
    for (const href of ['showroom.html', 'tracks.html', 'race.html', 'vendor/three-r128.min.js', 'cars/thumbs/' + car + '.webp']) {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = href;
      document.head.append(link);
    }
  }

  // ---- choice plates (role=radio): the slash mark shows the selection ----
  const choices = group => [...document.querySelectorAll('[data-group="' + group + '"]')];
  const value = group => (choices(group).find(b => b.getAttribute('aria-checked') === 'true') || choices(group)[0]).dataset.value;
  function choose(group, v) {
    for (const b of choices(group)) b.setAttribute('aria-checked', String(b.dataset.value === v));
    if (group === 'transmission') shiftHint();
    picks();
  }
  // "Your picks" line above Enter showroom, so a tap or button press visibly lands
  function picks() {
    const label = g => (choices(g).find(b => b.getAttribute('aria-checked') === 'true')?.querySelector('.gp-caption')?.firstChild?.textContent || '').trim();
    const t = byId('picks-text'); if (t) t.textContent = [label('mode'), label('transmission')].filter(Boolean).join(' · ');
  }
  // button hints only while a controller (or the Pocket Player) is connected
  function padHint() {
    let on = false; try { on = Array.from(navigator.getGamepads?.() || []).some(p => p?.connected); } catch {}
    const h = byId('pad-hint'); if (h && h.hidden === on) h.hidden = !on;
  }
  setInterval(padHint, 700); addEventListener('gamepadconnected', padHint);
  function shiftHint() {
    byId('shift-hint').textContent = value('transmission') === 'manual'
      ? 'Shift with Q / E, LB / RB, or the on-screen – / + paddles.'
      : 'The car handles each shift.';
  }
  let advancing = false;
  for (const b of document.querySelectorAll('[role=radio]')) b.addEventListener('click', () => {
    if (advancing) return;
    choose(b.dataset.group, b.dataset.value);
    if (b.dataset.group === 'mode') {
      // next step: the gearbox (keeps the current choice highlighted so a second tap goes straight on)
      const sel = choices('transmission').find(x => x.getAttribute('aria-checked') === 'true');
      setTimeout(() => { nav.focus(order().indexOf(sel)); byId('gearbox').classList.add('nudge'); setTimeout(() => byId('gearbox').classList.remove('nudge'), 700); }, 120);
    } else {
      advancing = true; b.classList.add('is-focused');
      setTimeout(() => byId('continue').click(), 260);   // a beat to see the pick land
    }
  });
  addEventListener('pageshow', () => { advancing = false; });
  choose('mode', GPLaunch.mode);
  choose('transmission', GPLaunch.transmission);

  const order = () => [...choices('mode'), ...choices('transmission'), byId('continue')];
  const nav = GPUI.menu(order, {
    pad: false,
    onBack: () => byId('back').click(),
    onSide: (dir, el) => {
      if (!el || !el.dataset.group) return;
      const list = choices(el.dataset.group), k = list.indexOf(el), n = list[Math.max(0, Math.min(list.length - 1, k + (dir === 'left' ? -1 : 1)))];
      choose(n.dataset.group, n.dataset.value); nav.focus(order().indexOf(n));
    }
  });
  nav.active = false;

  const wallet = GPUI.gpChip({where: 'tr'});
  wallet.show(false);
  function show(next) {
    scene = next;
    wallet.show(next === 'setup');
    document.documentElement.dataset.screen = next;
    for (const name of sections) byId(name).hidden = name !== next;
    nav.active = next === 'setup';
    if (next === 'title') {
      const visit = ++titleVisit;
      start.disabled = !readyToStart;
      const unlock = () => {
        if (scene !== 'title' || visit !== titleVisit) return;
        readyToStart = true;
        start.disabled = false;
        start.focus({preventScroll: true});
      };
      if (!readyToStart) delay(1250).then(unlock); else start.focus({preventScroll: true});
      warmShowroom();
    }
    if (next === 'setup') {
      setupAt = performance.now();
      warmShowroom();
      const sel = choices('mode').find(b => b.getAttribute('aria-checked') === 'true');
      nav.focus(order().indexOf(sel));
    }
  }

  function openSetup() {
    if (scene === 'title' && readyToStart) show('setup');
  }
  start.addEventListener('click', openSetup);
  byId('back').addEventListener('click', () => show('title'));
  byId('ctlBtn').addEventListener('click', () => location.assign(GPLaunch.link('controls.html') + '#start'));
  byId('continue').addEventListener('click', () => {
    GPLaunch.set('mode', value('mode'));
    GPLaunch.set('transmission', value('transmission'));
    location.assign(GPLaunch.link('showroom.html', {mode: value('mode'), transmission: value('transmission')}));
  });

  // title screen: Enter / Space / A / Start
  addEventListener('keydown', e => {
    if (e.target === byId('hearIntro') || scene === 'setup' || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { e.preventDefault(); advanceOpening(); }
  });
  watchMenuPad(a => {
    if (scene === 'studio' || scene === 'race-day') { if (a === 'confirm' || a === 'start') advanceOpening(); return true; }
    if (scene === 'title') { if (a === 'confirm' || a === 'start') openSetup(); return true; }
    // START on mode select = keep the current picks and go straight to the showroom
    if (scene === 'setup') { if (a === 'start') { if (!advancing && performance.now() - setupAt > 600) { advancing = true; byId('continue').click(); } return true; } nav.act(a); }
    return true;
  });
  function advanceOpening() {
    if (scene === 'studio') return raceDay();
    if (scene === 'race-day' && !skip.disabled) show('setup');
    else openSetup();
  }

  const photo = card.querySelector('img');
  const decoded = photo.decode?.().then(() => true, () => false) ?? Promise.resolve(true);
  let stopAudio, studioTimer, stopAnimation;
  async function raceDay() {
    clearTimeout(studioTimer);
    stopAudio?.();
    stopAudio = null;
    if (scene !== 'studio') return;
    const ok = await Promise.race([decoded, delay(1200).then(() => false)]);
    if (scene !== 'studio') return;
    readyToStart = true;
    if (!ok) return show('title');
    show('race-day');
    warmShowroom();
    await delay(900);
    skip.disabled = false;
    await delay(4100);
    if (scene === 'race-day') show('setup');
  }
  byId('studio').addEventListener('click', advanceOpening);
  card.addEventListener('click', advanceOpening);

  if (location.hash === '#setup' || location.hash === '#mode') {
    readyToStart = true;
    show('setup');
  } else {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function run() {
      clearTimeout(studioTimer);
      stopAnimation?.();
      studioTimer = setTimeout(raceDay, still ? 950 : 2950);
      stopAnimation = window.playHeavyIdent?.(byId('burnout'), still);
    }
    run();
    if (!still) stopAudio = window.burnoutSound?.(byId('hearIntro'), run);
  }
})();
