// Sky Party owner panel — DEMO. Sample data lives in this file and changes are
// kept in this browser (localStorage). Requests sent from the website's form in
// this same browser show up here too.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } }
};

/* ---------------- text ---------------- */
const T = {
  en: {
    title: 'Owner panel', demoTag: 'Demo', loginH: 'Welcome back', loginP: 'This is a demo of the private panel. In the real version the owner signs in with her own password.',
    enterDemo: 'Open the demo panel', tabRequests: 'Requests', tabCalendar: 'Calendar', tabInventory: 'Inventory', tabAssistant: 'AI assistant', tabPrices: 'Price list',
    prHint: 'Your private price list. It is not shown on the website. The quotes and the AI assistant use these prices. Change a price and it saves right away.',
    prRules: 'Rules for quotes', prR1: 'Mechanical bull: 3-hour minimum. Travel fee when the event is outside the local service area.', prR2: 'Generator: additional charge. Required for salons and event venues. For homes, it depends on the electrical setup.', prR3: 'Prices are current starting prices. Location, travel distance, generator, delivery and setup can add charges.',
    pg_tents: 'Tents', pg_jumpers: 'Jumpers', pg_bull: 'Mechanical bull', pg_tables: 'Tables & chairs', pg_cloths: 'Tablecloths', pg_extra: 'Set per event', perHour: 'per hour', each: 'each', perEvent: 'quoted per event', saved: 'Price saved.', resetPrices: 'Restore original prices',
    search: 'Search by name, phone or reference', all: 'All', send: 'Send', cancel: 'Cancel',
    lgBooked: 'Booked', lgPending: 'Pending', lgBlocked: 'Blocked', invDate: 'Availability for',
    invHint: 'How many of each item you own, and how many are still free on the chosen date. Booked and pending requests are counted.',
    aiPh: 'Ask about a request, a date or an item', aiNote: 'Demo: estimates use your current rental prices. Generator, decorations, delivery and travel are added per event. In the final version the assistant uses AI and also knows your packages and policies.',
    st: { new: 'New', quoted: 'Quote sent', contract: 'Contract sent', signed: 'Signed', deposit: 'Deposit requested', booked: 'Booked', cancelled: 'Cancelled' },
    stats: ['New requests', 'Waiting on client', 'Booked this month', 'Events next 7 days'],
    pick: 'Choose a request to see the details.', none: 'No requests here yet.',
    client: 'Client', event: 'Event', needs: 'What they need', notes: 'Notes and files', history: 'History',
    date: 'Date', time: 'Time', type: 'Type', place: 'Location', address: 'Address', guests: 'Guests', budget: 'Budget', received: 'Received',
    a_quote: 'Send quote', a_editQuote: 'Edit quote', a_contract: 'Send contract', a_signed: 'Mark as signed (demo)', a_deposit: 'Request deposit',
    a_paid: 'Mark deposit paid (demo)', a_cancel: 'Cancel request', a_ai: 'AI estimate', a_text: 'Text', a_call: 'Call', a_email: 'Email',
    q_title: 'Send quote', q_amount: 'Quote total (USD)', q_dep: 'Deposit (USD)', q_msg: 'Message the client will receive',
    q_sms: 'Hi {name}! Your Sky Party quote for {date} is ${total}. A deposit of ${dep} reserves your date. Reply here with any questions.',
    c_title: 'Send rental agreement', c_body: 'The client receives a link to read and sign the rental agreement online. You both get the signed PDF by email.',
    d_title: 'Request deposit', d_body: 'The client receives a secure Stripe payment link for the deposit of ${dep}.',
    x_title: 'Cancel this request?', x_body: 'The request moves to Cancelled and the date is released.', x_ok: 'Cancel request',
    ok_send: 'Send', ok_mark: 'Confirm',
    tl_new: 'Request received from the website. Confirmation sent to the client by text and email. You were notified by text and email.',
    tl_quote: 'Quote of ${total} sent by text and email.', tl_contract: 'Rental agreement sent to sign online.', tl_signed: 'Client signed the rental agreement.',
    tl_deposit: 'Deposit link for ${dep} sent (Stripe).', tl_paid: 'Deposit of ${dep} paid. Event booked and added to the calendar.', tl_cancel: 'Request cancelled.',
    toast_demo: 'Demo: in the real version this sends a text and an email.',
    steps: ['Request', 'Quote', 'Contract', 'Signed', 'Deposit', 'Booked'],
    sel: { tents: 'Tent', jumpers: 'Jumper', bull: 'Mechanical bull', tables: 'Tables', chairs: 'Chairs', tablecloths: 'Tablecloths', decorations: 'Decorations', generator: 'Generator' },
    hours: 'hours', round: 'round', rect: 'rectangular', photos: 'inspiration photos', files: 'attachments', genVenue: 'Required by the venue', genUnsure: 'Not sure, wants a recommendation',
    jumperGen: 'generator for jumper', blockDay: 'Block this day', unblockDay: 'Unblock this day', noEvents: 'No events this day.', dayBlocked: 'This day is blocked.',
    invItem: 'Item', invOwn: 'You own', invUsed: 'In use that day', invFree: 'Free',
    reset: 'Reset demo data', resetDone: 'Demo data reset.',
    ai_hi: "Hi! I'm your Sky Party assistant. Ask me for a quote estimate, what's booked or if a date is free.",
    ai_q1: 'Estimate the newest request', ai_q2: "What's booked this weekend?", ai_q3: 'Is next Saturday free?',
    ai_est: 'Estimate for {ref} ({name}, {date}):', ai_total: 'Estimated total', ai_dep: 'Suggested deposit (30%)', ai_budget: 'Client budget',
    ai_week: 'Events from {a} to {b}:', ai_weekNone: 'Nothing booked or pending between {a} and {b}.',
    ai_free: '{date}: {n} event(s) already scheduled.', ai_freeYes: '{date} is free. Nothing booked or pending yet.', ai_blocked: '{date} is blocked in your calendar.',
    ai_inv: 'Free that day: {list}.', ai_help: 'Try: "estimate SKYP-1042", "is Dec 20 free?" or "what\'s booked this weekend?"',
    delivery: 'delivery and travel', sample: 'Add the price of'
  },
  es: {
    title: 'Panel de la dueña', demoTag: 'Demo', loginH: 'Bienvenida', loginP: 'Esta es una demostración del panel privado. En la versión real la dueña entra con su propia contraseña.',
    enterDemo: 'Abrir el panel de demostración', tabRequests: 'Solicitudes', tabCalendar: 'Calendario', tabInventory: 'Inventario', tabAssistant: 'Asistente IA', tabPrices: 'Lista de precios',
    prHint: 'Tu lista de precios privada. No se muestra en la página. Las cotizaciones y el asistente IA usan estos precios. Cambia un precio y se guarda al instante.',
    prRules: 'Reglas para cotizar', prR1: 'Toro mecánico: mínimo 3 horas. Cargo por viaje cuando el evento es fuera del área de servicio local.', prR2: 'Generador: cargo adicional. Obligatorio en salones y lugares de eventos. En casas, depende de la instalación eléctrica.', prR3: 'Los precios son precios iniciales actuales. El lugar, la distancia, el generador, la entrega y el montaje pueden sumar cargos.',
    pg_tents: 'Carpas', pg_jumpers: 'Brincolines', pg_bull: 'Toro mecánico', pg_tables: 'Mesas y sillas', pg_cloths: 'Manteles', pg_extra: 'Según el evento', perHour: 'por hora', each: 'c/u', perEvent: 'se cotiza por evento', saved: 'Precio guardado.', resetPrices: 'Restaurar precios originales',
    search: 'Buscar por nombre, teléfono o referencia', all: 'Todas', send: 'Enviar', cancel: 'Cancelar',
    lgBooked: 'Reservado', lgPending: 'Pendiente', lgBlocked: 'Bloqueado', invDate: 'Disponibilidad para el',
    invHint: 'Cuántos tienes de cada artículo y cuántos quedan libres en la fecha elegida. Se cuentan las solicitudes reservadas y pendientes.',
    aiPh: 'Pregunta por una solicitud, una fecha o un artículo', aiNote: 'Demo: los estimados usan tus precios actuales de alquiler. Generador, decoración, entrega y viaje se suman según el evento. En la versión final el asistente usa IA y también conoce tus paquetes y políticas.',
    st: { new: 'Nueva', quoted: 'Cotización enviada', contract: 'Contrato enviado', signed: 'Firmado', deposit: 'Depósito solicitado', booked: 'Reservado', cancelled: 'Cancelada' },
    stats: ['Solicitudes nuevas', 'Esperando al cliente', 'Reservados este mes', 'Eventos próximos 7 días'],
    pick: 'Escoge una solicitud para ver los detalles.', none: 'Todavía no hay solicitudes aquí.',
    client: 'Cliente', event: 'Evento', needs: 'Lo que necesita', notes: 'Notas y archivos', history: 'Historial',
    date: 'Fecha', time: 'Hora', type: 'Tipo', place: 'Lugar', address: 'Dirección', guests: 'Invitados', budget: 'Presupuesto', received: 'Recibida',
    a_quote: 'Enviar cotización', a_editQuote: 'Editar cotización', a_contract: 'Enviar contrato', a_signed: 'Marcar como firmado (demo)', a_deposit: 'Pedir depósito',
    a_paid: 'Marcar depósito pagado (demo)', a_cancel: 'Cancelar solicitud', a_ai: 'Estimado con IA', a_text: 'Escribir', a_call: 'Llamar', a_email: 'Correo',
    q_title: 'Enviar cotización', q_amount: 'Total de la cotización (USD)', q_dep: 'Depósito (USD)', q_msg: 'Mensaje que recibirá el cliente',
    q_sms: '¡Hola {name}! Tu cotización de Sky Party para el {date} es de ${total}. Un depósito de ${dep} aparta tu fecha. Responde aquí si tienes preguntas.',
    c_title: 'Enviar contrato de alquiler', c_body: 'El cliente recibe un enlace para leer y firmar el contrato en línea. Ambos reciben el PDF firmado por correo.',
    d_title: 'Pedir depósito', d_body: 'El cliente recibe un enlace de pago seguro de Stripe para el depósito de ${dep}.',
    x_title: '¿Cancelar esta solicitud?', x_body: 'La solicitud pasa a Cancelada y la fecha queda libre.', x_ok: 'Cancelar solicitud',
    ok_send: 'Enviar', ok_mark: 'Confirmar',
    tl_new: 'Solicitud recibida desde la página. Confirmación enviada al cliente por SMS y correo. Te llegó aviso por SMS y correo.',
    tl_quote: 'Cotización de ${total} enviada por SMS y correo.', tl_contract: 'Contrato enviado para firmar en línea.', tl_signed: 'El cliente firmó el contrato.',
    tl_deposit: 'Enlace de depósito de ${dep} enviado (Stripe).', tl_paid: 'Depósito de ${dep} pagado. Evento reservado y agregado al calendario.', tl_cancel: 'Solicitud cancelada.',
    toast_demo: 'Demo: en la versión real esto envía un SMS y un correo.',
    steps: ['Solicitud', 'Cotización', 'Contrato', 'Firmado', 'Depósito', 'Reservado'],
    sel: { tents: 'Carpa', jumpers: 'Brincolín', bull: 'Toro mecánico', tables: 'Mesas', chairs: 'Sillas', tablecloths: 'Manteles', decorations: 'Decoración', generator: 'Generador' },
    hours: 'horas', round: 'redondas', rect: 'rectangulares', photos: 'fotos de inspiración', files: 'archivos adjuntos', genVenue: 'Lo exige el lugar', genUnsure: 'No está seguro, quiere recomendación',
    jumperGen: 'generador para el brincolín', blockDay: 'Bloquear este día', unblockDay: 'Desbloquear este día', noEvents: 'No hay eventos este día.', dayBlocked: 'Este día está bloqueado.',
    invItem: 'Artículo', invOwn: 'Tienes', invUsed: 'En uso ese día', invFree: 'Libres',
    reset: 'Reiniciar datos de demo', resetDone: 'Datos de demo reiniciados.',
    ai_hi: '¡Hola! Soy tu asistente de Sky Party. Pídeme un estimado de cotización, qué está reservado o si una fecha está libre.',
    ai_q1: 'Estimar la solicitud más nueva', ai_q2: '¿Qué hay reservado este fin de semana?', ai_q3: '¿Está libre el próximo sábado?',
    ai_est: 'Estimado para {ref} ({name}, {date}):', ai_total: 'Total estimado', ai_dep: 'Depósito sugerido (30%)', ai_budget: 'Presupuesto del cliente',
    ai_week: 'Eventos del {a} al {b}:', ai_weekNone: 'No hay nada reservado ni pendiente entre el {a} y el {b}.',
    ai_free: '{date}: ya hay {n} evento(s) programado(s).', ai_freeYes: 'El {date} está libre. Todavía no hay nada reservado ni pendiente.', ai_blocked: 'El {date} está bloqueado en tu calendario.',
    ai_inv: 'Libres ese día: {list}.', ai_help: 'Prueba: "estimar SKYP-1042", "¿está libre el 20 de diciembre?" o "¿qué hay este fin de semana?"',
    delivery: 'entrega y viaje', sample: 'Falta sumar el precio de'
  }
};
let lang = store.get('sp-panel-lang', (navigator.language || '').startsWith('es') ? 'es' : 'en');
const t = k => (T[lang][k] ?? T.en[k] ?? k);
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');

