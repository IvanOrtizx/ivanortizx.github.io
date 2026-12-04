// Hero "build your party" yard: pieces pop in when picked (icon bar, yard or cards).
const $ = s => document.querySelector(s);

export function initScene({ t }) {
  const scene = $('#scene'); if (!scene) return {};
  const count = $('#partyCount'), conf = $('#confetti');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let n = 0;

  function burst(el) {
    if (reduce || !el) return;
    const sr = scene.getBoundingClientRect(), r = el.getBoundingClientRect();
    const cx = r.left - sr.left + r.width / 2, cy = r.top - sr.top + r.height / 2;
    const colors = ['#ec2b83', '#2e9bf0', '#ffc233', '#2dbe6c', '#ff7a2f'];
    for (let i = 0; i < 18; i++) {
      const p = document.createElement('i');
      const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70;
      p.style.cssText = `left:${cx}px;top:${cy}px;background:${colors[i % 5]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 30}px;--r:${Math.random() * 360}deg`;
      conf.append(p); setTimeout(() => p.remove(), 900);
    }
  }
  function label() {
    count.textContent = n ? t('partyN').replace('{n}', n) : t('party0');
    count.classList.toggle('has', n > 0);
  }
  document.addEventListener('partychange', e => { n = e.detail.count; label(); });
  document.addEventListener('partypick', e => {
    if (!e.detail.on) return;
    const piece = scene.querySelector(`.piece[data-pick="${e.detail.item}"]`);
    if (piece) { piece.classList.remove('pop'); void piece.offsetWidth; piece.classList.add('pop'); burst(piece); }
  });
  label();
  return { relabel: label };
}
