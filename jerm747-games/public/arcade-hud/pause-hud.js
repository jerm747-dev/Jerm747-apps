'use strict';
/* Pause screen → HUD.
   The arcade injects this into every same-origin game it runs. Whenever the game shows its own pause
   screen (a visible "Resume" button), a matching "HUD" button is added right after Resume. It opens the
   arcade HUD. (With a controller, Start shows the arcade's own Paused menu: Resume · HUD.) The button is removed
   as soon as the pause screen goes away, so it never shows during play or on title screens. */
(() => {
  if (window.__j747PauseHud || window.parent === window) return;
  window.__j747PauseHud = true;
  // While the HUD (or another arcade overlay) is open, the game sees no controllers, so presses meant
  // for the HUD menu don't also move or press things in the paused game underneath.
  try {
    const real = navigator.getGamepads?.bind(navigator);
    if (real) {
      const held = () => { try { return !!parent.Arcade?.holding?.(window); } catch { return false; } };
      Object.defineProperty(navigator, 'getGamepads', {configurable: true, value: () => held() ? Array.from(real(), () => null) : real()});
    }
  } catch { /* keep the browser's own */ }
  const RESUME = /^[\s▶►⏵]*(resume|resume game|continue game)[\s.!]*$/i;
  const added = new Map(); // resume button -> HUD button

  const openHud = () => { try { parent.Arcade?.pause?.(); } catch { /* arcade gone */ } };
  const visible = (el) => el.isConnected && el.getClientRects().length > 0 && !el.closest('[hidden],[inert],[aria-hidden="true"]') &&
    getComputedStyle(el).visibility !== 'hidden';
  const label = (el) => (el.childNodes[0]?.nodeType === 3 ? el.childNodes[0].nodeValue : el.textContent || '').trim() || (el.textContent || '').trim();

  const style = document.createElement('style');
  style.textContent = '[data-j747-pause-hud]{display:inline-flex!important;align-items:center;justify-content:center}';

  function make(resume) {
    const hud = document.createElement('button');
    hud.type = 'button';
    hud.className = resume.className;
    hud.dataset.j747PauseHud = '';
    hud.setAttribute('aria-label', 'Open the arcade HUD');
    hud.append('HUD');
    hud.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); openHud(); }, true);
    for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'keydown', 'keyup'])
      hud.addEventListener(type, (e) => { if (type === 'keydown' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openHud(); } e.stopPropagation(); });
    resume.after(hud);
    return hud;
  }

  function scan() {
    for (const [resume, hud] of added) {
      if (!visible(resume) || !RESUME.test(label(resume)) || !hud.isConnected) { hud.remove(); added.delete(resume); }
    }
    if (!document.body) return;
    for (const el of document.querySelectorAll('button,[role="button"],a[href]')) {
      if (added.has(el) || el.hasAttribute('data-j747-pause-hud') || !RESUME.test(label(el)) || !visible(el)) continue;
      if (el.nextElementSibling?.hasAttribute('data-j747-pause-hud')) continue;
      if (!style.isConnected) document.head.append(style);
      added.set(el, make(el));
    }
  }

  let queued = false;
  // Games repaint often; scanning at most every 150 ms keeps this cheap on slow TVs.
  const later = () => { if (queued) return; queued = true; setTimeout(() => { queued = false; scan(); }, 150); };
  function start() {
    scan();
    new MutationObserver(later).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'style', 'open', 'inert', 'aria-hidden'] });
    setInterval(scan, 700);
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
