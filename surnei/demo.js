(function () {
// Lógica del servidor. Aquí se decide quién puede ver y hacer cada cosa.
// "A" es el adaptador de datos: Google Sheets y Drive en producción, memoria en la demo.

const TABLAS = {
  Config: ['id', 'valor'],
  Categorias: ['id', 'grupo', 'entrenadorId'],
  Usuarios: ['id', 'rol', 'nombre', 'usuario', 'sal', 'clave', 'ver', 'activo', 'cambiar', 'ultimo'],
  Acudientes: ['id', 'nombre', 'cedula', 'celular', 'sal', 'clave', 'ver', 'ultimo'],
  Deportistas: ['id', 'nombre', 'tipoDoc', 'numDoc', 'nacimiento', 'genero', 'barrio', 'direccion', 'comuna', 'estrato', 'eps', 'salud', 'saludDetalle', 'categoria', 'acudienteId', 'parentesco', 'estado', 'ingreso', 'especial', 'nota', 'solicitud', 'autoriza', 'creado', 'imagen', 'imagenDetalle', 'antiguo'],
  Documentos: ['id', 'deportistaId', 'tipo', 'nombre', 'mime', 'archivo', 'estado', 'nota', 'subidoPor', 'fecha'],
  Pagos: ['id', 'deportistaId', 'periodo', 'valor', 'fechaPago', 'metodo', 'archivo', 'estado', 'nota', 'registradoPor', 'creado', 'grupo'],
  Entrenamientos: ['id', 'categorias', 'fecha', 'lugar', 'archivo', 'lista', 'faltaron', 'nota', 'entrenadorId', 'registradoPor', 'creado'],
  Torneos: ['id', 'nombre', 'lugar', 'inicio', 'fin', 'categorias', 'arbitraje', 'convocados', 'entrenadorId', 'creado'],
  Partidos: ['id', 'torneoId', 'rival', 'fecha', 'hora', 'lugar', 'marcador', 'llegaron', 'debenArbitraje', 'cerrado', 'nota', 'creado'],
  Avisos: ['id', 'tipo', 'deportistaId', 'clave', 'fecha', 'por'],
  Bitacora: ['id', 'fecha', 'quien', 'accion', 'detalle']
};

const CAMPOS_FAMILIA = ['barrio', 'direccion', 'comuna', 'estrato', 'eps', 'salud', 'saludDetalle'];
const CAMPOS_DEP = ['nombre', 'tipoDoc', 'numDoc', 'nacimiento', 'genero', 'categoria', 'parentesco', 'ingreso', 'especial', 'nota', 'antiguo'].concat(CAMPOS_FAMILIA);
const MIMES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

class Falla extends Error { constructor(m, codigo) { super(m); this.codigo = codigo || ''; } }
const exigir = (c, m) => { if (!c) throw new Falla(m); };
const txt = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, max || 200);
const soloNum = v => String(v == null ? '' : v).replace(/\D/g, '');
const docLimpio = v => String(v == null ? '' : v).toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 20);
const celular = v => { const n = soloNum(v); return n.length === 12 && n.startsWith('57') ? n.slice(2) : n; };

const fila = (t, id) => A.tabla(t).find(x => x.id === String(id));
const debe = (t, id) => { const f = fila(t, id); if (!f) throw new Falla('Ese registro ya no existe. Actualice la página.'); return f; };
// Textos de fábrica anteriores: si el club no los había cambiado, se usan los nuevos.
const ANTES = {
  documentos: 'Documento de identidad* Certificado de EPS* Foto del deportista Otro documento',
  msgPago: 'Hola {acudiente}, le escribimos del Club Deportivo Surnei. La mensualidad de {mes} de {deportista} está pendiente. {valores} {medios} Si ya pagó, puede subir el comprobante aquí: {enlace} Gracias por apoyar su proceso.'
};
const config = () => { const c = Object.assign({}, CONFIG_BASE); A.tabla('Config').forEach(f => { if (f.id in c && f.valor.replace(/\s+/g, ' ').trim() !== ANTES[f.id]) c[f.id] = f.valor; }); return c; };
const anotar = (u, accion, detalle) => A.agregar('Bitacora', { id: A.id(), fecha: A.ahora(), quien: u ? u.nombre : 'Página pública', accion, detalle: txt(detalle, 300) });

/* ---------- Entrada ---------- */

function atender(req) {
  try {
    const accion = String(req.accion || ''), d = req.datos || {};
    if (Object.prototype.hasOwnProperty.call(PUBLICAS, accion)) return { ok: true, datos: PUBLICAS[accion](d) };
    const u = quienEs(req.token);
    const a = Object.prototype.hasOwnProperty.call(ACCIONES, accion) ? ACCIONES[accion] : null;
    exigir(a, 'Acción desconocida.');
    if (!a.roles.includes(u.rol)) throw new Falla('No tiene permiso para hacer esto.');
    if (u.cambiar === 'si' && !['sesion', 'cambiarClave'].includes(accion)) throw new Falla('Primero cambie su contraseña.');
    const datos = a.fn(d, u) || {};
    if (accion === 'archivo') return { ok: true, datos };
    return { ok: true, datos, estado: estadoPara(accion === 'cambiarClave' ? quienEs(datos.token) : u) };
  } catch (e) {
    if (e instanceof Falla) return { ok: false, error: e.message, codigo: e.codigo };
    A.log(e);
    return { ok: false, error: 'Algo falló en el servidor. Intente de nuevo.' };
  }
}

function quienEs(token) {
  const [cuerpo, firma] = String(token || '').split('~');
  const malo = () => new Falla('Su sesión terminó. Entre de nuevo.', 'sesion');
  if (!cuerpo || !firma || A.firma('sesion|' + cuerpo) !== firma) throw malo();
  const [tipo, id, ver, vence] = cuerpo.split('.');
  if (+vence < A.reloj()) throw malo();
  const f = fila(tipo === 'A' ? 'Acudientes' : 'Usuarios', id);
  if (!f || f.ver !== ver || (tipo !== 'A' && f.activo !== 'si')) throw malo();
  return Object.assign({}, f, { rol: tipo === 'A' ? 'acudiente' : f.rol });
}

function darToken(f, tipo) {
  const c = [tipo, f.id, f.ver, A.reloj() + (tipo === 'A' ? 30 : 7) * 864e5].join('.');
  return c + '~' + A.firma('sesion|' + c);
}

const cifrar = (sal, clave) => A.firma('clave|' + sal + '|' + clave);

function ponerClave(tabla, f, clave, cambiar) {
  const sal = A.id(), c = { sal, clave: cifrar(sal, clave), ver: String((+f.ver || 0) + 1) };
  if (tabla === 'Usuarios') c.cambiar = cambiar ? 'si' : '';
  A.cambiar(tabla, f.id, c);
}

/* ---------- Lo que se puede hacer sin entrar ---------- */

