// "Build Your Party" request form: 8 Yes/No steps that unlock in order,
// customer and event details, uploads, validation and the confirmation view.
import { CONFIG } from './config.js?v=13';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const STEPS = ['tents', 'jumpers', 'bull', 'tables', 'chairs', 'linens', 'decor', 'generator'];
const MAX = 10 * 1024 * 1024;
const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

export function initBuildForm({ t, getLang, todayLA, api }) {
  const form = $('#bpForm');
  if (!form) return {};
  const steps = STEPS.map(k => $(`.bp-step[data-step="${k}"]`, form));
  const files = { inspiration: [], attachments: [] };
  const val = name => { const el = form.elements[name]; if (!el) return ''; if (el instanceof RadioNodeList) return el.value; return (el.value || '').trim(); };
  const checked = name => $$(`input[name="${name}"]:checked`, form).map(i => i.value);
  const answer = k => val('ans_' + k);
  const show = (key, on) => $$(`[data-show="${key}"]`, form).forEach(el => { el.hidden = !on; });
  const isVenue = () => val('locationType') === 'Salon / Event Venue';

  /* ---------- conditional fields ---------- */
  function syncConditionals() {
    show('locOther', val('locationType') === 'Other');
    show('typeOther', val('eventType') === 'Other');
    show('bullCustom', val('bullHours') === 'custom');
    const tt = val('tableType'); show('tableRound', tt === 'round' || tt === 'both'); show('tableRect', tt === 'rect' || tt === 'both');
    const ct = val('clothType'); show('clothRound', ct === 'round' || ct === 'both'); show('clothRect', ct === 'rect' || ct === 'both');
    show('chairCustom', val('chairCount') === 'custom');
    show('decorCustom', checked('decorTypes').includes('Custom request'));
    // tent size is optional when "Not sure" is checked
    const unsure = $('#tentUnsure').checked;
    $('[data-group="tentSize"]', form).classList.toggle('size-off', unsure);
    $$('input[name="tentSize"]', form).forEach(r => { r.dataset.forceOff = unsure ? '1' : ''; if (unsure) r.checked = false; });
    // venue -> generator required
    const no = $('input[name="ans_generator"][value="no"]', form), yes = $('input[name="ans_generator"][value="yes"]', form);
    $('#genNote').hidden = !isVenue();
    if (isVenue()) { yes.checked = true; no.dataset.forceOff = '1'; } else { no.dataset.forceOff = ''; }
    // open details for Yes answers
    steps.forEach((st, i) => { $('.details', st).hidden = answer(STEPS[i]) !== 'yes'; });
  }

  /* ---------- completeness of each part ---------- */
  const num = (name, min = 1) => { const n = Number(val(name)); return val(name) !== '' && Number.isFinite(n) && n >= min; };
  function missing(k) {
    // returns the list of elements (inputs/groups) still missing for step k, [] when complete
    const st = steps[STEPS.indexOf(k)], a = answer(k), out = [];
    const grp = g => $(`[data-group="${g}"]`, st), inp = id => $('#' + id);
    if (!a) return [$('.yn', st)];
    if (a !== 'yes') return out;
    switch (k) {
      case 'tents': if (!$('#tentUnsure').checked && !val('tentSize')) out.push(grp('tentSize')); if (!num('tentQty')) out.push(inp('fTentQty')); break;
      case 'jumpers': if (!val('jumperSize')) out.push(grp('jumperSize')); if (!num('jumperQty')) out.push(inp('fJumpQty')); if (!val('jumperGen')) out.push(grp('jumperGen')); break;
      case 'bull': if (!val('bullHours')) out.push(grp('bullHours')); else if (val('bullHours') === 'custom' && !num('bullCustom', 3)) out.push(inp('fBullCustom')); break;
      case 'tables': { const tt = val('tableType'); if (!tt) out.push(grp('tableType'));
        if ((tt === 'round' || tt === 'both') && !num('tablesRound')) out.push(inp('fTblRound'));
        if ((tt === 'rect' || tt === 'both') && !num('tablesRect')) out.push(inp('fTblRect')); break; }
      case 'chairs': if (!val('chairCount')) out.push(grp('chairCount')); else if (val('chairCount') === 'custom' && !num('chairCustom')) out.push(inp('fChairCustom')); break;
      case 'linens': { const ct = val('clothType'); if (!ct) out.push(grp('clothType'));
        if ((ct === 'round' || ct === 'both') && !num('clothRoundQty')) out.push(inp('fClothRound'));
        if ((ct === 'rect' || ct === 'both') && !num('clothRectQty')) out.push(inp('fClothRect')); break; }
      case 'decor': if (!checked('decorTypes').length) out.push(grp('decorTypes'));
        if (checked('decorTypes').includes('Custom request') && !val('decorCustom')) out.push(inp('fDecorCustom')); break;
      case 'generator': if (!num('genQty')) out.push(inp('fGenQty')); break;
    }
    return out;
  }
  function locMissing() {
    const out = [];
    if (!val('locationType')) out.push($('#fLoc'));
    else if (val('locationType') === 'Other' && !val('locationOther')) out.push($('#fLocOther'));
    return out;
  }
  function firstOpenIndex() {
    // index of the first step that is not complete (8 = all done); -1 when the location is missing
    if (locMissing().length) return -1;
    for (let i = 0; i < STEPS.length; i++) if (missing(STEPS[i]).length) return i;
    return STEPS.length;
  }

  /* ---------- locking ---------- */
  function syncLocks() {
    const open = firstOpenIndex();
    steps.forEach((st, i) => {
      const locked = i > open || open === -1;
      st.classList.toggle('is-locked', locked);
      st.classList.toggle('is-done', i < open && open !== -1);
      $$('input, select, textarea, button:not(.lock-hit)', st).forEach(el => { el.disabled = locked || el.dataset.forceOff === '1'; });
      if (!locked) { const m = $('.step-msg', st); if (m.dataset.kind === 'locked') { m.hidden = true; m.dataset.kind = ''; } }
    });
  }

  function msg(st, kind) {
    const m = $('.step-msg', st);
    m.textContent = kind === 'locked' ? t('lockedMsg') : kind === 'unanswered' ? t('unansweredMsg') : t('requiredMsg');
    m.dataset.kind = kind; m.hidden = false;
  }

  // clicking a locked step explains why
  steps.forEach((st, i) => $('.lock-hit', st).addEventListener('click', () => {
    msg(st, 'locked');
    const open = firstOpenIndex();
    if (open === -1) { markInvalid(locMissing()); locMissing()[0]?.focus(); return; }
    const prev = steps[open];
    const miss = missing(STEPS[open]);
    if (!answer(STEPS[open])) msg(prev, 'unanswered'); else { msg(prev, 'required'); markInvalid(miss); }
  }));

  function markInvalid(els) { els.forEach(el => { if (el) el.classList.add('invalid'); }); }
  function clearInvalid(el) {
    const f = el.closest('.field, .yn, .consent');
    if (f) f.classList.remove('invalid');
    el.classList.remove('invalid');
    if (el.closest('.field')) el.closest('.field').classList.remove('invalid');
  }

  /* ---------- uploads ---------- */
  $$('[data-upload]', form).forEach(box => {
    const key = box.dataset.upload, input = $('input[type=file]', box), list = $('.thumbs', box), err = $('.up-err', box);
    const render = () => {
      list.innerHTML = '';
      files[key].forEach((f, i) => {
        const li = document.createElement('li');
        if (f.type.startsWith('image/')) { const img = document.createElement('img'); img.src = URL.createObjectURL(f); img.alt = f.name; li.append(img); }
        else { const s = document.createElement('span'); s.className = 'pdf'; s.textContent = 'PDF'; li.append(s); }
        const n = document.createElement('span'); n.className = 'fname'; n.textContent = f.name; li.append(n);
        const x = document.createElement('button'); x.type = 'button'; x.className = 'rm'; x.textContent = '×';
        x.setAttribute('aria-label', t('removeFile') + ' ' + f.name);
        x.addEventListener('click', () => { files[key].splice(i, 1); render(); });
        li.append(x); list.append(li);
      });
    };
    input.addEventListener('change', () => {
      const bad = [];
      [...input.files].forEach(f => {
        if (!OK_TYPES.includes(f.type)) bad.push(f.name + ': ' + t('badType'));
        else if (f.size > MAX) bad.push(f.name + ': ' + t('tooBig'));
        else files[key].push(f);
      });
      err.textContent = bad.join(' '); err.hidden = !bad.length;
      input.value = ''; render();
    });
  });

  /* ---------- events ---------- */
  const onChange = e => {
    if (e && e.target) clearInvalid(e.target);
    if (e && e.target && e.target.name && e.target.name.startsWith('ans_')) {
      const st = e.target.closest('.bp-step'); const m = $('.step-msg', st); m.hidden = true;
      // Yes opens the options; No moves on
      if (e.target.value === 'yes') setTimeout(() => $('.details input:not([disabled]), .details select', st)?.focus({ preventScroll: true }), 50);
    }
    syncConditionals(); syncLocks(); syncCards();
  };
  form.addEventListener('change', onChange);
  form.addEventListener('input', e => { clearInvalid(e.target); syncLocks(); });

  $('#fDate').min = todayLA();

  /* ---------- rental cards & bull button ---------- */
  const CARD_TO_STEP = { tents: 'tents', bounce: 'jumpers', bull: 'bull', tables: 'tables', chairs: 'chairs', linens: 'linens', decor: 'decor', planning: 'decor' };
  const isOn = item => answer(CARD_TO_STEP[item]) === 'yes' && (item !== 'planning' || checked('decorTypes').includes('Full event decorating'));
  function syncCards() {
    let count = 0;
    Object.keys(CARD_TO_STEP).forEach(item => { if (isOn(item)) count++; });
    $$('[data-pick]').forEach(b => {
      const on = isOn(b.dataset.pick);
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('on', on);
      if (b.classList.contains('add')) b.textContent = on ? t('added') : t('add');
    });
    document.dispatchEvent(new CustomEvent('partychange', { detail: { count } }));
  }
  function choose(item) {
    const k = CARD_TO_STEP[item];
    $(`input[name="ans_${k}"][value="yes"]`, form).checked = true;
    if (item === 'planning') $('input[name="decorTypes"][value="Full event decorating"]', form).checked = true;
    syncConditionals(); syncLocks(); syncCards();
  }
  function unchoose(item) {
    const k = CARD_TO_STEP[item];
    if (item === 'planning') $('input[name="decorTypes"][value="Full event decorating"]', form).checked = false;
    else $(`input[name="ans_${k}"][value="no"]`, form).checked = true;
    syncConditionals(); syncLocks(); syncCards();
  }
  $$('.card').forEach(card => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'add'; btn.dataset.pick = card.dataset.item; btn.setAttribute('aria-pressed', 'false');
    $('.card-body', card).append(btn);
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-pick]'); if (!b) return;
    const item = b.dataset.pick;
    const on = isOn(item);
    (on ? unchoose : choose)(item);
    document.dispatchEvent(new CustomEvent('partypick', { detail: { item, on: !on, el: b } }));
  });
  const bullBtn = $('[data-add-bull]');
  if (bullBtn) bullBtn.addEventListener('click', () => { choose('bull'); location.hash = '#request'; });

  /* ---------- labels that depend on the language ---------- */
  function relabel() {
    steps.forEach((st, i) => { $('[data-stepn]', st).textContent = t('stepOf').replace('{n}', i + 1).replace('{t}', STEPS.length); });
    syncCards();
    $$('.step-msg:not([hidden])', form).forEach(m => { if (m.dataset.kind) msg(m.closest('.bp-step'), m.dataset.kind); });
    $$('.thumbs .rm').forEach(x => x.setAttribute('aria-label', t('removeFile')));
  }

  /* ---------- submit ---------- */
  const formMsg = $('#formMsg'), btn = $('#reqBtn');
  let sending = false;
  const started = Date.now();

  function validateAll() {
    const bad = [];
    bad.push(...locMissing());
    STEPS.forEach((k, i) => {
      const m = missing(k);
      if (m.length) { bad.push(...m); msg(steps[i], answer(k) ? 'required' : 'unanswered'); }
    });
    const reqText = [['name', 'fName'], ['street', 'fStreet'], ['city', 'fCity'], ['state', 'fState'], ['zip', 'fZip'], ['eventType', 'fType'], ['startTime', 'fStart'], ['endTime', 'fEnd']];
    reqText.forEach(([n, id]) => { if (!val(n)) bad.push($('#' + id)); });
    if (val('eventType') === 'Other' && !val('eventTypeOther')) bad.push($('#fTypeOther'));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('email'))) bad.push($('#fEmail'));
    const d = val('phone').replace(/\D/g, ''); if (!(d.length === 10 || (d.length === 11 && d[0] === '1'))) bad.push($('#fPhone'));
    if (!val('eventDate') || val('eventDate') < todayLA()) bad.push($('#fDate'));
    if (!num('guests')) bad.push($('#fGuests'));
    if (val('startTime') && val('endTime') && val('endTime') <= val('startTime')) bad.push($('#fEnd'));
    if (!num('budget')) bad.push($('#fBudget'));
    if (!$('#fConsent').checked) bad.push($('#fConsent').closest('.consent'));
    return bad.filter(Boolean);
  }

  function markAll(bad) {
    bad.forEach(el => {
      el.classList.add('invalid');
      const f = el.closest('.field'); if (f) f.classList.add('invalid');
    });
  }

  function payload() {
    const p = { action: 'request', lang: getLang(), page: location.href,
      locationType: val('locationType') === 'Other' ? 'Other: ' + val('locationOther') : val('locationType'),
      name: val('name'), email: val('email'), phone: val('phone'),
      eventDate: val('eventDate'), eventType: val('eventType') === 'Other' ? 'Other: ' + val('eventTypeOther') : val('eventType'),
      street: val('street'), city: val('city'), state: val('state'), zip: val('zip'),
      guests: val('guests'), startTime: val('startTime'), endTime: val('endTime'),
      notes: val('notes'), budget: val('budget'), consent: 'yes', consentText: $('#fConsent').nextElementSibling.textContent };
    const sel = {};
    if (answer('tents') === 'yes') sel.tents = { size: $('#tentUnsure').checked ? 'Not sure / recommend a size' : val('tentSize'), qty: val('tentQty') };
    if (answer('jumpers') === 'yes') sel.jumpers = { size: val('jumperSize'), qty: val('jumperQty'), generator: val('jumperGen') };
    if (answer('bull') === 'yes') sel.bull = { hours: val('bullHours') === 'custom' ? val('bullCustom') : val('bullHours') };
    if (answer('tables') === 'yes') { const tt = val('tableType'); sel.tables = { type: tt }; if (tt !== 'rect') sel.tables.round = val('tablesRound'); if (tt !== 'round') sel.tables.rectangular = val('tablesRect'); }
    if (answer('chairs') === 'yes') sel.chairs = { qty: val('chairCount') === 'custom' ? val('chairCustom') : val('chairCount') };
    if (answer('linens') === 'yes') { const ct = val('clothType'); sel.tablecloths = { type: ct };
      if (ct !== 'rect') Object.assign(sel.tablecloths, { roundQty: val('clothRoundQty'), roundColors: val('clothRoundColor') });
      if (ct !== 'round') Object.assign(sel.tablecloths, { rectQty: val('clothRectQty'), rectColors: val('clothRectColor') }); }
    if (answer('decor') === 'yes') sel.decorations = { types: checked('decorTypes'), custom: val('decorCustom'), theme: val('theme'), colors: val('decorColors'), tables: val('decorTables'), description: val('decorDesc'), photos: files.inspiration.length };
    sel.generator = { answer: answer('generator'), qty: answer('generator') === 'yes' ? val('genQty') : '', requiredByVenue: isVenue(), needsRecommendation: answer('generator') === 'unsure' };
    p.selections = JSON.stringify(sel);
    p.answers = JSON.stringify(Object.fromEntries(STEPS.map(k => [k, answer(k)])));
    p.attachments = files.attachments.length;
    return p;
  }

  // photos are shrunk to 1800 px JPEG before upload; PDFs go as they are
  const toDataURL = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
  async function shrink(f) {
    if (!/^image\//.test(f.type)) return toDataURL(f);
    try {
      const bmp = await createImageBitmap(f), k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.85);
    } catch { return toDataURL(f); }
  }
  async function encodeFiles() {
    const out = {}; let i = 0;
    for (const kind of ['inspiration', 'attachments']) for (const f of files[kind]) {
      if (i >= 12) break;
      out['file' + i] = await shrink(f); out['fileName' + i] = f.name; out['fileKind' + i] = kind === 'inspiration' ? 'inspiration' : 'attachment'; i++;
    }
    out.fileCount = i;
    return out;
  }

  const refNum = () => 'SKYP-' + String(Math.floor(1000 + Math.random() * 9000));

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sending) return;
    formMsg.hidden = true;
    const bad = validateAll();
    if (bad.length) {
      markAll(bad);
      formMsg.textContent = t('fixFields'); formMsg.hidden = false;
      const first = bad[0];
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => (first.matches('input,select,textarea') ? first : $('input,select,textarea', first))?.focus({ preventScroll: true }), 350);
      return;
    }
    if (val('company') || Date.now() - started < 3000) return; // bot
    sending = true; const label = btn.textContent; btn.disabled = true; btn.textContent = t('sending');
    try {
      let ref = refNum();
      if (CONFIG.api) {
        const data = await api({ ...payload(), ...(await encodeFiles()) });
        if (!data || data.ok === false) throw new Error('rejected');
        ref = data.ref || ref;
      } else {
        // preview mode: keep the request in this browser so the demo panel (/panel) can show it
        await new Promise(r => setTimeout(r, 800));
        try {
          const list = JSON.parse(localStorage.getItem('sp-demo-requests') || '[]');
          list.unshift({ ...payload(), ref, created: new Date().toISOString(), status: 'new', inspiration: files.inspiration.length });
          localStorage.setItem('sp-demo-requests', JSON.stringify(list.slice(0, 30)));
        } catch { /* storage not available */ }
      }
      $('#refNum').textContent = ref;
      form.hidden = true; $('.bp-head').hidden = true;
      const done = $('#reqDone'); done.hidden = false;
      done.scrollIntoView({ behavior: 'smooth', block: 'start' }); done.focus({ preventScroll: true });
    } catch {
      formMsg.textContent = t('errSend'); formMsg.hidden = false; // everything typed stays in place
    } finally {
      sending = false; btn.disabled = false; btn.textContent = label;
    }
  });

  const reset = () => {
    form.reset(); files.inspiration = []; files.attachments = []; $$('.thumbs').forEach(l => { l.innerHTML = ''; });
    $('#reqDone').hidden = true; form.hidden = false; $('.bp-head').hidden = false;
    $$('.invalid', form).forEach(el => el.classList.remove('invalid')); $$('.step-msg', form).forEach(m => { m.hidden = true; });
    syncConditionals(); syncLocks(); syncCards();
  };
  $('#contShop').addEventListener('click', reset);
  $('#goHome').addEventListener('click', reset);

  syncConditionals(); syncLocks(); relabel();
  return { relabel };
}
