/**
 * iaHuila - Series con IA: lista de espera y accesos al curso
 * -----------------------------------------------------------
 * Pestaña "Lista": cada persona que se anota en camott.com/ia_huila/aprende.
 * Pestaña "Visitas": cada vez que alguien abre una de las páginas (aunque no se anote).
 * Pestaña "Resumen": cuántas visitas, personas distintas e inscritos, por origen.
 * Pestaña "Accesos": los compradores del curso completo (camott.com/ia_huila/curso-completo).
 *   Para dar acceso: menú iaHuila > Dar acceso a un comprador.
 *   Para quitarlo: desmarca la casilla "Activo" de esa persona.
 *
 * Configuración (una sola vez):
 *   1. Crea una hoja de Google nueva, por ejemplo "iaHuila - Lista Series con IA".
 *   2. En la hoja: Extensiones > Apps Script. Borra lo que haya, pega este archivo y guarda.
 *   3. Arriba, escoge la función  setup  y dale Ejecutar (acepta los permisos que pida).
 *   4. Implementar > Nueva implementación > tipo: Aplicación web
 *        Ejecutar como: Yo   |   Quién tiene acceso: Cualquier persona
 *      Copia la URL de la aplicación web (termina en /exec) y pégala en
 *      ia_huila/aprende/index.html y en ia_huila/curso-completo/index.html, en la línea  const API = '';
 *   5. Pega la clave del curso (te la da Claude, no está en GitHub) en COURSE_KEY, abajo,
 *      y vuelve a implementar: Implementar > Gestionar implementaciones > Editar > Nueva versión.
 */

const SETTINGS = {
  SHEET_NAME: 'Lista',
  TIMEZONE: 'America/Bogota',
  // Te llega un correo cada vez que alguien se anota. Déjalo vacío ('') para no recibirlo.
  NOTIFY_EMAIL: 'ivancamiloortizmotta@gmail.com',
  // Le llega un correo de confirmación a la persona si dejó su correo.
  CONFIRM_TO_PERSON: true,
  // Mensaje que se arma en la columna "Enviar por WhatsApp". {nombre} se reemplaza solo.
  LAUNCH_MESSAGE: 'Hola {nombre}, soy Camilo de iaHuila. Ya salió la formación gratis de Series con IA, como te prometí: https://camott.com/ia_huila/curso/',
  FREE_URL: 'https://camott.com/ia_huila/curso/',
  COURSE_URL: 'https://camott.com/ia_huila/curso-completo/',
  ACCESS_SHEET: 'Accesos',
  // Clave para abrir el curso completo. NO la subas a GitHub: pégala solo aquí, en Apps Script.
  COURSE_KEY: '',
  // Contraseña del panel camott.com/ia_huila/panel/. NO la subas a GitHub.
  ADMIN_KEY: ''
};

const A_HEADERS = ['Fecha', 'Nombre', 'WhatsApp', 'Código', 'Activo', 'Enviar acceso', 'Último ingreso', 'Ingresos', 'Notas'];
const AC = name => A_HEADERS.indexOf(name) + 1;

const HEADERS = ['Fecha', 'Estado', 'Nombre', 'WhatsApp', 'Enviar por WhatsApp', 'Correo', 'Para qué', 'País',
  'Autorización', 'Texto autorizado', 'Origen', 'UTM source', 'UTM campaign', 'Notas', 'ID'];
const STATUSES = ['Nuevo', 'Formación enviada', 'Compró curso', 'Compró PDF', 'No contactar'];
const COL = name => HEADERS.indexOf(name) + 1;

