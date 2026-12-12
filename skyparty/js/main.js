import { CONFIG } from './config.js?v=13';
import { ES, DYN } from './i18n.js?v=16';
import { initBuildForm } from './form.js?v=13';
import { initBullView } from './bullview.js?v=9';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } }
};

/* ---------------- language ---------------- */
const EN = {};
function snapshot() {
  $$('[data-i18n]').forEach(el => { EN[el.dataset.i18n] ??= el.textContent; });
  $$('[data-i18n-html]').forEach(el => { EN[el.dataset.i18nHtml] ??= el.innerHTML; });
  $$('[data-i18n-attr]').forEach(el => el.dataset.i18nAttr.split(';').forEach(p => {
    const [attr, key] = p.split(':'); EN[key] ??= el.getAttribute(attr);
  }));
}
let lang = 'en';
const t = k => DYN[lang][k] ?? DYN.en[k] ?? k;
function applyLang(next) {
  lang = next === 'es' ? 'es' : 'en';
  const dict = lang === 'es' ? ES : EN;
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach(el => { const v = dict[el.dataset.i18n] ?? EN[el.dataset.i18n]; if (v != null) el.textContent = v; });
  $$('[data-i18n-html]').forEach(el => { const v = dict[el.dataset.i18nHtml] ?? EN[el.dataset.i18nHtml]; if (v != null) el.innerHTML = v; });
  $$('[data-i18n-attr]').forEach(el => el.dataset.i18nAttr.split(';').forEach(p => {
    const [attr, key] = p.split(':'); const v = dict[key] ?? EN[key]; if (v != null) el.setAttribute(attr, v);
  }));
  $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  store.set('sp-lang', lang);
  document.dispatchEvent(new Event('langchange'));
}

/* ---------------- dates ---------------- */
function todayLA() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: CONFIG.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return p; // YYYY-MM-DD
}
function fmtDate(iso) {
  const d = new Date(iso + 'T12:00:00Z');
  const parts = new Intl.DateTimeFormat(lang === 'es' ? 'es-US' : 'en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }).formatToParts(d);
  const g = k => (parts.find(p => p.type === k) || {}).value;
  return lang === 'es' ? `${g('weekday')} ${g('day')} de ${g('month')}` : `${g('weekday')}, ${g('month')} ${g('day')}`;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function api(params) {
  const res = await fetch(CONFIG.api, { method: 'POST', body: new URLSearchParams(params) });
  if (!res.ok) throw new Error('http ' + res.status);
  return res.json();
}

/* ---------------- header ---------------- */
function initMenu() {
  const btn = $('#menuBtn'), nav = $('#nav');
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });
  $$('a', nav).forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }));
}

/* ---------------- chat assistant (quick answers, leads to the form) ---------------- */
function initChat() {
  const fab = $('#chatFab'), box = $('#chat'), log = $('#chatLog'), opts = $('#chatOpts');
  const say = (text, me = false) => {
    const m = document.createElement('div'); m.className = 'msg' + (me ? ' me' : ''); m.textContent = text;
    log.append(m); log.scrollTop = log.scrollHeight;
  };
  const close = () => { box.hidden = true; fab.setAttribute('aria-expanded', 'false'); };
  function renderOpts() {
    opts.innerHTML = '';
    const add = (label, fn, cls) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls; b.addEventListener('click', fn); opts.append(b); };
    add(t('chatForm'), () => { close(); location.hash = '#request'; $('#fLoc').focus({ preventScroll: true }); }, 'main');
    [['chatQ1', 'chatA1'], ['chatQ2', 'chatA2'], ['chatQ3', 'chatA3']].forEach(([q, a]) => add(t(q), () => { say(t(q), true); setTimeout(() => say(t(a)), 300); }));
    add(t('chatBull'), () => { close(); location.hash = '#bull'; });
    const a = document.createElement('a'); a.href = 'sms:' + CONFIG.phone; a.textContent = t('chatText'); opts.append(a);
  }
  const open = () => {
    box.hidden = false; fab.setAttribute('aria-expanded', 'true');
    if (!log.children.length) say(t('chatHi'));
    renderOpts(); $('button', opts).focus();
  };
  fab.addEventListener('click', () => (box.hidden ? open() : close()));
  $('#chatX').addEventListener('click', () => { close(); fab.focus(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) { close(); fab.focus(); } });
  document.addEventListener('langchange', () => { if (!box.hidden) renderOpts(); });
}

