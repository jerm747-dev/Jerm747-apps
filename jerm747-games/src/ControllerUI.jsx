import { useEffect, useRef, useState } from 'react';

// Controller helpers for the shelf: the header controller badge and the floating Play button.

const VERIFIED_KEY = 'j747.pad.verified';

// A controller that has opened a game with A or Start is mapped the way the menus expect.
export function markPadVerified(pads) {
  try {
    const known = new Set(JSON.parse(localStorage.getItem(VERIFIED_KEY) || '[]'));
    for (const p of pads || []) known.add(p.id);
    localStorage.setItem(VERIFIED_KEY, JSON.stringify([...known].slice(-12)));
  } catch { /* private mode */ }
}
export function padVerified(pads) {
  try {
    const known = new Set(JSON.parse(localStorage.getItem(VERIFIED_KEY) || '[]'));
    return (pads || []).some((p) => known.has(p.id));
  } catch { return false; }
}

function PadGlyph() {
  return (
    <svg viewBox="0 0 32 20" aria-hidden="true">
      <path d="M9 2h14a7 7 0 0 1 6.8 5.4l1.6 7A3.6 3.6 0 0 1 25.2 17l-3.4-3.4H10.2L6.8 17A3.6 3.6 0 0 1 .6 14.4l1.6-7A7 7 0 0 1 9 2Z" />
      <path className="pad-dpad" d="M8 6.5v5M5.5 9h5" />
      <circle className="pad-face" cx="23" cy="7.5" r="1.3" /><circle className="pad-face" cx="25.6" cy="10" r="1.3" />
      <circle className="pad-face" cx="20.4" cy="10" r="1.3" /><circle className="pad-face" cx="23" cy="12.5" r="1.3" />
    </svg>
  );
}

function RemoteGlyph() {
  return (
    <svg viewBox="0 0 14 24" aria-hidden="true">
      <rect x="1.5" y="1" width="11" height="22" rx="4" />
      <circle className="pad-dpad" cx="7" cy="8" r="2.6" /><path className="pad-face" d="M5 15h4M5 18.5h4" />
    </svg>
  );
}

/**
 * Header badge: one controller icon per connected controller (P1, P2…), each lighting up while that
 * controller is pressed. A TV remote or keyboard shows a remote icon once its arrows are used.
 * Tapping it opens HUD › Controller (button tester).
 */
export default function ControllerBadge({ pads, onOpen }) {
  const icons = useRef([]);
  const [remote, setRemote] = useState(false);

  useEffect(() => {
    if (!pads.length) return;
    let raf = 0;
    const tick = () => {
      let list = [];
      try { list = Array.from(navigator.getGamepads?.() || []); } catch { /* none */ }
      pads.forEach((info, i) => {
        const el = icons.current[i];
        const p = list[info.index];
        if (!el || !p) return;
        const live = p.buttons.some((b) => b?.pressed || (b?.value || 0) > 0.3) || p.axes.some((a) => Math.abs(a || 0) > 0.45);
        if (live !== (el.dataset.live === '1')) el.dataset.live = live ? '1' : '0';
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pads]);

  useEffect(() => {
    let timer = 0;
    const onKey = (e) => {
      if (!/^Arrow|^Enter$/.test(e.key)) return;
      setRemote(true);
      const el = icons.current.remote;
      if (el) { el.dataset.live = '1'; clearTimeout(timer); timer = setTimeout(() => { el.dataset.live = '0'; }, 160); }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); clearTimeout(timer); };
  }, []);

  const names = pads.map((p, i) => `P${i + 1}: ${p.name}${p.mapping === 'standard' ? '' : ' (custom mapping)'}`);
  const label = pads.length === 0
    ? (remote ? 'Remote or keyboard' : 'No controller, press any button to connect')
    : pads.length === 1 ? pads[0].name : `${pads.length} controllers`;

  return (
    <button type="button" className={'pad-badge' + (pads.length ? ' is-live' : '')} onClick={onOpen}
      title={(names.length ? names.join('\n') + '\n' : '') + 'Open the controller tester'}
      aria-label={label + '. Open the controller tester'}>
      <span className="pad-icons">
        {pads.slice(0, 4).map((p, i) => (
          <span key={p.index + p.id} className="pad-icon" ref={(el) => { icons.current[i] = el; }} data-live="0">
            <PadGlyph />{pads.length > 1 && <b>{i + 1}</b>}
          </span>
        ))}
        {!pads.length && remote && <span className="pad-icon pad-remote" ref={(el) => { icons.current.remote = el; }} data-live="0"><RemoteGlyph /></span>}
        {!pads.length && !remote && <span className="pad-icon pad-off"><PadGlyph /></span>}
      </span>
      <span className="pad-label">{label}</span>
    </button>
  );
}

/**
 * Play button that floats at the bottom of the screen whenever the game page's own Play button is
 * scrolled out of view (TVs and tall hero art can push it below the fold).
 */
export function FloatingPlay({ slides, index, label, glyph, onPlay }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const target = slides.current?.children[index]?.querySelector('.sb-launch');
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setShow(!entry.isIntersecting), { threshold: 0.6 });
    io.observe(target);
    return () => io.disconnect();
  }, [slides, index]);
  return (
    <div className={'float-play' + (show ? ' is-on' : '')} aria-hidden={!show}>
      <button type="button" className="sb-launch" tabIndex={show ? 0 : -1} onClick={onPlay}>{glyph} {label}</button>
    </div>
  );
}
