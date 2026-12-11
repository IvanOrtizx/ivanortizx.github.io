// Sky Party owner panel (demo for Aurelia). Sample data lives in this file and
// changes are kept in this browser. Requests sent from the website's form in this
// same browser (preview mode) show up here too.
import { quoteDoc, contractDoc, messages, totals, money, downloadPdf, pdfDataUri } from './docs.js?v=5';
import { createAgent, parseItems } from './agent.js?v=5';
import { CONFIG } from '../js/config.js?v=13';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } }
};

/* ---------------- icons ---------------- */
const IC = {
  home: '<path d="M3 11 12 3l9 8v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  requests: '<path d="M4 4h16v12H8l-4 4z"/><path d="M8 9h8M8 12h5" stroke="#fff" stroke-width="2" fill="none"/>',
  quick: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18" stroke="#fff" stroke-width="2"/><path d="M8 3v4M16 3v4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  inventory: '<path d="M3 7 12 3l9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10" stroke="#fff" stroke-width="1.6" fill="none"/>',
  prices: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.8" fill="#fff"/>',
  assistant: '<path d="M12 2l2.2 5.6L20 10l-5.8 2.4L12 18l-2.2-5.6L4 10l5.8-2.4z"/><circle cx="19" cy="19" r="2.4"/>'
};
const icon = (k, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${IC[k]}</svg>`;
const TABS = [['home', 'tabHome'], ['requests', 'tabRequests'], ['quick', 'tabQuick'], ['calendar', 'tabCalendar'], ['inventory', 'tabInventory'], ['prices', 'tabPrices'], ['assistant', 'tabAssistant']];

/* ---------------- text ---------------- */
const T = {
  en: {
    demoTag: 'Demo', guideMode: 'Guide mode', loginH: 'Welcome back, Aurelia', loginP: 'This is a demo of your private panel. In the real version you sign in with your own password.',
    enterDemo: 'Open my panel', send: 'Send',
    pw: 'Password', signIn: 'Sign in', newPwP: 'Choose your own password (at least 8 characters). You will use it every time you open your panel.', newPw: 'New password', newPw2: 'Repeat the new password', savePw: 'Save my password',
    e_password: 'That password is not right. Try again.', e_locked: 'Too many tries. Wait 10 minutes and try again.', e_short: 'Use at least 8 characters.', e_same: 'Choose a password different from the first one.', e_match: 'The two passwords are not the same.', e_net: 'Could not connect. Check your internet and try again.',
    seeDemo: 'See the demo with sample clients', logout: 'Sign out', refresh: 'Refresh', loading: 'Loading...', sending: 'Sending...',
    sureBodyLive: 'It goes to {name} by email ({email}). Make sure everything is right.', smsSoon: 'Texts start when the text message provider is connected.',
    signLinkPh: '[secure link to sign online]', payLinkPh: '[secure Stripe payment link]', noEmail: 'This client has no email. Add it before sending.', noStripe: 'Stripe is not connected yet.',
    sentLive: 'Sent. The client will get it in a minute.', errSend: 'It could not be sent: {e}',
    ns_contract_live: 'The client is reading the contract. When they sign online, it changes here by itself.', ns_deposit_live: 'Waiting for the client to pay. When the payment arrives, it changes to Booked by itself.',
    b_check: 'Check for updates', b_signedPaper: 'Mark as signed (on paper)', b_paidOther: 'Mark as paid (cash or other)', b_resendContract: 'Resend contract', b_resendDeposit: 'Send a new deposit link', qqNeedEmail: 'To send it, write the client\'s email.',
    filesH: 'Photos and files', cancel: 'Cancel', save: 'Save changes', saved: 'Saved.', unsaved: 'You have changes that are not saved yet.',
    tabHome: 'Home', tabRequests: 'Requests', tabQuick: 'Quick quote', tabCalendar: 'Calendar', tabInventory: 'Inventory', tabPrices: 'Price list', tabAssistant: 'Assistant',
    search: 'Search by name, phone or reference', all: 'All', aiPh: 'Write to your assistant',
    aiNote: 'Demo: the assistant answers with simple rules and your real prices and inventory. In the final version it is a real AI that you can talk to freely.',
    st: { new: 'New', quoted: 'Quote sent', contract: 'Contract sent', signed: 'Signed', deposit: 'Deposit requested', booked: 'Booked', completed: 'Event done', reviewed: 'Review requested', cancelled: 'Cancelled' },
    steps: ['Request', 'Quote', 'Contract', 'Signed', 'Deposit', 'Booked', 'Event done', 'Review'],
    morning: 'Good morning, Aurelia', afternoon: 'Good afternoon, Aurelia', evening: 'Good evening, Aurelia',
    homeSub: 'Here is what needs your attention today.', todo: 'Your to-do list', allDone: 'All caught up. Nothing is waiting on you.', open: 'Open',
    stats: ['New requests', 'Waiting on the client', 'Booked this month', 'Events in the next 7 days'],
    shortcuts: 'Shortcuts', scQuick: 'Make a quick quote', scCal: 'See the calendar', scAsk: 'Ask your assistant',
    t_new: '{name} sent a request for {date}. Prepare the quote.', t_newS: 'Quote {name}',
    t_quoted: '{name} has the quote. When they accept, send the contract.', t_quotedS: 'Contract for {name}',
    t_contract: '{name} has not signed the contract yet.', t_contractS: '{name}: contract',
    t_signed: '{name} signed. Send the deposit link.', t_signedS: 'Deposit {name}',
    t_deposit: 'Waiting for the deposit from {name}.', t_depositS: '{name}: deposit',
    t_soon: 'Event soon: {name} on {date}.', t_soonS: '{name}: event',
    t_after: '{name}\'s event already happened. Mark it as done and ask for a review.', t_afterS: 'Review {name}',
    t_completed: 'Ask {name} for a Google review.', t_completedS: 'Review {name}',
    pick: 'Choose a request to see the details.', none: 'No requests here yet.', reset: 'Reset demo data', resetDone: 'Demo data reset.',
    client: 'Client', event: 'Event', needs: 'What they need', notes: 'Notes and files', history: 'History', quoteBox: 'Quote',
    date: 'Date', time: 'Time', type: 'Type', place: 'Location', address: 'Address', guests: 'Guests', budget: 'Budget', received: 'Received',
    a_text: 'Text', a_call: 'Call', a_email: 'Email', photos: 'inspiration photos', files: 'attachments',
    nextStep: 'Next step', ns_new: 'Prepare the quote. The items and prices are already filled in for you to check.', ns_quoted: 'Wait for the client to accept the quote. Then prepare the contract.',
    ns_contract: 'The client is reading the contract. When they sign, it changes here by itself.', ns_signed: 'The client signed. Send the deposit link so they can pay and reserve the date.',
    ns_deposit: 'Waiting for the deposit. When it arrives it is marked automatically; in the demo, mark it yourself.', ns_booked: 'Everything is ready. After the event, mark it as done.',
    ns_completed: 'Send a thank-you and ask for a Google review. It also invites them to book again.', ns_reviewed: 'All done with this client. Great job!', ns_cancelled: 'This request was cancelled.',
    b_quote: 'Prepare quote', b_requote: 'Change and resend quote', b_contract: 'Prepare contract', b_signed: 'Mark as signed (demo)', b_deposit: 'Send deposit link',
    b_paid: 'Mark deposit received (demo)', b_done: 'Mark event as done', b_review: 'Send thank-you and review request', b_cancel: 'Cancel request', b_viewQuote: 'View quote PDF', b_viewContract: 'View contract',
    tl_new: 'Request received from the website. The client got a confirmation by email. You got a notification by email.',
    tl_quote: 'Quote of {total} approved by you and sent by email (with PDF) and text.', tl_contract: 'Rental agreement sent by email and text to sign online.', tl_signed: 'The client signed the rental agreement.',
    tl_deposit: 'Deposit link for {dep} sent by email and text.', tl_paid: 'Deposit of {dep} received. Event booked.', tl_done: 'Event marked as done.', tl_review: 'Thank-you message and Google review request sent.', tl_cancel: 'Request cancelled.',
    sentDemo: 'Sent (demo). In the real version the client receives it right away.',
    fq: 'Prepare quote', fc: 'Prepare contract', fd: 'Send deposit link', fr: 'Thank-you and review',
    sEdit: 'Edit', sPreview: 'Preview', sSend: 'Send', sReview: 'Review',
    item: 'Item', qty: 'Qty', price: 'Price', amount: 'Amount', addLine: 'Add an item', customLine: 'Other (write it)', discount: 'Discount', deposit: 'Deposit', note: 'Note for the client (optional)',
    subtotal: 'Subtotal', total: 'Total', balance: 'Balance', setPrice: 'Set a price', hoursMin: 'Bull: 3-hour minimum',
    toPreview: 'Preview', back: 'Back', approve: 'Approve and send', download: 'Download PDF', making: 'Making the PDF...',
    emailGets: 'Email the client will get', smsGets: 'Text message', attached: 'Attached',
    sureQ: 'Are you sure you want to send this quote?', sureC: 'Are you sure you want to send this contract?', sureD: 'Are you sure you want to send the deposit link?', sureR: 'Send the thank-you message?',
    sureBody: 'It goes to {name} by email ({email}) and text ({phone}). Make sure everything is right.', yesSend: 'Yes, send it',
    depDue: 'Deposit due by', special: 'Special conditions (optional)', termsNote: 'The terms are a template. Review them before using the contract with real clients.',
    reviewLink: 'Your Google review link', reviewHint: 'Paste the link from your Google Business profile. In the demo we use a sample link.',
    markPaidQ: 'Mark the deposit as received?', markPaidB: 'The event will be booked and the client will get a confirmation.', markSignedQ: 'Mark the contract as signed?', markSignedB: 'In the real version this happens by itself when the client signs online.',
    doneQ: 'Mark this event as done?', doneB: 'Next you can send a thank-you message and ask for a Google review.',
    cancelQ: 'Cancel this request?', cancelB: 'The request moves to Cancelled and its items are free again for that date.', yes: 'Yes', confirm: 'Confirm',
    legBusy: 'Has events', legOut: 'Some items sold out', legFull: 'No inventory left', legClosed: 'Closed by you',
    dayEvents: 'Events this day', noEvents: 'No events this day.', dayStock: 'Inventory left this day', soldOut: 'Sold out', closeDay: 'Close this day (no rentals)', openDay: 'Open this day again',
    dayFull: 'No inventory left this day.', dayClosed: 'You closed this day.', dayNote: 'A day is only full when there is no inventory left. Having an event does not block the day.',
    invDate: 'Availability for', invItem: 'Item', invOwn: 'You own', invUsed: 'In use that day', invFree: 'Free',
    addItem: 'Add item', addItemT: 'Add a new item to your inventory', iName: 'Name', iNameEs: 'Name in Spanish (optional)', iQty: 'How many you have', iPrice: 'Price (USD)', iUnit: 'Charged', uEach: 'each', uHour: 'per hour', uEvent: 'per event',
    added: 'Item added and saved.', removeItem: 'Remove', removeQ: 'Remove this item?', removeB: 'It will no longer appear in your inventory, quotes or price list.',
    prHint: 'Your private price list. It is not shown on the website. Quotes and the assistant use these prices.', prRules: 'Rules for quotes',
    prR1: 'Mechanical bull: 3-hour minimum. Travel fee when the event is outside the local service area.', prR2: 'Generator: additional charge. Required for salons and event venues. For homes, it depends on the electrical setup.',
    prR3: 'Prices are current starting prices. Location, travel distance, generator, delivery and setup can add charges.', perEvent: 'Set per event', perHour: 'per hour', each: 'each', restore: 'Restore original prices',
    qqTitle: 'Quick quote', qqSub: 'For clients who call or come to your shop.', qqClient: 'Client name', qqPhone: 'Phone', qqEmail: 'Email (optional)', qqDate: 'Event date', qqPlace: 'Location type',
    qqAsk: 'Tell your assistant what they need', qqAskPh: 'Example: 20x20 tent, 10 round tables, 80 chairs, bull 4 hours', qqBuild: 'Build it', qqBuilt: 'Done. Check the items and the prices.', qqNoItems: 'I did not recognize any item. Try "10 round tables, 80 chairs".',
    qqSend: 'Send to client', qqNew: 'Start a new one', qqNeedName: 'Write the client\'s name first.', qqNeedContact: 'To send it, write a phone or an email.',
    places: ['Private residence / backyard', 'Public park', 'Salon / event venue', 'Other'],
    gTitle: { home: 'Your home page', requests: 'Requests from your website', quick: 'Quick quotes', calendar: 'Your calendar', inventory: 'Your inventory', prices: 'Your price list', assistant: 'Your assistant' },
    gSteps: {
      home: ['Every morning, start here.', 'The to-do list shows what is waiting on you, the most urgent first.', 'Tap "Open" to go straight to that client.'],
      requests: ['Every request from your website lands here.', 'Choose a client to see everything they asked for.', 'The yellow box tells you the next step and gives you the button to do it.'],
      quick: ['Use this when a client calls or comes to the shop.', 'Write their name and date, then tell the assistant the items and tap "Build it".', 'Check the total and download the PDF or send it.'],
      calendar: ['Each day shows the events you have.', 'A day is only full when there is no inventory left. Having an event does not block it.', 'Tap a day to see what is still available.'],
      inventory: ['How many of each item you own, and how many are free on a date.', 'Change a number and tap "Save changes".', 'Bought something new? Tap "Add item".'],
      prices: ['Your private prices. Clients never see this page.', 'Change a price and tap "Save changes".', 'Quotes and the assistant use these prices.'],
      assistant: ['Talk to your assistant like you would to a helper.', 'Ask what is pending, ask for a quote or for a recommendation.', 'Tap the yellow buttons for quick questions.']
    },
    gHide: 'Turn off guide mode', guideOff: 'Guide mode is off. You can turn it on again at the top.',
    ai_hi: 'Hi Aurelia! I am your assistant. Ask me what is pending, give me a list of items to build a quote, or ask what to rent for a number of guests.',
    aiQ: ['What is pending?', 'Quote: 20x20 tent, 10 round tables, 80 chairs', 'What do I need for 120 guests?', 'Is next Saturday free?', 'How do I send a contract?'],
    sel: { tents: 'Tent', jumpers: 'Jumper', bull: 'Mechanical bull', tables: 'Tables', chairs: 'Chairs', tablecloths: 'Tablecloths', decorations: 'Decorations', generator: 'Generator' },
    hours: 'hours', round: 'round', rect: 'rectangular', genVenue: 'Required by the venue', genUnsure: 'Not sure, wants a recommendation', jumperGen: 'generator for jumper',
    extraGen: 'Generator', extraDelivery: 'Delivery and travel', extraDecor: 'Decorations',
    tipEdit: 'Check each item and its price. Anything in pink still needs a price. You can add or remove items.',
    tipPreview: 'This is exactly what the client will get. Nothing is sent until you tap "Approve and send".',
    tipContract: 'Choose the date the deposit is due and add any special conditions. Then look at the preview.'
  },
  es: {
    demoTag: 'Demo', guideMode: 'Modo guía', loginH: 'Bienvenida, Aurelia', loginP: 'Esta es una demostración de tu panel privado. En la versión real entras con tu propia contraseña.',
    enterDemo: 'Abrir mi panel', send: 'Enviar',
    pw: 'Contraseña', signIn: 'Entrar', newPwP: 'Escoge tu propia contraseña (mínimo 8 caracteres). La usarás cada vez que abras tu panel.', newPw: 'Contraseña nueva', newPw2: 'Repite la contraseña nueva', savePw: 'Guardar mi contraseña',
    e_password: 'Esa contraseña no es correcta. Intenta de nuevo.', e_locked: 'Demasiados intentos. Espera 10 minutos e intenta de nuevo.', e_short: 'Usa mínimo 8 caracteres.', e_same: 'Escoge una contraseña diferente a la primera.', e_match: 'Las dos contraseñas no son iguales.', e_net: 'No se pudo conectar. Revisa tu internet e intenta de nuevo.',
    seeDemo: 'Ver la demo con clientes de ejemplo', logout: 'Salir', refresh: 'Actualizar', loading: 'Cargando...', sending: 'Enviando...',
    sureBodyLive: 'Le llega a {name} por correo ({email}). Revisa que todo esté bien.', smsSoon: 'Los mensajes de texto empiezan cuando se conecte el proveedor de SMS.',
    signLinkPh: '[enlace seguro para firmar en línea]', payLinkPh: '[enlace seguro de pago de Stripe]', noEmail: 'Este cliente no tiene correo. Agrégalo antes de enviar.', noStripe: 'Stripe todavía no está conectado.',
    sentLive: 'Enviado. El cliente lo recibirá en un minuto.', errSend: 'No se pudo enviar: {e}',
    ns_contract_live: 'El cliente está leyendo el contrato. Cuando firme en línea, cambia aquí solo.', ns_deposit_live: 'Esperando el pago del cliente. Cuando llegue, cambia a Reservado solo.',
    b_check: 'Revisar si hay novedades', b_signedPaper: 'Marcar como firmado (en papel)', b_paidOther: 'Marcar como pagado (efectivo u otro)', b_resendContract: 'Reenviar contrato', b_resendDeposit: 'Enviar un nuevo enlace de depósito', qqNeedEmail: 'Para enviarla, escribe el correo del cliente.',
    filesH: 'Fotos y archivos', cancel: 'Cancelar', save: 'Guardar cambios', saved: 'Guardado.', unsaved: 'Tienes cambios que todavía no se han guardado.',
    tabHome: 'Inicio', tabRequests: 'Solicitudes', tabQuick: 'Cotización rápida', tabCalendar: 'Calendario', tabInventory: 'Inventario', tabPrices: 'Lista de precios', tabAssistant: 'Asistente',
    search: 'Buscar por nombre, teléfono o referencia', all: 'Todas', aiPh: 'Escríbele a tu asistente',
    aiNote: 'Demo: el asistente responde con reglas simples y tus precios e inventario reales. En la versión final es una IA real con la que puedes hablar libremente.',
    st: { new: 'Nueva', quoted: 'Cotización enviada', contract: 'Contrato enviado', signed: 'Firmado', deposit: 'Depósito solicitado', booked: 'Reservado', completed: 'Evento realizado', reviewed: 'Reseña pedida', cancelled: 'Cancelada' },
    steps: ['Solicitud', 'Cotización', 'Contrato', 'Firmado', 'Depósito', 'Reservado', 'Realizado', 'Reseña'],
    morning: 'Buenos días, Aurelia', afternoon: 'Buenas tardes, Aurelia', evening: 'Buenas noches, Aurelia',
    homeSub: 'Esto es lo que necesita tu atención hoy.', todo: 'Tus pendientes', allDone: 'Estás al día. No hay nada esperándote.', open: 'Abrir',
    stats: ['Solicitudes nuevas', 'Esperando al cliente', 'Reservados este mes', 'Eventos próximos 7 días'],
    shortcuts: 'Accesos rápidos', scQuick: 'Hacer una cotización rápida', scCal: 'Ver el calendario', scAsk: 'Preguntarle a tu asistente',
    t_new: '{name} envió una solicitud para el {date}. Prepara la cotización.', t_newS: 'Cotizar a {name}',
    t_quoted: '{name} tiene la cotización. Cuando acepte, envía el contrato.', t_quotedS: 'Contrato de {name}',
    t_contract: '{name} todavía no ha firmado el contrato.', t_contractS: '{name}: contrato',
    t_signed: '{name} firmó. Envía el enlace del depósito.', t_signedS: 'Depósito de {name}',
    t_deposit: 'Esperando el depósito de {name}.', t_depositS: '{name}: depósito',
    t_soon: 'Evento pronto: {name} el {date}.', t_soonS: '{name}: evento',
    t_after: 'El evento de {name} ya pasó. Márcalo como realizado y pide una reseña.', t_afterS: 'Reseña de {name}',
    t_completed: 'Pídele a {name} una reseña en Google.', t_completedS: 'Reseña de {name}',
    pick: 'Escoge una solicitud para ver los detalles.', none: 'Todavía no hay solicitudes aquí.', reset: 'Reiniciar datos de demo', resetDone: 'Datos de demo reiniciados.',
    client: 'Cliente', event: 'Evento', needs: 'Lo que necesita', notes: 'Notas y archivos', history: 'Historial', quoteBox: 'Cotización',
    date: 'Fecha', time: 'Hora', type: 'Tipo', place: 'Lugar', address: 'Dirección', guests: 'Invitados', budget: 'Presupuesto', received: 'Recibida',
    a_text: 'Escribir', a_call: 'Llamar', a_email: 'Correo', photos: 'fotos de inspiración', files: 'archivos adjuntos',
    nextStep: 'Siguiente paso', ns_new: 'Prepara la cotización. Los artículos y precios ya vienen llenos para que los revises.', ns_quoted: 'Espera a que el cliente acepte la cotización. Luego prepara el contrato.',
    ns_contract: 'El cliente está leyendo el contrato. Cuando firme, cambia aquí solo.', ns_signed: 'El cliente firmó. Envíale el enlace del depósito para que pague y aparte la fecha.',
    ns_deposit: 'Esperando el depósito. Cuando llegue se marca solo; en la demo, márcalo tú.', ns_booked: 'Todo está listo. Después del evento, márcalo como realizado.',
    ns_completed: 'Envía un agradecimiento y pide una reseña en Google. También lo invita a volver a contratar.', ns_reviewed: 'Terminaste con este cliente. ¡Excelente trabajo!', ns_cancelled: 'Esta solicitud se canceló.',
    b_quote: 'Preparar cotización', b_requote: 'Cambiar y reenviar cotización', b_contract: 'Preparar contrato', b_signed: 'Marcar como firmado (demo)', b_deposit: 'Enviar enlace del depósito',
    b_paid: 'Marcar depósito recibido (demo)', b_done: 'Marcar evento como realizado', b_review: 'Enviar agradecimiento y pedir reseña', b_cancel: 'Cancelar solicitud', b_viewQuote: 'Ver PDF de la cotización', b_viewContract: 'Ver contrato',
    tl_new: 'Solicitud recibida desde la página. El cliente recibió una confirmación por correo. A ti te llegó el aviso por correo.',
    tl_quote: 'Cotización de {total} aprobada por ti y enviada por correo (con PDF) y SMS.', tl_contract: 'Contrato enviado por correo y SMS para firmar en línea.', tl_signed: 'El cliente firmó el contrato.',
    tl_deposit: 'Enlace de depósito de {dep} enviado por correo y SMS.', tl_paid: 'Depósito de {dep} recibido. Evento reservado.', tl_done: 'Evento marcado como realizado.', tl_review: 'Mensaje de agradecimiento y solicitud de reseña en Google enviados.', tl_cancel: 'Solicitud cancelada.',
    sentDemo: 'Enviado (demo). En la versión real el cliente lo recibe al instante.',
    fq: 'Preparar cotización', fc: 'Preparar contrato', fd: 'Enviar enlace del depósito', fr: 'Agradecimiento y reseña',
    sEdit: 'Editar', sPreview: 'Vista previa', sSend: 'Enviar', sReview: 'Revisar',
    item: 'Artículo', qty: 'Cant.', price: 'Precio', amount: 'Importe', addLine: 'Agregar un artículo', customLine: 'Otro (escríbelo)', discount: 'Descuento', deposit: 'Depósito', note: 'Nota para el cliente (opcional)',
    subtotal: 'Subtotal', total: 'Total', balance: 'Saldo', setPrice: 'Pon un precio', hoursMin: 'Toro: mínimo 3 horas',
    toPreview: 'Vista previa', back: 'Atrás', approve: 'Aprobar y enviar', download: 'Descargar PDF', making: 'Creando el PDF...',
    emailGets: 'Correo que recibirá el cliente', smsGets: 'Mensaje de texto', attached: 'Adjunto',
    sureQ: '¿Estás segura de enviar esta cotización?', sureC: '¿Estás segura de enviar este contrato?', sureD: '¿Estás segura de enviar el enlace del depósito?', sureR: '¿Enviar el mensaje de agradecimiento?',
    sureBody: 'Le llega a {name} por correo ({email}) y por mensaje de texto ({phone}). Revisa que todo esté bien.', yesSend: 'Sí, enviar',
    depDue: 'Depósito a pagar antes del', special: 'Condiciones especiales (opcional)', termsNote: 'Las condiciones son una plantilla. Revísalas antes de usar el contrato con clientes reales.',
    reviewLink: 'Tu enlace de reseñas de Google', reviewHint: 'Pega el enlace de tu perfil de Google Business. En la demo usamos un enlace de ejemplo.',
    markPaidQ: '¿Marcar el depósito como recibido?', markPaidB: 'El evento quedará reservado y el cliente recibirá una confirmación.', markSignedQ: '¿Marcar el contrato como firmado?', markSignedB: 'En la versión real esto pasa solo cuando el cliente firma en línea.',
    doneQ: '¿Marcar este evento como realizado?', doneB: 'Después puedes enviar un mensaje de agradecimiento y pedir una reseña en Google.',
    cancelQ: '¿Cancelar esta solicitud?', cancelB: 'La solicitud pasa a Cancelada y sus artículos quedan libres para esa fecha.', yes: 'Sí', confirm: 'Confirmar',
    legBusy: 'Tiene eventos', legOut: 'Algunos artículos agotados', legFull: 'Sin inventario', legClosed: 'Cerrado por ti',
    dayEvents: 'Eventos de este día', noEvents: 'No hay eventos este día.', dayStock: 'Inventario disponible este día', soldOut: 'Agotado', closeDay: 'Cerrar este día (sin alquileres)', openDay: 'Volver a abrir este día',
    dayFull: 'No queda inventario este día.', dayClosed: 'Cerraste este día.', dayNote: 'Un día solo queda lleno cuando no queda inventario. Tener un evento no bloquea el día.',
    invDate: 'Disponibilidad para el', invItem: 'Artículo', invOwn: 'Tienes', invUsed: 'En uso ese día', invFree: 'Libres',
    addItem: 'Agregar artículo', addItemT: 'Agregar un artículo nuevo al inventario', iName: 'Nombre', iNameEs: 'Nombre en inglés (opcional)', iQty: 'Cuántos tienes', iPrice: 'Precio (USD)', iUnit: 'Se cobra', uEach: 'c/u', uHour: 'por hora', uEvent: 'por evento',
    added: 'Artículo agregado y guardado.', removeItem: 'Quitar', removeQ: '¿Quitar este artículo?', removeB: 'Ya no aparecerá en tu inventario, cotizaciones ni lista de precios.',
    prHint: 'Tu lista de precios privada. No se muestra en la página. Las cotizaciones y el asistente usan estos precios.', prRules: 'Reglas para cotizar',
    prR1: 'Toro mecánico: mínimo 3 horas. Cargo por viaje cuando el evento es fuera del área de servicio local.', prR2: 'Generador: cargo adicional. Obligatorio en salones y lugares de eventos. En casas, depende de la instalación eléctrica.',
    prR3: 'Los precios son precios iniciales actuales. El lugar, la distancia, el generador, la entrega y el montaje pueden sumar cargos.', perEvent: 'Según el evento', perHour: 'por hora', each: 'c/u', restore: 'Restaurar precios originales',
    qqTitle: 'Cotización rápida', qqSub: 'Para clientes que llaman o llegan a tu local.', qqClient: 'Nombre del cliente', qqPhone: 'Teléfono', qqEmail: 'Correo (opcional)', qqDate: 'Fecha del evento', qqPlace: 'Tipo de lugar',
    qqAsk: 'Dile a tu asistente qué necesita', qqAskPh: 'Ejemplo: carpa 20x20, 10 mesas redondas, 80 sillas, toro 4 horas', qqBuild: 'Armarla', qqBuilt: 'Listo. Revisa los artículos y los precios.', qqNoItems: 'No reconocí ningún artículo. Prueba "10 mesas redondas, 80 sillas".',
    qqSend: 'Enviar al cliente', qqNew: 'Empezar otra', qqNeedName: 'Primero escribe el nombre del cliente.', qqNeedContact: 'Para enviarla, escribe un teléfono o un correo.',
    places: ['Casa / patio', 'Parque público', 'Salón / lugar de eventos', 'Otro'],
    gTitle: { home: 'Tu página de inicio', requests: 'Solicitudes de tu página web', quick: 'Cotizaciones rápidas', calendar: 'Tu calendario', inventory: 'Tu inventario', prices: 'Tu lista de precios', assistant: 'Tu asistente' },
    gSteps: {
      home: ['Cada mañana, empieza aquí.', 'La lista de pendientes muestra lo que te espera, lo más urgente primero.', 'Toca "Abrir" para ir directo a ese cliente.'],
      requests: ['Aquí llega cada solicitud de tu página web.', 'Escoge un cliente para ver todo lo que pidió.', 'El cuadro amarillo te dice el siguiente paso y te da el botón para hacerlo.'],
      quick: ['Úsala cuando un cliente llama o llega al local.', 'Escribe su nombre y la fecha, dile al asistente los artículos y toca "Armarla".', 'Revisa el total y descarga el PDF o envíalo.'],
      calendar: ['Cada día muestra los eventos que tienes.', 'Un día solo queda lleno cuando no queda inventario. Tener un evento no lo bloquea.', 'Toca un día para ver qué sigue disponible.'],
      inventory: ['Cuántos tienes de cada artículo y cuántos quedan libres en una fecha.', 'Cambia un número y toca "Guardar cambios".', '¿Compraste algo nuevo? Toca "Agregar artículo".'],
      prices: ['Tus precios privados. Los clientes nunca ven esta página.', 'Cambia un precio y toca "Guardar cambios".', 'Las cotizaciones y el asistente usan estos precios.'],
      assistant: ['Háblale a tu asistente como a un ayudante.', 'Pregúntale qué tienes pendiente, pídele una cotización o una recomendación.', 'Toca los botones amarillos para preguntas rápidas.']
    },
    gHide: 'Apagar modo guía', guideOff: 'El modo guía está apagado. Puedes volver a encenderlo arriba.',
    ai_hi: '¡Hola Aurelia! Soy tu asistente. Pregúntame qué tienes pendiente, dame una lista de artículos para armar una cotización o pregúntame qué alquilar según los invitados.',
    aiQ: ['¿Qué tengo pendiente?', 'Cotiza: carpa 20x20, 10 mesas redondas, 80 sillas', '¿Qué necesito para 120 invitados?', '¿Está libre el próximo sábado?', '¿Cómo envío un contrato?'],
    sel: { tents: 'Carpa', jumpers: 'Brincolín', bull: 'Toro mecánico', tables: 'Mesas', chairs: 'Sillas', tablecloths: 'Manteles', decorations: 'Decoración', generator: 'Generador' },
    hours: 'horas', round: 'redondas', rect: 'rectangulares', genVenue: 'Lo exige el lugar', genUnsure: 'No está seguro, quiere recomendación', jumperGen: 'generador para el brincolín',
    extraGen: 'Generador', extraDelivery: 'Entrega y viaje', extraDecor: 'Decoración',
    tipEdit: 'Revisa cada artículo y su precio. Lo que esté en rosado todavía necesita precio. Puedes agregar o quitar artículos.',
    tipPreview: 'Esto es exactamente lo que recibirá el cliente. No se envía nada hasta que toques "Aprobar y enviar".',
    tipContract: 'Escoge la fecha límite del depósito y agrega condiciones especiales si hay. Luego mira la vista previa.'
  }
};
let lang = store.get('sp-panel-lang', (navigator.language || '').startsWith('es') ? 'es' : 'en');
const t = k => (T[lang][k] ?? T.en[k] ?? k);
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');

/* ---------------- catalog, prices, inventory ---------------- */
const BASE_ITEMS = [
  { key: 'tent-12x20', en: 'Tent 12 × 20 ft', es: 'Carpa 12 × 20 ft', own: 2, price: 150, unit: 'each' },
  { key: 'tent-20x20', en: 'Tent 20 × 20 ft', es: 'Carpa 20 × 20 ft', own: 3, price: 160, unit: 'each' },
  { key: 'tent-20x30', en: 'Tent 20 × 30 ft', es: 'Carpa 20 × 30 ft', own: 2, price: 180, unit: 'each' },
  { key: 'tent-20x40', en: 'Tent 20 × 40 ft', es: 'Carpa 20 × 40 ft', own: 2, price: 200, unit: 'each' },
  { key: 'jump-11x11', en: 'Jumper 11 × 11 ft', es: 'Brincolín 11 × 11 ft', own: 2, price: 80, unit: 'each' },
  { key: 'jump-13x13', en: 'Jumper 13 × 13 ft', es: 'Brincolín 13 × 13 ft', own: 3, price: 100, unit: 'each' },
  { key: 'jump-13x26', en: 'Jumper 13 × 26 ft', es: 'Brincolín 13 × 26 ft', own: 1, price: 130, unit: 'each' },
  { key: 'bull', en: 'Mechanical bull', es: 'Toro mecánico', own: 1, price: 100, unit: 'hour' },
  { key: 'table-round', en: 'Round table', es: 'Mesa redonda', own: 30, price: 10, unit: 'each' },
  { key: 'table-rect', en: 'Rectangular table', es: 'Mesa rectangular', own: 40, price: 6, unit: 'each' },
  { key: 'chairs', en: 'Chair', es: 'Silla', own: 400, price: 1, unit: 'each' },
  { key: 'cloth-round', en: 'Round tablecloth', es: 'Mantel redondo', own: 60, price: 12, unit: 'each' },
  { key: 'cloth-rect', en: 'Rectangular tablecloth', es: 'Mantel rectangular', own: 80, price: 10, unit: 'each' },
  { key: 'generator', en: 'Generator', es: 'Generador', own: 3, price: 0, unit: 'event' }
];
const GROUPS = [['tent', { en: 'Tents', es: 'Carpas' }], ['jump', { en: 'Jumpers', es: 'Brincolines' }], ['bull', { en: 'Mechanical bull', es: 'Toro mecánico' }],
  ['table', { en: 'Tables & chairs', es: 'Mesas y sillas' }], ['cloth', { en: 'Tablecloths', es: 'Manteles' }], ['generator', { en: 'Generator', es: 'Generador' }], ['custom', { en: 'Your new items', es: 'Tus artículos nuevos' }]];
const groupOf = it => it.custom ? 'custom' : it.key.startsWith('tent') ? 'tent' : it.key.startsWith('jump') ? 'jump' : it.key === 'bull' ? 'bull' : it.key.startsWith('cloth') ? 'cloth' : it.key === 'generator' ? 'generator' : 'table';

let LIVE = false, TOKEN = sessionStorage.getItem('sp-tok') || '', STRIPE_ON = false;
const FRESH = () => ({ changes: {}, closed: [], own: {}, prices: {}, custom: [], guide: true, reviewLink: '', quick: null });
let state = Object.assign(FRESH(), store.get('sp-panel2', {}));
let settingsTimer;
const save = () => {
  store.set(LIVE ? 'sp-panel-live' : 'sp-panel2', LIVE ? { quick: state.quick } : state);
  if (!LIVE) return;
  clearTimeout(settingsTimer);
  settingsTimer = setTimeout(() => api('saveSettings', { settings: JSON.stringify({ own: state.own, prices: state.prices, custom: state.custom, closed: state.closed, reviewLink: state.reviewLink, guide: state.guide }) }).catch(() => toast(t('e_net'))), 800);
};
async function api(action, params = {}) {
  const res = await fetch(CONFIG.api, { method: 'POST', body: new URLSearchParams({ action, token: TOKEN, ...params }) });
  const data = await res.json();
  if (data && data.error === 'auth') { TOKEN = ''; sessionStorage.removeItem('sp-tok'); showLogin(); throw new Error('auth'); }
  return data;
}
function busy(on, msg) {
  let el = document.getElementById('busy');
  if (!on) { el && el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'busy'; el.className = 'busy-cover'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = msg || t('loading');
}
const catalog = () => BASE_ITEMS.concat(state.custom).map(i => ({ ...i, own: state.own[i.key] ?? i.own }));
const itemOf = k => catalog().find(i => i.key === k);
const nameOf = k => { const i = itemOf(k); return i ? (i[lang] || i.en) : k; };
const priceOf = k => state.prices[k] ?? itemOf(k)?.price ?? 0;
const ownOf = i => state.own[i.key] ?? i.own;

/* ---------------- sample requests ---------------- */
const SAMPLE = [
  { ref: 'SKYP-1048', created: '2026-12-10T18:42:00', status: 'new', name: 'Maria Lopez', phone: '(805) 555-0142', email: 'maria.lopez@example.com',
    eventDate: '2026-12-19', startTime: '15:00', endTime: '21:00', eventType: 'Birthday party', locationType: 'Private residence / backyard',
    street: '812 E Orange St', city: 'Santa Maria', state: 'CA', zip: '93454', guests: 80, budget: 1200,
    selections: { jumpers: { size: '13 ft x 13 ft', qty: 1, generator: 'No' }, bull: { hours: 4 }, tables: { type: 'round', round: 10 }, chairs: { qty: 80 }, tablecloths: { type: 'round', roundQty: 10, roundColors: 'Pink and white' }, generator: { answer: 'no' } },
    notes: 'Backyard has grass. Gate is 4 ft wide.', attachments: 0 },
  { ref: 'SKYP-1047', created: '2026-12-10T10:15:00', status: 'new', name: 'Jose Ramirez', phone: '(805) 555-0187', email: 'jramirez@example.com',
    eventDate: '2026-12-20', startTime: '12:00', endTime: '18:00', eventType: 'Quinceañera', locationType: 'Salon / event venue',
    street: '600 S McClelland St', city: 'Santa Maria', state: 'CA', zip: '93454', guests: 150, budget: 2500,
    selections: { tables: { type: 'both', round: 12, rectangular: 4 }, chairs: { qty: 150 }, tablecloths: { type: 'both', roundQty: 12, roundColors: 'Gold', rectQty: 4, rectColors: 'Ivory' },
      decorations: { types: ['Backdrop', 'Centerpieces', 'Floral arrangements'], theme: 'Gold and ivory quinceañera', colors: 'Gold, ivory, blush', tables: 12, description: 'Throne chair, MIS XV neon, flowers on head table.', photos: 3 },
      generator: { answer: 'yes', qty: 1, requiredByVenue: true } },
    notes: 'Quinceañera for our daughter Valeria.', attachments: 1 },
  { ref: 'SKYP-1045', created: '2026-12-08T16:20:00', status: 'quoted', name: 'Ana Torres', phone: '(805) 555-0119', email: 'ana.t@example.com',
    eventDate: '2026-12-13', startTime: '14:00', endTime: '20:00', eventType: 'Birthday party', locationType: 'Public park',
    street: 'Preisker Park', city: 'Santa Maria', state: 'CA', zip: '93454', guests: 60, budget: 700,
    selections: { tents: { size: '20 ft x 20 ft', qty: 1 }, jumpers: { size: '13 ft x 26 ft', qty: 1, generator: 'Yes' }, tables: { type: 'rect', rectangular: 8 }, chairs: { qty: 60 }, generator: { answer: 'yes', qty: 1 } }, notes: '', attachments: 0 },
  { ref: 'SKYP-1043', created: '2026-12-02T09:05:00', status: 'contract', name: 'Carlos Mendoza', phone: '(805) 555-0163', email: 'cmendoza@example.com',
    eventDate: '2026-12-12', startTime: '17:00', endTime: '23:00', eventType: 'Corporate / community event', locationType: 'Salon / event venue',
    street: '4900 S Bradley Rd', city: 'Santa Maria', state: 'CA', zip: '93455', guests: 120, budget: 1200,
    selections: { bull: { hours: 5 }, tables: { type: 'round', round: 15 }, chairs: { qty: 120 }, tablecloths: { type: 'round', roundQty: 15, roundColors: 'Black' }, generator: { answer: 'yes', qty: 1, requiredByVenue: true } },
    notes: 'Company holiday party. Western theme.', attachments: 0 },
  { ref: 'SKYP-1041', created: '2026-12-01T12:30:00', status: 'signed', name: 'Diego Navarro', phone: '(805) 555-0133', email: 'dnavarro@example.com',
    eventDate: '2026-12-27', startTime: '13:00', endTime: '19:00', eventType: 'Baptism', locationType: 'Private residence / backyard',
    street: '230 W Mill St', city: 'Santa Maria', state: 'CA', zip: '93458', guests: 70, budget: 900,
    selections: { tents: { size: '20 ft x 40 ft', qty: 1 }, tables: { type: 'round', round: 9 }, chairs: { qty: 70 }, tablecloths: { type: 'round', roundQty: 9, roundColors: 'White and light blue' }, generator: { answer: 'no' } }, notes: '', attachments: 0 },
  { ref: 'SKYP-1040', created: '2026-11-28T13:40:00', status: 'deposit', name: 'Lucia Hernandez', phone: '(805) 555-0175', email: 'lucia.h@example.com',
    eventDate: '2026-12-24', startTime: '16:00', endTime: '22:00', eventType: 'Christmas Eve family party', locationType: 'Private residence / backyard',
    street: '1520 N Lincoln St', city: 'Santa Maria', state: 'CA', zip: '93458', guests: 50, budget: 600,
    selections: { tents: { size: '20 ft x 30 ft', qty: 1 }, tables: { type: 'rect', rectangular: 6 }, chairs: { qty: 50 }, tablecloths: { type: 'rect', rectQty: 6, rectColors: 'Red and green' }, generator: { answer: 'unsure', needsRecommendation: true } }, notes: '', attachments: 0 },
  { ref: 'SKYP-1036', created: '2026-11-20T11:00:00', status: 'booked', name: 'Sofia Garcia', phone: '(805) 555-0128', email: 'sofia.g@example.com',
    eventDate: '2026-12-20', startTime: '13:00', endTime: '19:00', eventType: 'Birthday party', locationType: 'Private residence / backyard',
    street: '305 W Cook St', city: 'Santa Maria', state: 'CA', zip: '93458', guests: 90, budget: 1100,
    selections: { tents: { size: '20 ft x 40 ft', qty: 1 }, bull: { hours: 3 }, jumpers: { size: '11 ft x 11 ft', qty: 1, generator: 'No' }, tables: { type: 'round', round: 12 }, chairs: { qty: 100 }, generator: { answer: 'no' } },
    notes: 'Soccer theme for Mateo, 10 years old.', attachments: 2 },
  { ref: 'SKYP-1033', created: '2026-11-15T15:10:00', status: 'booked', name: 'Elena Ruiz', phone: '(805) 555-0191', email: 'eruiz@example.com',
    eventDate: '2026-12-06', startTime: '12:00', endTime: '18:00', eventType: 'Birthday party', locationType: 'Public park',
    street: 'Waller Park', city: 'Orcutt', state: 'CA', zip: '93455', guests: 40, budget: 500,
    selections: { jumpers: { size: '13 ft x 13 ft', qty: 1, generator: 'Yes' }, tables: { type: 'rect', rectangular: 5 }, chairs: { qty: 40 }, generator: { answer: 'yes', qty: 1 } }, notes: '', attachments: 0 },
  { ref: 'SKYP-1031', created: '2026-11-12T15:30:00', status: 'booked', name: 'Rosa Jimenez', phone: '(805) 555-0150', email: 'rosa.j@example.com',
    eventDate: '2027-01-09', startTime: '15:00', endTime: '23:00', eventType: 'Wedding', locationType: 'Salon / event venue',
    street: '200 N School St', city: 'Santa Maria', state: 'CA', zip: '93454', guests: 200, budget: 1800,
    selections: { tables: { type: 'round', round: 20 }, chairs: { qty: 200 }, tablecloths: { type: 'round', roundQty: 20, roundColors: 'Lilac' }, decorations: { types: ['Full event decorating'], theme: 'Lilac and silver', colors: 'Lilac, silver', tables: 20 }, generator: { answer: 'yes', qty: 1, requiredByVenue: true } },
    notes: '', attachments: 0 },
  { ref: 'SKYP-1029', created: '2026-11-08T10:10:00', status: 'cancelled', name: 'Pedro Castillo', phone: '(805) 555-0109', email: 'pcastillo@example.com',
    eventDate: '2026-12-05', startTime: '11:00', endTime: '15:00', eventType: 'School event', locationType: 'Public park',
    street: 'Waller Park', city: 'Orcutt', state: 'CA', zip: '93455', guests: 40, budget: 400,
    selections: { jumpers: { size: '13 ft x 13 ft', qty: 2, generator: 'Yes' }, generator: { answer: 'yes', qty: 1 } }, notes: '', attachments: 0 }
];
const ORDER = ['new', 'quoted', 'contract', 'signed', 'deposit', 'booked', 'completed', 'reviewed'];
const TL_KEY = { quoted: 'tl_quote', contract: 'tl_contract', signed: 'tl_signed', deposit: 'tl_deposit', booked: 'tl_paid', completed: 'tl_done', reviewed: 'tl_review' };

function loadRequests() {
  const web = store.get('sp-demo-requests', []).map(r => ({
    ...r, status: 'new', guests: Number(r.guests) || r.guests, budget: Number(r.budget) || r.budget,
    selections: typeof r.selections === 'string' ? JSON.parse(r.selections || '{}') : (r.selections || {}), fromWeb: true
  }));
  const all = [...web, ...SAMPLE.map(r => JSON.parse(JSON.stringify(r)))];
  all.forEach(r => {
    r.timeline = [{ at: r.created, key: 'tl_new' }];
    const c = state.changes[r.ref];
    if (c) { Object.assign(r, c.fields); r.timeline = c.timeline; return; }
    if (r.status !== 'new') {
      r.quote = defaultQuote(r);
      r.quote.lines.forEach(l => { if (!l.price && l.label === t('extraDelivery')) l.price = 50; if (!l.price && l.key === 'generator') l.price = 75; if (!l.price && !l.key) l.price = 250; });
      r.quote.deposit = Math.round(totals(r.quote).total * 0.3 / 10) * 10;
      if (['signed', 'deposit', 'booked', 'completed', 'reviewed'].includes(r.status)) r.contract = { depositDue: r.eventDate, special: '', signedBy: r.name, signedAt: r.created };
      else if (r.status === 'contract') r.contract = { depositDue: r.eventDate, special: '' };
      const tt = totals(r.quote), d = new Date(r.created);
      const stop = r.status === 'cancelled' ? 0 : ORDER.indexOf(r.status);
      ORDER.slice(1, stop + 1).forEach((s, i) => { d.setHours(d.getHours() + 20 + i * 6); r.timeline.push({ at: d.toISOString(), key: TL_KEY[s], v: { total: tt.total, dep: tt.deposit } }); });
      if (r.status === 'cancelled') r.timeline.push({ at: new Date(d.getTime() + 864e5).toISOString(), key: 'tl_cancel' });
    }
  });
  return all;
}
let REQ = [];
const byRef = ref => REQ.find(r => r.ref === ref);
function replaceRow(row) { const i = REQ.findIndex(x => x.ref === row.ref); if (i >= 0) REQ[i] = row; else REQ.unshift(row); return row; }
async function liveStatus(r, status, tl, v, extra = {}) {
  busy(true, t('sending'));
  try {
    const d = await api('setStatus', { ref: r.ref, status, tl: tl || '', v: v ? JSON.stringify(v) : '', ...extra });
    if (!d.ok) throw new Error(d.detail || d.error);
    replaceRow(d.row);
  } catch (e) { if (e.message !== 'auth') toast(fill(t('errSend'), { e: e.message })); } finally { busy(false); }
}
function update(r, fields, tl) {
  Object.assign(r, fields);
  if (tl) r.timeline.push({ at: new Date().toISOString(), ...tl });
  state.changes[r.ref] = { fields: { status: r.status, quote: r.quote, contract: r.contract }, timeline: r.timeline };
  save();
}

/* ---------------- helpers ---------------- */
const loc = () => (lang === 'es' ? 'es-US' : 'en-US');
const dISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const pDate = iso => new Date(iso + 'T12:00:00');
const fDate = (iso, long = true) => pDate(iso).toLocaleDateString(loc(), long ? { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric' });
const fTime = hm => { if (!hm) return ''; const [h, m] = hm.split(':').map(Number); return new Date(2000, 0, 1, h, m).toLocaleTimeString(loc(), { hour: 'numeric', minute: '2-digit' }); };
const fWhen = iso => new Date(iso).toLocaleString(loc(), { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const today = () => dISO(new Date());
const active = r => !['cancelled', 'new'].includes(r.status);
const tlText = e => fill(t(e.key), { total: money(e.v?.total), dep: money(e.v?.dep) });
const addr = r => r.address || [r.street, r.city, r.state, r.zip].filter(Boolean).join(', ');
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => { el.hidden = true; }, 3600); }
const keyFromSize = (p, size) => p + '-' + String(size || '').replace(/ ft/g, '').replace(/\s/g, '');

function selLines(s) {
  const out = [], L = t('sel');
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
function usage(selections) {
  const u = {}, s = selections || {}, add = (k, n) => { if (n) u[k] = (u[k] || 0) + (Number(n) || 0); };
  if (s.tents && s.tents.size && /\d/.test(s.tents.size)) add(keyFromSize('tent', s.tents.size), s.tents.qty || 1);
  if (s.jumpers && s.jumpers.size) add(keyFromSize('jump', s.jumpers.size), s.jumpers.qty || 1);
  if (s.bull) add('bull', 1);
  if (s.tables) { add('table-round', s.tables.round); add('table-rect', s.tables.rectangular); }
  if (s.chairs) add('chairs', s.chairs.qty);
  if (s.tablecloths) { add('cloth-round', s.tablecloths.roundQty); add('cloth-rect', s.tablecloths.rectQty); }
  const g = (s.generator && s.generator.answer === 'yes' ? Number(s.generator.qty) || 1 : 0) || (s.jumpers && s.jumpers.generator === 'Yes' ? 1 : 0);
  if (g) add('generator', g);
  return u;
}
// usage from a saved quote (when there is one) or from what the client asked for
function usageOf(r) {
  if (r.quote && r.quote.lines) { const u = {}; r.quote.lines.forEach(l => { if (l.key && itemOf(l.key)) u[l.key] = (u[l.key] || 0) + (l.key === 'bull' ? 1 : Number(l.qty) || 0); }); return u; }
  return usage(r.selections);
}
const line = (key, qty) => { const it = itemOf(key); return { key, label: it ? (it[lang] || it.en) : key, qty: key === 'bull' ? Math.max(3, Number(qty) || 3) : Number(qty) || 1, price: priceOf(key), unit: it?.unit || 'each' }; };
function estimateLines(r) {
  const s = r.selections || {}, out = [];
  for (const [k, n] of Object.entries(usage(s))) {
    if (k === 'bull') { out.push(line('bull', s.bull.hours)); continue; }
    if (itemOf(k)) out.push(line(k, n));
  }
  return out;
}
function defaultQuote(r) {
  const lines = estimateLines(r);
  const s = r.selections || {};
  if (s.decorations) lines.push({ key: '', label: t('extraDecor') + (s.decorations.theme ? ': ' + s.decorations.theme : ''), qty: 1, price: 0, unit: 'event' });
  lines.push({ key: '', label: t('extraDelivery'), qty: 1, price: 0, unit: 'event' });
  const tt = totals({ lines });
  return { lines, discount: 0, deposit: Math.round(tt.total * 0.3 / 10) * 10, note: '' };
}
const docData = r => ({ ref: r.ref, issued: new Date().toISOString(), name: r.name, phone: r.phone, email: r.email, eventDate: r.eventDate, startTime: r.startTime, endTime: r.endTime,
  eventType: r.eventType, locationType: r.locationType, address: addr(r), guests: r.guests });
function usedOn(iso) {
  const u = {};
  REQ.filter(r => active(r) && r.eventDate === iso).forEach(r => { for (const [k, v] of Object.entries(usageOf(r))) u[k] = (u[k] || 0) + v; });
  return u;
}
function dayInfo(iso) {
  const evs = REQ.filter(r => active(r) && r.eventDate === iso);
  const used = usedOn(iso), items = catalog().filter(i => ownOf(i) > 0);
  const out = items.filter(i => ownOf(i) - (used[i.key] || 0) <= 0);
  return { evs, used, out, full: items.length > 0 && out.length === items.length, closed: state.closed.includes(iso) };
}

/* ---------------- to-do list ---------------- */
function tasks() {
  const now = today(), in7 = dISO(new Date(Date.now() + 7 * 864e5)), out = [];
  const push = (r, k, pr) => out.push({ ref: r.ref, pr, text: fill(t('t_' + k), { name: r.name, date: fDate(r.eventDate, false) }), short: fill(t('t_' + k + 'S'), { name: r.name.split(' ')[0] }), k });
  REQ.forEach(r => {
    if (r.status === 'new') push(r, 'new', 1);
    else if (r.status === 'signed') push(r, 'signed', 2);
    else if (r.status === 'booked' && r.eventDate < now) push(r, 'after', 3);
    else if (r.status === 'completed') push(r, 'completed', 4);
    else if (r.status === 'booked' && r.eventDate <= in7) push(r, 'soon', 5);
    else if (r.status === 'quoted') push(r, 'quoted', 6);
    else if (r.status === 'contract') push(r, 'contract', 7);
    else if (r.status === 'deposit') push(r, 'deposit', 8);
  });
  return out.sort((a, b) => a.pr - b.pr);
}

/* ---------------- shell: tabs + guide ---------------- */
let currentTab = 'home';
function renderTabs() {
  $('#tabs').innerHTML = TABS.map(([k, l]) => {
    const n = k === 'requests' ? REQ.filter(r => r.status === 'new').length : 0;
    return `<button type="button" role="tab" class="tb tb-${k}" data-tab="${k}" aria-selected="${currentTab === k}">${icon(k)}<span>${esc(t(l))}</span>${n ? `<b class="pill">${n}</b>` : ''}</button>`;
  }).join('');
}
function renderGuide() {
  const g = $('#guide');
  g.hidden = !state.guide;
  if (!state.guide) return;
  g.className = 'guide g-' + currentTab;
  g.innerHTML = `<div class="g-ic">${icon(currentTab)}</div><div class="g-txt"><h2>${esc(t('gTitle')[currentTab])}</h2><ol>${t('gSteps')[currentTab].map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
    <button type="button" class="g-off" id="gOff">${esc(t('gHide'))}</button>`;
}
function openTab(name, keepScroll) {
  currentTab = name;
  renderTabs(); renderGuide();
  $$('.tab').forEach(s => { s.hidden = s.id !== 'tab-' + name; });
  ({ home: renderHome, requests: () => { renderFilters(); renderList(); renderDetail(); }, quick: renderQuick, calendar: renderCal, inventory: renderInv, prices: renderPrices, assistant: renderAssistant }[name] || (() => {}))();
  if (!keepScroll) window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------------- home ---------------- */
function renderHome() {
  const h = new Date().getHours();
  const now = new Date(), month = dISO(now).slice(0, 7), in7 = dISO(new Date(now.getTime() + 7 * 864e5));
  const vals = [REQ.filter(r => r.status === 'new').length, REQ.filter(r => ['quoted', 'contract', 'signed', 'deposit'].includes(r.status)).length,
    REQ.filter(r => r.status === 'booked' && r.eventDate.slice(0, 7) === month).length, REQ.filter(r => active(r) && r.eventDate >= today() && r.eventDate <= in7).length];
  const list = tasks();
  $('#tab-home').innerHTML = `
    <div class="hello"><h1>${esc(t(h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'))}</h1><p>${esc(t('homeSub'))}</p></div>
    <div class="stats">${t('stats').map((l, i) => `<div class="stat s${i}"><b>${vals[i]}</b><span>${esc(l)}</span></div>`).join('')}</div>
    <div class="home-grid">
      <div class="card todo"><h2>${esc(t('todo'))}</h2>
        ${list.length ? `<ol class="todo-list">${list.map(x => `<li class="tk-${x.k}"><span>${esc(x.text)}</span><button type="button" class="btn btn-sm btn-pink" data-open="${x.ref}">${esc(t('open'))}</button></li>`).join('')}</ol>` : `<p class="empty">${esc(t('allDone'))}</p>`}
      </div>
      <div class="card shortcuts"><h2>${esc(t('shortcuts'))}</h2>
        <button type="button" class="sc sc-quick" data-go="quick">${icon('quick')}<span>${esc(t('scQuick'))}</span></button>
        <button type="button" class="sc sc-calendar" data-go="calendar">${icon('calendar')}<span>${esc(t('scCal'))}</span></button>
        <button type="button" class="sc sc-assistant" data-go="assistant">${icon('assistant')}<span>${esc(t('scAsk'))}</span></button>
      </div>
    </div>`;
}

/* ---------------- requests ---------------- */
let filter = 'all', current = null;
function renderFilters() {
  const keys = ['all', 'new', 'quoted', 'contract', 'deposit', 'booked', 'completed', 'cancelled'];
  $('#filters').innerHTML = keys.map(k => `<button type="button" data-f="${k}" aria-pressed="${filter === k}">${esc(k === 'all' ? t('all') : t('st')[k])}</button>`).join('');
}
function renderList() {
  const q = $('#q').value.trim().toLowerCase();
  const match = r => filter === 'all' || r.status === filter || (filter === 'contract' && r.status === 'signed') || (filter === 'completed' && r.status === 'reviewed');
  const rows = REQ.filter(r => match(r) && (!q || [r.name, r.phone, r.ref, r.email].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => (a.status === 'new' ? 0 : 1) - (b.status === 'new' ? 0 : 1) || b.created.localeCompare(a.created));
  $('#list').innerHTML = rows.length ? rows.map(r => `<li><button type="button" class="item" data-ref="${r.ref}" aria-current="${current === r.ref}">
      <span class="row"><b>${r.status === 'new' ? '<span class="new-dot"></span>' : ''}${esc(r.name)}</b><span class="badge st-${r.status}">${esc(t('st')[r.status])}</span></span>
      <small>${esc(fDate(r.eventDate))} · ${esc(fTime(r.startTime))} · ${esc(r.ref)}</small>
      <span class="sub">${esc(Object.keys(r.selections || {}).filter(k => k !== 'generator' || r.selections.generator.answer !== 'no').map(k => t('sel')[k]).join(', '))} · ${esc(r.guests)} ${esc(t('guests').toLowerCase())}</span>
    </button></li>`).join('') + (LIVE ? '' : `<li><button type="button" class="btn btn-sm btn-ghost" id="resetDemo">${esc(t('reset'))}</button></li>`)
    : `<li class="empty">${esc(t('none'))}</li>`;
}
function nextAction(r) {
  if (LIVE && (r.status === 'contract' || r.status === 'deposit')) return ['check', t('b_check')];
  return { new: ['quote', t('b_quote')], quoted: ['contract', t('b_contract')], contract: ['signed', t('b_signed')], signed: ['deposit', t('b_deposit')],
    deposit: ['paid', t('b_paid')], booked: ['done', t('b_done')], completed: ['review', t('b_review')] }[r.status];
}
function renderDetail() {
  const box = $('#detail'), r = byRef(current);
  if (!r) { box.innerHTML = `<p class="empty">${esc(t('pick'))}</p>`; return; }
  const si = ORDER.indexOf(r.status);
  const na = nextAction(r);
  const sec = [];
  if (r.status === 'quoted') sec.push(['quote', t('b_requote')]);
  if (LIVE && r.status === 'contract') sec.push(['contract', t('b_resendContract')], ['signed', t('b_signedPaper')]);
  if (LIVE && r.status === 'deposit') sec.push(['deposit', t('b_resendDeposit')], ['paid', t('b_paidOther')]);
  if (r.quote) sec.push(['viewQuote', t('b_viewQuote')]);
  if (r.contract) sec.push(['viewContract', t('b_viewContract')]);
  if (!['cancelled', 'completed', 'reviewed', 'booked'].includes(r.status)) sec.push(['cancel', t('b_cancel')]);
  const s = r.selections || {}, tel = (r.phone || '').replace(/[^\d+]/g, '');
  const qt = r.quote ? totals(r.quote) : null;
  box.innerHTML = `
    <div class="d-head"><div><h2>${esc(r.name)}</h2><span class="d-ref">${esc(r.ref)} · ${esc(t('received'))} ${esc(fWhen(r.created))}</span></div>
      <span class="badge st-${r.status}">${esc(t('st')[r.status])}</span></div>
    ${si >= 0 ? `<ol class="progress">${t('steps').map((x, i) => `<li class="${i < si ? 'done' : i === si ? 'now' : ''}"><span></span><small>${esc(x)}</small></li>`).join('')}</ol>` : ''}
    <div class="next ${state.guide ? 'big' : ''}">
      <div><b>${esc(t('nextStep'))}</b><p>${esc(t(LIVE && ['contract', 'deposit'].includes(r.status) ? 'ns_' + r.status + '_live' : 'ns_' + r.status))}</p></div>
      ${na ? `<button type="button" class="btn btn-pink btn-lg" data-act="${na[0]}">${esc(na[1])}</button>` : ''}
    </div>
    ${sec.length ? `<div class="actions">${sec.map(([a, l]) => `<button type="button" class="btn btn-sm btn-ghost" data-act="${a}">${esc(l)}</button>`).join('')}</div>` : ''}
    <div class="grid2">
      <div class="box"><h3>${esc(t('event'))}</h3><dl>
        <dt>${esc(t('date'))}</dt><dd>${esc(fDate(r.eventDate))}</dd>
        <dt>${esc(t('time'))}</dt><dd>${esc(fTime(r.startTime))} – ${esc(fTime(r.endTime))}</dd>
        <dt>${esc(t('type'))}</dt><dd>${esc(r.eventType)}</dd>
        <dt>${esc(t('place'))}</dt><dd>${esc(r.locationType)}</dd>
        <dt>${esc(t('address'))}</dt><dd>${esc(addr(r))}</dd>
        <dt>${esc(t('guests'))}</dt><dd>${esc(r.guests)}</dd>
        <dt>${esc(t('budget'))}</dt><dd>${r.budget ? money(r.budget) : '—'}</dd>
      </dl></div>
      <div class="box"><h3>${esc(t('client'))}</h3><dl><dt>Tel</dt><dd>${esc(r.phone)}</dd><dt>Email</dt><dd>${esc(r.email)}</dd></dl>
        <div class="contact"><a class="btn btn-sm btn-ghost" href="sms:${esc(tel)}">${esc(t('a_text'))}</a><a class="btn btn-sm btn-ghost" href="tel:${esc(tel)}">${esc(t('a_call'))}</a><a class="btn btn-sm btn-ghost" href="mailto:${esc(r.email)}">${esc(t('a_email'))}</a></div>
        ${qt ? `<h3 class="mt">${esc(t('quoteBox'))}</h3><p class="qsum"><b>${money(qt.total)}</b> · ${esc(t('deposit'))} ${money(qt.deposit)}</p>` : ''}
      </div>
      <div class="box"><h3>${esc(t('needs'))}</h3><ul class="sel">${selLines(s).map(([k, v]) => `<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join('')}</ul>
        ${s.generator && s.generator.needsRecommendation ? `<p class="flag">${esc(t('genUnsure'))}</p>` : ''}${s.generator && s.generator.requiredByVenue ? `<p class="flag">${esc(t('extraGen'))}: ${esc(t('genVenue'))}</p>` : ''}</div>
      <div class="box"><h3>${esc(t('notes'))}</h3><p>${esc(r.notes || '—')}</p>
        <p class="hint">${(s.decorations && s.decorations.photos) ? `${s.decorations.photos} ${esc(t('photos'))}` : ''}${r.attachments ? ` · ${r.attachments} ${esc(t('files'))}` : ''}</p>
        ${r.files && r.files.length ? `<h3 class="mt">${esc(t('filesH'))}</h3><ul class="files">${r.files.map((u, i) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t('filesH'))} ${i + 1}</a></li>`).join('')}</ul>` : ''}</div>
    </div>
    <div class="box mt"><h3>${esc(t('history'))}</h3><ol class="timeline">${r.timeline.slice().reverse().map(e => `<li><time>${esc(fWhen(e.at))}</time>${esc(tlText(e))}</li>`).join('')}</ol></div>`;
}
function selectReq(ref, scroll) {
  current = ref; renderList(); renderDetail();
  if (scroll && matchMedia('(max-width: 959px)').matches) $('#detail').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------------- small confirm dialog ---------------- */
function confirmBox(title, body, okLabel) {
  return new Promise(res => {
    const d = $('#dlg'); $('#dlgTitle').textContent = title; $('#dlgBody').innerHTML = body; $('#dlgOk').textContent = okLabel;
    d.returnValue = ''; d.showModal();
    d.addEventListener('close', () => res(d.returnValue === 'ok'), { once: true });
  });
}

/* ---------------- line editor (quotes) ---------------- */
function lineEditor(q) {
  const opts = catalog().map(i => `<option value="${i.key}">${esc(i[lang] || i.en)}</option>`).join('');
  const tt = totals(q);
  return `<div class="lines-wrap"><table class="lines"><thead><tr><th>${esc(t('item'))}</th><th class="n">${esc(t('qty'))}</th><th class="n">${esc(t('price'))}</th><th class="n">${esc(t('amount'))}</th><th></th></tr></thead><tbody>
    ${q.lines.map((l, i) => `<tr class="${!Number(l.price) ? 'noprice' : ''}">
      <td><input class="l-label" data-i="${i}" value="${esc(l.label)}" aria-label="${esc(t('item'))}">${!Number(l.price) ? `<small class="warn">${esc(t('setPrice'))}</small>` : ''}${l.key === 'bull' ? `<small>${esc(t('hoursMin'))}</small>` : ''}</td>
      <td class="n"><input type="number" min="0" class="l-qty" data-i="${i}" value="${esc(l.qty)}" aria-label="${esc(t('qty'))}"></td>
      <td class="n"><span class="cur">$<input type="number" min="0" step="0.01" class="l-price" data-i="${i}" value="${esc(l.price)}" aria-label="${esc(t('price'))}"></span></td>
      <td class="n amt">${money((Number(l.qty) || 0) * (Number(l.price) || 0))}</td>
      <td><button type="button" class="rm" data-rm="${i}" aria-label="Remove">&times;</button></td></tr>`).join('')}
  </tbody></table></div>
  <div class="add-line"><select class="addSel" aria-label="${esc(t('addLine'))}"><option value="">+ ${esc(t('addLine'))}</option>${opts}<option value="__custom">${esc(t('customLine'))}</option></select></div>
  <div class="tot-box">
    <label>${esc(t('discount'))} <span class="cur">$<input type="number" min="0" class="qDisc" value="${esc(q.discount || 0)}"></span></label>
    <label>${esc(t('deposit'))} <span class="cur">$<input type="number" min="0" class="qDep" value="${esc(q.deposit || 0)}"></span></label>
    <div class="tot-lines"><span>${esc(t('subtotal'))}</span><b>${money(tt.subtotal)}</b><span>${esc(t('total'))}</span><b class="big">${money(tt.total)}</b><span>${esc(t('balance'))}</span><b>${money(tt.balance)}</b></div>
  </div>
  <label class="full">${esc(t('note'))}<textarea class="qNote" rows="2">${esc(q.note || '')}</textarea></label>`;
}
function bindLineEditor(root, q, rerender, onAny) {
  root.oninput = e => {
    const c = e.target.classList, i = Number(e.target.dataset.i);
    if (c.contains('l-label')) q.lines[i].label = e.target.value;
    else if (c.contains('l-qty')) q.lines[i].qty = Number(e.target.value) || 0;
    else if (c.contains('l-price')) q.lines[i].price = Number(e.target.value) || 0;
    else if (c.contains('qDisc')) q.discount = Number(e.target.value) || 0;
    else if (c.contains('qDep')) { q.deposit = Number(e.target.value) || 0; q.depManual = true; }
    else if (c.contains('qNote')) { q.note = e.target.value; onAny && onAny(); return; }
    else return;
    if (!q.depManual && !c.contains('qDep')) { q.deposit = Math.round(totals(q).total * 0.3 / 10) * 10; const di = $('.qDep', root); if (di) di.value = q.deposit; }
    const tt = totals(q);
    $$('.amt', root).forEach((td, k) => { const l = q.lines[k]; td.textContent = money((Number(l.qty) || 0) * (Number(l.price) || 0)); });
    const b = $$('.tot-lines b', root); b[0].textContent = money(tt.subtotal); b[1].textContent = money(tt.total); b[2].textContent = money(tt.balance);
    onAny && onAny();
  };
  root.onchange = e => {
    if (e.target.classList.contains('l-price')) rerender();
    if (e.target.classList.contains('addSel') && e.target.value) {
      const v = e.target.value;
      q.lines.push(v === '__custom' ? { key: '', label: '', qty: 1, price: 0, unit: 'each' } : line(v, 1));
      rerender(); onAny && onAny();
      if (v === '__custom') { const last = $$('.l-label', root).pop(); if (last) last.focus(); }
    }
  };
  root.onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { q.lines.splice(Number(b.dataset.rm), 1); rerender(); onAny && onAny(); } };
}

/* ---------------- step-by-step flows (quote / contract / deposit / review) ---------------- */
const flow = { kind: '', step: 0, r: null, q: null, c: null, viewOnly: false, onSent: null };
function openFlow(kind, r, opts = {}) {
  Object.assign(flow, { kind, step: 0, r, viewOnly: !!opts.viewOnly, onSent: opts.onSent || null });
  flow.q = kind === 'quote' && !opts.q ? JSON.parse(JSON.stringify(r.quote || defaultQuote(r))) : (opts.q || r.quote || defaultQuote(r));
  if (kind === 'contract') flow.c = r.contract ? { ...r.contract } : { depositDue: dISO(new Date(Date.now() + 3 * 864e5)), special: '' };
  if (kind === 'review') flow.c = { reviewLink: state.reviewLink || 'https://g.page/r/sky-party-review' };
  if (opts.step !== undefined) flow.step = opts.step;
  renderFlow();
  $('#flow').showModal();
}
function flowSteps() { return flow.kind === 'quote' ? [t('sEdit'), t('sPreview'), t('sSend')] : flow.kind === 'contract' ? [t('sReview'), t('sPreview'), t('sSend')] : [t('sPreview'), t('sSend')]; }
function msgPreview(kind) {
  const m = messages(kind, docData(flow.r), flow.q, lang, { reviewLink: flow.c?.reviewLink, rebookLink: 'skypartyrentalsanddecorations.com/#request',
    signLink: LIVE ? t('signLinkPh') : '', payLink: LIVE ? t('payLinkPh') : '' });
  return `<div class="msgs"><div class="msg-card"><h4>${esc(t('emailGets'))}</h4><p class="to">${esc(flow.r.email || '—')}</p><p class="subj">${esc(m.subject)}</p><pre>${esc(m.email)}</pre>${m.attach ? `<p class="att">${esc(t('attached'))}: ${esc(m.attach)}</p>` : ''}</div>
    <div class="msg-card sms"><h4>${esc(t('smsGets'))}</h4><p class="to">${esc(flow.r.phone || '—')}</p><div class="bubble">${esc(m.sms)}</div>${LIVE ? `<p class="soon">${esc(t('smsSoon'))}</p>` : ''}</div></div>`;
}
function renderFlow() {
  const k = flow.kind, st = flow.step, steps = flowSteps();
  $('#flowTitle').textContent = t({ quote: 'fq', contract: 'fc', deposit: 'fd', review: 'fr' }[k]) + ' · ' + flow.r.name;
  $('#flowSteps').innerHTML = flow.viewOnly ? '' : steps.map((s, i) => `<li class="${i < st ? 'done' : i === st ? 'now' : ''}"><b>${i + 1}</b>${esc(s)}</li>`).join('');
  const body = $('#flowBody'), foot = $('#flowFoot');
  body.oninput = null; body.onchange = null; body.onclick = null;
  const d = docData(flow.r);
  const previewIdx = (k === 'quote' || k === 'contract') ? 1 : 0;
  if (st === 0 && k === 'quote') {
    body.innerHTML = '<div class="ed"></div>';
    const draw = () => { $('.ed', body).innerHTML = lineEditor(flow.q); };
    draw(); bindLineEditor(body, flow.q, draw);
    foot.innerHTML = `<button type="button" class="btn btn-ghost" data-f="close">${esc(t('cancel'))}</button><button type="button" class="btn btn-pink btn-lg" data-f="next">${esc(t('toPreview'))} &rsaquo;</button>`;
  } else if (st === 0 && k === 'contract') {
    const tt = totals(flow.q);
    body.innerHTML = `<div class="ed">
      <div class="sumrow"><div><small>${esc(t('client'))}</small><b>${esc(flow.r.name)}</b></div><div><small>${esc(t('date'))}</small><b>${esc(fDate(flow.r.eventDate))}</b></div><div><small>${esc(t('total'))}</small><b>${money(tt.total)}</b></div><div><small>${esc(t('deposit'))}</small><b>${money(tt.deposit)}</b></div></div>
      <label>${esc(t('depDue'))}<input type="date" id="cDue" value="${esc(flow.c.depositDue)}"></label>
      <label class="full">${esc(t('special'))}<textarea id="cSpecial" rows="3">${esc(flow.c.special)}</textarea></label>
      <p class="hint">${esc(t('termsNote'))}</p></div>`;
    body.oninput = e => { if (e.target.id === 'cDue') flow.c.depositDue = e.target.value; if (e.target.id === 'cSpecial') flow.c.special = e.target.value; };
    foot.innerHTML = `<button type="button" class="btn btn-ghost" data-f="close">${esc(t('cancel'))}</button><button type="button" class="btn btn-pink btn-lg" data-f="next">${esc(t('toPreview'))} &rsaquo;</button>`;
  } else if (st === previewIdx) {
    let doc = '';
    if (k === 'quote') doc = quoteDoc(flow.q, d, lang);
    if (k === 'contract') doc = contractDoc(flow.q, d, lang, flow.c);
    const reviewField = k === 'review' ? `<label class="full rl">${esc(t('reviewLink'))}<input id="rLink" value="${esc(flow.c.reviewLink)}"><small>${esc(t('reviewHint'))}</small></label>` : '';
    body.innerHTML = `${reviewField}<div class="pv ${doc ? '' : 'nodoc'}">${doc ? `<div class="paper-wrap"><div class="paper">${doc}</div></div>` : ''}${flow.viewOnly ? '' : msgPreview(k)}</div>`;
    body.oninput = e => { if (e.target.id === 'rLink') { flow.c.reviewLink = e.target.value; state.reviewLink = e.target.value; save(); $('.msgs', body).outerHTML = msgPreview(k); } };
    foot.innerHTML = flow.viewOnly
      ? `<button type="button" class="btn btn-ghost" data-f="close">${esc(t('cancel'))}</button>${doc ? `<button type="button" class="btn btn-sky" data-f="pdf">${esc(t('download'))}</button>` : ''}`
      : `${previewIdx ? `<button type="button" class="btn btn-ghost" data-f="back">&lsaquo; ${esc(t('back'))}</button>` : `<button type="button" class="btn btn-ghost" data-f="close">${esc(t('cancel'))}</button>`}
      ${doc ? `<button type="button" class="btn btn-sky" data-f="pdf">${esc(t('download'))}</button>` : ''}
      <button type="button" class="btn btn-pink btn-lg" data-f="send">${esc(t('approve'))}</button>`;
    fitPaper();
  }
  if (state.guide && !flow.viewOnly) {
    const tip = (st === 0 && k === 'quote') ? 'tipEdit' : (st === 0 && k === 'contract') ? 'tipContract' : 'tipPreview';
    body.insertAdjacentHTML('afterbegin', `<p class="flow-tip">${esc(t(tip))}</p>`);
  }
  body.scrollTop = 0;
}
function fitPaper() {
  requestAnimationFrame(() => $$('.paper-wrap').forEach(w => {
    const p = $('.paper', w), k = Math.min(1, w.clientWidth / 816);
    p.style.transform = `scale(${k})`; w.style.height = Math.ceil(p.scrollHeight * k) + 'px';
  }));
}
addEventListener('resize', fitPaper);
async function flowAct(a) {
  const k = flow.kind, r = flow.r;
  if (a === 'close') { $('#flow').close(); return; }
  if (a === 'next') { flow.step++; renderFlow(); return; }
  if (a === 'back') { flow.step--; renderFlow(); return; }
  if (a === 'pdf') {
    const btn = $('[data-f=pdf]'); const lbl = btn.textContent; btn.textContent = t('making'); btn.disabled = true;
    const isC = k === 'contract';
    try { await downloadPdf(isC ? contractDoc(flow.q, docData(r), lang, flow.c) : quoteDoc(flow.q, docData(r), lang), `${isC ? (lang === 'es' ? 'Contrato' : 'Agreement') : (lang === 'es' ? 'Cotizacion' : 'Quote')}-${r.ref}.pdf`); }
    catch { toast('PDF error'); } finally { btn.textContent = lbl; btn.disabled = false; }
    return;
  }
  if (a === 'send') {
    const title = { quote: 'sureQ', contract: 'sureC', deposit: 'sureD', review: 'sureR' }[k];
    if (LIVE && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(r.email || '')) { toast(t('noEmail')); return; }
    if (LIVE && k === 'deposit' && !STRIPE_ON) { toast(t('noStripe')); return; }
    const ok = await confirmBox(t(title), `<p>${esc(fill(t(LIVE ? 'sureBodyLive' : 'sureBody'), { name: r.name, email: r.email || '—', phone: r.phone || '—' }))}</p>`, t('yesSend'));
    if (!ok) return;
    const tt = totals(flow.q);
    if (LIVE) { await liveSend(k, r); return; }
    if (flow.onSent) { flow.onSent(); }
    else {
      if (k === 'quote') update(r, { status: ['new', 'quoted'].includes(r.status) ? 'quoted' : r.status, quote: flow.q }, { key: 'tl_quote', v: { total: tt.total } });
      if (k === 'contract') update(r, { status: 'contract', contract: flow.c }, { key: 'tl_contract' });
      if (k === 'deposit') update(r, { status: 'deposit' }, { key: 'tl_deposit', v: { dep: tt.deposit } });
      if (k === 'review') update(r, { status: 'reviewed' }, { key: 'tl_review' });
    }
    $('#flow').close();
    toast(t('sentDemo'));
    refresh();
  }
}

async function liveSend(k, r) {
  busy(true, t('sending'));
  try {
    const d0 = docData(r);
    const m = messages(k, d0, flow.q, lang, { reviewLink: flow.c?.reviewLink, rebookLink: location.origin + location.pathname.replace(/panel\/.*$/, '') + '#request', signLink: '{SIGN_LINK}', payLink: '{PAY_LINK}' });
    const name = (k === 'contract' ? (lang === 'es' ? 'Contrato' : 'Agreement') : (lang === 'es' ? 'Cotizacion' : 'Quote')) + '-' + r.ref + '.pdf';
    let d;
    if (k === 'quote' && flow.onSent) {
      d = await api('quickSend', { email: r.email, subject: m.subject, body: m.email, pdf: await pdfDataUri(quoteDoc(flow.q, d0, lang)), filename: name });
      if (d.ok) flow.onSent();
    } else if (k === 'quote') d = await api('sendQuote', { ref: r.ref, quote: JSON.stringify(flow.q), subject: m.subject, body: m.email, pdf: await pdfDataUri(quoteDoc(flow.q, d0, lang)), filename: name });
    else if (k === 'contract') d = await api('sendContract', { ref: r.ref, contract: JSON.stringify(flow.c), subject: m.subject, body: m.email, pdf: await pdfDataUri(contractDoc(flow.q, d0, lang, flow.c)), filename: name });
    else if (k === 'deposit') d = await api('sendDeposit', { ref: r.ref, subject: m.subject, body: m.email });
    else if (k === 'review') d = await api('sendReview', { ref: r.ref, subject: m.subject, body: m.email });
    if (!d || !d.ok) throw new Error((d && (d.detail || d.error)) || 'error');
    if (d.row) replaceRow(d.row);
    $('#flow').close(); toast(t('sentLive')); refresh();
  } catch (e) { if (e.message !== 'auth') toast(fill(t('errSend'), { e: e.message })); }
  finally { busy(false); }
}

async function act(a) {
  const r = byRef(current); if (!r) return;
  if (a === 'quote') return openFlow('quote', r);
  if (a === 'contract') return openFlow('contract', r);
  if (a === 'deposit') return openFlow('deposit', r);
  if (a === 'review') return openFlow('review', r);
  if (a === 'viewQuote') return openFlow('quote', r, { step: 1, viewOnly: true, q: r.quote });
  if (a === 'viewContract') return openFlow('contract', r, { step: 1, viewOnly: true });
  if (a === 'check') { await loadLive(); return refresh(); }
  if (LIVE) {
    if (a === 'signed' && await confirmBox(t('markSignedQ'), '', t('confirm'))) await liveStatus(r, 'signed', 'tl_signed', null, { contract: JSON.stringify({ ...(r.contract || {}), signedBy: r.name + ' (paper)', signedAt: new Date().toISOString() }) });
    if (a === 'paid' && await confirmBox(t('markPaidQ'), `<p>${esc(t('markPaidB'))}</p>`, t('confirm'))) await liveStatus(r, 'booked', 'tl_paid', { dep: totals(r.quote || defaultQuote(r)).deposit });
    if (a === 'done' && await confirmBox(t('doneQ'), `<p>${esc(t('doneB'))}</p>`, t('confirm'))) await liveStatus(r, 'completed', 'tl_done');
    if (a === 'cancel' && await confirmBox(t('cancelQ'), `<p>${esc(t('cancelB'))}</p>`, t('b_cancel'))) await liveStatus(r, 'cancelled', 'tl_cancel');
    return refresh();
  }
  if (a === 'signed') { if (await confirmBox(t('markSignedQ'), `<p>${esc(t('markSignedB'))}</p>`, t('confirm'))) update(r, { status: 'signed', contract: { ...(r.contract || {}), signedBy: r.name, signedAt: new Date().toISOString() } }, { key: 'tl_signed' }); }
  if (a === 'paid') { if (await confirmBox(t('markPaidQ'), `<p>${esc(t('markPaidB'))}</p>`, t('confirm'))) update(r, { status: 'booked' }, { key: 'tl_paid', v: { dep: totals(r.quote || defaultQuote(r)).deposit } }); }
  if (a === 'done') { if (await confirmBox(t('doneQ'), `<p>${esc(t('doneB'))}</p>`, t('confirm'))) update(r, { status: 'completed' }, { key: 'tl_done' }); }
  if (a === 'cancel') { if (await confirmBox(t('cancelQ'), `<p>${esc(t('cancelB'))}</p>`, t('b_cancel'))) update(r, { status: 'cancelled' }, { key: 'tl_cancel' }); }
  refresh();
}

/* ---------------- quick quote ---------------- */
function blankQuick() { return { name: '', phone: '', email: '', eventDate: '', place: 0, ask: '', q: { lines: [], discount: 0, deposit: 0, note: '' }, ref: 'SKYP-Q' + String(Math.floor(100 + Math.random() * 900)) }; }
function renderQuick() {
  const Q = state.quick || (state.quick = blankQuick());
  const box = $('#tab-quick');
  box.innerHTML = `<div class="qq">
    <div class="card qq-left"><h2>${esc(t('qqTitle'))}</h2><p class="hint">${esc(t('qqSub'))}</p>
      <label>${esc(t('qqClient'))}<input id="qqName" value="${esc(Q.name)}" autocomplete="off"></label>
      <div class="two"><label>${esc(t('qqPhone'))}<input id="qqPhone" type="tel" value="${esc(Q.phone)}"></label><label>${esc(t('qqEmail'))}<input id="qqEmail" type="email" value="${esc(Q.email)}"></label></div>
      <div class="two"><label>${esc(t('qqDate'))}<input id="qqDate" type="date" value="${esc(Q.eventDate)}"></label>
        <label>${esc(t('qqPlace'))}<select id="qqPlace">${t('places').map((p, i) => `<option value="${i}" ${Number(Q.place) === i ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label></div>
      <div class="ask"><label for="qqAsk">${icon('assistant')} ${esc(t('qqAsk'))}</label><textarea id="qqAsk" rows="3" placeholder="${esc(t('qqAskPh'))}">${esc(Q.ask)}</textarea>
        <button type="button" class="btn btn-violet" id="qqBuild">${esc(t('qqBuild'))}</button><p class="hint" id="qqMsg" aria-live="polite"></p></div>
    </div>
    <div class="card qq-right"><div class="ed" id="qqEd"></div>
      <div class="qq-btns"><button type="button" class="btn btn-ghost" id="qqNew">${esc(t('qqNew'))}</button><button type="button" class="btn btn-sky" id="qqPdf">${esc(t('download'))}</button><button type="button" class="btn btn-pink" id="qqSend">${esc(t('qqSend'))}</button></div>
    </div></div>`;
  const ed = $('#qqEd');
  const draw = () => { ed.innerHTML = lineEditor(Q.q); save(); };
  draw(); bindLineEditor(ed, Q.q, draw, save);
  $('.qq-left', box).oninput = e => {
    const m = { qqName: 'name', qqPhone: 'phone', qqEmail: 'email', qqDate: 'eventDate', qqAsk: 'ask' }[e.target.id];
    if (m) { Q[m] = e.target.value; save(); }
  };
  $('#qqPlace').onchange = e => { Q.place = Number(e.target.value); save(); };
  $('#qqBuild').onclick = () => {
    const items = parseItems(Q.ask, catalog());
    if (!items.length) { $('#qqMsg').textContent = t('qqNoItems'); return; }
    items.forEach(it => { const ex = Q.q.lines.find(l => l.key === it.key); if (ex) ex.qty = it.key === 'bull' ? Math.max(3, it.qty) : it.qty; else Q.q.lines.push(line(it.key, it.qty)); });
    if (Number(Q.place) === 2 && !Q.q.lines.some(l => l.key === 'generator')) Q.q.lines.push(line('generator', 1));
    if (!Q.q.lines.some(l => l.label === t('extraDelivery'))) Q.q.lines.push({ key: '', label: t('extraDelivery'), qty: 1, price: 0, unit: 'event' });
    Q.q.deposit = Math.round(totals(Q.q).total * 0.3 / 10) * 10;
    draw(); $('#qqMsg').textContent = t('qqBuilt');
  };
  const quickData = () => ({ ref: Q.ref, issued: new Date().toISOString(), name: Q.name || '—', phone: Q.phone, email: Q.email, eventDate: Q.eventDate, locationType: t('places')[Q.place] });
  $('#qqPdf').onclick = async e => {
    if (!Q.name) { toast(t('qqNeedName')); $('#qqName').focus(); return; }
    const b = e.currentTarget, l = b.textContent; b.textContent = t('making'); b.disabled = true;
    try { await downloadPdf(quoteDoc(Q.q, quickData(), lang), `${lang === 'es' ? 'Cotizacion' : 'Quote'}-${Q.name.replace(/\W+/g, '-')}.pdf`); } catch { toast('PDF error'); } finally { b.textContent = l; b.disabled = false; }
  };
  $('#qqSend').onclick = () => {
    if (!Q.name) { toast(t('qqNeedName')); $('#qqName').focus(); return; }
    if (LIVE && !Q.email) { toast(t('qqNeedEmail')); $('#qqEmail').focus(); return; }
    if (!Q.phone && !Q.email) { toast(t('qqNeedContact')); $('#qqPhone').focus(); return; }
    const fake = { ref: Q.ref, name: Q.name, phone: Q.phone, email: Q.email, eventDate: Q.eventDate || today(), created: new Date().toISOString(), status: 'new', selections: {}, timeline: [] };
    openFlow('quote', fake, { step: 1, q: Q.q, onSent: () => { state.quick = blankQuick(); save(); } });
  };
  $('#qqNew').onclick = () => { state.quick = blankQuick(); save(); renderQuick(); };
}

/* ---------------- calendar ---------------- */
let calMonth = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })(), calSel = today();
function renderCal() {
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  $('#calTitle').textContent = calMonth.toLocaleDateString(loc(), { month: 'long', year: 'numeric' });
  $('#legend').innerHTML = `<span class="lg busy"></span>${esc(t('legBusy'))} <span class="lg some-out"></span>${esc(t('legOut'))} <span class="lg full"></span>${esc(t('legFull'))} <span class="lg closed"></span>${esc(t('legClosed'))}`;
  const start = new Date(y, m, 1 - new Date(y, m, 1).getDay());
  let html = [...Array(7)].map((_, i) => `<div class="dow">${esc(new Date(2026, 10, 1 + i).toLocaleDateString(loc(), { weekday: 'short' }))}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), iso = dISO(d), info = dayInfo(iso);
    const cls = ['cell', d.getMonth() !== m ? 'out-m' : '', iso === today() ? 'today' : '', iso === calSel ? 'sel' : '', info.closed ? 'closed' : info.full ? 'full' : info.out.length ? 'some-out' : info.evs.length ? 'busy' : ''].join(' ');
    html += `<button type="button" class="${cls}" data-day="${iso}"><span class="n">${d.getDate()}</span>${info.evs.slice(0, 3).map(r => `<span class="ev st-${r.status}">${esc(r.name.split(' ')[0])}</span>`).join('')}${info.evs.length > 3 ? `<span class="more">+${info.evs.length - 3}</span>` : ''}</button>`;
    if (i === 34 && new Date(start.getFullYear(), start.getMonth(), start.getDate() + 35).getMonth() !== m) break;
  }
  $('#cal').innerHTML = html;
  renderDay();
}
function renderDay() {
  const info = dayInfo(calSel);
  const items = catalog().filter(i => ownOf(i) > 0);
  $('#day').innerHTML = `<h3>${esc(fDate(calSel))}</h3>
    ${info.closed ? `<p class="flag">${esc(t('dayClosed'))}</p>` : info.full ? `<p class="flag red">${esc(t('dayFull'))}</p>` : ''}
    <div class="day-grid"><div><h4>${esc(t('dayEvents'))}</h4>${info.evs.length ? `<ul class="evl">${info.evs.map(r => `<li><a href="#" data-open="${r.ref}">${esc(fTime(r.startTime))} · ${esc(r.name)}</a> <span class="badge st-${r.status}">${esc(t('st')[r.status])}</span></li>`).join('')}</ul>` : `<p>${esc(t('noEvents'))}</p>`}
      <p class="hint">${esc(t('dayNote'))}</p><p><button type="button" class="btn btn-sm btn-ghost" id="closeDay">${esc(info.closed ? t('openDay') : t('closeDay'))}</button></p></div>
    <div><h4>${esc(t('dayStock'))}</h4><ul class="stock">${items.map(i => { const free = Math.max(0, ownOf(i) - (info.used[i.key] || 0)); return `<li class="${free ? '' : 'zero'}"><span>${esc(nameOf(i.key))}</span><b>${free ? free : esc(t('soldOut'))}</b></li>`; }).join('')}</ul></div></div>`;
}

/* ---------------- inventory (explicit Save) ---------------- */
let invDraft = {}, invDate = null;
function renderInv() {
  invDate = invDate || calSel;
  const used = usedOn(invDate);
  const dirty = Object.keys(invDraft).length > 0;
  $('#tab-inventory').innerHTML = `
    <div class="inv-head"><label for="invDate">${esc(t('invDate'))}</label><input type="date" id="invDate" value="${esc(invDate)}">
      <span class="sp"></span><button type="button" class="btn btn-leaf" id="addItem">+ ${esc(t('addItem'))}</button><button type="button" class="btn btn-pink" id="invSave" ${dirty ? '' : 'disabled'}>${esc(t('save'))}</button></div>
    <p class="flag unsaved" ${dirty ? '' : 'hidden'}>${esc(t('unsaved'))}</p>
    <div class="table-wrap"><table class="inv"><thead><tr><th>${esc(t('invItem'))}</th><th>${esc(t('invOwn'))}</th><th>${esc(t('invUsed'))}</th><th>${esc(t('invFree'))}</th><th></th></tr></thead><tbody>
    ${catalog().map(it => {
      const own = invDraft[it.key] ?? ownOf(it), u = used[it.key] || 0, free = Math.max(0, own - u), pct = own ? (free / own) * 100 : 0;
      return `<tr class="${invDraft[it.key] !== undefined ? 'changed' : ''}"><td>${esc(it[lang] || it.en)}</td><td><input type="number" min="0" value="${own}" data-own="${it.key}" aria-label="${esc(it[lang] || it.en)}"></td><td class="num">${Math.min(own, u)}</td>
        <td><div class="free"><b>${free}</b><div class="bar ${free === 0 ? 'none' : pct < 34 ? 'low' : ''}"><i style="width:${pct}%"></i></div></div></td>
        <td>${it.custom ? `<button type="button" class="btn btn-sm btn-ghost" data-del="${it.key}">${esc(t('removeItem'))}</button>` : ''}</td></tr>`;
    }).join('')}</tbody></table></div>`;
}
async function addItemDialog() {
  const ok = await confirmBox(t('addItemT'), `
    <label>${esc(t('iName'))}<input id="niName" required></label>
    <label>${esc(t('iNameEs'))}<input id="niName2"></label>
    <div class="two"><label>${esc(t('iQty'))}<input id="niQty" type="number" min="0" value="1"></label>
      <label>${esc(t('iPrice'))}<input id="niPrice" type="number" min="0" step="0.01" value="0"></label></div>
    <label>${esc(t('iUnit'))}<select id="niUnit"><option value="each">${esc(t('uEach'))}</option><option value="hour">${esc(t('uHour'))}</option><option value="event">${esc(t('uEvent'))}</option></select></label>`, t('save'));
  if (!ok) return;
  const name = $('#niName').value.trim(); if (!name) return;
  const other = $('#niName2').value.trim();
  state.custom.push({ key: 'c-' + Date.now().toString(36), custom: true, en: lang === 'es' ? (other || name) : name, es: lang === 'es' ? name : (other || name),
    own: Math.max(0, Number($('#niQty').value) || 0), price: Math.max(0, Number($('#niPrice').value) || 0), unit: $('#niUnit').value });
  save(); renderInv(); toast(t('added'));
}

/* ---------------- price list (explicit Save) ---------------- */
let priceDraft = {};
function renderPrices() {
  const dirty = Object.keys(priceDraft).length > 0;
  const unit = it => it.unit === 'hour' ? t('perHour') : it.unit === 'event' ? '' : it.key.startsWith('tent') || it.key.startsWith('jump') ? '' : t('each');
  const groups = GROUPS.map(([g, name]) => [name[lang], catalog().filter(i => groupOf(i) === g)]).filter(([, l]) => l.length);
  $('#tab-prices').innerHTML = `
    <div class="inv-head"><p class="hint">${esc(t('prHint'))}</p><span class="sp"></span><button type="button" class="btn btn-ghost btn-sm" id="restorePrices">${esc(t('restore'))}</button><button type="button" class="btn btn-pink" id="priceSave" ${dirty ? '' : 'disabled'}>${esc(t('save'))}</button></div>
    <p class="flag unsaved" ${dirty ? '' : 'hidden'}>${esc(t('unsaved'))}</p>
    <div class="price-groups">${groups.map(([title, list]) => `<div class="card pg"><h3>${esc(title)}</h3>${list.map(it => {
      const v = priceDraft[it.key] ?? priceOf(it.key);
      return it.key === 'generator' && !v ? `<label class="pr-row"><span>${esc(it[lang] || it.en)}<small class="sub">${esc(t('perEvent'))}</small></span><span class="pr-in">$<input type="number" min="0" step="0.01" value="${v}" data-price="${it.key}"></span></label>`
        : `<label class="pr-row ${priceDraft[it.key] !== undefined ? 'changed' : ''}"><span>${esc(it[lang] || it.en)}</span><span class="pr-in">$<input type="number" min="0" step="0.01" value="${v}" data-price="${it.key}"> <small>${esc(unit(it))}</small></span></label>`;
    }).join('')}</div>`).join('')}
      <div class="card pg"><h3>${esc(t('perEvent'))}</h3><p class="pr-row"><span>${esc(t('extraDelivery'))}</span><small>${esc(t('perEvent'))}</small></p><p class="pr-row"><span>${esc(t('extraDecor'))}</span><small>${esc(t('perEvent'))}</small></p></div>
    </div>
    <div class="card rules"><h3>${esc(t('prRules'))}</h3><ul><li>${esc(t('prR1'))}</li><li>${esc(t('prR2'))}</li><li>${esc(t('prR3'))}</li></ul></div>`;
}

/* ---------------- assistant ---------------- */
const agent = createAgent({
  t, lang: () => lang, REQ: () => REQ, byRef, fDate, money, totals, usedOn, catalog, ownOf, nameOf, priceOf, dISO,
  estimateLines: r => (r.quote ? r.quote.lines : defaultQuote(r).lines), isClosed: iso => state.closed.includes(iso), tasks
});
function aiSay(html, me, actions) {
  const m = document.createElement('div'); m.className = 'msg ' + (me ? 'me' : 'ai');
  m.innerHTML = html + (actions && actions.length ? `<div class="msg-acts">${actions.map(a => `<button type="button" class="btn btn-sm btn-pink" data-agent="${esc(a.act)}">${esc(a.label)}</button>`).join('')}</div>` : '');
  $('#aiLog').append(m); $('#aiLog').scrollTop = $('#aiLog').scrollHeight;
}
function aiAsk(q) {
  aiSay(esc(q), true);
  const typing = document.createElement('div'); typing.className = 'msg ai typing'; typing.innerHTML = '<i></i><i></i><i></i>'; $('#aiLog').append(typing);
  $('#aiLog').scrollTop = $('#aiLog').scrollHeight;
  setTimeout(() => { typing.remove(); const r = agent.reply(q); aiSay(r.html, false, r.actions); }, 550);
}
function renderAssistant() {
  $('#aiQuick').innerHTML = t('aiQ').map(q => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('');
  $('[data-t=aiNote]').textContent = t('aiNote');
  if (!$('#aiLog').children.length) aiSay(esc(t('ai_hi')));
}
function agentAction(a) {
  const i = a.indexOf(':'), k = a.slice(0, i), v = a.slice(i + 1);
  if (k === 'open') { filter = 'all'; current = v; openTab('requests'); selectReq(v, true); }
  if (k === 'quote') { current = v; openTab('requests'); openFlow('quote', byRef(v)); }
  if (k === 'quick') {
    state.quick = state.quick || blankQuick();
    JSON.parse(v).forEach(it => { const ex = state.quick.q.lines.find(l => l.key === it.key); if (ex) ex.qty = it.qty; else state.quick.q.lines.push(line(it.key, it.qty)); });
    if (!state.quick.q.lines.some(l => l.label === t('extraDelivery'))) state.quick.q.lines.push({ key: '', label: t('extraDelivery'), qty: 1, price: 0, unit: 'event' });
    state.quick.q.deposit = Math.round(totals(state.quick.q).total * 0.3 / 10) * 10;
    save(); openTab('quick');
  }
}

/* ---------------- global wiring ---------------- */
function applyLang() {
  document.documentElement.lang = lang;
  $$('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  $$('[data-tp]').forEach(el => { el.placeholder = t(el.dataset.tp); });
  $$('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  store.set('sp-panel-lang', lang);
}
function refresh() { if (currentTab === 'requests') { renderTabs(); renderList(); renderDetail(); } else openTab(currentTab, true); }

$$('.lang button').forEach(b => b.addEventListener('click', () => { lang = b.dataset.lang; applyLang(); $('#aiLog').innerHTML = ''; if (!$('#app').hidden) openTab(currentTab, true); else if ($('#pwForm').hidden) showLogin(); }));
$('#enterDemo').addEventListener('click', () => { sessionStorage.setItem('sp-panel-in', '1'); LIVE = false; start(); });
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('#loginErr'); err.hidden = true; $('#loginBtn').disabled = true;
  try {
    const d = await fetch(CONFIG.api, { method: 'POST', body: new URLSearchParams({ action: 'login', password: $('#pw').value }) }).then(r => r.json());
    if (!d.ok) { err.textContent = t('e_' + d.error) !== 'e_' + d.error ? t('e_' + d.error) : d.error; err.hidden = false; return; }
    TOKEN = d.token; sessionStorage.setItem('sp-tok', TOKEN); $('#pw').value = '';
    if (d.mustChange) { $('#loginForm').hidden = true; $('#pwForm').hidden = false; $('#pw1').focus(); return; }
    startLive();
  } catch { err.textContent = t('e_net'); err.hidden = false; } finally { $('#loginBtn').disabled = false; }
});
$('#pwForm').addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('#pwErr'); err.hidden = true;
  if ($('#pw1').value !== $('#pw2').value) { err.textContent = t('e_match'); err.hidden = false; return; }
  try {
    const d = await api('changePassword', { newPassword: $('#pw1').value });
    if (!d.ok) { err.textContent = t('e_' + d.error); err.hidden = false; return; }
    $('#pwForm').hidden = true; startLive();
  } catch (x) { if (x.message !== 'auth') { err.textContent = t('e_net'); err.hidden = false; } }
});
$('#logout').addEventListener('click', () => { TOKEN = ''; sessionStorage.removeItem('sp-tok'); location.reload(); });
$('#refresh').addEventListener('click', async () => { await loadLive(); refresh(); });
function showLogin() {
  $('#app').hidden = true; $('#login').hidden = false; $('#guideSw').hidden = true; $('#logout').hidden = true;
  const live = !!CONFIG.api;
  $('#loginForm').hidden = !live; $('#pwForm').hidden = true;
  $('#demoP').hidden = live; $('#enterDemo').textContent = live ? t('seeDemo') : t('enterDemo');
  if (live) setTimeout(() => $('#pw').focus(), 50);
}
async function loadLive() {
  busy(true);
  try {
    const d = await api('list');
    if (!d.ok) throw new Error(d.error);
    REQ = d.rows; STRIPE_ON = !!d.stripe;
    const s = d.settings || {};
    ['own', 'prices', 'custom', 'closed', 'reviewLink', 'guide'].forEach(k => { if (s[k] !== undefined) state[k] = s[k]; });
    $('#guideOn').checked = !!state.guide;
  } catch (e) { if (e.message !== 'auth') toast(t('e_net')); throw e; } finally { busy(false); }
}
async function startLive() {
  LIVE = true;
  state = Object.assign(FRESH(), store.get('sp-panel-live', {}));
  try { await loadLive(); } catch { return; }
  $('#login').hidden = true; $('#app').hidden = false; $('#guideSw').hidden = false; $('#logout').hidden = false; $('#refresh').hidden = false; $('#demoTag').hidden = true;
  current = REQ.find(r => r.status === 'new')?.ref || REQ[0]?.ref;
  calSel = today(); calMonth = new Date(pDate(calSel).getFullYear(), pDate(calSel).getMonth(), 1);
  openTab('home');
  clearInterval(startLive.timer);
  startLive.timer = setInterval(async () => { if (document.hidden || $('#flow').open || $('#dlg').open) return; try { await loadLive(); if (['home', 'requests', 'calendar'].includes(currentTab)) refresh(); } catch { /* shown */ } }, 120000);
}
$('#guideOn').addEventListener('change', e => { state.guide = e.target.checked; save(); renderGuide(); renderDetail(); if (!state.guide) toast(t('guideOff')); });
document.addEventListener('click', e => {
  const tab = e.target.closest('[data-tab]'); if (tab) return openTab(tab.dataset.tab);
  if (e.target.closest('#gOff')) { state.guide = false; $('#guideOn').checked = false; save(); renderGuide(); renderDetail(); toast(t('guideOff')); return; }
  const go = e.target.closest('[data-go]'); if (go) return openTab(go.dataset.go);
  const op = e.target.closest('[data-open]'); if (op) { e.preventDefault(); filter = 'all'; current = op.dataset.open; openTab('requests'); return selectReq(op.dataset.open, true); }
  const ag = e.target.closest('[data-agent]'); if (ag) return agentAction(ag.dataset.agent);
  const fb = e.target.closest('[data-f]'); if (fb && fb.closest('#flow')) return flowAct(fb.dataset.f);
});
$('#flowX').addEventListener('click', () => $('#flow').close());
$('#q').addEventListener('input', renderList);
$('#filters').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { filter = b.dataset.f; renderFilters(); renderList(); } });
$('#list').addEventListener('click', e => {
  if (e.target.closest('#resetDemo')) {
    localStorage.removeItem('sp-panel2'); localStorage.removeItem('sp-demo-requests');
    state = FRESH(); invDraft = {}; priceDraft = {}; $('#guideOn').checked = true;
    REQ = loadRequests(); current = REQ[0]?.ref; renderGuide(); refresh(); toast(t('resetDone')); return;
  }
  const b = e.target.closest('[data-ref]'); if (b) selectReq(b.dataset.ref, true);
});
$('#detail').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act(b.dataset.act); });
$('#calPrev').addEventListener('click', () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); renderCal(); });
$('#calNext').addEventListener('click', () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); renderCal(); });
$('#cal').addEventListener('click', e => { const c = e.target.closest('[data-day]'); if (c) { calSel = c.dataset.day; invDate = calSel; renderCal(); if (matchMedia('(max-width: 959px)').matches) $('#day').scrollIntoView({ behavior: 'smooth' }); } });
$('#day').addEventListener('click', e => {
  if (e.target.id === 'closeDay') { const i = state.closed.indexOf(calSel); if (i >= 0) state.closed.splice(i, 1); else state.closed.push(calSel); save(); renderCal(); }
});
$('#tab-inventory').addEventListener('input', e => {
  const k = e.target.dataset.own; if (!k) return;
  invDraft[k] = Math.max(0, Number(e.target.value) || 0);
  $('#invSave').disabled = false; $('.unsaved', $('#tab-inventory')).hidden = false; e.target.closest('tr').classList.add('changed');
});
$('#tab-inventory').addEventListener('change', e => { if (e.target.id === 'invDate') { invDate = e.target.value || today(); renderInv(); } });
$('#tab-inventory').addEventListener('click', async e => {
  if (e.target.id === 'invSave') { Object.assign(state.own, invDraft); invDraft = {}; save(); renderInv(); toast(t('saved')); }
  if (e.target.id === 'addItem') addItemDialog();
  const del = e.target.closest('[data-del]');
  if (del && await confirmBox(t('removeQ'), `<p>${esc(t('removeB'))}</p>`, t('removeItem'))) { state.custom = state.custom.filter(i => i.key !== del.dataset.del); save(); renderInv(); }
});
$('#tab-prices').addEventListener('input', e => {
  const k = e.target.dataset.price; if (!k) return;
  priceDraft[k] = Math.max(0, Number(e.target.value) || 0);
  $('#priceSave').disabled = false; $('.unsaved', $('#tab-prices')).hidden = false; e.target.closest('.pr-row').classList.add('changed');
});
$('#tab-prices').addEventListener('click', e => {
  if (e.target.id === 'priceSave') {
    for (const [k, v] of Object.entries(priceDraft)) { const c = state.custom.find(i => i.key === k); if (c) c.price = v; else state.prices[k] = v; }
    priceDraft = {}; save(); renderPrices(); toast(t('saved'));
  }
  if (e.target.id === 'restorePrices') { state.prices = {}; priceDraft = {}; save(); renderPrices(); toast(t('saved')); }
});
$('#aiForm').addEventListener('submit', e => { e.preventDefault(); const q = $('#aiInput').value.trim(); if (q) { $('#aiInput').value = ''; aiAsk(q); } });
$('#aiQuick').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) aiAsk(b.dataset.q); });
addEventListener('beforeunload', e => { if (Object.keys(invDraft).length || Object.keys(priceDraft).length) { e.preventDefault(); e.returnValue = ''; } });

function start() {
  state = Object.assign(FRESH(), store.get('sp-panel2', {}));
  $('#demoTag').hidden = false;
  $('#login').hidden = true; $('#app').hidden = false; $('#guideSw').hidden = false; $('#guideOn').checked = !!state.guide;
  REQ = loadRequests();
  current = REQ.find(r => r.status === 'new')?.ref || REQ[0]?.ref;
  calSel = REQ.find(r => r.status === 'booked' && r.eventDate >= today())?.eventDate || today();
  calMonth = new Date(pDate(calSel).getFullYear(), pDate(calSel).getMonth(), 1);
  openTab('home');
}
applyLang();
if (CONFIG.api && TOKEN) startLive();
else if (!CONFIG.api && sessionStorage.getItem('sp-panel-in')) start();
else showLogin();