/* ---------------- gallery ---------------- */
function initGallery() {
  const dlg = $('#lightbox'), img = $('img', dlg), prev = $('.lb-prev', dlg), next = $('.lb-next', dlg);
  let set = [], i = 0;
  const show = n => { i = (n + set.length) % set.length; img.src = set[i].src; img.alt = set[i].alt; };
  const open = (imgs, n) => { set = imgs; prev.hidden = next.hidden = set.length < 2; show(n); if (!dlg.open) dlg.showModal(); };
  $$('.g').forEach(g => g.addEventListener('click', () => open([$('img', g)], 0)));
  const bull = $$('#bullPhotos .bp-ph img');
  bull.forEach((im, n) => im.parentElement.addEventListener('click', () => open(bull, n)));
  prev.addEventListener('click', () => show(i - 1)); next.addEventListener('click', () => show(i + 1));
  dlg.addEventListener('keydown', e => { if (set.length > 1 && e.key === 'ArrowLeft') show(i - 1); if (set.length > 1 && e.key === 'ArrowRight') show(i + 1); });
  let x0 = null;
  img.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  img.addEventListener('touchend', e => { if (x0 === null || set.length < 2) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1)); x0 = null; });
  $('.lb-x', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
}

/* ---------------- hero slideshow ---------------- */
function initSlides() {
  const slides = $$('.slide'); if (slides.length < 2) return;
  const dots = $('.slide-dots');
  slides.forEach(() => dots.append(document.createElement('i')));
  let i = 0;
  const show = n => { slides[i].classList.remove('is-on'); dots.children[i].classList.remove('on'); i = n; slides[i].classList.add('is-on'); dots.children[i].classList.add('on'); };
  dots.children[0].classList.add('on');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setInterval(() => { if (!document.hidden) show((i + 1) % slides.length); }, 4500);
}

/* ---------------- boot ---------------- */
snapshot();
const q = new URLSearchParams(location.search).get('lang');
applyLang(q || store.get('sp-lang') || ((navigator.language || '').startsWith('es') ? 'es' : 'en'));
$$('.lang button').forEach(b => b.addEventListener('click', () => applyLang(b.dataset.lang)));
initMenu();
initChat();
initGallery();
initBullView();
initSlides();
initStart();
const bp = initBuildForm({ t, getLang: () => lang, todayLA, api });
document.addEventListener('langchange', () => { bp.relabel && bp.relabel(); });

/* ---------------- "start my request": go straight to the first question ---------------- */
function initStart() {
  const paid = new URLSearchParams(location.search).get('paid');
  if (paid) {
    const b = document.createElement('div');
    b.className = 'paid-banner'; b.setAttribute('role', 'status');
    b.innerHTML = '<b data-i18n="paid.h">Thank you! Your deposit was received.</b> <span data-i18n="paid.p">We will confirm your reservation by email shortly.</span>';
    document.querySelector('main')?.prepend(b);
    applyLang(lang);
  }
  const sec = document.getElementById('request'), first = document.getElementById('fLoc'), bar = document.querySelector('.mob-cta');
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href="#request"]');
    if (!a || !sec || !first) return;
    e.preventDefault();
    document.getElementById('nav')?.classList.remove('open');
    const box = first.closest('.bp-card') || first;
    box.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    setTimeout(() => { first.focus({ preventScroll: true }); box.classList.remove('bp-start-flash'); void box.offsetWidth; box.classList.add('bp-start-flash'); }, 600);
    history.replaceState(null, '', '#request');
  });
  if (bar && sec) new IntersectionObserver(es => bar.classList.toggle('hide', es[0].isIntersecting), { rootMargin: '0px 0px -30% 0px' }).observe(sec);
}
