// Aurelia's assistant (demo). Understands short requests in English or Spanish:
// build a quote from a list of items, recommend what to rent for a number of guests,
// check a date, say what is pending today, and explain how to use the panel.
// In the final version these answers come from a real AI model with the same tools.

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const num = w => ({ one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 }[w] ?? Number(w));

// "20x20 tent, 10 round tables, 80 chairs and the bull for 4 hours" -> lines
export function parseItems(text, catalog) {
  const t = norm(text).replace(/(\d+)\s*(?:ft|pies|feet|')?\s*(?:x|×|por|by)\s*(\d+)/g, '$1x$2');
  const parts = t.split(/,|;|\n|\+|\by\b|\band\b|\bcon\b|\bwith\b/).map(s => s.trim()).filter(Boolean);
  const out = [];
  const add = (key, qty) => { const it = catalog.find(i => i.key === key); if (!it) return; const ex = out.find(l => l.key === key); if (ex) ex.qty += qty; else out.push({ key, qty }); };
  for (const p of parts) {
    const qm = p.match(/(?:^|\s)(\d+|one|two|three|four|five|six|seven|eight|nine|ten|un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\b(?!x)/);
    let qty = qm ? num(qm[1]) : 1;
    const size = (p.match(/(\d+)x(\d+)/) || []).slice(1).join('x');
    if (/toro|bull/.test(p)) { const h = p.match(/(\d+)\s*(?:h|hr|hrs|hour|hours|hora|horas)\b/); add('bull', Math.max(3, h ? Number(h[1]) : 3)); continue; }
    if (/carpa|tent|toldo/.test(p)) { const k = 'tent-' + (size || '20x20'); add(catalog.some(i => i.key === k) ? k : 'tent-20x20', qmNotSize(p, qty)); continue; }
    if (/brincol|jumper|bounce|inflable|castillo/.test(p)) { const k = 'jump-' + (size || '13x13'); add(catalog.some(i => i.key === k) ? k : 'jump-13x13', qmNotSize(p, qty)); continue; }
    if (/mantel|cloth|linen/.test(p)) { add(/rect|larg/.test(p) ? 'cloth-rect' : 'cloth-round', qty); continue; }
    if (/mesa|table/.test(p)) { add(/rect|larg|banquet/.test(p) ? 'table-rect' : 'table-round', qty); continue; }
    if (/silla|chair/.test(p)) { add('chairs', qty); continue; }
    if (/generador|generator|planta/.test(p)) { add('generator', qty); continue; }
    const custom = catalog.find(i => i.custom && p.includes(norm(i.en).split(' ')[0]));
    if (custom) add(custom.key, qty);
  }
  return out;
  function qmNotSize(p, q) { const m = p.replace(/\d+x\d+/g, '').match(/(?:^|\s)(\d+)\b/); return m ? Number(m[1]) : (q > 10 ? 1 : q); }
}

// Rule of thumb for seating: 8 per round table, 8 per rectangular table,
// tent capacity with tables: 12x20 ~24, 20x20 ~40, 20x30 ~60, 20x40 ~80 guests.
export function recommend(guests) {
  const g = Math.max(1, Math.round(guests));
  const tents = [['tent-20x40', 80], ['tent-20x30', 60], ['tent-20x20', 40], ['tent-12x20', 24]];
  let left = g; const tentPick = [];
  while (left > 0 && tentPick.length < 6) {
    const fit = tents.slice().reverse().find(([, c]) => c >= left) || tents[0];
    tentPick.push(fit[0]); left -= fit[1];
  }
  const tables = Math.ceil(g / 8);
  return { chairs: g, tables, cloths: tables, tents: tentPick };
}

export function createAgent(ctx) {
  const { t, lang, REQ, byRef, fDate, money, estimateLines, totals, usedOn, catalog, ownOf, nameOf, priceOf, isClosed, tasks, dISO } = ctx;
  const es = () => lang() === 'es';
  const S = (en, sp) => (es() ? sp : en);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const linesTable = lines => `<table>${lines.map(l => `<tr><td>${esc(l.label)} × ${l.qty}</td><td>${l.price ? money(l.qty * l.price) : S('to price', 'por cotizar')}</td></tr>`).join('')}
    <tr><td><b>${S('Total', 'Total')}</b></td><td><b>${money(totals({ lines }).total)}</b></td></tr></table>`;

  const MONTHS = { jan: 0, ene: 0, feb: 1, mar: 2, apr: 3, abr: 3, may: 4, jun: 5, jul: 6, aug: 7, ago: 7, sep: 8, oct: 9, nov: 10, dec: 11, dic: 11 };
  function findDate(q) {
    const now = new Date(), n = norm(q);
    const wd = { sunday: 0, domingo: 0, monday: 1, lunes: 1, tuesday: 2, martes: 2, wednesday: 3, miercoles: 3, thursday: 4, jueves: 4, friday: 5, viernes: 5, saturday: 6, sabado: 6 };
    if (/\b(today|hoy)\b/.test(n)) return dISO(now);
    if (/\b(tomorrow|manana)\b/.test(n) && !/\bmanana\s+de\b/.test(n)) { const d = new Date(now); d.setDate(d.getDate() + 1); return dISO(d); }
    for (const [w, i] of Object.entries(wd)) if (new RegExp('\\b' + w + '\\b').test(n)) { const d = new Date(now); d.setDate(d.getDate() + ((i - d.getDay() + 7) % 7 || 7)); return dISO(d); }
    let m = n.match(/(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0];
    m = n.match(/\b([a-z]{3})[a-z]*\.?\s+(\d{1,2})\b/) || n.match(/\b(\d{1,2})\s+(?:de\s+)?([a-z]{3})[a-z]*/);
    if (m) { const [mon, day] = isNaN(m[1]) ? [m[1], m[2]] : [m[2], m[1]]; const mi = MONTHS[mon];
      if (mi !== undefined) { let y = now.getFullYear(); if (mi < now.getMonth()) y++; return dISO(new Date(y, mi, Number(day))); } }
    m = n.match(/\b(\d{1,2})\/(\d{1,2})\b/); if (m) { let y = now.getFullYear(); const mi = Number(m[1]) - 1; if (mi < now.getMonth()) y++; return dISO(new Date(y, mi, Number(m[2]))); }
    return null;
  }

  const HOWTO = () => ({
    quote: [S('How to send a quote', 'Cómo enviar una cotización'), S('Open Requests and choose the client.|Press "Prepare quote". The items and prices are already filled in; change anything you need.|Press "Preview" to see the PDF exactly as the client will get it.|Press "Approve and send" and confirm. It goes by email (with the PDF) and by text.', 'Abre Solicitudes y escoge al cliente.|Toca "Preparar cotización". Los artículos y precios ya vienen llenos; cambia lo que necesites.|Toca "Vista previa" para ver el PDF tal como lo recibirá el cliente.|Toca "Aprobar y enviar" y confirma. Sale por correo (con el PDF) y por mensaje de texto.')],
    contract: [S('How to send the contract', 'Cómo enviar el contrato'), S('When the client accepts the quote, open their request.|Press "Prepare contract" and check the details and the deposit date.|Look at the preview and press "Approve and send". The client signs online.', 'Cuando el cliente acepte la cotización, abre su solicitud.|Toca "Preparar contrato" y revisa los datos y la fecha del depósito.|Mira la vista previa y toca "Aprobar y enviar". El cliente firma en línea.')],
    inventory: [S('How to add something new to the inventory', 'Cómo agregar algo nuevo al inventario'), S('Go to Inventory and press "Add item".|Write the name, how many you have and the price.|Press "Save". It shows up in quotes and in the price list.', 'Ve a Inventario y toca "Agregar artículo".|Escribe el nombre, cuántos tienes y el precio.|Toca "Guardar". Aparece en las cotizaciones y en la lista de precios.')],
    quick: [S('How to make a quick quote', 'Cómo hacer una cotización rápida'), S('Open Quick quote.|Write the client\'s name and the date, then tell me the items (for example: 20x20 tent, 10 round tables, 80 chairs) and press "Build it".|Check the total, press "Download PDF" or "Send".', 'Abre Cotización rápida.|Escribe el nombre del cliente y la fecha, y luego dime los artículos (por ejemplo: carpa 20x20, 10 mesas redondas, 80 sillas) y toca "Armarla".|Revisa el total, toca "Descargar PDF" o "Enviar".')],
    price: [S('How to change a price', 'Cómo cambiar un precio'), S('Go to Price list.|Change the number.|Press "Save changes".', 'Ve a Lista de precios.|Cambia el número.|Toca "Guardar cambios".')],
    review: [S('How to ask for a Google review', 'Cómo pedir una reseña en Google'), S('After the event, open the request and press "Mark event as done".|Press "Send thank-you and review request".|Check the message and confirm.', 'Después del evento, abre la solicitud y toca "Marcar evento como realizado".|Toca "Enviar agradecimiento y pedir reseña".|Revisa el mensaje y confirma.')]
  });
  const howto = k => { const h = HOWTO()[k]; return `<b>${esc(h[0])}</b><ol>${h[1].split('|').map(s => `<li>${esc(s)}</li>`).join('')}</ol>`; };

  function reply(q) {
    const n = norm(q);
    const ref = (q.match(/SKYP-\d{4}/i) || [])[0];

    if (/^(hi|hello|hey|hola|buenas|buenos)\b/.test(n) && n.length < 30)
      return { html: esc(S('Hi Aurelia! I can build quotes from a list of items, recommend what to rent for a number of guests, check if a date has inventory, tell you what is pending and explain how to use the panel. What do you need?', '¡Hola Aurelia! Puedo armar cotizaciones con una lista de artículos, recomendarte qué alquilar según los invitados, revisar si una fecha tiene inventario, decirte qué tienes pendiente y explicarte cómo usar el panel. ¿Qué necesitas?')) };

    if (/(how|como|como hago|donde)\b/.test(n)) {
      if (/cotizacion rapida|quick/.test(n)) return { html: howto('quick') };
      if (/contrac?t|agreement/.test(n)) return { html: howto('contract') };
      if (/invent|agreg|add (an |a )?item|nuevo articulo|compre/.test(n)) return { html: howto('inventory') };
      if (/precio|price/.test(n)) return { html: howto('price') };
      if (/resena|review|google/.test(n)) return { html: howto('review') };
      if (/cotiz|quote|cotizacion/.test(n)) return { html: howto('quote') };
    }

    if (/(pending|to do|todo|today|pendiente|hoy|que hago|what should i do|que tengo)/.test(n) && !findDateExplicit(n)) {
      const list = tasks();
      if (!list.length) return { html: esc(S('You are all caught up. Nothing is waiting on you right now.', 'Estás al día. No hay nada esperándote ahora mismo.')) };
      return { html: `${esc(S('Here is what is waiting on you:', 'Esto es lo que tienes pendiente:'))}<ul>${list.map(x => `<li>${esc(x.text)}</li>`).join('')}</ul>${esc(S('Start with the first one: it is the most urgent.', 'Empieza por el primero: es el más urgente.'))}`,
        actions: list.slice(0, 3).map(x => ({ label: x.short, act: 'open:' + x.ref })) };
    }

    const gm = n.match(/(\d{2,4})\s*(guests|people|personas|invitados)/);
    if (gm && /(recom|need|necesit|cuant|how many|para)/.test(n)) {
      const r = recommend(Number(gm[1]));
      const lines = [...r.tents.reduce((m, k) => m.set(k, (m.get(k) || 0) + 1), new Map())].map(([k, qn]) => ({ key: k, qty: qn }))
        .concat([{ key: 'table-round', qty: r.tables }, { key: 'chairs', qty: r.chairs }, { key: 'cloth-round', qty: r.cloths }])
        .map(l => ({ ...l, label: nameOf(l.key), price: priceOf(l.key) }));
      return { html: `${esc(S(`For ${gm[1]} guests I recommend:`, `Para ${gm[1]} invitados te recomiendo:`))}${linesTable(lines)}<small>${esc(S('Rule of thumb: 8 guests per table; tents counted with tables inside. Adjust to the space.', 'Regla práctica: 8 invitados por mesa; las carpas se calculan con mesas adentro. Ajústalo al espacio.'))}</small>`,
        actions: [{ label: S('Open in Quick quote', 'Abrir en Cotización rápida'), act: 'quick:' + JSON.stringify(lines.map(l => ({ key: l.key, qty: l.qty }))) }] };
    }

    if (ref || /(estim|cotiz|quote|presupuest)/.test(n) && /(newest|nueva|ultima|latest|request|solicitud)/.test(n)) {
      const r = ref ? byRef(ref.toUpperCase()) : REQ().find(x => x.status === 'new');
      if (!r) return { html: esc(S('I could not find that request.', 'No encontré esa solicitud.')) };
      const lines = estimateLines(r);
      return { html: `${esc(S(`Estimate for ${r.name} (${r.ref}, ${fDate(r.eventDate, false)}):`, `Estimado para ${r.name} (${r.ref}, ${fDate(r.eventDate, false)}):`))}${linesTable(lines)}${r.budget ? `<small>${esc(S('Client budget', 'Presupuesto del cliente'))}: ${money(r.budget)}</small>` : ''}`,
        actions: [{ label: S('Prepare this quote', 'Preparar esta cotización'), act: 'quote:' + r.ref }] };
    }

    if (/(cuanto cuesta|cuanto vale|how much|precio|price of|cost)/.test(n)) {
      const hit = catalog().filter(i => n.includes(norm(i.en).split(' ')[0]) || n.includes(norm(i.es).split(' ')[0]));
      if (hit.length) return { html: hit.map(i => `${esc(nameOf(i.key))}: <b>${money(priceOf(i.key))}</b>${i.unit === 'hour' ? esc(S(' per hour', ' por hora')) : ''}`).join('<br>') };
    }

    const items = parseItems(q, catalog());
    if (items.length && /(\d|toro|bull|carpa|tent|mesa|table|silla|chair|brincol|jumper|mantel|cloth)/.test(n) && !/(libre|free|disponib|available)/.test(n)) {
      const lines = items.map(l => ({ ...l, label: nameOf(l.key), price: priceOf(l.key) }));
      return { html: `${esc(S('Here is the quote I put together:', 'Esta es la cotización que armé:'))}${linesTable(lines)}<small>${esc(S('Delivery, travel and generator are added per event.', 'Entrega, viaje y generador se suman según el evento.'))}</small>`,
        actions: [{ label: S('Open in Quick quote', 'Abrir en Cotización rápida'), act: 'quick:' + JSON.stringify(items) }] };
    }

    if (/(weekend|fin de semana)/.test(n)) {
      const now = new Date(), sat = new Date(now); sat.setDate(now.getDate() + ((6 - now.getDay() + 7) % 7));
      const fri = new Date(sat); fri.setDate(sat.getDate() - 1); const sun = new Date(sat); sun.setDate(sat.getDate() + 1);
      const a = dISO(fri), b = dISO(sun);
      const evs = REQ().filter(r => !['new', 'cancelled'].includes(r.status) && r.eventDate >= a && r.eventDate <= b);
      if (!evs.length) return { html: esc(S('Nothing scheduled this weekend yet.', 'Todavía no hay nada programado este fin de semana.')) };
      return { html: `${esc(S('This weekend:', 'Este fin de semana:'))}<ul>${evs.map(r => `<li>${esc(fDate(r.eventDate, false))}: ${esc(r.name)} (${esc(t('st')[r.status])})</li>`).join('')}</ul>` };
    }

    const iso = findDate(q);
    if (iso) {
      if (isClosed(iso)) return { html: esc(S(`${fDate(iso)} is marked as closed.`, `El ${fDate(iso)} está marcado como cerrado.`)) };
      const used = usedOn(iso), list = catalog().filter(i => i.own > 0);
      const out = list.filter(i => ownOf(i) - (used[i.key] || 0) <= 0);
      const evs = REQ().filter(r => !['new', 'cancelled'].includes(r.status) && r.eventDate === iso).length;
      return { html: `${esc(fDate(iso))}: ${esc(S(`${evs} event(s) scheduled.`, `${evs} evento(s) programado(s).`))}<br>${out.length
        ? esc(S('Sold out that day: ', 'Agotado ese día: ')) + esc(out.map(i => nameOf(i.key)).join(', ')) + '.<br>' + esc(S('Everything else is still available.', 'Todo lo demás sigue disponible.'))
        : esc(S('Everything has inventory left. You can take more bookings.', 'Todo tiene inventario. Puedes aceptar más reservas.'))}` };
    }

    return { html: esc(S('I can help with: "what is pending?", "quote: 20x20 tent, 10 round tables, 80 chairs", "what do I need for 120 guests?", "is Dec 19 free?", "estimate SKYP-1048" or "how do I send a contract?"',
      'Puedo ayudarte con: "¿qué tengo pendiente?", "cotiza: carpa 20x20, 10 mesas redondas, 80 sillas", "¿qué necesito para 120 invitados?", "¿está libre el 19 de diciembre?", "estimado SKYP-1048" o "¿cómo envío un contrato?"')) };
  }
  function findDateExplicit(n) { return /\d/.test(n) && findDate(n); }
  return { reply };
}