function doGet() {
  return json_({ ok: true, service: 'iaHuila lista de espera' });
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'access') return access_(p);
  if (p.action === 'visit') return visit_(p);
  if (p.action === 'stats') return stats_(p);
  if (p.action === 'doubt') return doubt_(p);
  if (p.action === 'mark') return mark_(p);
  const lock = LockService.getScriptLock();
  try {
    if (p.company) return json_({ ok: true });                         // trampa para bots
    const name = clean_(p.name, 80);
    const phone = String(p.phone || '').replace(/[^\d+]/g, '');
    const digits = phone.replace(/\D/g, '');
    const email = clean_(p.email, 120).toLowerCase();
    if (name.length < 2) return json_({ ok: false, error: 'name' });
    if (digits.length < 8 || digits.length > 15) return json_({ ok: false, error: 'phone' });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json_({ ok: false, error: 'email' });
    if (p.consent !== 'yes') return json_({ ok: false, error: 'consent' });

    lock.waitLock(10000);
    const sh = sheet_();
    // Si el número ya está, no se duplica: se actualiza la fila.
    const last = sh.getLastRow();
    if (last > 1) {
      const nums = sh.getRange(2, COL('WhatsApp'), last - 1, 1).getValues();
      for (let i = 0; i < nums.length; i++) {
        if (String(nums[i][0]).replace(/\D/g, '') === digits) {
          const r = i + 2;
          sh.getRange(r, COL('Nombre')).setValue(name);
          if (email) sh.getRange(r, COL('Correo')).setValue(email);
          sh.getRange(r, COL('Notas')).setValue('Se volvió a anotar ' + now_());
          return json_({ ok: true, repeat: true });
        }
      }
    }
    const first = name.split(' ')[0];
    const msg = SETTINGS.LAUNCH_MESSAGE.replace('{nombre}', first);
    const wa = '=HYPERLINK("https://wa.me/' + digits + '?text=' + encodeURIComponent(msg) + '","Abrir chat")';
    const row = HEADERS.map(h => ({
      'Fecha': now_(), 'Estado': 'Nuevo', 'Nombre': name, 'WhatsApp': "'" + phone, 'Enviar por WhatsApp': wa,
      'Correo': email, 'Para qué': clean_(p.goal, 60), 'País': clean_(p.country, 40),
      'Autorización': 'Sí', 'Texto autorizado': clean_(p.consentText, 400), 'Origen': clean_(p.page, 120),
      'UTM source': clean_(p.utm_source, 60), 'UTM campaign': clean_(p.utm_campaign, 60), 'Notas': '',
      'ID': Utilities.getUuid().slice(0, 8)
    })[h]);
    sh.insertRowAfter(1);
    sh.getRange(2, 1, 1, row.length).setValues([row]);
    statusRule_(sh);

    if (SETTINGS.NOTIFY_EMAIL) {
      MailApp.sendEmail(SETTINGS.NOTIFY_EMAIL, 'Nuevo en la lista de Series con IA: ' + name,
        name + '\nWhatsApp: ' + phone + '\nCorreo: ' + (email || '-') + '\nPara qué: ' + (p.goal || '-') + '\nPaís: ' + (p.country || '-'));
    }
    if (SETTINGS.CONFIRM_TO_PERSON && email) {
      MailApp.sendEmail({
        to: email,
        name: 'Camilo de iaHuila',
        subject: 'Quedaste en la lista de Series con IA',
        body: 'Hola ' + first + ', ya quedaste en la lista. El viernes 18 de diciembre te envío por WhatsApp el enlace de la formación gratis de Series con IA. Camilo Ortiz Motta · iaHuila · WhatsApp +57 321 397 3458',
        htmlBody: confirmHtml_(first)
      });
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: 'server' });
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

/* Ejecuta esta función una vez para crear la pestaña con sus columnas. */
function setup() {
  const sh = sheet_();
  statusRule_(sh);
  accessSheet_();
  visitSheet_();
  SpreadsheetApp.getActive().toast('Listo. Ahora implementa como aplicación web.');
}

