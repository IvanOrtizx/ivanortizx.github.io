/**
 * iaHuila - Series con IA: lista de espera y accesos al curso
 * -----------------------------------------------------------
 * Pestaña "Lista": cada persona que se anota en camott.com/ia_huila/aprende.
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
  COURSE_KEY: ''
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
    const wa = '=HYPERLINK("https://wa.me/' + digits + '?text=' + encodeURIComponent(msg) + '";"Abrir chat")';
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
        body: 'Hola ' + first + ',\n\nYa quedaste en la lista. El viernes 18 de diciembre te envío por WhatsApp el enlace de la formación gratis: ' +
          'cómo crear series de falso documental con IA, de la idea a la publicación, con el caso real de El Pesebre.\n\n' +
          'Mientras tanto, ve pensando en un tema para tu serie: tu negocio, un producto o algo que te guste.\n\n' +
          'Camilo Ortiz Motta\niaHuila · @ia_Huila\nWhatsApp +57 321 397 3458'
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
    '=HYPERLINK("https://wa.me/' + digits + '?text=' + encodeURIComponent(msg) + '";"Enviar acceso")', '', 0, '']]);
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

function now_() { return Utilities.formatDate(new Date(), SETTINGS.TIMEZONE, 'yyyy-MM-dd HH:mm'); }
function clean_(v, max) { return String(v || '').replace(/[<>]/g, '').replace(/^[=+\-@]+/, '').trim().slice(0, max); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