const PUBLICAS = {
  publico() {
    const c = config(), us = A.tabla('Usuarios'), pub = {};
    ['whatsapp', 'correo', 'horarioMenores', 'lugarMenores', 'horarioMayores', 'lugarMayores'].forEach(k => { pub[k] = c[k]; });
    return { config: pub, hoy: A.hoy(), categorias: A.tabla('Categorias').map(k => ({ id: k.id, grupo: k.grupo, entrenador: (us.find(u => u.id === k.entrenadorId) || {}).nombre || '' })) };
  },

  entrar(d) {
    const usuario = docLimpio(d.usuario), clave = String(d.clave || '').trim();
    exigir(usuario && clave, 'Escriba su usuario y su PIN.');
    if (A.intentos(usuario) >= 5) throw new Falla('Demasiados intentos. Espere 15 minutos o pida un PIN nuevo al club.');
    const prueba = (t, campo) => A.tabla(t).filter(f => docLimpio(f[campo]) === usuario && f.clave && (t !== 'Usuarios' || f.activo === 'si')).find(f => cifrar(f.sal, clave) === f.clave);
    let f = prueba('Usuarios', 'usuario'), tipo = 'U';
    if (!f) { f = prueba('Acudientes', 'cedula'); tipo = 'A'; }
    if (!f) { A.fallo(usuario); throw new Falla('El usuario o el PIN no coinciden.'); }
    A.limpiarIntentos(usuario);
    A.cambiar(tipo === 'A' ? 'Acudientes' : 'Usuarios', f.id, { ultimo: A.ahora() });
    const token = darToken(f, tipo);
    return { token, estado: estadoPara(quienEs(token)) };
  },

  inscribir(d) {
    exigir(!d.sitio, 'No se pudo enviar.');
    if (A.intentos('inscripciones') >= 40) throw new Falla('Hay muchas solicitudes en este momento. Intente en unos minutos.');
    A.fallo('inscripciones');
    exigir(d.autoriza === true, 'Falta aceptar la autorización de tratamiento de datos.');
    exigir(['si', 'no'].includes(d.imagen), 'Responda si autoriza el uso de imagen.');
    const dep = validarDep(d.deportista || {}, true), ac = validarAcu(d.acudiente || {});
    if (A.tabla('Deportistas').some(x => docLimpio(x.numDoc) === dep.numDoc))
      throw new Falla('No pudimos completar la inscripción con esos datos. Escríbanos al WhatsApp del club y le ayudamos.');
    const c = categoriaSugerida(dep.nacimiento, A.hoy().slice(0, 4));
    exigir(c, 'Por ahora recibimos deportistas hasta Sub 20.');
    // Los datos del acudiente quedan en la solicitud. Nunca pisan los de un acudiente que ya existe.
    A.agregar('Deportistas', Object.assign(dep, { id: A.id(), categoria: c, acudienteId: '', estado: 'pendiente', ingreso: '', especial: '', nota: '', solicitud: JSON.stringify(ac), antiguo: d.antiguo === 'si' ? 'si' : 'no', creado: A.ahora() }, firmas(d, ac.nombre + ', documento ' + ac.cedula)));
    anotar(null, 'Inscripción recibida', dep.nombre);
    return {};
  }
};

// Deja constancia de quién autorizó, cuándo y qué versión del texto aceptó.
function firmas(d, quien) {
  const sello = A.ahora() + ' por ' + quien + ' (texto ' + VERSION_AUTORIZACION + ')', r = {};
  if (d.autoriza) r.autoriza = sello;
  if (['si', 'no'].includes(d.imagen)) { r.imagen = d.imagen; r.imagenDetalle = sello; }
  return r;
}

// Quien ya entrenaba paga el mes completo; el nuevo paga desde el día en que ingresa.
function fechaIngreso(d) {
  if (d.antiguo === 'si') return A.hoy().slice(0, 7) + '-01';
  const f = d.ingreso || A.hoy();
  exigir(fechaValida(f), 'Revise la fecha de ingreso.');
  return f;
}

function validarDep(d, completo) {
  const s = {};
  CAMPOS_DEP.forEach(k => { if (k in d) s[k] = txt(d[k], ['nota', 'saludDetalle'].includes(k) ? 600 : 120); });
  if ('numDoc' in s) s.numDoc = docLimpio(s.numDoc);
  if (completo || 'nombre' in s) exigir(s.nombre && s.nombre.length > 4, 'Escriba el nombre completo del deportista.');
  if (completo || 'numDoc' in s) exigir(s.numDoc && s.numDoc.length > 4, 'Revise el número de documento del deportista.');
  if (completo || 'nacimiento' in s) exigir(fechaValida(s.nacimiento) && s.nacimiento < A.hoy() && edadEn(s.nacimiento, A.hoy()) < 40, 'Revise la fecha de nacimiento.');
  if (s.ingreso) exigir(fechaValida(s.ingreso), 'Revise la fecha de ingreso.');
  if (s.especial) { s.especial = soloNum(s.especial); exigir(s.especial !== '', 'La mensualidad especial debe ser un número.'); }
  if (s.categoria) exigir(CATEGORIAS_BASE.some(c => c.id === s.categoria), 'Elija una categoría.');
  if ('antiguo' in s && !['si', 'no'].includes(s.antiguo)) delete s.antiguo;
  if ('salud' in s) { s.salud = ['si', 'reserva'].includes(s.salud) ? s.salud : 'no'; if (s.salud !== 'si') s.saludDetalle = ''; else exigir(s.saludDetalle, 'Cuéntenos cuál es la enfermedad o discapacidad.'); }
  return s;
}

function validarAcu(a) {
  const s = { nombre: txt(a.nombre, 120), cedula: docLimpio(a.cedula), celular: celular(a.celular) };
  exigir(s.nombre.length > 4, 'Escriba el nombre completo del acudiente.');
  exigir(s.cedula.length > 4, 'Revise la cédula del acudiente.');
  exigir(/^3\d{9}$/.test(s.celular), 'El celular del acudiente debe tener 10 números y empezar por 3.');
  return s;
}

/* ---------- Permisos sobre cada registro ---------- */

const susCategorias = u => A.tabla('Categorias').filter(c => c.entrenadorId === u.id).map(c => c.id);

function depPermitido(id, u) {
  const dep = debe('Deportistas', id);
  if (u.rol === 'admin' || (u.rol === 'acudiente' && dep.acudienteId === u.id)) return dep;
  throw new Falla('No tiene permiso para ver este deportista.');
}

function guardarAdjunto(ar, carpeta, soloImagen) {
  exigir(ar && ar.base64, 'Falta el archivo.');
  exigir(MIMES.includes(ar.mime) && !(soloImagen && ar.mime === 'application/pdf'), soloImagen ? 'Debe ser una foto.' : 'Solo se aceptan fotos o archivos PDF.');
  exigir(ar.base64.length < 11.5e6, 'El archivo es muy pesado. El máximo es 8 MB.');
  const b = ar.base64.slice(0, 16), firmas = { 'image/jpeg': '/9j/', 'image/png': 'iVBOR', 'image/webp': 'UklGR', 'application/pdf': 'JVBER' };
  exigir(b.startsWith(firmas[ar.mime]), 'El archivo parece dañado. Intente con otro.');
  return A.guardarArchivo(carpeta, ar.mime, ar.base64);
}

const T = ['admin'], TE = ['admin', 'entrenador'], TF = ['admin', 'acudiente'], TODOS = ['admin', 'entrenador', 'acudiente'];