/* Prueba rápida desde el editor: agrega una fila de ejemplo. */
function testRow() {
  doPost({ parameter: { name: 'Prueba Ejemplo', phone: '+573000000000', email: '', goal: 'Para mi cuenta',
    country: 'Colombia', consent: 'yes', consentText: 'Prueba desde Apps Script', page: 'apps-script' } });
}

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SETTINGS.SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SETTINGS.SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold')
      .setBackground('#120f2b').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.setColumnWidth(COL('Texto autorizado'), 220);
  }
  return sh;
}

function statusRule_(sh) {
  const rows = Math.max(sh.getMaxRows() - 1, 1);
  sh.getRange(2, COL('Estado'), rows, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build());
}


/* ------------------------------------------------------------------ */
/*  Visitas                                                            */
/* ------------------------------------------------------------------ */
const V_HEADERS = ['Fecha', 'Día', 'Página', 'Origen', 'Viene de', 'Dispositivo', 'Visitante'];

function visit_(p) {
  try {
    const sh = visitSheet_();
    const d = new Date();
    sh.appendRow([
      Utilities.formatDate(d, SETTINGS.TIMEZONE, 'yyyy-MM-dd HH:mm'),
      Utilities.formatDate(d, SETTINGS.TIMEZONE, 'yyyy-MM-dd'),
      clean_(p.page, 80), clean_(p.src, 40) || 'directo', clean_(p.ref, 120),
      clean_(p.dev, 20), clean_(p.vid, 20)
    ]);
  } catch (e) {}
  return json_({ ok: true });
}

function visitSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName('Visitas');
  if (!sh) {
    sh = ss.insertSheet('Visitas');
    sh.getRange(1, 1, 1, V_HEADERS.length).setValues([V_HEADERS]).setFontWeight('bold')
      .setBackground('#120f2b').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    summarySheet_();
  }
  return sh;
}

/* Pestaña Resumen con fórmulas: se actualiza sola. */
function summarySheet_() {
  const ss = SpreadsheetApp.getActive();
  if (ss.getSheetByName('Resumen')) return;
  const sh = ss.insertSheet('Resumen', 0);
  const rows = [
    ['Página para anotarse (aprende)', ''],
    ['Visitas totales', '=COUNTIF(Visitas!C:C,"*aprende*")'],
    ['Personas distintas', '=IFERROR(COUNTUNIQUE(FILTER(Visitas!G2:G,ISNUMBER(SEARCH("aprende",Visitas!C2:C)))),0)'],
    ['Visitas desde la historia', '=COUNTIFS(Visitas!C:C,"*aprende*",Visitas!D:D,"historia")'],
    ['Visitas hoy', '=COUNTIFS(Visitas!C:C,"*aprende*",Visitas!B:B,TEXT(TODAY(),"yyyy-mm-dd"))'],
    ['Inscritos', '=MAX(COUNTA(Lista!C:C)-1,0)'],
    ['Inscritos desde la historia', '=COUNTIF(Lista!L:L,"historia")'],
    ['De cada 100 personas, se anotan', '=IFERROR(ROUND(B6/B3*100,1),0)'],
    ['', ''],
    ['Formación gratis (curso)', ''],
    ['Visitas totales', '=COUNTIF(Visitas!C:C,"*/curso/*")'],
    ['Personas distintas', '=IFERROR(COUNTUNIQUE(FILTER(Visitas!G2:G,ISNUMBER(SEARCH("/curso/",Visitas!C2:C)))),0)'],
    ['', ''],
    ['Página principal (ia_huila)', ''],
    ['Visitas totales', '=COUNTIF(Visitas!C:C,"/ia_huila/")'],
    ['', ''],
    ['Visitas por origen (todas las páginas)', '=QUERY(Visitas!A:G,"select D, count(D) where D is not null group by D order by count(D) desc label count(D) \'Visitas\'",1)']
  ];
  sh.getRange(1, 1, rows.length, 2).setValues(rows);
  [1, 10, 14, 17].forEach(r => sh.getRange(r, 1).setFontWeight('bold').setFontColor('#ff6b1f'));
  sh.setColumnWidth(1, 280); sh.setColumnWidth(2, 160);
}