/* ---------------- sample data ---------------- */
const SAMPLE = [
  { ref: 'SKYP-1048', created: '2026-12-06T18:42:00', status: 'new', name: 'Maria Lopez', phone: '(805) 555-0142', email: 'maria.lopez@example.com',
    eventDate: '2026-12-19', startTime: '15:00', endTime: '21:00', eventType: 'Birthday Party', locationType: 'Private Residence / Backyard',
    street: '812 E Orange St', city: 'Santa Maria', state: 'CA', zip: '93454', guests: 80, budget: 1200,
    selections: { jumpers: { size: '13 ft x 13 ft', qty: 1, generator: 'No' }, bull: { hours: 4 }, tables: { type: 'round', round: 10 }, chairs: { qty: 80 },
      tablecloths: { type: 'round', roundQty: 10, roundColors: 'Pink and white' }, generator: { answer: 'no' } },
    notes: 'Backyard has grass. Gate is 4 ft wide.', attachments: 0 },
  { ref: 'SKYP-1047', created: '2026-12-06T10:15:00', status: 'new', name: 'Jose Ramirez', phone: '(805) 555-0187', email: 'jramirez@example.com',
    eventDate: '2026-12-20', startTime: '12:00', endTime: '18:00', eventType: 'Wedding / Quinceañera', locationType: 'Salon / Event Venue',
    street: '600 S McClelland St', city: 'Santa Maria', state: 'CA', zip: '93454', guests: 150, budget: 2500,
    selections: { tables: { type: 'both', round: 12, rectangular: 4 }, chairs: { qty: 150 }, tablecloths: { type: 'both', roundQty: 12, roundColors: 'Gold', rectQty: 4, rectColors: 'Ivory' },
      decorations: { types: ['Backdrop', 'Centerpieces', 'Floral arrangements'], theme: 'Gold and ivory quinceañera', colors: 'Gold, ivory, blush', tables: 12, description: 'Throne chair, MIS XV neon, flowers on head table.', photos: 3 },
      generator: { answer: 'yes', qty: 1, requiredByVenue: true } },
    notes: 'Quinceañera for our daughter Valeria.', attachments: 1 },
  { ref: 'SKYP-1045', created: '2026-12-04T16:20:00', status: 'quoted', quote: 980, deposit: 300, name: 'Ana Torres', phone: '(805) 555-0119', email: 'ana.t@example.com',
    eventDate: '2026-12-13', startTime: '14:00', endTime: '20:00', eventType: 'Birthday Party', locationType: 'Public Park',
    street: 'Preisker Park', city: 'Santa Maria', state: 'CA', zip: '93454', guests: 60, budget: 1000,
    selections: { tents: { size: '20 ft x 20 ft', qty: 1 }, jumpers: { size: '13 ft x 26 ft', qty: 1, generator: 'Yes' }, tables: { type: 'rect', rectangular: 8 }, chairs: { qty: 60 }, generator: { answer: 'yes', qty: 1 } },
    notes: '', attachments: 0 },
  { ref: 'SKYP-1043', created: '2026-12-02T09:05:00', status: 'contract', quote: 1650, deposit: 500, name: 'Carlos Mendoza', phone: '(805) 555-0163', email: 'cmendoza@example.com',
    eventDate: '2026-12-12', startTime: '17:00', endTime: '23:00', eventType: 'Corporate / Community Event', locationType: 'Salon / Event Venue',
    street: '4900 S Bradley Rd', city: 'Santa Maria', state: 'CA', zip: '93455', guests: 120, budget: 2000,
    selections: { bull: { hours: 5 }, tables: { type: 'round', round: 15 }, chairs: { qty: 120 }, tablecloths: { type: 'round', roundQty: 15, roundColors: 'Black' }, generator: { answer: 'yes', qty: 1, requiredByVenue: true } },
    notes: 'Company holiday party. Western theme.', attachments: 0 },
  { ref: 'SKYP-1040', created: '2026-11-28T13:40:00', status: 'deposit', quote: 720, deposit: 220, name: 'Lucia Hernandez', phone: '(805) 555-0175', email: 'lucia.h@example.com',
    eventDate: '2026-12-24', startTime: '16:00', endTime: '22:00', eventType: 'Other: Christmas Eve family party', locationType: 'Private Residence / Backyard',
    street: '1520 N Lincoln St', city: 'Santa Maria', state: 'CA', zip: '93458', guests: 50, budget: 800,
    selections: { tents: { size: '20 ft x 30 ft', qty: 1 }, tables: { type: 'rect', rectangular: 6 }, chairs: { qty: 50 }, tablecloths: { type: 'rect', rectQty: 6, rectColors: 'Red and green' }, generator: { answer: 'unsure', needsRecommendation: true } },
    notes: '', attachments: 0 },
  { ref: 'SKYP-1036', created: '2026-11-20T11:00:00', status: 'booked', quote: 1350, deposit: 400, name: 'Sofia Garcia', phone: '(805) 555-0128', email: 'sofia.g@example.com',
    eventDate: '2026-12-20', startTime: '13:00', endTime: '19:00', eventType: 'Birthday Party', locationType: 'Private Residence / Backyard',
    street: '305 W Cook St', city: 'Santa Maria', state: 'CA', zip: '93458', guests: 90, budget: 1500,
    selections: { tents: { size: '20 ft x 40 ft', qty: 1 }, bull: { hours: 3 }, jumpers: { size: '11 ft x 11 ft', qty: 1, generator: 'No' }, tables: { type: 'round', round: 12 }, chairs: { qty: 100 }, generator: { answer: 'no' } },
    notes: 'Soccer theme for Mateo, 10 years old.', attachments: 2 },
  { ref: 'SKYP-1031', created: '2026-11-12T15:30:00', status: 'booked', quote: 2100, deposit: 600, name: 'Rosa Jimenez', phone: '(805) 555-0150', email: 'rosa.j@example.com',
    eventDate: '2027-01-09', startTime: '15:00', endTime: '23:00', eventType: 'Wedding / Quinceañera', locationType: 'Salon / Event Venue',
    street: '200 N School St', city: 'Santa Maria', state: 'CA', zip: '93454', guests: 200, budget: 2500,
    selections: { tables: { type: 'round', round: 20 }, chairs: { qty: 200 }, tablecloths: { type: 'round', roundQty: 20, roundColors: 'Lilac' }, decorations: { types: ['Full event decorating'], theme: 'Lilac quinceañera', colors: 'Lilac, silver', tables: 20 }, generator: { answer: 'yes', qty: 1, requiredByVenue: true } },
    notes: '', attachments: 0 },
  { ref: 'SKYP-1029', created: '2026-11-08T10:10:00', status: 'cancelled', quote: 450, deposit: 150, name: 'Pedro Castillo', phone: '(805) 555-0109', email: 'pcastillo@example.com',
    eventDate: '2026-12-05', startTime: '11:00', endTime: '15:00', eventType: 'School Event', locationType: 'Public Park',
    street: 'Waller Park', city: 'Orcutt', state: 'CA', zip: '93455', guests: 40, budget: 500,
    selections: { jumpers: { size: '13 ft x 13 ft', qty: 2, generator: 'Yes' }, generator: { answer: 'yes', qty: 1 } }, notes: '', attachments: 0 }
];
const INVENTORY = [
  { key: 'tent-12x20', en: 'Tent 12 × 20 ft', es: 'Carpa 12 × 20 ft', own: 2 }, { key: 'tent-20x20', en: 'Tent 20 × 20 ft', es: 'Carpa 20 × 20 ft', own: 3 },
  { key: 'tent-20x30', en: 'Tent 20 × 30 ft', es: 'Carpa 20 × 30 ft', own: 2 }, { key: 'tent-20x40', en: 'Tent 20 × 40 ft', es: 'Carpa 20 × 40 ft', own: 2 },
  { key: 'jump-11x11', en: 'Jumper 11 × 11 ft', es: 'Brincolín 11 × 11 ft', own: 2 }, { key: 'jump-13x13', en: 'Jumper 13 × 13 ft', es: 'Brincolín 13 × 13 ft', own: 3 },
  { key: 'jump-13x26', en: 'Jumper 13 × 26 ft', es: 'Brincolín 13 × 26 ft', own: 1 }, { key: 'bull', en: 'Mechanical bull', es: 'Toro mecánico', own: 1 },
  { key: 'table-round', en: 'Round tables', es: 'Mesas redondas', own: 30 }, { key: 'table-rect', en: 'Rectangular tables', es: 'Mesas rectangulares', own: 40 },
  { key: 'chairs', en: 'Chairs', es: 'Sillas', own: 400 }, { key: 'cloth-round', en: 'Round tablecloths', es: 'Manteles redondos', own: 60 },
  { key: 'cloth-rect', en: 'Rectangular tablecloths', es: 'Manteles rectangulares', own: 80 }, { key: 'generator', en: 'Generators', es: 'Generadores', own: 3 }
];
// Real starting prices from Sky Party (Dec 2026). Generator, delivery and travel are set per event.
const PRICES = { 'tent-12x20': 150, 'tent-20x20': 160, 'tent-20x30': 180, 'tent-20x40': 200, 'jump-11x11': 80, 'jump-13x13': 100, 'jump-13x26': 130,
  bullHour: 100, bullMin: 3, 'table-round': 10, 'table-rect': 6, chairs: 1, 'cloth-round': 12, 'cloth-rect': 10 };