const ACCIONES = {
  sesion: { roles: TODOS, fn: () => ({}) },

  cambiarClave: { roles: TODOS, fn(d, u) {
    exigir(cifrar(u.sal, String(d.actual || '').trim()) === u.clave, 'La clave actual no coincide.');
    const n = String(d.nueva || '').trim();
    exigir(n.length >= (u.rol === 'admin' ? 8 : 6), 'La clave nueva debe tener mínimo ' + (u.rol === 'admin' ? 8 : 6) + ' caracteres.');
    exigir(n !== String(d.actual).trim(), 'Escriba una clave distinta a la actual.');
    const t = u.rol === 'acudiente' ? 'Acudientes' : 'Usuarios';
    ponerClave(t, u, n, false);
    return { token: darToken(fila(t, u.id), u.rol === 'acudiente' ? 'A' : 'U') };
  } },

  archivo: { roles: TODOS, fn(d, u) {
    let f;
    if (d.tabla === 'Documentos') { f = debe('Documentos', d.id); depPermitido(f.deportistaId, u); }
    else if (d.tabla === 'Pagos') { f = debe('Pagos', d.id); depPermitido(f.deportistaId, u); }
    else if (d.tabla === 'Entrenamientos') { f = debe('Entrenamientos', d.id); exigir(u.rol === 'admin' || f.entrenadorId === u.id || (u.rol === 'entrenador' && lista(f.categorias).some(c => susCategorias(u).includes(c))), 'No tiene permiso para ver esta foto.'); }
    exigir(f && f.archivo, 'No hay archivo.');
    return A.leerArchivo(f.archivo);
  } },

  /* Deportistas */
  guardarDeportista: { roles: TF, fn(d, u) {
    if (d.id) {
      depPermitido(d.id, u);
      const c = validarDep(d.deportista || {}, false);
      if (u.rol !== 'admin') Object.keys(c).forEach(k => { if (!CAMPOS_FAMILIA.includes(k)) delete c[k]; });
      if (c.numDoc) exigir(!A.tabla('Deportistas').some(x => x.id !== d.id && docLimpio(x.numDoc) === c.numDoc), 'Ya hay otro deportista con ese documento.');
      if (u.rol === 'admin' && d.acudiente) c.acudienteId = cambiarAcudiente(fila('Acudientes', debe('Deportistas', d.id).acudienteId), validarAcu(d.acudiente), d.id);
      if (u.rol === 'admin') Object.assign(c, firmasCambiadas(d, debe('Deportistas', d.id), u));
      A.cambiar('Deportistas', d.id, c);
      anotar(u, 'Editó deportista', fila('Deportistas', d.id).nombre);
      return { id: d.id };
    }
    exigir(u.rol === 'admin', 'No tiene permiso para hacer esto.');
    const s = validarDep(d.deportista || {}, true), ac = validarAcu(d.acudiente || {});
    exigir(s.categoria, 'Elija una categoría.');
    exigir(!A.tabla('Deportistas').some(x => docLimpio(x.numDoc) === s.numDoc), 'Ya hay un deportista con ese documento.');
    const a = vincularAcudiente(ac, true), id = A.id();
    A.agregar('Deportistas', Object.assign({ especial: '', nota: '' }, s, { id, acudienteId: a.id, estado: 'activo', ingreso: fechaIngreso({ antiguo: d.antiguo, ingreso: s.ingreso }), antiguo: d.antiguo === 'si' ? 'si' : 'no', solicitud: '', creado: A.ahora() }, firmas(d, 'documento firmado en el club, registrado por ' + u.nombre)));
    anotar(u, 'Agregó deportista', s.nombre);
    return { id };
  } },

  autorizar: { roles: ['acudiente'], fn(d, u) {
    const dep = depPermitido(d.id, u), quien = u.nombre + ', documento ' + u.cedula;
    exigir(d.autoriza === true || dep.autoriza, 'Falta aceptar la autorización de tratamiento de datos.');
    exigir(['si', 'no'].includes(d.imagen), 'Responda si autoriza el uso de imagen.');
    A.cambiar('Deportistas', dep.id, firmas({ autoriza: !dep.autoriza, imagen: d.imagen }, quien));
    anotar(u, d.imagen === 'si' ? 'Autorizó datos e imagen' : 'Autorizó datos, no imagen', dep.nombre);
  } },

  aprobar: { roles: T, fn(d, u) {
    const dep = debe('Deportistas', d.id);
    exigir(dep.estado === 'pendiente', 'Esta inscripción ya fue revisada.');
    exigir(CATEGORIAS_BASE.some(c => c.id === d.categoria), 'Elija una categoría.');
    const a = vincularAcudiente(JSON.parse(dep.solicitud), false);
    A.cambiar('Deportistas', dep.id, { estado: 'activo', categoria: d.categoria, acudienteId: a.id, ingreso: fechaIngreso(d), antiguo: d.antiguo === 'si' ? 'si' : 'no', solicitud: '' });
    anotar(u, 'Aprobó inscripción', dep.nombre);
    return { acudienteId: a.id, tienePin: !!a.clave };
  } },

  estadoDeportista: { roles: T, fn(d, u) {
    const dep = debe('Deportistas', d.id);
    exigir(['activo', 'retirado'].includes(d.estado) && dep.estado !== 'pendiente', 'Estado no válido.');
    A.cambiar('Deportistas', dep.id, { estado: d.estado });
    anotar(u, d.estado === 'activo' ? 'Reactivó deportista' : 'Retiró deportista', dep.nombre);
  } },

  eliminarDeportista: { roles: T, fn(d, u) {
    const dep = debe('Deportistas', d.id);
    ['Documentos', 'Pagos'].forEach(t => A.tabla(t).filter(x => x.deportistaId === dep.id).forEach(x => { if (x.archivo) A.borrarArchivo(x.archivo); A.borrar(t, x.id); }));
    A.tabla('Avisos').filter(x => x.deportistaId === dep.id).forEach(x => A.borrar('Avisos', x.id));
    A.borrar('Deportistas', dep.id);
    if (dep.acudienteId && !A.tabla('Deportistas').some(x => x.acudienteId === dep.acudienteId)) A.borrar('Acudientes', dep.acudienteId);
    anotar(u, dep.estado === 'pendiente' ? 'Descartó inscripción' : 'Eliminó deportista', 'Registro ' + dep.id);
  } },

  recategorizar: { roles: T, fn(d, u) {
    const anio = String(d.anio);
    exigir(/^20\d\d$/.test(anio), 'Año no válido.');
    const c = A.tabla('Deportistas').filter(x => x.estado === 'activo' && (d.ids || []).includes(x.id)).map(x => ({ id: x.id, categoria: categoriaSugerida(x.nacimiento, anio) })).filter(x => x.categoria);
    A.cambiarVarios('Deportistas', c);
    anotar(u, 'Actualizó categorías ' + anio, c.length + ' deportistas');
  } },

  pinAcudiente: { roles: T, fn(d, u) {
    const a = debe('Acudientes', d.id), pin = A.azar(6);
    ponerClave('Acudientes', a, pin);
    A.limpiarIntentos(docLimpio(a.cedula));
    anotar(u, 'Generó PIN de acudiente', a.nombre);
    return { pin, nombre: a.nombre, usuario: a.cedula, celular: a.celular };
  } },

  miCelular: { roles: ['acudiente'], fn(d, u) {
    const c = celular(d.celular);
    exigir(/^3\d{9}$/.test(c), 'El celular debe tener 10 números y empezar por 3.');
    A.cambiar('Acudientes', u.id, { celular: c });
  } },

  /* Documentos */
  subirDocumento: { roles: TF, fn(d, u) {
    const dep = depPermitido(d.deportistaId, u), t = tiposDocumento(config()).find(x => x.nombre === d.tipo);
    exigir(t, 'Elija qué documento es.');
    exigir(A.tabla('Documentos').filter(x => x.deportistaId === dep.id).length < 30, 'Este perfil ya tiene muchos documentos. Borre alguno primero.');
    const archivo = guardarAdjunto(d.archivo, 'Documentos/' + dep.nombre + ' ' + dep.numDoc);
    // Reemplaza el rechazado del mismo tipo
    A.tabla('Documentos').filter(x => x.deportistaId === dep.id && x.tipo === t.nombre && x.estado === 'rechazado').forEach(x => { A.borrarArchivo(x.archivo); A.borrar('Documentos', x.id); });
    A.agregar('Documentos', { id: A.id(), deportistaId: dep.id, tipo: t.nombre, nombre: txt(d.archivo.nombre, 100), mime: d.archivo.mime, archivo, estado: u.rol === 'admin' ? 'aprobado' : 'revision', nota: '', subidoPor: u.rol === 'admin' ? 'Club: ' + u.nombre : u.nombre, fecha: A.ahora() });
  } },

  revisarDocumento: { roles: T, fn(d) {
    debe('Documentos', d.id);
    exigir(['aprobado', 'rechazado'].includes(d.estado), 'Estado no válido.');
    A.cambiar('Documentos', d.id, { estado: d.estado, nota: txt(d.nota, 200) });
  } },

  borrarDocumento: { roles: TF, fn(d, u) {
    const x = debe('Documentos', d.id);
    depPermitido(x.deportistaId, u);
    exigir(u.rol === 'admin' || x.estado !== 'aprobado', 'El club ya aprobó este documento. Pídale al club que lo cambie.');
    A.borrarArchivo(x.archivo); A.borrar('Documentos', x.id);
  } },

  /* Pagos */
  guardarPago: { roles: TF, fn(d, u) {
    const dep = depPermitido(d.deportistaId, u), hoy = A.hoy(), c = config(), admin = u.rol === 'admin';
    // Un pago puede cubrir la inscripción y el primer mes con un solo comprobante: 'INS+2027-01'.
    const ps = [...new Set(String(d.periodo || '').split('+'))];
    exigir(ps.length <= 2 && ps.every(p => p === 'INS' || /^20\d\d-(0[1-9]|1[0-2])$/.test(p)), 'Elija qué está pagando.');
    exigir(fechaValida(d.fechaPago) && d.fechaPago <= hoy, 'Revise la fecha en que se hizo el pago.');
    if (!admin) {
      exigir(diasEntre(d.fechaPago, hoy) <= 60, 'Ese pago es muy antiguo. Escríbale al club para registrarlo.');
      exigir(ps.every(p => seCobra(c, dep, p) && (p === 'INS' || p <= siguienteMes(siguienteMes(hoy.slice(0, 7))))), 'Ese pago no se puede reportar desde aquí.');
      exigir(d.archivo, 'Adjunte la foto del comprobante.');
    }
    exigir(!A.tabla('Pagos').some(p => p.deportistaId === dep.id && ps.includes(p.periodo) && p.estado !== 'rechazado'), 'Eso ya tiene un pago registrado.');
    const valores = ps.map(p => ps.length === 1 && admin && d.valor !== undefined && d.valor !== '' ? soloNum(d.valor) : String(valorMensualidad(c, dep, p, d.fechaPago)));
    exigir(valores.every(v => v !== ''), 'Escriba el valor.');
    const ult = ps[ps.length - 1], archivo = d.archivo ? guardarAdjunto(d.archivo, 'Comprobantes/' + (ult === 'INS' ? 'Inscripciones' : ult)) : '', grupo = ps.length > 1 ? A.id() : '';
    ps.forEach((periodo, i) => A.agregar('Pagos', { id: A.id(), deportistaId: dep.id, periodo, valor: valores[i], fechaPago: d.fechaPago, metodo: txt(d.metodo, 40), archivo, estado: admin ? 'confirmado' : 'reportado', nota: txt(d.nota, 200), registradoPor: u.nombre, creado: A.ahora(), grupo }));
    if (admin) anotar(u, 'Registró pago', dep.nombre + ' ' + ps.map(nombreMes).join(' y ') + ' ' + valores.join(' + '));
  } },

  revisarPago: { roles: T, fn(d, u) {
    const p = debe('Pagos', d.id), confirma = d.estado === 'confirmado', todos = A.tabla('Pagos');
    exigir(['confirmado', 'rechazado'].includes(d.estado), 'Estado no válido.');
    // Los pagos del mismo comprobante se revisan juntos.
    const juntos = p.grupo && p.estado === 'reportado' ? todos.filter(x => x.grupo === p.grupo && x.estado === 'reportado') : [p];
    const cambios = juntos.map(q => {
      const c = { estado: d.estado, nota: txt(d.nota, 200) };
      if (confirma) {
        exigir(!todos.some(x => x.id !== q.id && x.deportistaId === q.deportistaId && x.periodo === q.periodo && x.estado === 'confirmado'), 'Ya hay un pago confirmado de ' + nombreMes(q.periodo) + '.');
        if (d.fechaPago) { exigir(fechaValida(d.fechaPago) && d.fechaPago <= A.hoy(), 'Revise la fecha.'); c.fechaPago = d.fechaPago; }
        const v = d.valores ? d.valores[q.id] : juntos.length === 1 ? d.valor : undefined;
        if (v !== undefined) { c.valor = soloNum(v); exigir(c.valor !== '', 'Escriba el valor.'); }
      }
      return [q.id, c];
    });
    cambios.forEach(([id, c]) => A.cambiar('Pagos', id, c));
    anotar(u, confirma ? 'Confirmó pago' : 'Rechazó pago', (fila('Deportistas', p.deportistaId) || {}).nombre + ' ' + juntos.map(q => nombreMes(q.periodo)).join(' y '));
  } },

  marcarAviso: { roles: TE, fn(d, u) {
    exigir(['pago', 'cumple', 'docs', 'arbitraje'].includes(d.tipo), 'Aviso no válido.');
    const dep = debe('Deportistas', d.deportistaId);
    exigir(u.rol === 'admin' || d.tipo === 'cumple' || d.tipo === 'arbitraje', 'No tiene permiso para hacer esto.');
    A.agregar('Avisos', { id: A.id(), tipo: d.tipo, deportistaId: dep.id, clave: txt(d.clave, 60), fecha: A.ahora(), por: u.nombre });
  } },

  /* Entrenamientos */
  guardarEntrenamiento: { roles: TE, fn(d, u) {
    const hoy = A.hoy(), prev = d.id ? fila('Entrenamientos', d.id) : null, mias = susCategorias(u);
    // Un reintento por mala señal no duplica el registro: la página envía siempre el mismo id.
    const cats = prev ? lista(prev.categorias) : (d.categorias || []).filter(c => CATEGORIAS_BASE.some(x => x.id === c));
    exigir(cats.length, 'Elija la categoría.');
    exigir(u.rol === 'admin' || cats.every(c => mias.includes(c)), 'Esa categoría no está a su cargo.');
    const fecha = prev ? prev.fecha : (u.rol === 'admin' ? d.fecha : hoy);
    exigir(fechaValida(fecha) && fecha <= hoy, 'Revise la fecha del entrenamiento.');
    if (prev && u.rol !== 'admin') exigir(prev.fecha === hoy, 'La asistencia solo se puede corregir el mismo día. Pídale al club que la cambie.');
    if (!prev) {
      const otro = A.tabla('Entrenamientos').find(x => x.fecha === fecha && lista(x.categorias).some(c => cats.includes(c)));
      exigir(!otro, 'Ya hay asistencia de esa categoría en esa fecha. Ábrala desde la lista para corregirla.');
    }
    const plantel = prev ? lista(prev.lista) : A.tabla('Deportistas').filter(x => x.estado === 'activo' && cats.includes(x.categoria)).map(x => x.id);
    exigir(plantel.length, 'No hay deportistas activos en esa categoría.');
    const c = { faltaron: (d.faltaron || []).filter(i => plantel.includes(i)).join(','), nota: txt(d.nota, 300) };
    if (d.archivo) c.archivo = guardarAdjunto(d.archivo, 'Entrenamientos/' + fecha.slice(0, 7), true);
    if (prev) { A.cambiar('Entrenamientos', prev.id, c); if (c.archivo && prev.archivo) A.borrarArchivo(prev.archivo); return { id: prev.id }; }
    exigir(c.archivo, 'Falta la foto grupal del entrenamiento.');
    const cfg = config(), g = (fila('Categorias', cats[0]) || {}).grupo, id = /^[\w-]{8,40}$/.test(d.id || '') ? d.id : A.id();
    A.agregar('Entrenamientos', Object.assign(c, { id, categorias: cats.join(','), fecha, lugar: txt(d.lugar, 80) || (g === 'mayores' ? cfg.lugarMayores : cfg.lugarMenores), lista: plantel.join(','), entrenadorId: u.rol === 'entrenador' ? u.id : (fila('Categorias', cats[0]) || {}).entrenadorId || '', registradoPor: u.nombre, creado: A.ahora() }));
    return { id };
  } },

  borrarEntrenamiento: { roles: T, fn(d, u) {
    const x = debe('Entrenamientos', d.id);
    if (x.archivo) A.borrarArchivo(x.archivo);
    A.borrar('Entrenamientos', x.id);
    anotar(u, 'Borró entrenamiento', x.fecha + ' ' + x.categorias);
  } },

  /* Torneos y partidos */
  guardarTorneo: { roles: TE, fn(d, u) {
    if (d.id) torneoPermitido(d.id, u);
    const c = { nombre: txt(d.nombre, 100), lugar: txt(d.lugar, 100), inicio: d.inicio || '', fin: d.fin || '', arbitraje: soloNum(d.arbitraje) };
    exigir(c.nombre, 'Escriba el nombre del torneo.');
    exigir(fechaValida(c.inicio), 'Elija la fecha de inicio.');
    if (c.fin) exigir(fechaValida(c.fin) && c.fin >= c.inicio, 'La fecha final debe ser posterior al inicio.');
    const act = A.tabla('Deportistas').filter(x => x.estado === 'activo'), antes = d.id ? lista(fila('Torneos', d.id).convocados) : [];
    const conv = (d.convocados || []).filter(i => antes.includes(i) || act.some(x => x.id === i));
    c.convocados = conv.join(',');
    c.categorias = (d.categorias || []).filter(k => CATEGORIAS_BASE.some(x => x.id === k)).join(',');
    exigir(c.categorias, 'Elija al menos una categoría.');
    if (d.id) { A.cambiar('Torneos', d.id, c); return { id: d.id }; }
    const id = A.id();
    A.agregar('Torneos', Object.assign(c, { id, entrenadorId: u.id, creado: A.ahora() }));
    return { id };
  } },

  borrarTorneo: { roles: TE, fn(d, u) {
    const t = torneoPermitido(d.id, u);
    A.tabla('Partidos').filter(p => p.torneoId === t.id).forEach(p => A.borrar('Partidos', p.id));
    A.borrar('Torneos', t.id);
    anotar(u, 'Borró torneo', t.nombre);
  } },

  guardarPartido: { roles: TE, fn(d, u) {
    const p = d.id ? debe('Partidos', d.id) : null, t = torneoPermitido(p ? p.torneoId : d.torneoId, u);
    const c = { rival: txt(d.rival, 80), fecha: d.fecha || '', hora: /^\d\d:\d\d$/.test(d.hora || '') ? d.hora : '', lugar: txt(d.lugar, 80), marcador: txt(d.marcador, 20), nota: txt(d.nota, 300) };
    exigir(c.rival, 'Escriba el rival.');
    exigir(fechaValida(c.fecha), 'Elija la fecha del partido.');
    const conv = lista(t.convocados).concat(p ? lista(p.llegaron) : []);
    if (d.llegaron) {
      c.llegaron = d.llegaron.filter(i => conv.includes(i)).join(',');
      c.debenArbitraje = (d.debenArbitraje || []).filter(i => lista(c.llegaron).includes(i)).join(',');
      c.cerrado = 'si';
    }
    if (p) { A.cambiar('Partidos', p.id, c); return { id: p.id }; }
    const id = A.id();
    A.agregar('Partidos', Object.assign({ llegaron: '', debenArbitraje: '', cerrado: '' }, c, { id, torneoId: t.id, creado: A.ahora() }));
    return { id };
  } },

  borrarPartido: { roles: TE, fn(d, u) { torneoPermitido(debe('Partidos', d.id).torneoId, u); A.borrar('Partidos', d.id); } },

  /* Equipo y ajustes */
  guardarUsuario: { roles: T, fn(d, u) {
    const c = { nombre: txt(d.nombre, 100), usuario: celular(d.usuario), rol: d.rol === 'admin' ? 'admin' : 'entrenador', activo: d.activo === false ? 'no' : 'si' };
    exigir(c.nombre.length > 4, 'Escriba el nombre completo.');
    exigir(/^3\d{9}$/.test(c.usuario), 'El celular debe tener 10 números y empezar por 3.');
    exigir(!A.tabla('Usuarios').some(x => x.usuario === c.usuario && x.id !== d.id), 'Ya hay alguien del equipo con ese celular.');
    let id = d.id;
    if (id) {
      const f = debe('Usuarios', id);
      if (f.rol === 'admin' && (c.rol !== 'admin' || c.activo !== 'si')) {
        exigir(f.id !== u.id, 'No puede quitarse a usted mismo el acceso de administrador.');
        exigir(A.tabla('Usuarios').some(x => x.id !== f.id && x.rol === 'admin' && x.activo === 'si'), 'Debe quedar al menos un administrador.');
      }
      if (c.activo !== f.activo || c.rol !== f.rol) c.ver = String(+f.ver + 1);
      A.cambiar('Usuarios', id, c);
    } else { id = A.id(); A.agregar('Usuarios', Object.assign(c, { id, sal: '', clave: '', ver: '1', cambiar: '', ultimo: '' })); }
    if (Array.isArray(d.categorias)) A.tabla('Categorias').slice().forEach(k => {
      const suya = d.categorias.includes(k.id) && c.activo === 'si';
      if (suya && k.entrenadorId !== id) A.cambiar('Categorias', k.id, { entrenadorId: id });
      if (!suya && k.entrenadorId === id) A.cambiar('Categorias', k.id, { entrenadorId: '' });
    });
    anotar(u, 'Guardó usuario', c.nombre + ' (' + c.rol + ')');
    return { id };
  } },

  pinUsuario: { roles: T, fn(d, u) {
    const f = debe('Usuarios', d.id);
    exigir(f.id !== u.id, 'Para su propia cuenta use Cambiar clave.');
    const pin = f.rol === 'admin' ? A.azar(10) : A.azar(6);
    ponerClave('Usuarios', f, pin, f.rol === 'admin');
    A.limpiarIntentos(f.usuario);
    anotar(u, 'Generó clave', f.nombre);
    return { pin, nombre: f.nombre, usuario: f.usuario, celular: f.usuario };
  } },

  guardarConfig: { roles: T, fn(d, u) {
    const c = Object.assign(config(), Object.fromEntries(Object.entries(d.config || {}).filter(([k]) => k in CONFIG_BASE).map(([k, v]) => [k, txt(v, 1500)])));
    c.valorInscripcion = soloNum(c.valorInscripcion) || '0';
    ['valor1', 'valor2', 'valor3', 'hasta1', 'hasta2'].forEach(k => { c[k] = soloNum(c[k]); exigir(+c[k] > 0, 'Revise los valores y días de la mensualidad.'); });
    exigir(+c.hasta1 < +c.hasta2 && +c.hasta2 < 31, 'El primer corte debe ser antes que el segundo.');
    exigir(/^20\d\d-(0[1-9]|1[0-2])$/.test(c.inicioCobros), 'Revise el mes en que empiezan los cobros.');
    c.whatsapp = celular(c.whatsapp);
    exigir(/^3\d{9}$/.test(c.whatsapp), 'Revise el WhatsApp del club.');
    exigir(tiposDocumento(c).length, 'Deje al menos un documento en la lista.');
    Object.keys(d.config || {}).filter(k => k in CONFIG_BASE).forEach(k => { if (fila('Config', k)) A.cambiar('Config', k, { valor: c[k] }); else A.agregar('Config', { id: k, valor: c[k] }); });
    if (d.grupos) A.tabla('Categorias').slice().forEach(k => { const g = d.grupos[k.id]; if (['mayores', 'menores'].includes(g) && g !== k.grupo) A.cambiar('Categorias', k.id, { grupo: g }); });
    anotar(u, 'Cambió ajustes', Object.keys(d.config || {}).join(', '));
  } }
};