/* ------------------------------------------------------------------ */
/*  Accesos al curso completo                                          */
/* ------------------------------------------------------------------ */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('iaHuila')
    .addItem('Dar acceso a un comprador', 'giveAccess')
    .addToUi();
}

function giveAccess() {
  const ui = SpreadsheetApp.getUi();
  const n = ui.prompt('Dar acceso', 'Nombre del comprador:', ui.ButtonSet.OK_CANCEL);
  if (n.getSelectedButton() !== ui.Button.OK || !n.getResponseText().trim()) return;
  const w = ui.prompt('Dar acceso', 'WhatsApp con indicativo del país (ej. 573001234567 o 5214921234567):', ui.ButtonSet.OK_CANCEL);
  if (w.getSelectedButton() !== ui.Button.OK) return;
  const name = clean_(n.getResponseText(), 80);
  const digits = w.getResponseText().replace(/\D/g, '');
  if (digits.length < 8) { ui.alert('Revisa el número: debe llevar el indicativo del país.'); return; }
  const code = code_();
  const first = name.split(' ')[0];
  const msg = 'Hola ' + first + ', gracias por comprar Series con IA. Entra aquí: ' + SETTINGS.COURSE_URL +
    '\nTu WhatsApp: +' + digits + '\nTu código: ' + code + '\nEl acceso es personal, por favor no lo compartas.';
  const sh = accessSheet_();
  sh.insertRowAfter(1);
  sh.getRange(2, 1, 1, A_HEADERS.length).setValues([[now_(), name, "'+" + digits, code, true,
    '=HYPERLINK("https://wa.me/' + digits + '?text=' + encodeURIComponent(msg) + '","Enviar acceso")', '', 0, '']]);
  sh.getRange(2, AC('Activo')).insertCheckboxes().check();
  ui.alert('Listo. Código de ' + first + ': ' + code + '\nToca "Enviar acceso" en su fila para mandárselo por WhatsApp.');
}

function access_(p) {
  const digits = String(p.phone || '').replace(/\D/g, '');
  const code = String(p.code || '').trim().toUpperCase();
  if (!SETTINGS.COURSE_KEY) return json_({ ok: false, error: 'setup' });
  if (digits.length < 8 || code.length < 4) return json_({ ok: false, error: 'data' });
  const sh = accessSheet_();
  const last = sh.getLastRow();
  if (last < 2) return json_({ ok: false, error: 'denied' });
  const rows = sh.getRange(2, 1, last - 1, A_HEADERS.length).getValues();
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (String(r[AC('WhatsApp') - 1]).replace(/\D/g, '') === digits && String(r[AC('Código') - 1]).toUpperCase() === code) {
      if (r[AC('Activo') - 1] !== true) return json_({ ok: false, error: 'inactive' });
      sh.getRange(i + 2, AC('Último ingreso')).setValue(now_());
      sh.getRange(i + 2, AC('Ingresos')).setValue((Number(r[AC('Ingresos') - 1]) || 0) + 1);
      return json_({ ok: true, key: SETTINGS.COURSE_KEY, name: String(r[AC('Nombre') - 1]).split(' ')[0] });
    }
  }
  return json_({ ok: false, error: 'denied' });
}

function accessSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SETTINGS.ACCESS_SHEET);
  if (!sh) sh = ss.insertSheet(SETTINGS.ACCESS_SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, A_HEADERS.length).setValues([A_HEADERS]).setFontWeight('bold')
      .setBackground('#120f2b').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}

function code_() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

