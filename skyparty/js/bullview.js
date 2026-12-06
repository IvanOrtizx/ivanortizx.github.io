// Loads the translucent 3D bull when the section gets near the screen.
// Falls back to the photo when WebGL isn't available.
const $ = s => document.querySelector(s);
const INFO = {
  saddle: ['b3.t1', 'b3.d1'],
  base: ['b3.t2', 'b3.d2'],
  ring: ['b3.t3', 'b3.d3'],
  null: ['b3.t0', 'b3.d0']
};
const EN_TXT = {
  'b3.t0': 'Our mechanical bull', 'b3.d0': 'Turn it around and tap the labels to see how it works. Then press the button to watch it buck.',
  'b3.t1': 'Saddle and rope', 'b3.d1': 'Riders hold the rope with one hand and raise the other. The padded saddle gives them a good grip.',
  'b3.t2': 'Spinning base', 'b3.d2': 'The base makes the bull spin and buck. The speed is adjusted for every rider, gentle for kids and faster for grown-ups.',
  'b3.t3': 'Soft inflatable ring', 'b3.d3': 'An inflatable ring surrounds the bull, so every fall lands soft and everyone can watch up close.'
};
export function initBullView({ tr: trIn, lang }) {
  const tr = k => (lang() === 'es' ? trIn(k) : (EN_TXT[k] ?? trIn(k)));
  const box = $('#bull3d'); if (!box) return {};
  const stage = $('#b3Stage'), title = $('#b3Title'), text = $('#b3Text');
  let view = null, current = null;
  const info = key => {
    current = key;
    const [tk, dk] = INFO[key] || INFO.null;
    title.dataset.i18n = tk; text.dataset.i18n = dk;
    title.textContent = tr(tk); text.textContent = tr(dk);
  };
  const can = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } };
  if (!can()) { box.classList.add('no3d'); return {}; }
  const io = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    io.disconnect();
    import('./bullghost.js?v=7').then(m => {
      view = m.mountBullGhost(stage, { onSelect: k => info(k) });
      stage.classList.add('ready');
    }).catch(() => box.classList.add('no3d'));
  }, { rootMargin: '300px' });
  io.observe(box);
  stage.addEventListener('click', e => { const lb = e.target.closest('.b3-label'); if (lb && view) view.select(lb.dataset.part); });
  $('#b3Buck').addEventListener('click', () => view && view.buck());
  const spinBtn = $('#b3Spin');
  spinBtn.addEventListener('click', () => {
    const on = spinBtn.getAttribute('aria-pressed') !== 'true';
    spinBtn.setAttribute('aria-pressed', String(on)); view && view.setAutoSpin(on);
  });
  return { relabel: () => info(current) };
}