function firmasCambiadas(d, dep, u) {
  return firmas({ autoriza: d.autoriza && !dep.autoriza, imagen: d.imagen !== dep.imagen ? d.imagen : '' }, 'documento firmado en el club, registrado por ' + u.nombre);
}

function torneoPermitido(id, u) {
  const t = debe('Torneos', id);
  exigir(u.rol === 'admin' || t.entrenadorId === u.id || lista(t.categorias).some(c => susCategorias(u).includes(c)), 'Este torneo es de otro entrenador.');
  return t;
}

// Mismo nombre con otra cédula: se corrige la cédula. Otra persona: se crea su propio acceso
// y el acudiente anterior se borra si ya no tiene deportistas.
function cambiarAcudiente(ant, ac, depId) {
  if (ant && docLimpio(ant.cedula) !== ac.cedula) {
    const otra = A.tabla('Acudientes').some(x => docLimpio(x.cedula) === ac.cedula);
    if (!otra && ant.nombre.toLowerCase() === ac.nombre.toLowerCase()) { A.cambiar('Acudientes', ant.id, ac); return ant.id; }
    const id = vincularAcudiente(ac, true).id;
    if (!A.tabla('Deportistas').some(x => x.acudienteId === ant.id && x.id !== depId)) A.borrar('Acudientes', ant.id);
    return id;
  }
  return vincularAcudiente(ac, true).id;
}

