(() => {
  'use strict';
  const pocket = window.Jerm747Pocket;
  const slugPattern = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
  const device = document.getElementById('hero-device');
  const select = document.getElementById('game-select');
  const finishes = [...document.querySelectorAll('[data-finish]')];
  const cards = [...document.querySelectorAll('[data-game]')];
  let selected = 'nova-arc';
  const showcase = device.closest('.showcase');

  // On Game default, launch links keep Game default; otherwise they open in the chosen finish.
  const launchURL = slug => '/#/play/' + encodeURIComponent(slug) + '?pocket=' + (pocket?.getFinish?.() === 'auto' ? 'auto' : selected);
  // finish: [label, game shown on its hero render, game title, image version]
  const shown = {
   "nova-arc": [
    "A.R.C. Deep Space",
    "nova-swarm",
    "Nova Swarm",
    "?v=4"
   ],
   "candy-red": [
    "Candy Apple Red",
    "redleaf",
    "Redleaf",
    "?v=1"
   ],
   "ice": [
    "Ice Blue",
    "wave-run-747",
    "Wave Run 747",
    ""
   ],
   "classic": [
    "Classic",
    "wave-run-747",
    "Wave Run 747",
    ""
   ],
   "returnity-amber": [
    "Returnity Edition",
    "returnity",
    "Returnity",
    ""
   ],
   "returnity-violet": [
    "Returnity Violet",
    "returnity",
    "Returnity",
    ""
   ],
   "steel-aluminum": [
    "Brushed Aluminum",
    "tic-tac-steel",
    "Tic-Tac-Steel",
    "?v=2"
   ],
   "steel-black": [
    "Black Steel",
    "gs-fighter-3",
    "GS Fighter 3",
    "?v=2"
   ],
   "big-bowl-leather": [
    "Big Bowl Smash",
    "big-bowl-smash",
    "Big Bowl Smash",
    "?v=1"
   ],
   "inkwave": [
    "Inkwave",
    "sumi-sudoku",
    "Sumi Sudoku",
    "?v=1"
   ],
   "gp-747": [
    "747 GP",
    "747GP",
    "747 GP",
    "?v=1"
   ],
   "chess-walnut": [
    "Chess",
    "destination-chess",
    "Destination Chess",
    "?v=2"
   ],
   "satin-gold": [
    "Satin Gold",
    "gs-fighter-2",
    "GS Fighter 2",
    "?v=2"
   ],
   "frosted-smoke": [
    "Frosted Smoke",
    "beat-room",
    "Beat Room",
    "?v=1"
   ],
   "chameleon": [
    "Chameleon",
    "pulse-runner",
    "Pulse Runner",
    "?v=1"
   ],
   "kiwi-green": [
    "Kiwi Green",
    "word-search",
    "Word Search",
    "?v=1"
   ],
   "pocket-blue": [
    "Pocket Blue",
    "album-match",
    "Album Match",
    "?v=1"
   ],
   "dandelion-yellow": [
    "Dandelion Yellow",
    "plugin-twist",
    "Plugin Twist",
    "?v=1"
   ]
  };
  const play = document.querySelector('.finish-play');
  let catalog = null;
  function preview(finish) {
    selected = Object.hasOwn(shown, finish) ? finish : 'nova-arc';
    const [label, slug, title, version] = shown[selected];
    showcase.dataset.preview = selected;
    device.src = 'handheld-' + selected + '.webp' + version;
    device.alt = label + ' 747 Pocket Player showing ' + title;
    for (const button of finishes) button.setAttribute('aria-pressed', String(button.dataset.finish === selected));
    for (const card of cards) card.href = launchURL(card.dataset.game);
    play.dataset.game = slug;
    play.href = launchURL(slug);
    play.firstChild.textContent = 'Play ' + title + ' ';
    play.hidden = !!catalog && !catalog.has(slug);
  }
  function sync() { preview(pocket?.getFinish()); }
  for (const button of finishes) button.addEventListener('click', () => {
    pocket?.setFinish(button.dataset.finish);
    preview(button.dataset.finish);
  });
  window.addEventListener('pocket-finish-change', sync);
  window.addEventListener('pageshow', sync);
  sync();

  document.getElementById('picker').addEventListener('submit', event => {
    event.preventDefault();
    if (slugPattern.test(select.value)) location.assign(launchURL(select.value));
  });
  async function loadCatalog() {
    try {
      const response = await fetch('/api/games.php', {headers:{Accept:'application/json'}});
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!data.ok || !Array.isArray(data.projects)) throw new Error();
      const titles = data.projects.filter(item => slugPattern.test(item.slug) && typeof item.title === 'string');
      if (!titles.length) throw new Error();
      catalog = new Set(titles.map(item => item.slug));
      preview(selected);
      const chosen = select.value;
      const fragment = document.createDocumentFragment();
      for (const game of titles) fragment.append(new Option(game.title, game.slug));
      select.replaceChildren(fragment);
      if (titles.some(item => item.slug === chosen)) select.value = chosen;
    } catch {
      const status = document.getElementById('catalog-status');
      status.textContent = 'The full library is unavailable. The featured cartridges are ready above.';
      status.hidden = false;
    }
  }
  loadCatalog();
})();
