// "Ride the bull" mini game: keep the rider balanced for 8 seconds.
// The bull bucks and spins harder every second; the player leans with the
// pointer (mouse/finger position on the stage), the arrow keys or the pads.
const $ = s => document.querySelector(s);

export function initBullGame({ t, store }) {
  const root = $('#bullGame'); if (!root) return {};
  const stage = $('#gStage'), bull = $('#gBull'), flip = $('#gBullFlip'), rider = $('#gRider');
  const overlay = $('#gOverlay'), title = $('#gTitle'), sub = $('#gSub'), start = $('#gStart');
  const timeEl = $('#gTime'), bestEl = $('#gBest'), needle = $('#gNeedle');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GOAL = 8, FALL = 50; // seconds to win, degrees of lean that throws you off
  let best = Number(store.get('sp-bull-best')) || 0;
  let state = 'idle', raf = 0, t0 = 0, last = 0;
  let lean = 0, leanV = 0, input = 0, keyIn = 0, padIn = 0, pointerIn = null;
  let bTilt = 0, prevTilt = 0, prevTiltV = 0, spin = 0, jerk = 0, jerkT = 0, seed = Math.random() * 100;

  const fmt = s => s.toFixed(1) + ' s';
  const showBest = () => { bestEl.textContent = best ? fmt(best) : '–'; };
  showBest();

  let view = null; // 3D view when WebGL is available, otherwise the SVG drawing is used
  function pose(tilt, sp, rl, hop) {
    if (view) view.pose(tilt, sp, rl, hop);
    bull.setAttribute('transform', `translate(200 ${210 - hop}) rotate(${tilt})`);
    flip.setAttribute('transform', `scale(${Math.cos(sp).toFixed(3)} 1)`);
    rider.setAttribute('transform', `translate(${(-6 * Math.cos(sp)).toFixed(1)} -40) rotate(${rl.toFixed(1)})`);
    needle.style.left = `${50 + Math.max(-50, Math.min(50, (rl / FALL) * 50))}%`;
    needle.classList.toggle('warn', Math.abs(rl) > FALL * 0.65);
  }
  pose(0, 0, 0, 0);

  // ---- input
  stage.addEventListener('pointermove', e => {
    if (state !== 'run') return;
    const r = stage.getBoundingClientRect();
    pointerIn = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2.4));
  });
  stage.addEventListener('pointerdown', e => { if (state === 'run') { stage.setPointerCapture?.(e.pointerId); } });
  stage.addEventListener('pointerleave', () => { pointerIn = null; });
  const hold = (el, v) => {
    const on = e => { e.preventDefault(); padIn = v; if (state !== 'run') begin(); };
    const off = () => { if (padIn === v) padIn = 0; };
    el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointerleave', off); el.addEventListener('pointercancel', off);
  };
  hold($('#gLeft'), -1); hold($('#gRight'), 1);
  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { keyIn = -1; e.preventDefault(); }
    if (e.key === 'ArrowRight') { keyIn = 1; e.preventDefault(); }
  });
  root.addEventListener('keyup', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') keyIn = 0; });

  // ---- game loop
  function begin() {
    cancelAnimationFrame(raf);
    state = 'run'; overlay.hidden = true; root.classList.add('playing'); root.classList.remove('won', 'lost');
    lean = (Math.random() - 0.5) * 4; leanV = 0; bTilt = prevTilt = prevTiltV = 0; spin = 0; jerk = 0; jerkT = 0.8;
    seed = Math.random() * 100; t0 = last = performance.now(); pointerIn = null;
    root.focus({ preventScroll: true });
    raf = requestAnimationFrame(step);
  }
  function step(now) {
    const dt = Math.min(0.034, (now - last) / 1000); last = now;
    const el = (now - t0) / 1000;
    const k = Math.min(1, 0.35 + el / GOAL);            // difficulty ramps up
    // bull motion: layered sines + random bucks + spinning
    jerkT -= dt;
    if (jerkT <= 0) { jerk = (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 16) * k; jerkT = 0.45 + Math.random() * (1.2 - k * 0.6); }
    jerk *= Math.pow(0.04, dt);
    bTilt = Math.sin(el * 3.1 + seed) * 9 * k + Math.sin(el * 7.3 + seed * 2) * 4 * k + jerk;
    const tiltV = (bTilt - prevTilt) / dt, tiltA = (tiltV - prevTiltV) / dt;
    prevTilt = bTilt; prevTiltV = tiltV;
    spin += dt * (1.2 + 2.6 * k) * Math.sign(Math.sin(el * 0.55 + seed) + 0.2);
    const hop = Math.max(0, Math.sin(el * 6.2 + seed)) * 10 * k;
    // rider physics
    input = keyIn || padIn || (pointerIn ?? 0);
    const acc = -tiltA * 0.018 + lean * (3.4 + 3.4 * k) + input * 115 - leanV * 2.4 + jerk * 1.7;
    leanV += acc * dt; lean += leanV * dt;
    pose(bTilt, spin, lean, hop);
    timeEl.textContent = fmt(Math.min(el, GOAL));
    if (Math.abs(lean) > FALL) return end(false, el);
    if (el >= GOAL) return end(true, GOAL);
    raf = requestAnimationFrame(step);
  }
  function end(won, secs) {
    state = 'over'; root.classList.remove('playing'); root.classList.add(won ? 'won' : 'lost');
    if (secs > best) { best = secs; store.set('sp-bull-best', String(best)); }
    showBest();
    if (!won) { // rider flies off
      const dir = Math.sign(lean) || 1; let a = lean, y = -40, vy = -90, x = 0, frames = 0;
      const fly = () => { frames++; a += dir * 9; x += dir * 4; vy += 14; y += vy * 0.03;
        rider.setAttribute('transform', `translate(${x} ${Math.min(y, 30)}) rotate(${a})`);
        if (view) view.fly(Math.min(1, frames / 28), dir);
        if (frames < 28) raf = requestAnimationFrame(fly); };
      if (!reduce) fly();
    }
    title.textContent = won ? t('gWin') : t('gLose').replace('{s}', secs.toFixed(1));
    sub.textContent = won ? t('gWinSub') : t('gLoseSub');
    start.textContent = t('gAgain');
    setTimeout(() => { overlay.hidden = false; }, won ? 200 : 700);
  }
  start.addEventListener('click', begin);

  // load the 3D bull when the section gets close to the screen
  function canWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }
  if (canWebGL()) {
    const load = () => import('./bull3d.js?v=6').then(m => {
      view = m.mountBull3D(stage);
      stage.classList.add('is3d');
      view.pose(0, 0.5, 0, 0);
      if (!reduce) idle();
    }).catch(() => { view = null; });
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '400px' });
    io.observe(root);
  }
  // gentle idle motion before the first ride so the bull looks alive
  let idleRaf = 0;
  function idle() {
    const t0i = performance.now();
    const tick = now => {
      if (state === 'run') return;
      if (state === 'idle') { const e = (now - t0i) / 1000; view.pose(Math.sin(e * 1.6) * 4, 0.5 + e * 0.35, Math.sin(e * 1.6 + 1) * 3, Math.max(0, Math.sin(e * 3.2)) * 3); }
      idleRaf = requestAnimationFrame(tick);
    };
    idleRaf = requestAnimationFrame(tick);
  }

  function relabel() {
    if (state === 'idle') return;
    // keep the end message in the current language
    if (state === 'over') { start.textContent = t('gAgain'); }
  }
  return { relabel };
}