// Con existente=true el club puede actualizar nombre y celular. Desde la inscripción pública, no.
function vincularAcudiente(ac, actualizar) {
  const f = A.tabla('Acudientes').find(x => docLimpio(x.cedula) === ac.cedula);
  if (f) { if (actualizar) A.cambiar('Acudientes', f.id, { nombre: ac.nombre, celular: ac.celular }); return fila('Acudientes', f.id); }
  const n = { id: A.id(), nombre: ac.nombre, cedula: ac.cedula, celular: ac.celular, sal: '', clave: '', ver: '1', ultimo: '' };
  A.agregar('Acudientes', n);
  return n;
}

/* ---------- Qué datos recibe cada quien ---------- */

const sin = (o, ks) => { const r = Object.assign({}, o); ks.forEach(k => delete r[k]); return r; };
const conArchivo = x => Object.assign(sin(x, ['archivo']), { tieneArchivo: !!x.archivo });

function estadoPara(u) {
  const c = config(), us = A.tabla('Usuarios'), dep = A.tabla('Deportistas');
  const base = {
    yo: { id: u.id, rol: u.rol, nombre: u.nombre, cambiar: u.cambiar === 'si', celular: u.celular || u.usuario || '' }, hoy: A.hoy(), config: c,
    categorias: A.tabla('Categorias').map(k => { const e = us.find(x => x.id === k.entrenadorId) || {}; return { id: k.id, grupo: k.grupo, entrenadorId: k.entrenadorId, entrenador: e.nombre || '', celular: e.usuario || '' }; })
  };
  if (base.yo.cambiar) return base;
  const tor = A.tabla('Torneos'), par = A.tabla('Partidos'), ent = A.tabla('Entrenamientos').map(conArchivo);

  if (u.rol === 'admin') return Object.assign(base, {
    deportistas: dep, acudientes: A.tabla('Acudientes').map(a => Object.assign(sin(a, ['sal', 'clave', 'ver']), { tienePin: !!a.clave })),
    documentos: A.tabla('Documentos').map(conArchivo), pagos: A.tabla('Pagos').map(conArchivo), entrenamientos: ent, torneos: tor, partidos: par, avisos: A.tabla('Avisos'),
    usuarios: us.map(x => Object.assign(sin(x, ['sal', 'clave', 'ver']), { tieneClave: !!x.clave })), bitacora: A.tabla('Bitacora').slice(-60).reverse()
  });

  if (u.rol === 'entrenador') {
    const mias = susCategorias(u), ac = A.tabla('Acudientes');
    const suyos = dep.filter(x => x.estado === 'activo' && mias.includes(x.categoria)), ids = suyos.map(x => x.id);
    const tt = tor.filter(t => t.entrenadorId === u.id || lista(t.categorias).some(k => mias.includes(k)));
    return Object.assign(base, {
      config: sin(c, ['mediosPago', 'msgPago', 'msgPin', 'msgDocs']), misCategorias: mias,
      // El entrenador ve lo necesario en la cancha: ni documentos, ni dirección, ni pagos.
      deportistas: suyos.map(x => { const a = ac.find(y => y.id === x.acudienteId) || {}; return { id: x.id, nombre: x.nombre, nacimiento: x.nacimiento, categoria: x.categoria, eps: x.eps, salud: x.salud, saludDetalle: x.saludDetalle, estado: x.estado, imagen: x.imagen, acudiente: a.nombre || '', celular: a.celular || '' }; }),
      nombres: dep.filter(x => x.estado !== 'pendiente').map(x => ({ id: x.id, nombre: x.nombre, categoria: x.categoria, activo: x.estado === 'activo' })),
      entrenamientos: ent.filter(e => lista(e.categorias).some(k => mias.includes(k)) || e.entrenadorId === u.id), torneos: tt, partidos: par.filter(p => tt.some(t => t.id === p.torneoId)),
      avisos: A.tabla('Avisos').filter(a => ids.includes(a.deportistaId) && ['cumple', 'arbitraje'].includes(a.tipo))
    });
  }

  const hijos = dep.filter(x => x.acudienteId === u.id && x.estado !== 'pendiente'), hid = hijos.map(x => x.id), mio = i => hid.includes(i);
  return Object.assign(base, {
    config: sin(c, ['msgPago', 'msgPin', 'msgDocs', 'msgCumple', 'msgArbitraje']),
    deportistas: hijos.map(x => sin(x, ['nota', 'solicitud'])),
    documentos: A.tabla('Documentos').filter(x => mio(x.deportistaId)).map(conArchivo), pagos: A.tabla('Pagos').filter(x => mio(x.deportistaId)).map(conArchivo),
    // Solo la asistencia de sus hijos, sin la lista de los demás ni la foto grupal.
    entrenamientos: ent.filter(e => lista(e.lista).some(mio)).map(e => ({ id: e.id, fecha: e.fecha, lugar: e.lugar, lista: lista(e.lista).filter(mio).join(','), faltaron: lista(e.faltaron).filter(mio).join(',') })),
    torneos: tor.filter(t => lista(t.convocados).some(mio)).map(t => ({ id: t.id, nombre: t.nombre, lugar: t.lugar, inicio: t.inicio, fin: t.fin, arbitraje: t.arbitraje, convocados: lista(t.convocados).filter(mio).join(',') })),
    partidos: par.filter(p => { const t = tor.find(x => x.id === p.torneoId); return t && lista(t.convocados).some(mio); }).map(p => ({ id: p.id, torneoId: p.torneoId, rival: p.rival, fecha: p.fecha, hora: p.hora, lugar: p.lugar, marcador: p.marcador, cerrado: p.cerrado, llegaron: lista(p.llegaron).filter(mio).join(','), debenArbitraje: lista(p.debenArbitraje).filter(mio).join(',') }))
  });
}