const PRICE_GROUPS = [
  ['pg_tents', ['tent-12x20', 'tent-20x20', 'tent-20x30', 'tent-20x40']], ['pg_jumpers', ['jump-11x11', 'jump-13x13', 'jump-13x26']],
  ['pg_bull', ['bullHour']], ['pg_tables', ['table-round', 'table-rect', 'chairs']], ['pg_cloths', ['cloth-round', 'cloth-rect']]
];
/* ---------------- state ---------------- */
let state = store.get('sp-panel-state', { changes: {}, blocked: [], own: {} });
state.prices = state.prices || {};
const price = k => state.prices[k] ?? PRICES[k];
const save = () => store.set('sp-panel-state', state);
function loadRequests() {
  const web = store.get('sp-demo-requests', []).map(r => ({
    ...r, status: 'new', guests: Number(r.guests) || r.guests,
    selections: typeof r.selections === 'string' ? JSON.parse(r.selections || '{}') : (r.selections || {}), fromWeb: true
  }));
  const all = [...web, ...SAMPLE.map(r => ({ ...r }))];
  all.forEach(r => {
    const c = state.changes[r.ref];
    r.timeline = [{ at: r.created, key: 'tl_new' }];
    if (r.status !== 'new' && !c) seedTimeline(r);
    if (c) Object.assign(r, c.fields || {}), (r.timeline = c.timeline || r.timeline);
  });
  return all;
}
function seedTimeline(r) {
  const order = ['quoted', 'contract', 'signed', 'deposit', 'booked'];
  const stop = r.status === 'cancelled' ? 0 : order.indexOf(r.status) + 1;
  const d = new Date(r.created);
  const keys = { quoted: 'tl_quote', contract: 'tl_contract', signed: 'tl_signed', deposit: 'tl_deposit', booked: 'tl_paid' };
  order.slice(0, stop).forEach((s, i) => { d.setHours(d.getHours() + 20 + i * 6); r.timeline.push({ at: d.toISOString(), key: keys[s], v: { total: r.quote, dep: r.deposit } }); });
  if (r.status === 'cancelled') r.timeline.push({ at: new Date(d.getTime() + 864e5).toISOString(), key: 'tl_cancel' });
}
let REQ = loadRequests();
const byRef = ref => REQ.find(r => r.ref === ref);
function update(r, fields, tl) {
  Object.assign(r, fields);
  if (tl) r.timeline.push({ at: new Date().toISOString(), ...tl });
  state.changes[r.ref] = { fields: { status: r.status, quote: r.quote, deposit: r.deposit }, timeline: r.timeline };
  save();
}