/* Correo de confirmación con el estilo de iaHuila */
function confirmHtml_(first) {
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const wa = 'https://wa.me/573213973458?text=' + encodeURIComponent('Hola Camilo, ya me anoté a Series con IA.');
  const F = "font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;";
  return '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"></head>' +
  '<body style="margin:0;padding:0;background:#120f2b;">' +
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#120f2b;"><tr><td align="center" style="padding:28px 14px;">' +
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#1b1838;border-radius:22px;border:1px solid #3a2f63;">' +
  // cabecera
  '<tr><td style="padding:26px 28px 0 28px;' + F + '">' +
    '<table role="presentation" cellpadding="0" cellspacing="0"><tr>' +
    '<td style="padding-right:10px;"><img src="https://camott.com/ia_huila/img/logo.jpg" width="38" height="38" alt="iaHuila" style="display:block;border-radius:50%;border:2px solid #ff6b1f;"></td>' +
    '<td style="' + F + 'font-size:15px;font-weight:900;color:#ffffff;">ia<span style="color:#ff6b1f;">Huila</span> · Series con IA</td>' +
    '</tr></table></td></tr>' +
  // título
  '<tr><td style="padding:26px 28px 0 28px;' + F + '">' +
    '<div style="font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:#22d3ee;">Formación gratis</div>' +
    '<div style="font-size:34px;line-height:1.05;font-weight:900;letter-spacing:-1px;color:#ffffff;margin-top:10px;">' + esc(first) + ', quedaste<br><span style="color:#ff6b1f;">en la lista</span></div>' +
    '<p style="font-size:16px;line-height:1.6;color:#c9c5e0;margin:16px 0 0 0;">El viernes te envío por WhatsApp el enlace de la formación. Te voy a mostrar cómo creo series de falso documental con IA, de la idea a la publicación, con el caso real de El Pesebre.</p>' +
    '<div style="margin-top:16px;"><span style="display:inline-block;background:#fcc43c;color:#120f2b;font-weight:800;font-size:14px;padding:8px 14px;border-radius:999px;">Viernes 18 de diciembre · gratis</span></div>' +
  '</td></tr>' +
  // imagen
  '<tr><td style="padding:22px 28px 0 28px;"><img src="https://camott.com/ia_huila/aprende/img/A.jpg" width="504" alt="San José, director del pesebre" style="display:block;width:100%;max-width:504px;height:auto;border-radius:16px;border:1px solid #3a2f63;"></td></tr>' +
  // cifras
  '<tr><td style="padding:18px 28px 0 28px;' + F + '">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' +
    '<td width="50%" style="padding:12px 14px;background:#120f2b;border-radius:12px;' + F + '"><div style="font-size:24px;font-weight:900;color:#ff6b1f;">+2,7 millones</div><div style="font-size:13px;color:#c9c5e0;">vistas del capítulo 1</div></td>' +
    '<td width="8"></td>' +
    '<td width="50%" style="padding:12px 14px;background:#120f2b;border-radius:12px;' + F + '"><div style="font-size:24px;font-weight:900;color:#ffffff;">93%</div><div style="font-size:13px;color:#c9c5e0;">de gente que no me seguía</div></td>' +
    '</tr></table></td></tr>' +
  // tarea
  '<tr><td style="padding:22px 28px 0 28px;' + F + '">' +
    '<div style="padding:16px 18px;border-radius:14px;background:#2a1f2e;border:1px solid #6b4a1f;">' +
    '<div style="font-size:15px;font-weight:800;color:#fcc43c;">Mientras tanto</div>' +
    '<div style="font-size:15px;line-height:1.55;color:#c9c5e0;margin-top:4px;">Ve pensando en un tema para tu serie: tu negocio, un producto o algo que te guste. En la formación lo vas a convertir en tu primera idea.</div>' +
    '</div></td></tr>' +
  // botón
  '<tr><td align="center" style="padding:24px 28px 0 28px;">' +
    '<a href="' + wa + '" style="display:inline-block;background:#ff6b1f;color:#ffffff;' + F + 'font-size:16px;font-weight:800;text-decoration:none;padding:15px 28px;border-radius:999px;">Escríbeme por WhatsApp</a>' +
  '</td></tr>' +
  // firma
  '<tr><td style="padding:26px 28px 28px 28px;' + F + '">' +
    '<div style="border-top:1px solid #3a2f63;padding-top:18px;font-size:14px;line-height:1.5;color:#c9c5e0;">' +
    '<b style="color:#ffffff;">Camilo Ortiz Motta</b> · iaHuila · @ia_Huila<br>WhatsApp +57 321 397 3458 · <a href="https://camott.com/ia_huila/" style="color:#fcc43c;">camott.com/ia_huila</a>' +
    '</div></td></tr>' +
  '</table>' +
  '<div style="' + F + 'font-size:12px;color:#8f8ab0;margin-top:14px;max-width:560px;">Recibes este correo porque te anotaste en camott.com/ia_huila/aprende. Si no quieres recibir más mensajes, respóndelo con la palabra BAJA.</div>' +
  '</td></tr></table></body></html>';
}

