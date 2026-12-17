(() => {
  const byId = id => document.getElementById(id);
  const sections = ['cover', 'studio', 'race-day', 'title', 'setup'];
  const card = byId('race-day');
  const skip = card.querySelector('button');
  const start = byId('start');
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  let warmed = false;
  let scene = 'cover';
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

  // ---- mode select: three screens, one tap each (2026-12-15) ----
  // 1 Mode: Arcade · Time Trial · Proving Straight   2 Gearbox: Automatic · Manual   3 Start race
  const STEPS = ['mode', 'gear', 'go'];
  const LABEL = {arcade: 'Arcade', 'time-trial': 'Time Trial', proving: 'Proving Straight', automatic: 'Automatic', manual: 'Manual'};
  const pick = {mode: GPLaunch.mode, gear: GPLaunch.transmission};
  let step = 'mode';
  const stepEl = name => document.querySelector('.pick-step[data-step="' + name + '"]');
  const stepButtons = () => [...stepEl(step).querySelectorAll('.gp-button')];
  // button hints and the yellow "you are here" plate only while a controller (or the Pocket Player) is connected
  function padHint() {
    let on = false; try { on = Array.from(navigator.getGamepads?.() || []).some(p => p?.connected); } catch {}
    const h = byId('pad-hint'); if (h && h.hidden === on) h.hidden = !on;
    if (h && on && window.GPPad && GPPad.menu) {   // names from Controls > Button labels / Menu confirm
      const M = GPPad.menu(), b = h.querySelectorAll('b');
      if (b[0] && b[0].textContent !== GPPad.label(M.ok)) b[0].textContent = GPPad.label(M.ok);
      if (b[1] && b[1].textContent !== GPPad.label(M.back)) b[1].textContent = GPPad.label(M.back);
    }
    document.documentElement.classList.toggle('pad-nav', on);
  }
  setInterval(padHint, 700); addEventListener('gamepadconnected', padHint);
  function showStep(name, focusIndex = 0) {
    step = name;
    for (const n of STEPS) stepEl(n).hidden = n !== name;
    for (const mark of document.querySelectorAll('.gp-breadcrumb [data-jump]')) {
      const current = mark.dataset.jump === name;
      mark.disabled = STEPS.indexOf(mark.dataset.jump) >= STEPS.indexOf(name);
      if (current) mark.setAttribute('aria-current','step'); else mark.removeAttribute('aria-current');
    }
    for (const b of document.querySelectorAll('#setup .gp-button')) b.classList.remove('tapped', 'is-focused');
    byId('back').textContent = name === 'mode' ? '‹ Title' : '‹ Back';
    if (name === 'go') {
      byId('picks-text').textContent = LABEL[pick.mode] + ' · ' + LABEL[pick.gear];
      byId('go-note').textContent = pick.mode === 'proving'
        ? 'Straight onto the proving straight in the new Cinder Wyvern.'
        : 'Next: pick your ride in the showroom, then the track.';
    }
    advancing = false;
    if (scene === 'setup') nav.focus(focusIndex);
  }
  let advancing = false, tapTimer = null;
  function cancelTap(){clearTimeout(tapTimer);tapTimer=null;advancing=false;}
  for(const crumb of document.querySelectorAll('.gp-breadcrumb [data-jump]')){
    crumb.onclick=()=>{cancelTap();showStep(crumb.dataset.jump);};
  }
  function tapped(b, then) {
    if (advancing) return;
    advancing = true;
    b.classList.add('tapped');                         // a short yellow flash so the tap visibly lands
    tapTimer=setTimeout(()=>{tapTimer=null;then();},180);
  }
  for (const b of document.querySelectorAll('[data-mode]')) b.addEventListener('click', () => tapped(b, () => {
    pick.mode = b.dataset.mode;
    showStep('gear', pick.gear === 'manual' ? 1 : 0);
  }));
  for (const b of document.querySelectorAll('[data-gear]')) b.addEventListener('click', () => tapped(b, () => {
    pick.gear = b.dataset.gear;
    showStep('go');
  }));
  function back() {
    cancelTap();
    if (step === 'go') showStep('gear', pick.gear === 'manual' ? 1 : 0);
    else if (step === 'gear') showStep('mode', ['arcade', 'time-trial', 'proving'].indexOf(pick.mode));
    else show('title');
  }
  addEventListener('pageshow', () => { cancelTap(); for (const b of document.querySelectorAll('#setup .gp-button')) b.classList.remove('tapped'); });

  // 2026-12-16: the pad reaches everything on the menu: the step's plates, then Controls and Back (down past the last plate)
  const nav = GPUI.menu(() => [...stepButtons(), byId('ctlBtn'), byId('back')], {pad: false, onBack: back});
  nav.active = false;

  const wallet = GPUI.gpChip({where: 'tr'});
  wallet.show(false);
  function show(next) {
    if (next !== 'setup') byId('setup').classList.remove('from-stadium');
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
      showStep('mode', Math.max(0, ['arcade', 'time-trial', 'proving'].indexOf(pick.mode)));
    }
  }

  function openSetup() {
    if (scene === 'title' && readyToStart) show('setup');
  }
  start.addEventListener('click', openSetup);
  byId('back').addEventListener('click', back);
  byId('ctlBtn').addEventListener('click', () => location.assign(GPLaunch.link('controls.html') + '#start'));
  byId('continue').addEventListener('click', () => tapped(byId('continue'), () => {
    GPLaunch.set('transmission', pick.gear);
    if (pick.mode === 'proving') {
      // Proving Straight: the new Cinder Wyvern (Model E) with the gearbox picked here
      location.assign('proving-straight.html?' + new URLSearchParams({model: 'e', transmission: pick.gear}));
      return;
    }
    GPLaunch.set('mode', pick.mode);
    // the showroom always opens on the Cinder Wyvern; swipe from there for the other rides
    if(!GPLaunch.car) GPLaunch.set('car', 'hyper');
    location.assign(GPLaunch.link('showroom.html', {mode: pick.mode, transmission: pick.gear}));
  }));

  // title screen: Enter / Space / A / Start
  addEventListener('keydown', e => {
    if (e.target === byId('gameInfo') || e.target === byId('hearIntro') || scene === 'setup' || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { e.preventDefault(); advanceOpening(); }
  });
  watchMenuPad(a => {
    if (scene === 'cover' || scene === 'studio' || scene === 'race-day') { if (a === 'confirm' || a === 'start') advanceOpening(); return true; }
    if (scene === 'title') { if (a === 'confirm' || a === 'start') openSetup(); return true; }
    // START on the menu = the same as A on the row you are on
    if (scene === 'setup') { if (a === 'start') { if (performance.now() - setupAt > 600) nav.act('confirm'); return true; } nav.act(a); }
    return true;
  });
  function advanceOpening() {
    if (scene === 'cover') return ident();
    if (scene === 'studio') return raceDay();
    if (scene === 'race-day' && !skip.disabled) leaveStadium();
    else openSetup();
  }

  async function leaveStadium() {
    if (scene !== 'race-day') return;
    // The car photo is shared with the cover. Paint the shaded menu at full
    // opacity underneath the stands before fading the outgoing layer.
    const setup = byId('setup');
    setup.classList.add('from-stadium');
    if (card.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      scene = 'dissolve';
      skip.disabled = true;
      setup.inert = true;
      setup.hidden = false;
      wallet.el.inert = true;
      wallet.show(true);
      card.classList.add('leaving');
      const fade = card.animate([{opacity: 1}, {opacity: 0}], {
        duration: 520, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both'
      });
      try { await fade.finished; } catch { /* A cancelled fade still opens the menu. */ }
      card.hidden = true;
      fade.cancel();
      card.classList.remove('leaving');
      setup.inert = false;
      wallet.el.inert = false;
    }
    show('setup');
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
    // 2026-12-15: the stadium shot holds. Continue (or a tap anywhere) after a few seconds; on its own after ~9 s.
    await delay(2600);
    if (scene !== 'race-day') return;
    skip.disabled = false;
    await delay(6400);
    leaveStadium();
  }
  byId('cover').addEventListener('click', advanceOpening);
  byId('studio').addEventListener('click', advanceOpening);
  card.addEventListener('click', advanceOpening);

  if (location.hash === '#title') {   // from the end of a proving straight run: straight to the title screen
    readyToStart = true;
    show('title');
  } else if (location.hash === '#setup' || location.hash === '#mode') {
    readyToStart = true;
    show('setup');
  } else {
    // 2026-12-15 opening, slow enough to take in: 1 the Cinder Wyvern key art fades up and holds,
    // 2 the wheel spins up into Jerm 747 Games / 747 Heavy, 3 the Queen City stadium shot holds,
    // then Continue (or tap anywhere) opens the menu. A tap skips ahead one step at a time.
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function run() {
      clearTimeout(studioTimer);
      stopAnimation?.();
      studioTimer = setTimeout(raceDay, still ? 1400 : 3700);   // the ident ends at 2.9 s; let the last frame sit
      stopAnimation = window.playHeavyIdent?.(byId('burnout'), still);
    }
    let identStarted = false, coverTimer;
    function ident() {
      if (identStarted || scene !== 'cover') return;
      identStarted = true;
      clearTimeout(coverTimer);
      show('studio');
      run();
      if (!still) stopAudio = window.burnoutSound?.(byId('hearIntro'), run);
    }
    show('cover');
    const art = byId('art');
    const artReady = art.complete ? Promise.resolve() : (art.decode?.() ?? Promise.resolve()).catch(() => {});
    Promise.race([artReady, delay(1500)]).then(() => {
      document.documentElement.classList.add('art-in');
      coverTimer = setTimeout(ident, still ? 1600 : 3000);
    });
  }
})();