/* ---------------- helpers ---------------- */
const loc = () => (lang === 'es' ? 'es-US' : 'en-US');
const dISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const pDate = iso => new Date(iso + 'T12:00:00');
const fDate = (iso, long = true) => pDate(iso).toLocaleDateString(loc(), long ? { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric' });
const fTime = hm => { if (!hm) return ''; const [h, m] = hm.split(':').map(Number); return new Date(2000, 0, 1, h, m).toLocaleTimeString(loc(), { hour: 'numeric', minute: '2-digit' }); };
const fWhen = iso => new Date(iso).toLocaleString(loc(), { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const money = n => '$' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 });
const PENDING = ['quoted', 'contract', 'signed', 'deposit'];
const active = r => r.status !== 'cancelled';
const tlText = e => fill(t(e.key), { total: Number(e.v?.total || 0).toLocaleString('en-US'), dep: Number(e.v?.dep || 0).toLocaleString('en-US') });
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => { el.hidden = true; }, 3200); }

function selLines(s) {
  const out = [];
  const L = t('sel');
  if (s.tents) out.push([L.tents, `${s.tents.qty || 1} × ${s.tents.size}`]);
  if (s.jumpers) out.push([L.jumpers, `${s.jumpers.qty || 1} × ${s.jumpers.size}` + (s.jumpers.generator ? ` · ${t('jumperGen')}: ${s.jumpers.generator}` : '')]);
  if (s.bull) out.push([L.bull, `${s.bull.hours} ${t('hours')}`]);
  if (s.tables) out.push([L.tables, [s.tables.round ? `${s.tables.round} ${t('round')}` : '', s.tables.rectangular ? `${s.tables.rectangular} ${t('rect')}` : ''].filter(Boolean).join(' + ')]);
  if (s.chairs) out.push([L.chairs, String(s.chairs.qty)]);
  if (s.tablecloths) { const c = s.tablecloths; out.push([L.tablecloths, [c.roundQty ? `${c.roundQty} ${t('round')}${c.roundColors ? ` (${c.roundColors})` : ''}` : '', c.rectQty ? `${c.rectQty} ${t('rect')}${c.rectColors ? ` (${c.rectColors})` : ''}` : ''].filter(Boolean).join(' + ')]); }
  if (s.decorations) { const d = s.decorations; out.push([L.decorations, [(d.types || []).join(', '), d.theme, d.colors, d.tables ? `${d.tables} tables` : '', d.description, d.custom].filter(Boolean).join(' · ')]); }
  if (s.generator && s.generator.answer && s.generator.answer !== 'no') out.push([L.generator, s.generator.answer === 'yes' ? `${s.generator.qty || 1}${s.generator.requiredByVenue ? ' · ' + t('genVenue') : ''}` : t('genUnsure')]);
  return out;
}
const itemKeys = { tents: 1, jumpers: 1, bull: 1, tables: 1, chairs: 1, tablecloths: 1, decorations: 1 };
function usage(r) {
  const u = {}, s = r.selections || {}, add = (k, n) => { u[k] = (u[k] || 0) + (Number(n) || 0); };
  if (s.tents && s.tents.size) add('tent-' + s.tents.size.replace(/ ft/g, '').replace(/ /g, ''), s.tents.qty || 1);
  if (s.jumpers && s.jumpers.size) add('jump-' + s.jumpers.size.replace(/ ft/g, '').replace(/ /g, ''), s.jumpers.qty || 1);
  if (s.bull) add('bull', 1);
  if (s.tables) { add('table-round', s.tables.round); add('table-rect', s.tables.rectangular); }
  if (s.chairs) add('chairs', s.chairs.qty);
  if (s.tablecloths) { add('cloth-round', s.tablecloths.roundQty); add('cloth-rect', s.tablecloths.rectQty); }
  const g = (s.generator && s.generator.answer === 'yes' ? Number(s.generator.qty) || 1 : 0) || (s.jumpers && s.jumpers.generator === 'Yes' ? 1 : 0);
  if (g) add('generator', g);
  return u;
}

