// Loads the 3D bull when the section gets near the screen.
// If the device can't show 3D, the photo stays in its place.
export function initBullView() {
  const box = document.querySelector('#bull3d'), stage = document.querySelector('#b3Stage');
  if (!box || !stage) return;
  const can = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } };
  if (!can()) { box.classList.add('no3d'); return; }
  const io = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    io.disconnect();
    import('./bullreal.js?v=9').then(m => { m.mountBullReal(stage); requestAnimationFrame(() => stage.classList.add('ready')); })
      .catch(() => box.classList.add('no3d'));
  }, { rootMargin: '300px' });
  io.observe(box);
}