function now_() { return Utilities.formatDate(new Date(), SETTINGS.TIMEZONE, 'yyyy-MM-dd HH:mm'); }
function clean_(v, max) { return String(v || '').replace(/[<>]/g, '').replace(/^[=+\-@]+/, '').trim().slice(0, max); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }


/* ------------------------------------------------------------------ */
/*  Panel privado (camott.com/ia_huila/panel/)                         */
/* ------------------------------------------------------------------ */
function stats_(p) {
  if (!SETTINGS.ADMIN_KEY || String(p.key || '') !== SETTINGS.ADMIN_KEY) {
    Utilities.sleep(800);
    return json_({ ok: false, error: 'key' });
  }
  const ss = SpreadsheetApp.getActive();
  const f = v => v instanceof Date ? Utilities.formatDate(v, SETTINGS.TIMEZONE, 'yyyy-MM-dd HH:mm') : String(v || '');
  const read = (name, cols, max) => {
    const sh = ss.getSheetByName(name);
    if (!sh || sh.getLastRow() < 2) return [];
    const n = sh.getLastRow() - 1, start = Math.max(2, sh.getLastRow() - max + 1);
    return sh.getRange(start, 1, Math.min(n, max), sh.getLastColumn()).getValues()
      .map(r => cols.map(c => f(r[c])));
  };
  // Visitas: Fecha, Página, Origen, Dispositivo, Visitante, Viene de
  const visits = read('Visitas', [0, 2, 3, 5, 6, 4], 20000);
  // Lista: Fecha, Estado, Nombre, WhatsApp, Para qué, País, UTM source, Correo
  const leads = read(SETTINGS.SHEET_NAME, [0, 1, 2, 3, 6, 7, 11, 5], 5000);
  // Accesos: Fecha, Nombre, WhatsApp, Activo, Último ingreso, Ingresos
  const access = read(SETTINGS.ACCESS_SHEET, [0, 1, 2, 4, 6, 7], 2000);
  // Dudas: Fecha, Nombre, WhatsApp, Duda, Estado, Enlace, Archivo
  const doubts = read('Dudas', [0, 1, 2, 3, 6, 4, 5], 1000);
  return json_({ ok: true, now: f(new Date()), visits: visits, leads: leads, access: access, doubts: doubts,
    sheet: ss.getUrl() });
}


/* ------------------------------------------------------------------ */
/*  Caja de dudas del curso completo                                  */
/* ------------------------------------------------------------------ */
const D_HEADERS = ['Fecha', 'Nombre', 'WhatsApp', 'Duda', 'Enlace', 'Archivo', 'Estado', 'Responder'];