// Datos de ejemplo para la demo. Viven solo en la memoria del navegador y se borran al recargar.
// Todos los deportistas, acudientes, documentos y celulares son inventados.

const A = {
  _t: {}, _a: {}, _i: {}, _n: 0,
  tabla(n) { return this._t[n] || (this._t[n] = []); },
  agregar(n, o) { const r = {}; TABLAS[n].forEach(c => { r[c] = o[c] == null ? '' : String(o[c]); }); this.tabla(n).push(r); },
  cambiar(n, id, c) { const o = this.tabla(n).find(x => x.id === String(id)); Object.keys(c).forEach(k => { o[k] = c[k] == null ? '' : String(c[k]); }); },
  cambiarVarios(n, l) { l.forEach(x => this.cambiar(n, x.id, x)); },
  borrar(n, id) { this._t[n] = this.tabla(n).filter(x => x.id !== String(id)); },
  id() { return 'demo' + String(++this._n).padStart(6, '0'); },
  azar: n => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join(''),
  firma(t) { let h = 5381, g = 52711; for (const c of 'demo' + t) { h = (h * 33 ^ c.charCodeAt(0)) >>> 0; g = (g * 31 ^ c.charCodeAt(0)) >>> 0; } return h.toString(36) + g.toString(36); },
  reloj: () => Date.now(),
  hoy: () => new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10),
  ahora: () => new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 16).replace('T', ' '),
  log: e => console.error(e),
  intentos(k) { return this._i[k] || 0; }, fallo(k) { this._i[k] = this.intentos(k) + 1; }, limpiarIntentos(k) { delete this._i[k]; },
  guardarArchivo(r, mime, base64) { const i = this.id(); this._a[i] = { mime, base64 }; return i; },
  leerArchivo(i) { return this._a[i] || { mime: 'image/svg+xml', base64: btoa(unescape(encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="800" height="500" fill="#0b5d1e"/><path d="M0 0h100v500H0zM200 0h100v500H200zM400 0h100v500H400zM600 0h100v500H600z" fill="#0f6b25"/><g fill="none" stroke="#fff" stroke-width="4" opacity=".7"><path d="M400 0v500"/><circle cx="400" cy="250" r="85"/></g><rect x="230" y="215" width="340" height="70" fill="#03205F"/><text x="400" y="260" font-family="sans-serif" font-size="30" fill="#fff" text-anchor="middle">Archivo de ejemplo</text></svg>'))) }; },
  borrarArchivo(i) { delete this._a[i]; }
};

(function sembrar() {
  const hoy = A.hoy(), anio = +hoy.slice(0, 4);
  const mas = (f, n) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)) + n * 864e5).toISOString().slice(0, 10);
  const antes = (p, n) => { for (let i = 0; i < n; i++) p = p.slice(5) === '01' ? (+p.slice(0, 4) - 1) + '-12' : p.slice(0, 5) + String(+p.slice(5) - 1).padStart(2, '0'); return p; };
  const mes = hoy.slice(0, 7), m1 = antes(mes, 1), m2 = antes(mes, 2);
  const clave = (t, id, c) => ponerClave(t, A.tabla(t).find(x => x.id === id), c, false);

  A.agregar('Config', { id: 'inicioCobros', valor: m2 });
  A.agregar('Config', { id: 'mediosPago', valor: 'Medio de pago de ejemplo: Nequi 300 000 0000' });

  const ent = [...new Set(CATEGORIAS_BASE.map(c => c.entrenador))].map((nombre, i) => { const id = A.id(); A.agregar('Usuarios', { id, rol: 'entrenador', nombre, usuario: '300000001' + i, ver: '1', activo: 'si' }); return { id, nombre }; });
  CATEGORIAS_BASE.forEach(c => A.agregar('Categorias', { id: c.id, grupo: c.grupo, entrenadorId: ent.find(e => e.nombre === c.entrenador).id }));
  [['Administrador Surnei', '3000000001'], ['Secretaría del club', '3000000002']].forEach(([nombre, usuario]) => { const id = A.id(); A.agregar('Usuarios', { id, rol: 'admin', nombre, usuario, ver: '1', activo: 'si' }); clave('Usuarios', id, 'demo1234'); });
  clave('Usuarios', ent.find(e => e.nombre.startsWith('David')).id, '123456');

  const N = ['Matías', 'Samuel', 'Thiago', 'Emiliano', 'Jerónimo', 'Juan Diego', 'Isabella', 'Nicolás', 'Martín', 'Joaquín', 'Salomé', 'Sebastián', 'Tomás', 'Miguel Ángel', 'Alejandro', 'Dylan', 'Luciana', 'Simón'];
  const P = ['Perdomo', 'Cuéllar', 'Trujillo', 'Losada', 'Polanía', 'Charry', 'Ramírez', 'Quintero', 'Tovar', 'Medina', 'Cabrera', 'Rojas', 'Silva', 'Narváez', 'Bonilla', 'Gutiérrez', 'Vargas'];
  const B = ['Canaima', 'Timanco', 'Santa Isabel', 'Bogotá', 'Limonar', 'Manzanares'];
  const NA = ['Claudia', 'Hernán', 'Yolanda', 'Fabio', 'Diana', 'Óscar', 'Marcela', 'Wilson'];
  const EPS = ['Nueva EPS', 'Sanitas', 'Salud Total', 'Comfamiliar'];
  const cats = ['S12', 'S13', 'S12', 'S13', 'S12', 'S13', 'S12', 'S13', 'S12', 'S13', 'S4', 'S5', 'S6', 'S7', 'S8', 'S8', 'S9', 'S9', 'S10', 'S10', 'S11', 'S11', 'S15', 'S15', 'S17', 'S17', 'S20'];
  const ids = [];
  cats.forEach((cat, i) => {
    const hermano = i === 14, aid = hermano ? A.tabla('Acudientes')[0].id : A.id(), ap = hermano ? P[0] : P[i % P.length], ap2 = hermano ? P[5] : P[(i * 7 + 5) % P.length];
    if (!hermano) A.agregar('Acudientes', { id: aid, nombre: NA[i % NA.length] + ' ' + ap + ' ' + P[(i + 3) % P.length], cedula: String(10000001 + i), celular: '30000001' + String(i).padStart(2, '0'), ver: '1' });
    const y = anio - CATEGORIAS_BASE.find(c => c.id === cat).edad, cum = i === 0 ? hoy : i === 3 ? mas(hoy, 2) : i === 11 ? mas(hoy, 6) : i === 17 ? mas(hoy, 15) : null;
    const md = cum ? cum.slice(5).replace('02-29', '02-28') : String(i * 5 % 12 + 1).padStart(2, '0') + '-' + String(i * 11 % 27 + 1).padStart(2, '0');
    const id = A.id(); ids.push(id);
    A.agregar('Deportistas', { id, nombre: N[i % N.length] + ' ' + ap + ' ' + ap2, tipoDoc: i > 21 && i > 23 ? 'Cédula de ciudadanía' : i < 10 ? 'Tarjeta de identidad' : 'Registro civil', numDoc: String(1000000101 + i), nacimiento: y + '-' + md, genero: ['Isabella', 'Salomé', 'Luciana'].includes(N[i % N.length]) ? 'Femenino' : 'Masculino', barrio: B[i % B.length], direccion: 'Calle ' + (10 + i) + ' # ' + (i + 2) + '-10', comuna: String(i % 10 + 1), estrato: String(i % 3 + 1), eps: EPS[i % 4], salud: i === 1 ? 'si' : 'no', saludDetalle: i === 1 ? 'Asma. Lleva inhalador en el maletín.' : '', categoria: cat, acudienteId: aid, parentesco: i % 2 ? 'Padre' : 'Madre', estado: 'activo', ingreso: m2 + '-01', especial: i === 8 ? '0' : '', nota: i === 8 ? 'Becado por el club.' : '', autoriza: i === 6 ? '' : m2 + '-01 10:00 por el acudiente (ejemplo)', imagen: i === 4 ? 'no' : i === 6 ? '' : 'si', imagenDetalle: m2 + '-01 10:00 (ejemplo)', antiguo: 'si', creado: m2 + '-01 10:00' });
    const doc = (tipo, estado) => A.agregar('Documentos', { id: A.id(), deportistaId: id, tipo, nombre: 'ejemplo.jpg', mime: 'image/jpeg', archivo: 'x' + i, estado, subidoPor: 'Acudiente', fecha: mas(hoy, -i % 9) + ' 09:30' });
    if (i % 4 !== 3) doc('Registro civil (RC)', i % 5 === 1 ? 'revision' : 'aprobado');
    if (i % 3 !== 2) doc('EPS', 'aprobado');
    if (i % 2) { doc('Cédula del acudiente', 'aprobado'); doc('Foto del jugador', 'aprobado'); }
    const paga = (p, d, estado) => { const f = p + '-' + d; A.agregar('Pagos', { id: A.id(), deportistaId: id, periodo: p, valor: valorMensualidad(CONFIG_BASE, {}, p, f), fechaPago: f, metodo: i % 2 ? 'Nequi' : 'Efectivo', archivo: estado === 'reportado' ? 'c' + i : '', estado, registradoPor: 'Administrador Surnei', creado: f + ' 08:00' }); };
    if (i !== 8) { paga(m2, '04', 'confirmado'); if (i % 9 !== 5) paga(m1, i % 2 ? '03' : '12', 'confirmado'); if (i % 3 === 1) paga(mes, '01', i % 2 ? 'reportado' : 'confirmado'); }
  });
  clave('Acudientes', A.tabla('Acudientes')[0].id, '123456');

  A.agregar('Deportistas', { id: A.id(), nombre: 'Gabriel Andrade Ortega', tipoDoc: 'Registro civil', numDoc: '1000000990', nacimiento: (anio - 7) + '-05-14', genero: 'Masculino', barrio: 'Canaima', direccion: 'Carrera 20 # 24-15 sur', comuna: '6', estrato: '2', eps: 'Sanitas', salud: 'no', categoria: 'S7', parentesco: 'Madre', estado: 'pendiente', solicitud: JSON.stringify({ nombre: 'Paola Ortega Díaz', cedula: '10000990', celular: '3000000199' }), autoriza: A.ahora() + ' por Paola Ortega Díaz (ejemplo)', imagen: 'si', imagenDetalle: A.ahora() + ' por Paola Ortega Díaz (ejemplo)', antiguo: 'no', creado: A.ahora() });

  const david = ent.find(e => e.nombre.startsWith('David')), grupo = ids.slice(0, 10);
  [2, 4, 7, 9, 11].forEach((d, k) => A.agregar('Entrenamientos', { id: A.id(), categorias: 'S12,S13', fecha: mas(hoy, -d), lugar: 'Cancha de Canaima', archivo: 'foto' + k, lista: grupo.join(','), faltaron: grupo.filter((x, i) => (i + k * 3) % 5 === 0).join(','), entrenadorId: david.id, registradoPor: david.nombre, creado: mas(hoy, -d) + ' 18:05' }));
  const t = A.id();
  A.agregar('Torneos', { id: t, nombre: 'Copa de ejemplo Sub 13', lugar: 'Cancha Mirador del Sur', inicio: mas(hoy, -10), fin: mas(hoy, 20), categorias: 'S12,S13', arbitraje: '8000', convocados: grupo.slice(0, 9).join(','), entrenadorId: david.id, creado: A.ahora() });
  A.agregar('Partidos', { id: A.id(), torneoId: t, rival: 'Rival de ejemplo A', fecha: mas(hoy, -5), hora: '09:00', lugar: 'Mirador del Sur', marcador: '2 - 1', llegaron: grupo.slice(0, 8).join(','), debenArbitraje: [grupo[0], grupo[2], grupo[5]].join(','), cerrado: 'si', creado: A.ahora() });
  A.agregar('Partidos', { id: A.id(), torneoId: t, rival: 'Rival de ejemplo B', fecha: mas(hoy, 3), hora: '10:30', lugar: 'Fronteras del Milenio', creado: A.ahora() });
})();

window.SERVIDOR_DEMO = req => new Promise(r => setTimeout(() => r(JSON.parse(JSON.stringify(atender(JSON.parse(JSON.stringify(req)))))), 120));
window.A = A;
})();
