// Loaded only in the two staged production packages.
(() => {
  const site = location.hostname.replace(/^www\./, '');
  if (!['747gp.com', '747heavy.com'].includes(site)) return;
  const key = 'j747-nocount';
  if (location.pathname === '/traffic-settings.html') {
    const status = document.querySelector('[role=status]');
    function refresh() {
      try {
        status.textContent = localStorage.getItem(key) === '1'
          ? 'Your visits are excluded in this browser.' : 'Your visits are counted in this browser.';
      } catch { status.textContent = 'Browser storage unavailable.'; }
    }
    refresh();
    document.querySelectorAll('[data-count]').forEach(button => button.onclick = () => {
      try {
        if (button.dataset.count === 'no') localStorage.setItem(key, '1');
        else localStorage.removeItem(key);
        refresh();
      } catch { status.textContent = 'Could not save this setting.'; }
    });
    return;
  }

  let from = '';
  try { from = new URL(document.referrer).hostname; } catch {}
  function send(page, click = false) {
    try {
      if (!page || localStorage.getItem(key) === '1') return;
      fetch('https://jerm747.dev/api/production-traffic.php', {
        method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
        keepalive: true, body: JSON.stringify({ page, click, from })
      }).catch(() => {});
      from = '';
    } catch { /* Analytics must never interrupt play. */ }
  }
  const path = location.pathname;
  if (site === '747gp.com') {
    const pages = new Map([['/', 'Title'], ['/index.html', 'Title'], ['/race.html', 'Race'],
      ['/showroom.html', 'Showroom'], ['/tracks.html', 'Tracks'],
      ['/controls.html', 'Controls'], ['/proving-straight.html', 'Proving Straight']]);
    send(pages.get(path));
    return;
  }
  if (path.startsWith('/games/wave-run-747/')) { send('Wave Run game'); return; }
  function view() {
    const section = location.hash.slice(1).split('-')[0];
    send(new Map([['gp', '747 GP'], ['wave', 'Wave Run'], ['log', 'Log'],
      ['library', 'Library']]).get(section) || 'Home');
  }
  view();
  window.addEventListener('hashchange', view);
  document.addEventListener('click', e => {
    const link = e.target.closest('a.btn.on');
    if (link?.href === 'https://747gp.com/') send('747 GP', true);
    else if (link?.pathname === '/games/wave-run-747/index.html') send('Wave Run', true);
  }, true);
})();