function doubt_(p) {
  const digits = String(p.phone || '').replace(/\D/g, '');
  const code = String(p.code || '').trim().toUpperCase();
  if (digits.length < 8 || code.length < 4) return json_({ ok: false, error: 'denied' });
  const sh = accessSheet_(); const last = sh.getLastRow();
  if (last < 2) return json_({ ok: false, error: 'denied' });
  const rows = sh.getRange(2, 1, last - 1, A_HEADERS.length).getValues();
  let who = null;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (String(r[AC('WhatsApp') - 1]).replace(/\D/g, '') === digits && String(r[AC('Código') - 1]).toUpperCase() === code) {
      if (r[AC('Activo') - 1] !== true) return json_({ ok: false, error: 'inactive' });
      who = r; break;
    }
  }
  if (!who) return json_({ ok: false, error: 'denied' });
  const text = String(p.text || '').trim().slice(0, 5000);
  if (text.length < 3) return json_({ ok: false, error: 'data' });
  const name = String(p.name || '').trim().slice(0, 80) || String(who[AC('Nombre') - 1]);
  const link = String(p.link || '').trim().slice(0, 500);
  let fileUrl = '';
  if (p.fileData) {
    const bytes = Utilities.base64Decode(String(p.fileData));
    if (bytes.length > 10 * 1024 * 1024) return json_({ ok: false, error: 'size' });
    const fname = name + ' - ' + String(p.fileName || 'archivo').slice(0, 120);
    const f = doubtsFolder_().createFile(Utilities.newBlob(bytes, String(p.fileType || 'application/octet-stream'), fname));
    fileUrl = f.getUrl();
  }
  const ds = doubtSheet_();
  ds.appendRow([now_(), name, '+' + digits, text, link, fileUrl, 'Pendiente', '']);
  ds.getRange(ds.getLastRow(), 8).setFormula('=HYPERLINK("https://wa.me/' + digits + '","Responder")');
  if (SETTINGS.NOTIFY_EMAIL) {
    MailApp.sendEmail(SETTINGS.NOTIFY_EMAIL, 'Nueva duda en Series con IA: ' + name,
      name + ' (+' + digits + ') escribió:\n\n' + text +
      (link ? '\n\nEnlace: ' + link : '') + (fileUrl ? '\n\nArchivo: ' + fileUrl : '') +
      '\n\nResponder por WhatsApp: https://wa.me/' + digits);
  }
  return json_({ ok: true });
}

function doubtSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName('Dudas');
  if (!sh) sh = ss.insertSheet('Dudas');
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, D_HEADERS.length).setValues([D_HEADERS]).setFontWeight('bold')
      .setBackground('#120f2b').setFontColor('#ffffff');
    sh.setFrozenRows(1); sh.setColumnWidth(4, 420);
    sh.getRange('G2:G').setDataValidation(SpreadsheetApp.newDataValidation()
      .requireValueInList(['Pendiente', 'Respondida'], true).build());
  }
  return sh;
}

function doubtsFolder_() {
  const it = DriveApp.getFoldersByName('Dudas Series con IA');
  return it.hasNext() ? it.next() : DriveApp.createFolder('Dudas Series con IA');
}


/* Marca a un inscrito desde el panel (por ejemplo, "Formación enviada") */
function mark_(p) {
  if (!SETTINGS.ADMIN_KEY || String(p.key || '') !== SETTINGS.ADMIN_KEY) return json_({ ok: false, error: 'key' });
  const digits = String(p.phone || '').replace(/\D/g, '');
  const status = String(p.status || 'Formación enviada');
  if (STATUSES.indexOf(status) < 0 || digits.length < 7) return json_({ ok: false, error: 'data' });
  const sh = SpreadsheetApp.getActive().getSheetByName(SETTINGS.SHEET_NAME);
  if (!sh || sh.getLastRow() < 2) return json_({ ok: false, error: 'none' });
  const vals = sh.getRange(2, COL('WhatsApp'), sh.getLastRow() - 1, 1).getValues();
  let n = 0;
  for (let i = 0; i < vals.length; i++) {
    if (String(vals[i][0]).replace(/\D/g, '') === digits) { sh.getRange(i + 2, COL('Estado')).setValue(status); n++; }
  }
  return json_({ ok: n > 0, updated: n });
}
