// Documents in Sky Party style: quote, rental agreement, and the email / text
// messages that go with them. Each document is plain HTML on a letter-size page,
// so the same markup is used for the preview and for the PDF.
export const BIZ = {
  name: 'Sky Party Rentals & Decorations', phone: '(805) 264-4359', email: 'shewbaca78@icloud.com',
  city: 'Santa Maria, CA', web: 'skypartyrentalsanddecorations.com', owner: 'Aurelia'
};
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const money = n => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

const L = {
  en: { quote: 'Quote', agreement: 'Rental agreement', for: 'Prepared for', event: 'Event', date: 'Date', time: 'Time', place: 'Location', guests: 'Guests',
    item: 'Item', qty: 'Qty', price: 'Price', amount: 'Amount', subtotal: 'Subtotal', discount: 'Discount', total: 'Total', deposit: 'Deposit to reserve your date',
    balance: 'Balance due on delivery day', issued: 'Issued', ref: 'Reference', notes: 'Notes', note: 'Prices are current rental prices. Additional charges may apply depending on the event location, travel distance, generator requirements, delivery and specific setup needs.',
    thanks: 'Thank you for choosing Sky Party!', hours: 'hours', perHour: 'per hour', client: 'Client', terms: 'Terms', sigClient: 'Client signature', sigBiz: 'Sky Party Rentals & Decorations',
    signedOnline: 'Signed online by', on: 'on', depDue: 'Deposit due by', agreeIntro: 'This agreement is between Sky Party Rentals & Decorations ("Sky Party") and the client named below for the rental items and services listed.' },
  es: { quote: 'Cotización', agreement: 'Contrato de alquiler', for: 'Preparada para', event: 'Evento', date: 'Fecha', time: 'Hora', place: 'Lugar', guests: 'Invitados',
    item: 'Artículo', qty: 'Cant.', price: 'Precio', amount: 'Importe', subtotal: 'Subtotal', discount: 'Descuento', total: 'Total', deposit: 'Depósito para apartar tu fecha',
    balance: 'Saldo a pagar el día de la entrega', issued: 'Fecha de emisión', ref: 'Referencia', notes: 'Notas', note: 'Los precios son precios actuales de alquiler. Puede haber cargos adicionales según el lugar del evento, la distancia, la necesidad de generador, la entrega y el montaje específico.',
    thanks: '¡Gracias por elegir Sky Party!', hours: 'horas', perHour: 'por hora', client: 'Cliente', terms: 'Condiciones', sigClient: 'Firma del cliente', sigBiz: 'Sky Party Rentals & Decorations',
    signedOnline: 'Firmado en línea por', on: 'el', depDue: 'Depósito a pagar antes del', agreeIntro: 'Este contrato es entre Sky Party Rentals & Decorations ("Sky Party") y el cliente indicado abajo, por los artículos y servicios de alquiler listados.' }
};