/* ---------------- requests tab ---------------- */
let filter = 'all', current = null;
function renderStats() {
  const now = new Date(), month = dISO(now).slice(0, 7), in7 = dISO(new Date(now.getTime() + 7 * 864e5)), today = dISO(now);
  const vals = [REQ.filter(r => r.status === 'new').length, REQ.filter(r => PENDING.includes(r.status)).length,
    REQ.filter(r => r.status === 'booked' && r.eventDate.slice(0, 7) === month).length,
    REQ.filter(r => active(r) && r.status !== 'new' && r.eventDate >= today && r.eventDate <= in7).length];
  $('#stats').innerHTML = t('stats').map((l, i) => `<div class="stat"><b>${vals[i]}</b><span>${esc(l)}</span></div>`).join('');
  $('#newCount').textContent = vals[0] || '';
}
function renderFilters() {
  const keys = ['all', 'new', 'quoted', 'contract', 'deposit', 'booked', 'cancelled'];
  $('#filters').innerHTML = keys.map(k => `<button type="button" data-f="${k}" aria-pressed="${filter === k}">${esc(k === 'all' ? t('all') : t('st')[k])}</button>`).join('');
}
function renderList() {
  const q = $('#q').value.trim().toLowerCase();
  const rows = REQ.filter(r => (filter === 'all' || r.status === filter || (filter === 'contract' && r.status === 'signed')) &&
    (!q || [r.name, r.phone, r.ref, r.email].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => (a.status === 'new' ? 0 : 1) - (b.status === 'new' ? 0 : 1) || b.created.localeCompare(a.created));
  $('#list').innerHTML = rows.length ? rows.map(r => `<li><button type="button" class="item" data-ref="${r.ref}" aria-current="${current === r.ref}">
      <span class="row"><b>${r.status === 'new' ? '<span class="new-dot"></span>' : ''}${esc(r.name)}</b><span class="badge st-${r.status}">${esc(t('st')[r.status])}</span></span>
      <small>${esc(fDate(r.eventDate))} · ${esc(fTime(r.startTime))} · ${esc(r.ref)}</small>
      <span class="icons">${esc(Object.keys(r.selections || {}).filter(k => itemKeys[k]).map(k => t('sel')[k]).join(', '))} · ${r.guests} ${esc(t('guests').toLowerCase())}</span>
    </button></li>`).join('') + `<li><button type="button" class="btn btn-sm btn-ghost" id="resetDemo">${esc(t('reset'))}</button></li>`
    : `<li class="empty">${esc(t('none'))}</li>`;
}
function stepIndex(s) { return { new: 0, quoted: 1, contract: 2, signed: 3, deposit: 4, booked: 5 }[s] ?? -1; }
function renderDetail() {
  const box = $('#detail'), r = byRef(current);
  if (!r) { box.innerHTML = `<p class="empty">${esc(t('pick'))}</p>`; return; }
  const si = stepIndex(r.status);
  const addr = [r.street, r.city, r.state, r.zip].filter(Boolean).join(', ');
  const acts = [];
  if (r.status === 'new') acts.push(['quote', 'btn-pink', t('a_quote')]);
  if (r.status === 'quoted') acts.push(['contract', 'btn-pink', t('a_contract')], ['quote', 'btn-ghost', t('a_editQuote')]);
  if (r.status === 'contract') acts.push(['signed', 'btn-pink', t('a_signed')]);
  if (r.status === 'signed') acts.push(['deposit', 'btn-pink', t('a_deposit')]);
  if (r.status === 'deposit') acts.push(['paid', 'btn-leaf', t('a_paid')]);
  if (active(r)) acts.push(['ai', 'btn-sun', t('a_ai')]);
  if (active(r) && r.status !== 'booked') acts.push(['cancel', 'btn-ghost', t('a_cancel')]);
  const s = r.selections || {};
  box.innerHTML = `
    <div class="d-head"><div><h2>${esc(r.name)}</h2><span class="d-ref">${esc(r.ref)} · ${esc(t('received'))} ${esc(fWhen(r.created))}</span></div>
      <span class="badge st-${r.status}">${esc(t('st')[r.status])}</span></div>
    ${si >= 0 ? `<div class="progress">${t('steps').map((_, i) => `<span class="${i <= si ? 'on' : ''}"></span>`).join('')}</div>
      <div class="progress-l">${t('steps').map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
    <div class="actions">${acts.map(([a, c, l]) => `<button type="button" class="btn btn-sm ${c}" data-act="${a}">${esc(l)}</button>`).join('')}</div>
    <div class="grid2">
      <div class="box"><h3>${esc(t('event'))}</h3><dl>
        <dt>${esc(t('date'))}</dt><dd>${esc(fDate(r.eventDate))}</dd>
        <dt>${esc(t('time'))}</dt><dd>${esc(fTime(r.startTime))} – ${esc(fTime(r.endTime))}</dd>
        <dt>${esc(t('type'))}</dt><dd>${esc(r.eventType)}</dd>
        <dt>${esc(t('place'))}</dt><dd>${esc(r.locationType)}</dd>
        <dt>${esc(t('address'))}</dt><dd>${esc(addr)}</dd>
        <dt>${esc(t('guests'))}</dt><dd>${esc(r.guests)}</dd>
        <dt>${esc(t('budget'))}</dt><dd>${esc(money(r.budget))}${r.quote ? ` · Quote ${esc(money(r.quote))}` : ''}</dd>
      </dl></div>
      <div class="box"><h3>${esc(t('client'))}</h3><dl>
        <dt>Tel</dt><dd>${esc(r.phone)}</dd><dt>Email</dt><dd>${esc(r.email)}</dd></dl>
        <div class="contact"><a href="sms:${esc((r.phone || '').replace(/[^\d+]/g, ''))}">${esc(t('a_text'))}</a><a href="tel:${esc((r.phone || '').replace(/[^\d+]/g, ''))}">${esc(t('a_call'))}</a><a href="mailto:${esc(r.email)}">${esc(t('a_email'))}</a></div>
      </div>
      <div class="box"><h3>${esc(t('needs'))}</h3><ul class="sel">${selLines(s).map(([k, v]) => `<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join('')}</ul>
        ${s.generator && s.generator.needsRecommendation ? `<p class="flag">${esc(t('genUnsure'))}</p>` : ''}</div>
      <div class="box"><h3>${esc(t('notes'))}</h3><p>${esc(r.notes || '—')}</p>
        <p class="hint">${(s.decorations && s.decorations.photos) || r.inspiration ? `${(s.decorations && s.decorations.photos) || r.inspiration} ${esc(t('photos'))} · ` : ''}${r.attachments ? `${r.attachments} ${esc(t('files'))}` : ''}</p></div>
    </div>
    <div class="box" style="margin-top:14px"><h3>${esc(t('history'))}</h3><ol class="timeline">${r.timeline.slice().reverse().map(e => `<li><time>${esc(fWhen(e.at))}</time>${esc(tlText(e))}</li>`).join('')}</ol></div>`;
}
function selectReq(ref, scroll) {
  current = ref; renderList(); renderDetail();
  if (scroll && matchMedia('(max-width: 959px)').matches) $('#detail').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------------- dialogs & actions ---------------- */
function dialog(title, body, okLabel) {
  return new Promise(res => {
    const d = $('#dlg'); $('#dlgTitle').textContent = title; $('#dlgBody').innerHTML = body; $('#dlgOk').textContent = okLabel;
    d.returnValue = ''; d.showModal();
    d.addEventListener('close', () => res(d.returnValue === 'ok' ? d : null), { once: true });
  });
}
async function act(a) {
  const r = byRef(current); if (!r) return;
  if (a === 'ai') { openTab('assistant'); aiAsk(lang === 'es' ? `estimar ${r.ref}` : `estimate ${r.ref}`); return; }
  if (a === 'quote') {
    const est = estimate(r).total, dep = Math.round(est * 0.3 / 10) * 10;
    const d = await dialog(t('q_title'), `<label>${esc(t('q_amount'))}<input type="number" id="qAmt" value="${r.quote || est}" min="1"></label>
      <label>${esc(t('q_dep'))}<input type="number" id="qDep" value="${r.deposit || dep}" min="0"></label>
      <p><b>${esc(t('q_msg'))}</b></p><div class="pre" id="qPre"></div>`, t('ok_send'));
    if (!d) return;
    const total = Number($('#qAmt').value) || est, deposit = Number($('#qDep').value) || dep;
    update(r, { status: 'quoted', quote: total, deposit }, { key: 'tl_quote', v: { total, dep: deposit } });
    toast(t('toast_demo'));
  }
  if (a === 'contract') { if (!await dialog(t('c_title'), `<p>${esc(t('c_body'))}</p>`, t('ok_send'))) return; update(r, { status: 'contract' }, { key: 'tl_contract' }); toast(t('toast_demo')); }
  if (a === 'signed') { update(r, { status: 'signed' }, { key: 'tl_signed' }); }
  if (a === 'deposit') { if (!await dialog(t('d_title'), `<p>${esc(fill(t('d_body'), { dep: Number(r.deposit || 0).toLocaleString('en-US') }))}</p><div class="pre">https://buy.stripe.com/demo-sky-party</div>`, t('ok_send'))) return; update(r, { status: 'deposit' }, { key: 'tl_deposit', v: { dep: r.deposit } }); toast(t('toast_demo')); }
  if (a === 'paid') { update(r, { status: 'booked' }, { key: 'tl_paid', v: { dep: r.deposit } }); }
  if (a === 'cancel') { if (!await dialog(t('x_title'), `<p>${esc(t('x_body'))}</p>`, t('x_ok'))) return; update(r, { status: 'cancelled' }, { key: 'tl_cancel' }); }
  renderAll();
}
document.addEventListener('input', e => {
  if (e.target.id === 'qAmt' || e.target.id === 'qDep') {
    const r = byRef(current);
    $('#qPre').textContent = fill(t('q_sms'), { name: (r.name || '').split(' ')[0], date: fDate(r.eventDate, false), total: Number($('#qAmt').value || 0).toLocaleString('en-US'), dep: Number($('#qDep').value || 0).toLocaleString('en-US') });
  }
});
new MutationObserver(() => { if ($('#qAmt')) $('#qAmt').dispatchEvent(new Event('input', { bubbles: true })); }).observe($('#dlgBody'), { childList: true });

/* ---------------- calendar ---------------- */
let calMonth = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })(), calSel = dISO(new Date());
function renderCal() {
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  $('#calTitle').textContent = calMonth.toLocaleDateString(loc(), { month: 'long', year: 'numeric' });
  const first = new Date(y, m, 1), start = new Date(y, m, 1 - first.getDay());
  const dows = [...Array(7)].map((_, i) => new Date(2026, 10, 1 + i).toLocaleDateString(loc(), { weekday: 'short' }));
  let html = dows.map(d => `<div class="dow">${esc(d)}</div>`).join('');
  const today = dISO(new Date());
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), iso = dISO(d);
    const evs = REQ.filter(r => active(r) && r.status !== 'new' && r.eventDate === iso);
    const cls = ['cell', d.getMonth() !== m ? 'out' : '', iso === today ? 'today' : '', iso === calSel ? 'sel' : '', state.blocked.includes(iso) ? 'blocked' : ''].join(' ');
    html += `<button type="button" class="${cls}" data-day="${iso}"><span class="n">${d.getDate()}</span>${evs.map(r => `<span class="ev ${r.status === 'booked' ? 'booked' : 'pending'}">${esc(fTime(r.startTime))} ${esc(r.name.split(' ')[0])}</span>`).join('')}</button>`;
    if (i === 34 && new Date(start.getFullYear(), start.getMonth(), start.getDate() + 35).getMonth() !== m) break;
  }
  $('#cal').innerHTML = html;
  renderDay();
}
function renderDay() {
  const evs = REQ.filter(r => active(r) && r.eventDate === calSel && r.status !== 'new');
  const blocked = state.blocked.includes(calSel);
  $('#day').innerHTML = `<h3>${esc(fDate(calSel))}</h3>
    ${blocked ? `<p class="flag">${esc(t('dayBlocked'))}</p>` : ''}
    ${evs.length ? `<ul>${evs.map(r => `<li><a href="#" data-open="${r.ref}">${esc(fTime(r.startTime))}–${esc(fTime(r.endTime))} · ${esc(r.name)} · ${esc(t('st')[r.status])}</a></li>`).join('')}</ul>` : `<p>${esc(t('noEvents'))}</p>`}
    <p><button type="button" class="btn btn-sm btn-ghost" id="blockBtn">${esc(blocked ? t('unblockDay') : t('blockDay'))}</button></p>`;
}

/* ---------------- inventory ---------------- */
function usedOn(iso) {
  const u = {};
  REQ.filter(r => active(r) && r.status !== 'new' && r.eventDate === iso).forEach(r => { for (const [k, v] of Object.entries(usage(r))) u[k] = (u[k] || 0) + v; });
  return u;
}
const ownOf = it => state.own[it.key] ?? it.own;
function renderInv() {
  const iso = $('#invDate').value || calSel, used = usedOn(iso);
  $('#inv').innerHTML = `<thead><tr><th>${esc(t('invItem'))}</th><th>${esc(t('invOwn'))}</th><th>${esc(t('invUsed'))}</th><th>${esc(t('invFree'))}</th></tr></thead><tbody>` +
    INVENTORY.map(it => {
      const own = ownOf(it), u = Math.min(own, used[it.key] || 0), free = Math.max(0, own - (used[it.key] || 0)), pct = own ? (free / own) * 100 : 0;
      return `<tr><td>${esc(it[lang])}</td><td><input type="number" min="0" value="${own}" data-own="${it.key}" aria-label="${esc(it[lang])}"></td><td class="num">${u}</td>
        <td><div style="display:flex;gap:10px;align-items:center"><b>${free}</b><div class="bar ${free === 0 ? 'none' : pct < 34 ? 'low' : ''}"><i style="width:${pct}%"></i></div></div></td></tr>`;
    }).join('') + '</tbody>';
}

/* ---------------- price list ---------------- */
function itemName(k) {
  if (k === 'bullHour') return t('sel').bull;
  const it = INVENTORY.find(i => i.key === k); return it ? it[lang] : k;
}
function renderPrices() {
  const unit = k => k === 'bullHour' ? t('perHour') : k.startsWith('tent') || k.startsWith('jump') ? '' : t('each');
  $('#priceList').innerHTML = PRICE_GROUPS.map(([g, keys]) => `<div class="box pg"><h3>${esc(t(g))}</h3>${keys.map(k => `
      <label class="pr-row"><span>${esc(itemName(k))}</span><span class="pr-in">$<input type="number" min="0" step="1" value="${price(k)}" data-price="${k}" aria-label="${esc(itemName(k))}"> <small>${esc(unit(k))}</small></span></label>`).join('')}</div>`).join('') +
    `<div class="box pg"><h3>${esc(t('pg_extra'))}</h3>${[t('sel').generator, t('delivery'), t('sel').decorations].map(n => `<p class="pr-row"><span>${esc(n.charAt(0).toUpperCase() + n.slice(1))}</span><small>${esc(t('perEvent'))}</small></p>`).join('')}
      <p><button type="button" class="btn btn-sm btn-ghost" id="resetPrices">${esc(t('resetPrices'))}</button></p></div>`;
}
$('#priceList').addEventListener('change', e => { const k = e.target.dataset.price; if (!k) return; state.prices[k] = Math.max(0, Number(e.target.value) || 0); save(); toast(t('saved')); });
$('#priceList').addEventListener('click', e => { if (e.target.id === 'resetPrices') { state.prices = {}; save(); renderPrices(); } });

/* ---------------- assistant ---------------- */
function estimate(r) {
  const s = r.selections || {}, rows = [], P = new Proxy(PRICES, { get: (o, k) => price(k) }), add = (label, amount) => { if (amount) rows.push([label, amount]); };
  const L = t('sel');
  for (const [k, n] of Object.entries(usage(r))) {
    if (k === 'bull') { const h = Math.max(P.bullMin, Number(s.bull.hours) || P.bullMin); add(`${L.bull} (${h} ${t('hours')})`, P.bullHour * h); continue; }
    const it = INVENTORY.find(i => i.key === k); if (!it || !P[k]) continue;
    add(`${it[lang]} × ${n}`, P[k] * n);
  }
  const extra = [];
  if (s.decorations) extra.push(L.decorations);
  if (usage(r).generator) extra.push(L.generator);
  extra.push(t('delivery'));
  rows.extra = extra;
  const total = rows.reduce((a, [, v]) => a + v, 0);
  return { rows, total, extra: rows.extra };
}
function aiSay(html, me) {
  const m = document.createElement('div'); m.className = 'msg ' + (me ? 'me' : 'ai'); m.innerHTML = html;
  $('#aiLog').append(m); $('#aiLog').scrollTop = $('#aiLog').scrollHeight;
}
const MONTHS = { jan: 0, ene: 0, feb: 1, mar: 2, apr: 3, abr: 3, may: 4, jun: 5, jul: 6, aug: 7, ago: 7, sep: 8, oct: 9, nov: 10, dec: 11, dic: 11 };
function findDate(q) {
  const now = new Date();
  if (/saturday|s[aá]bado/i.test(q)) { const d = new Date(now); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); return dISO(d); }
  let m = q.match(/(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0];
  m = q.match(/([a-zá]{3})[a-zé]*\.?\s+(\d{1,2})/i) || q.match(/(\d{1,2})\s+(?:de\s+)?([a-zá]{3})/i);
  if (m) { const [mon, day] = isNaN(m[1]) ? [m[1], m[2]] : [m[2], m[1]]; const mi = MONTHS[mon.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').slice(0, 3)];
    if (mi !== undefined) { let y = now.getFullYear(); if (mi < now.getMonth()) y++; return dISO(new Date(y, mi, Number(day))); } }
  return null;
}
function aiAsk(q) {
  aiSay(esc(q), true);
  setTimeout(() => {
    const ref = (q.match(/SKYP-\d{4}/i) || [])[0];
    if (ref || /estim/i.test(q)) {
      const r = ref ? byRef(ref.toUpperCase()) : REQ.find(x => x.status === 'new') || REQ[0];
      if (!r) return aiSay(esc(t('ai_help')));
      const e = estimate(r), dep = Math.round(e.total * 0.3 / 10) * 10;
      aiSay(`${esc(fill(t('ai_est'), { ref: r.ref, name: r.name, date: fDate(r.eventDate, false) }))}<table>${e.rows.map(([l, v]) => `<tr><td>${esc(l)}</td><td>${money(v)}</td></tr>`).join('')}
        <tr><td><b>${esc(t('ai_total'))}</b></td><td>${money(e.total)}</td></tr><tr><td>${esc(t('ai_dep'))}</td><td>${money(dep)}</td></tr><tr><td>${esc(t('ai_budget'))}</td><td>${money(r.budget)}</td></tr></table><small>${esc(t('sample'))}: ${esc(e.extra.join(', '))}</small>`);
      return;
    }
    if (/weekend|fin de semana|booked|reservad/i.test(q)) {
      const now = new Date(), sat = new Date(now); sat.setDate(now.getDate() + ((6 - now.getDay() + 7) % 7));
      const fri = new Date(sat); fri.setDate(sat.getDate() - 1); const sun = new Date(sat); sun.setDate(sat.getDate() + 1);
      const a = dISO(fri), b = dISO(sun);
      const evs = REQ.filter(r => active(r) && r.status !== 'new' && r.eventDate >= a && r.eventDate <= b).sort((x, y) => x.eventDate.localeCompare(y.eventDate));
      if (!evs.length) return aiSay(esc(fill(t('ai_weekNone'), { a: fDate(a, false), b: fDate(b, false) })));
      aiSay(`${esc(fill(t('ai_week'), { a: fDate(a, false), b: fDate(b, false) }))}\n${evs.map(r => `• ${esc(fDate(r.eventDate, false))} ${esc(fTime(r.startTime))} — ${esc(r.name)} (${esc(t('st')[r.status])})`).join('\n')}`);
      return;
    }
    const iso = findDate(q);
    if (iso) {
      if (state.blocked.includes(iso)) return aiSay(esc(fill(t('ai_blocked'), { date: fDate(iso) })));
      const n = REQ.filter(r => active(r) && r.status !== 'new' && r.eventDate === iso).length;
      const used = usedOn(iso);
      const freeList = ['bull', 'jump-13x13', 'tent-20x20', 'chairs'].map(k => { const it = INVENTORY.find(i => i.key === k); return `${it[lang]}: ${Math.max(0, ownOf(it) - (used[k] || 0))}`; }).join(', ');
      aiSay(esc(n ? fill(t('ai_free'), { date: fDate(iso), n }) : fill(t('ai_freeYes'), { date: fDate(iso) })) + '\n' + esc(fill(t('ai_inv'), { list: freeList })));
      return;
    }
    aiSay(esc(t('ai_help')));
  }, 450);
}
function renderAiQuick() {
  $('#aiQuick').innerHTML = ['ai_q1', 'ai_q2', 'ai_q3'].map(k => `<button type="button" data-q="${k}">${esc(t(k))}</button>`).join('');
}

/* ---------------- shell ---------------- */
function applyLang() {
  document.documentElement.lang = lang;
  $$('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  $$('[data-tp]').forEach(el => { el.placeholder = t(el.dataset.tp); });
  $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  store.set('sp-panel-lang', lang);
}
function renderAll() { renderStats(); renderFilters(); renderList(); renderDetail(); renderCal(); renderInv(); renderPrices(); renderAiQuick(); }
function openTab(name) {
  $$('.tabs [role=tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
  $$('.tab').forEach(s => { s.hidden = s.id !== 'tab-' + name; });
}

$$('.lang button').forEach(b => b.addEventListener('click', () => { lang = b.dataset.lang; applyLang(); renderAll(); }));
$('#enterDemo').addEventListener('click', () => { sessionStorage.setItem('sp-panel-in', '1'); start(); });
$('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) openTab(b.dataset.tab); });
$('#q').addEventListener('input', renderList);
$('#filters').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { filter = b.dataset.f; renderFilters(); renderList(); } });
$('#list').addEventListener('click', e => {
  if (e.target.closest('#resetDemo')) { localStorage.removeItem('sp-panel-state'); state = { changes: {}, blocked: [], own: {}, prices: state.prices }; REQ = loadRequests(); current = REQ[0]?.ref; renderAll(); toast(t('resetDone')); return; }
  const b = e.target.closest('[data-ref]'); if (b) selectReq(b.dataset.ref, true);
});
$('#detail').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act(b.dataset.act); });
$('#calPrev').addEventListener('click', () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); renderCal(); });
$('#calNext').addEventListener('click', () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); renderCal(); });
$('#cal').addEventListener('click', e => { const c = e.target.closest('[data-day]'); if (c) { calSel = c.dataset.day; $('#invDate').value = calSel; renderCal(); renderInv(); } });
$('#day').addEventListener('click', e => {
  if (e.target.id === 'blockBtn') { const i = state.blocked.indexOf(calSel); if (i >= 0) state.blocked.splice(i, 1); else state.blocked.push(calSel); save(); renderCal(); return; }
  const a = e.target.closest('[data-open]'); if (a) { e.preventDefault(); openTab('requests'); filter = 'all'; renderFilters(); selectReq(a.dataset.open, true); }
});
$('#invDate').addEventListener('change', renderInv);
$('#inv').addEventListener('change', e => { const k = e.target.dataset.own; if (k) { state.own[k] = Math.max(0, Number(e.target.value) || 0); save(); renderInv(); } });
$('#aiForm').addEventListener('submit', e => { e.preventDefault(); const q = $('#aiInput').value.trim(); if (q) { $('#aiInput').value = ''; aiAsk(q); } });
$('#aiQuick').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) aiAsk(t(b.dataset.q)); });

function start() {
  $('#login').hidden = true; $('#app').hidden = false;
  REQ = loadRequests();
  current = REQ.find(r => r.status === 'new')?.ref || REQ[0]?.ref;
  calSel = REQ.find(r => r.status === 'booked' && r.eventDate >= dISO(new Date()))?.eventDate || dISO(new Date());
  calMonth = new Date(pDate(calSel).getFullYear(), pDate(calSel).getMonth(), 1);
  $('#invDate').value = calSel;
  renderAll();
  if (!$('#aiLog').children.length) aiSay(esc(t('ai_hi')));
}
applyLang();
if (sessionStorage.getItem('sp-panel-in')) start();
