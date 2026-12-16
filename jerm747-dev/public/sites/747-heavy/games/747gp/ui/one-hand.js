// Display vertical thumb motion without changing steering or pedal input.
window.moveGPStick = function (cap, x, clientY, rect) {
  const y = (clientY - rect.top - rect.height / 2) / Math.max(1, rect.height * .4);
  const dy = Math.sqrt(Math.max(0, 1 - x*x));
  cap.setAttribute('transform', 'translate(' + x*47 + ' ' + Math.max(-dy, Math.min(dy,y))*47 + ')');
};
// A stationary pedal scale keeps speed independent of the wheel's rotation.
window.GPOneHand = function (start, drive) {
  const pad = document.createElement('div');
  pad.id = 'oneWheel';
  pad.setAttribute('aria-label', 'Slide left or right to steer, up for gas, down to brake');
  pad.innerHTML = `<svg viewBox="0 0 160 160" aria-hidden="true">
    <g class="rim" fill="none" stroke="#deefff" stroke-width="7">
      <circle cx="80" cy="80" r="75"/>
      <path d="M6 70L53 80L28 132M154 70L107 80L132 132" stroke-width="4"/>
      <path d="M74 5H86" stroke="#ffbd42"/>
    </g>
    <path d="M80 23V137" stroke="#07141f" stroke-width="14" stroke-linecap="round"/>
    <path class="gas" d="M80 71V24" stroke="#62f6c1"/>
    <path class="brake" d="M80 89V136" stroke="#ff7568"/>
    <path d="M33 80H127" stroke="#fff" stroke-dasharray="2 5"/>
    <circle class="cursor" cx="80" cy="80" r="9" fill="#fff" stroke="#17232d"/>
    <text x="98" y="44">GAS</text><text x="93" y="121">BRAKE</text>
  </svg>`;
  document.body.append(pad);
  const rim = pad.querySelector('.rim'), cursor = pad.querySelector('.cursor');
  let id = null, rect;
  function update(x, y, held) {
    rim.style.transform = 'rotate(' + x * 110 + 'deg)';
    cursor.setAttribute('transform', 'translate(' + x * 49 + ' ' + -y * 49 + ')');
    const pedal = Math.max(0, (Math.abs(y) - .13) / .87);
    drive(held, x, y > 0 ? pedal : 0, y < 0 ? pedal : 0);
  }
  function release() {
    if (id === null) return;
    id = null;
    update(0, 0, false);
  }
  function sample(e) {
    if (e.pointerId !== id) return;
    const axis = n => Math.max(-1, Math.min(1, n / (rect.width * .31)));
    update(axis(e.clientX - rect.left - rect.width / 2),
           axis(rect.top + rect.height / 2 - e.clientY), true);
  }
  pad.onpointerdown = e => {
    e.preventDefault();
    e.stopPropagation();
    if (id !== null || e.button !== 0) return;
    pad.setPointerCapture(e.pointerId);
    id = e.pointerId;
    rect = pad.getBoundingClientRect();
    start();
    sample(e);
  };
  pad.onpointermove = sample;
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = e => {
    if (e.pointerId === id) release();
  };
  pad.oncontextmenu = e => e.preventDefault();
  for (const event of ['blur','resize','pagehide']) window.addEventListener(event, release);
  document.addEventListener('visibilitychange', release);
  return {release, configure(side, size = 100) {
    release();
    document.body.classList.toggle('one-hand', side === 'left' || side === 'right');
    document.body.classList.toggle('one-right', side === 'right');
    pad.style.setProperty('--diameter', (size * .39) + 'vmin');
  }};
};