// Rental agreement terms. Template text: the owner should review it before real use.
const TERMS = {
  en: [
    ['Reservation and payment', 'The deposit reserves the date and is applied to the total. The balance is due on the day of delivery, before setup. The date is not reserved until the deposit is received.'],
    ['Delivery, setup and pickup', 'Sky Party delivers, sets up and picks up the items at the address and times agreed. The client makes sure the area is clear, level and accessible, and lets Sky Party know about gates, stairs, slopes or parking limits ahead of time.'],
    ['Power and generator', 'Jumpers and the mechanical bull need power. Salons and event venues require a generator, which is an additional charge. For homes, the need for a generator depends on the electrical setup available.'],
    ['Care of the items', 'From delivery until pickup the client is responsible for the rented items. Damage, stains, loss or theft beyond normal wear may be charged at repair or replacement cost.'],
    ['Safety and weather', 'Jumpers, tents and the mechanical bull are used under the client\'s supervision and following Sky Party\'s safety rules. They cannot be used in strong wind, rain or unsafe conditions, and Sky Party may stop their use for safety.'],
    ['Mechanical bull', 'The bull is operated by Sky Party staff. Riders take part at their own risk, must follow the operator\'s instructions and may not ride under the influence of alcohol.'],
    ['Changes and cancellations', 'Changes to items, times or the date must be requested in writing (text or email) and depend on availability. Cancellations must also be in writing.'],
    ['Additional charges', 'Travel outside the local service area, extra hours, extra setup needs and generators may add charges, which Sky Party will confirm with the client.']
  ],
  es: [
    ['Reservación y pago', 'El depósito aparta la fecha y se abona al total. El saldo se paga el día de la entrega, antes del montaje. La fecha no queda apartada hasta recibir el depósito.'],
    ['Entrega, montaje y recogida', 'Sky Party entrega, monta y recoge los artículos en la dirección y los horarios acordados. El cliente se asegura de que el área esté despejada, nivelada y con acceso, y avisa con anticipación sobre portones, escaleras, pendientes o límites de estacionamiento.'],
    ['Electricidad y generador', 'Los brincolines y el toro mecánico necesitan electricidad. Los salones y lugares de eventos requieren generador, que tiene un cargo adicional. En casas, la necesidad de generador depende de la instalación eléctrica disponible.'],
    ['Cuidado de los artículos', 'Desde la entrega hasta la recogida el cliente es responsable de los artículos alquilados. Daños, manchas, pérdida o robo más allá del desgaste normal pueden cobrarse al costo de reparación o reposición.'],
    ['Seguridad y clima', 'Los brincolines, carpas y el toro mecánico se usan bajo la supervisión del cliente y siguiendo las reglas de seguridad de Sky Party. No pueden usarse con viento fuerte, lluvia o condiciones inseguras, y Sky Party puede detener su uso por seguridad.'],
    ['Toro mecánico', 'El toro lo opera personal de Sky Party. Quienes lo montan participan bajo su propio riesgo, deben seguir las instrucciones del operador y no pueden montarlo bajo efectos del alcohol.'],
    ['Cambios y cancelaciones', 'Los cambios de artículos, horarios o fecha deben pedirse por escrito (mensaje de texto o correo) y dependen de la disponibilidad. Las cancelaciones también deben hacerse por escrito.'],
    ['Cargos adicionales', 'El viaje fuera del área de servicio local, horas extra, necesidades especiales de montaje y generadores pueden sumar cargos, que Sky Party confirmará con el cliente.']
  ]
};

export function totals(q) {
  const subtotal = (q.lines || []).reduce((a, l) => a + (Number(l.qty) || 0) * (Number(l.price) || 0), 0);
  const discount = Math.min(subtotal, Number(q.discount) || 0);
  const total = Math.max(0, subtotal - discount);
  const deposit = Math.min(total, Number(q.deposit) || 0);
  return { subtotal, discount, total, deposit, balance: total - deposit };
}

function fdate(iso, lang, opts = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) {
  if (!iso) return '';
  return new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', opts);
}
function ftime(hm, lang) {
  if (!hm) return '';
  const [h, m] = hm.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(lang === 'es' ? 'es-US' : 'en-US', { hour: 'numeric', minute: '2-digit' });
}

