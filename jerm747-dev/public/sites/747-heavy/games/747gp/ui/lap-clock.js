// Use the same interpolated finish-line time as race classification.
window.GPLapClock = (() => {
  const panel = document.getElementById('lapClock');
  const rows = panel.querySelector('ol');
  const badge = panel.querySelector('strong');
  const total = panel.querySelector("footer span");
  let fastest = Infinity, badgeUntil = 0;
  const ticks = t => Math.round(t * 100);
  function format(t) {
    const n = ticks(t);
    return Math.floor(n / 6000) + ':' + String(Math.floor(n / 100) % 60).padStart(2,'0')
      + '.' + String(n % 100).padStart(2,'0');
  }
  function delta(times, i) {
    if (!i) return '';
    const d = ticks(times[i]) - ticks(times[i-1]);
    const sign = d < 0 ? '−' : d > 0 ? '+' : '±';
    return '<em class="' + (d < 0 ? 'gain' : d > 0 ? 'loss' : 'even') + '">'
      + sign + (Math.abs(d)/100).toFixed(2) + '</em>';
  }
  function reset() {
    fastest = Infinity;
    badgeUntil = 0;
    panel.hidden = badge.hidden = true;
    rows.replaceChildren();
  }
  function crossed(times, elapsed, record) {
    const last = times[times.length - 1];
    const improved = last < fastest;
    fastest = Math.min(last, fastest);
    if (improved && (times.length > 1 || record)) {
      badge.textContent = record ? 'PERSONAL BEST' : 'BEST LAP';
      badge.hidden = false;
      badgeUntil = elapsed + 2.4;
    }
    let html = '';
    for (let i = Math.max(0, times.length - 3); i < times.length; i++) {
      html += '<li' + (times[i] === fastest ? ' class="quick"' : '') + '><b>L' + (i+1)
        + '</b><span>' + format(times[i]) + '</span>' + delta(times,i) + '</li>';
    }
    rows.innerHTML = html;
    panel.querySelector('output').textContent = format(fastest);
    panel.hidden = false;
    update(elapsed);
  }
  function update(elapsed) {
    if (!panel.hidden) total.textContent = format(elapsed);
    if (!badge.hidden && elapsed >= badgeUntil) badge.hidden = true;
  }
  return {format,delta,reset,crossed,update};
})();