function head(title, d, lang) {
  const T = L[lang];
  return `<div class="doc-bar"></div>
  <div class="doc-head">
    <div><div class="doc-brand"><span>Sky Party</span> Rentals &amp; Decorations</div>
      <div class="doc-contact">${esc(BIZ.city)} · ${esc(BIZ.phone)} · ${esc(BIZ.email)}</div></div>
    <div class="doc-title"><b>${esc(title)}</b><span>${esc(T.ref)}: ${esc(d.ref)}</span><span>${esc(T.issued)}: ${esc(fdate(d.issued, lang, { month: 'short', day: 'numeric', year: 'numeric' }))}</span></div>
  </div>`;
}
function eventBox(d, lang) {
  const T = L[lang];
  const rows = [[T.date, fdate(d.eventDate, lang)], [T.time, d.startTime ? `${ftime(d.startTime, lang)} – ${ftime(d.endTime, lang)}` : ''],
    [T.place, [d.locationType, d.address].filter(Boolean).join(' · ')], [T.guests, d.guests]].filter(r => r[1]);
  return `<div class="doc-cols">
    <div class="doc-box"><h4>${esc(lang === 'es' ? T.client : T.for)}</h4><p><b>${esc(d.name)}</b><br>${esc(d.phone || '')}${d.email ? '<br>' + esc(d.email) : ''}</p></div>
    <div class="doc-box"><h4>${esc(T.event)}${d.eventType ? ': ' + esc(d.eventType) : ''}</h4><table class="kv">${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</table></div>
  </div>`;
}
function itemsTable(q, lang) {
  const T = L[lang], t = totals(q);
  return `<table class="doc-items"><thead><tr><th>${esc(T.item)}</th><th class="n">${esc(T.qty)}</th><th class="n">${esc(T.price)}</th><th class="n">${esc(T.amount)}</th></tr></thead><tbody>
    ${q.lines.filter(l => l.label).map(l => `<tr><td>${esc(l.label)}</td><td class="n">${esc(l.qty)}${l.unit === 'hour' ? ' ' + esc(T.hours) : ''}</td><td class="n">${money(l.price)}</td><td class="n">${money((Number(l.qty) || 0) * (Number(l.price) || 0))}</td></tr>`).join('')}
  </tbody></table>
  <div class="doc-sum">
    <div><span>${esc(T.subtotal)}</span><b>${money(t.subtotal)}</b></div>
    ${t.discount ? `<div><span>${esc(T.discount)}</span><b>−${money(t.discount)}</b></div>` : ''}
    <div class="tot"><span>${esc(T.total)}</span><b>${money(t.total)}</b></div>
    ${t.deposit ? `<div class="dep"><span>${esc(T.deposit)}</span><b>${money(t.deposit)}</b></div><div><span>${esc(T.balance)}</span><b>${money(t.balance)}</b></div>` : ''}
  </div>`;
}

export function quoteDoc(q, d, lang) {
  const T = L[lang];
  return `<div class="doc">${head(T.quote, d, lang)}${eventBox(d, lang)}${itemsTable(q, lang)}
    ${q.note ? `<div class="doc-note"><h4>${esc(T.notes)}</h4><p>${esc(q.note)}</p></div>` : ''}
    <p class="doc-fine">${esc(T.note)}</p>
    <div class="doc-foot"><b>${esc(T.thanks)}</b><span>${esc(BIZ.phone)} · ${esc(BIZ.web)}</span></div></div>`;
}

export function contractDoc(q, d, lang, c = {}) {
  const T = L[lang];
  return `<div class="doc">${head(T.agreement, d, lang)}
    <p class="doc-intro">${esc(T.agreeIntro)}</p>
    ${eventBox(d, lang)}${itemsTable(q, lang)}
    ${c.depositDue ? `<p class="doc-due"><b>${esc(T.depDue)} ${esc(fdate(c.depositDue, lang, { month: 'long', day: 'numeric', year: 'numeric' }))}</b></p>` : ''}
    <h3 class="doc-h3">${esc(T.terms)}</h3>
    <ol class="doc-terms">${TERMS[lang].map(([h, p]) => `<li><b>${esc(h)}.</b> ${esc(p)}</li>`).join('')}
      ${c.special ? `<li><b>${lang === 'es' ? 'Condiciones especiales' : 'Special conditions'}.</b> ${esc(c.special)}</li>` : ''}</ol>
    <div class="doc-sign">
      <div><div class="line">${c.signedBy ? `<i>${esc(c.signedBy)}</i>` : ''}</div><span>${esc(T.sigClient)}: ${esc(d.name)}</span>
        ${c.signedAt ? `<small>${esc(T.signedOnline)} ${esc(c.signedBy)} ${esc(T.on)} ${esc(fdate(c.signedAt, lang, { month: 'short', day: 'numeric', year: 'numeric' }))}</small>` : ''}</div>
      <div><div class="line"><i>Aurelia</i></div><span>${esc(T.sigBiz)}</span></div>
    </div>
    <div class="doc-foot"><b>${esc(T.thanks)}</b><span>${esc(BIZ.phone)} · ${esc(BIZ.web)}</span></div></div>`;
}

// Messages the client receives. kind: quote | contract | deposit | review
export function messages(kind, d, q, lang, extra = {}) {
  const first = (d.name || '').split(' ')[0];
  const t = q ? totals(q) : {};
  const date = fdate(d.eventDate, lang, { month: 'long', day: 'numeric' });
  const es = lang === 'es';
  const M = {
    quote: es ? {
      subject: `Tu cotización de Sky Party para el ${date} (${d.ref})`,
      email: `¡Hola ${first}!\n\nGracias por escribirnos. Adjuntamos tu cotización para el ${date}.\n\nTotal: ${money(t.total)}\nDepósito para apartar tu fecha: ${money(t.deposit)}\n\nSi todo está bien, responde "Acepto" y te enviamos el contrato para firmar en línea. Si quieres cambiar algo, con gusto lo ajustamos.\n\n${BIZ.owner}\n${BIZ.name}\n${BIZ.phone}`,
      sms: `Sky Party: ¡Hola ${first}! Tu cotización para el ${date} es de ${money(t.total)} (depósito ${money(t.deposit)}). Te la enviamos en PDF a tu correo. Responde aquí si tienes preguntas.`,
      attach: `Cotizacion-${d.ref}.pdf`
    } : {
      subject: `Your Sky Party quote for ${date} (${d.ref})`,
      email: `Hi ${first}!\n\nThank you for reaching out. Your quote for ${date} is attached.\n\nTotal: ${money(t.total)}\nDeposit to reserve your date: ${money(t.deposit)}\n\nIf everything looks good, just reply "I accept" and we'll send you the rental agreement to sign online. If you'd like to change anything, we're happy to adjust it.\n\n${BIZ.owner}\n${BIZ.name}\n${BIZ.phone}`,
      sms: `Sky Party: Hi ${first}! Your quote for ${date} is ${money(t.total)} (deposit ${money(t.deposit)}). We emailed you the PDF. Reply here with any questions.`,
      attach: `Quote-${d.ref}.pdf`
    },
    contract: es ? {
      subject: `Tu contrato de alquiler de Sky Party (${d.ref})`,
      email: `¡Hola ${first}!\n\nAquí está tu contrato de alquiler para el ${date}. Puedes leerlo y firmarlo en línea con este enlace:\n\n${extra.signLink || 'https://skypartyrentalsanddecorations.com/sign/' + d.ref}\n\nTambién lo adjuntamos en PDF. Cuando lo firmes, te enviamos el enlace para pagar el depósito de ${money(t.deposit)}.\n\n${BIZ.owner}\n${BIZ.name}\n${BIZ.phone}`,
      sms: `Sky Party: ¡Hola ${first}! Tu contrato para el ${date} está listo para firmar: ${extra.signLink || 'skypartyrentalsanddecorations.com/sign/' + d.ref}`,
      attach: `Contrato-${d.ref}.pdf`
    } : {
      subject: `Your Sky Party rental agreement (${d.ref})`,
      email: `Hi ${first}!\n\nHere is your rental agreement for ${date}. You can read and sign it online here:\n\n${extra.signLink || 'https://skypartyrentalsanddecorations.com/sign/' + d.ref}\n\nThe PDF is attached too. Once you sign, we'll send you the link to pay the ${money(t.deposit)} deposit.\n\n${BIZ.owner}\n${BIZ.name}\n${BIZ.phone}`,
      sms: `Sky Party: Hi ${first}! Your rental agreement for ${date} is ready to sign: ${extra.signLink || 'skypartyrentalsanddecorations.com/sign/' + d.ref}`,
      attach: `Agreement-${d.ref}.pdf`
    },
    deposit: es ? {
      subject: `Aparta tu fecha: depósito de ${money(t.deposit)} (${d.ref})`,
      email: `¡Hola ${first}!\n\nGracias por firmar el contrato. Para apartar tu fecha del ${date}, paga el depósito de ${money(t.deposit)} con este enlace seguro:\n\n${extra.payLink || 'https://buy.stripe.com/sky-party-' + d.ref.toLowerCase()}\n\nEl saldo de ${money(t.balance)} se paga el día de la entrega.\n\n${BIZ.owner}\n${BIZ.name}`,
      sms: `Sky Party: ¡Gracias ${first}! Aparta tu fecha del ${date} con el depósito de ${money(t.deposit)}: ${extra.payLink || 'buy.stripe.com/sky-party-' + d.ref.toLowerCase()}`
    } : {
      subject: `Reserve your date: ${money(t.deposit)} deposit (${d.ref})`,
      email: `Hi ${first}!\n\nThank you for signing the agreement. To reserve ${date}, please pay the ${money(t.deposit)} deposit with this secure link:\n\n${extra.payLink || 'https://buy.stripe.com/sky-party-' + d.ref.toLowerCase()}\n\nThe balance of ${money(t.balance)} is due on delivery day.\n\n${BIZ.owner}\n${BIZ.name}`,
      sms: `Sky Party: Thank you ${first}! Reserve ${date} with the ${money(t.deposit)} deposit: ${extra.payLink || 'buy.stripe.com/sky-party-' + d.ref.toLowerCase()}`
    },
    review: es ? {
      subject: `¡Gracias por celebrar con Sky Party, ${first}!`,
      email: `¡Hola ${first}!\n\nGracias por dejarnos ser parte de tu evento. Esperamos que todos lo hayan disfrutado.\n\n¿Nos ayudas con una reseña en Google? Solo toma un minuto y ayuda a otras familias a encontrarnos:\n${extra.reviewLink}\n\n¿Tienes otra fiesta en camino? Haz tu próxima solicitud aquí:\n${extra.rebookLink}\n\nCon cariño,\n${BIZ.owner}\n${BIZ.name}`,
      sms: `Sky Party: ¡Gracias ${first} por celebrar con nosotros! ¿Nos dejas una reseña en Google? ${extra.reviewLink}  ¿Otra fiesta? ${extra.rebookLink}`
    } : {
      subject: `Thank you for celebrating with Sky Party, ${first}!`,
      email: `Hi ${first}!\n\nThank you for letting us be part of your event. We hope everyone had a great time.\n\nWould you leave us a Google review? It only takes a minute and helps other families find us:\n${extra.reviewLink}\n\nHave another party coming up? Start your next request here:\n${extra.rebookLink}\n\nWarmly,\n${BIZ.owner}\n${BIZ.name}`,
      sms: `Sky Party: Thank you ${first} for celebrating with us! Would you leave us a Google review? ${extra.reviewLink}  Another party? ${extra.rebookLink}`
    }
  };
  return M[kind];
}

// PDF download (html2pdf is loaded only when needed)
let pdfLib;
function loadPdfLib() {
  if (pdfLib) return pdfLib;
  pdfLib = new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
    s.onload = () => ok(window.html2pdf); s.onerror = () => { pdfLib = null; no(new Error('pdf')); };
    document.head.append(s);
  });
  return pdfLib;
}
export async function pdfDataUri(html) {
  const lib = await loadPdfLib();
  const stage = document.getElementById('pdfStage');
  stage.innerHTML = html;
  try {
    return await lib().set({ margin: 0, image: { type: 'jpeg', quality: 0.9 }, html2canvas: { scale: 1.6, useCORS: true, backgroundColor: '#ffffff' },
      jsPDF: { unit: 'pt', format: 'letter', orientation: 'portrait' }, pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', '.doc-box', '.doc-sum', '.doc-sign', 'li'] } })
      .from(stage.firstElementChild).outputPdf('datauristring');
  } finally { stage.innerHTML = ''; }
}
export async function downloadPdf(html, filename) {
  const lib = await loadPdfLib();
  const stage = document.getElementById('pdfStage');
  stage.innerHTML = html;
  try {
    await lib().set({ margin: 0, filename, image: { type: 'jpeg', quality: 0.96 }, html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
      jsPDF: { unit: 'pt', format: 'letter', orientation: 'portrait' }, pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', '.doc-box', '.doc-sum', '.doc-sign', 'li'] } })
      .from(stage.firstElementChild).save();
  } finally { stage.innerHTML = ''; }
}
