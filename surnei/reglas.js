// Reglas del club. Este mismo archivo lo usan la página y el servidor,
// así los valores y las categorías siempre se calculan igual en los dos lados.

const CATEGORIAS_BASE = [
  { id: 'S4', nombre: 'Sub 4', edad: 4, apodo: '', grupo: 'menores', entrenador: 'Axel Thomas Zuñiga' },
  { id: 'S5', nombre: 'Sub 5', edad: 5, apodo: 'Biberones', grupo: 'menores', entrenador: 'Axel Thomas Zuñiga' },
  { id: 'S6', nombre: 'Sub 6', edad: 6, apodo: '', grupo: 'menores', entrenador: 'Jhosep Felipe Rojas' },
  { id: 'S7', nombre: 'Sub 7', edad: 7, apodo: 'Alevín', grupo: 'menores', entrenador: 'Jhosep Felipe Rojas' },
  { id: 'S8', nombre: 'Sub 8', edad: 8, apodo: '', grupo: 'menores', entrenador: 'Santiago Andrade' },
  { id: 'S9', nombre: 'Sub 9', edad: 9, apodo: 'Prebaby', grupo: 'menores', entrenador: 'Santiago Moreno' },
  { id: 'S10', nombre: 'Sub 10', edad: 10, apodo: '', grupo: 'menores', entrenador: 'Juan Pablo Triviño' },
  { id: 'S11', nombre: 'Sub 11', edad: 11, apodo: 'Baby', grupo: 'menores', entrenador: 'Santiago Mendez Cometa' },
  { id: 'S12', nombre: 'Sub 12', edad: 12, apodo: '', grupo: 'menores', entrenador: 'David Alberto Laguna' },
  { id: 'S13', nombre: 'Sub 13', edad: 13, apodo: 'Preinfantil', grupo: 'mayores', entrenador: 'David Alberto Laguna' },
  { id: 'S15', nombre: 'Sub 15', edad: 15, apodo: 'Infantil', grupo: 'mayores', entrenador: 'Jesus Alberto Vargas Rubiano' },
  { id: 'S17', nombre: 'Sub 17', edad: 17, apodo: 'Prejuvenil', grupo: 'mayores', entrenador: 'Jesus Alberto Vargas Rubiano' },
  { id: 'S20', nombre: 'Sub 20', edad: 20, apodo: 'Juvenil', grupo: 'mayores', entrenador: 'Jesus Alberto Vargas Rubiano' }
];

const CONFIG_BASE = {
  whatsapp: '3157882957',
  correo: 'clubdeportivosurneifc@gmail.com',
  horarioMenores: 'Lunes, miércoles y viernes de 5:30 a 7:00 p. m.',
  lugarMenores: 'Planeta Fútbol',
  horarioMayores: 'Lunes y viernes de 7:00 a 8:30 p. m. Miércoles de 6:00 a 7:30 p. m.',
  lugarMayores: 'Cancha de Canaima',
  valor1: '95000', hasta1: '5',
  valor2: '100000', hasta2: '15',
  valor3: '105000',
  valorInscripcion: '65000',
  inicioCobros: '2027-01',
  mesesSinCobro: '',
  mediosPago: '',
  documentos: 'Registro civil (RC)*\nTarjeta de identidad (TI)*7-17\nCédula del jugador*18+\nFoto del jugador*\nEPS*\nCédula del acudiente*\nOtro documento',
  msgPago: 'Hola {acudiente}, le escribimos del Club Deportivo Surnei. Está pendiente el pago de {mes} de {deportista}. {valores}\n{medios}\nSi ya pagó, puede subir el comprobante aquí: {enlace}\nGracias por apoyar su proceso.',
  msgCumple: 'Hola {acudiente}. Hoy {deportista} cumple {edad} años y toda la familia del Club Deportivo Surnei le desea un feliz cumpleaños. Un abrazo grande y a seguir disfrutando el fútbol.',
  msgPin: 'Hola {nombre}. Ya puede entrar a la página del Club Deportivo Surnei.\nEnlace: {enlace}\nUsuario: {usuario}\nPIN: {pin}\nPor favor no comparta este PIN con nadie.',
  msgDocs: 'Hola {acudiente}, le escribimos del Club Deportivo Surnei. Para completar el perfil de {deportista} nos falta: {faltan}. Puede subirlo aquí: {enlace}\nSi se le dificulta, envíenos la foto por este chat y nosotros la subimos.',
  msgArbitraje: 'Hola {acudiente}, le escribimos del Club Deportivo Surnei. Quedó pendiente el arbitraje de {deportista} del partido {partido}. {valor}Gracias.'
};

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// Si cambia el texto de las autorizaciones, cambie también la versión: queda guardada con cada firma.
const VERSION_AUTORIZACION = 'dic-2026';
const TEXTO_DATOS = [
  'Responsable: Club Deportivo Surnei Fútbol Club, NIT 813.000.087-1, Carrera 22 Sur No. 23A-05, Neiva.',
  'Autorizo al club a recoger, guardar y usar los datos del deportista y los míos: identificación, contacto, ubicación, EPS, documentos, asistencia, torneos y pagos.',
  'Se usan para la inscripción, los entrenamientos, los torneos y sus inscripciones ante las ligas, los cobros, los avisos por WhatsApp y la atención de emergencias.',
  'Los datos de menores se tratan respetando su interés superior y sus derechos. Los datos de salud son sensibles: responderlos es voluntario y solo se usan para cuidar al deportista.',
  'En cada entrenamiento se toma una foto grupal como registro interno de asistencia. La ven el club y los entrenadores, y no se publica.',
  'La información se guarda en la cuenta de Google del club, con acceso restringido, mientras el deportista esté vinculado o la ley lo exija.',
  'Puedo conocer, actualizar, corregir y pedir que se eliminen los datos, o retirar esta autorización, escribiendo al correo o al WhatsApp del club (Ley 1581 de 2012).'
];
const TEXTO_IMAGEN = [
  'Autorizo al club a tomar fotos y videos del deportista en entrenamientos, partidos y eventos, y a publicarlos en sus redes sociales, su página web y sus piezas informativas.',
  'El uso es gratuito, solo para mostrar y promover las actividades del club, y siempre respetando la dignidad del deportista. El club no vende las imágenes.',
  'Esta autorización es voluntaria. Si no la doy, el deportista puede inscribirse y entrenar igual. Puedo cambiar mi decisión cuando quiera; desde ese momento no se publican imágenes nuevas.'
];

const lista = t => String(t || '').split(',').filter(Boolean);
const nombreMes = p => p === 'INS' ? 'inscripción' : MESES[Number(p.slice(5, 7)) - 1] + ' de ' + p.slice(0, 4);
const pesos = n => '$' + String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+$)/g, '.');
const bisiesto = a => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0;
const diasDelMes = (a, m) => [31, bisiesto(a) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];

function fechaValida(f) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(f || '');
  if (!m) return false;
  const a = +m[1], me = +m[2], d = +m[3];
  return a > 1900 && a < 2100 && me >= 1 && me <= 12 && d >= 1 && d <= diasDelMes(a, me);
}

function edadEn(nac, hoy) {
  if (!fechaValida(nac)) return '';
  return Number(hoy.slice(0, 4)) - Number(nac.slice(0, 4)) - (hoy.slice(5) < cumpleEn(nac, hoy.slice(0, 4)).slice(5) ? 1 : 0);
}

// El 29 de febrero se celebra el 28 cuando el año no es bisiesto.
function cumpleEn(nac, anio) {
  const md = nac.slice(5);
  return anio + '-' + (md === '02-29' && !bisiesto(+anio) ? '02-28' : md);
}

function diasEntre(a, b) {
  const n = f => Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10));
  return Math.round((n(b) - n(a)) / 864e5);
}

function proximoCumple(nac, hoy) {
  const a = hoy.slice(0, 4);
  let f = cumpleEn(nac, a);
  if (f < hoy) f = cumpleEn(nac, String(+a + 1));
  return { fecha: f, faltan: diasEntre(hoy, f), cumple: +f.slice(0, 4) - +nac.slice(0, 4) };
}

// Categoría por año de nacimiento: la menor en la que cabe la edad que cumple ese año.
function categoriaSugerida(nac, anio) {
  if (!fechaValida(nac)) return '';
  const e = +anio - +nac.slice(0, 4);
  const c = CATEGORIAS_BASE.find(x => e <= x.edad);
  return c ? c.id : '';
}

const siguienteMes = p => p.slice(5) === '12' ? (+p.slice(0, 4) + 1) + '-01' : p.slice(0, 5) + String(+p.slice(5) + 1).padStart(2, '0');

// Primer mes de un deportista nuevo: paga solo los días que quedan, contando el de ingreso.
// Mes de 30 días sobre el primer valor, redondeado a miles. No sube aunque pague más tarde.
const esProporcional = (dep, periodo) => !!dep && String(dep.ingreso || '').slice(0, 7) === periodo && +dep.ingreso.slice(8, 10) > 1;
const diasCobrados = ingreso => Math.max(1, 31 - Number(ingreso.slice(8, 10)));
const proporcional = (valor, ingreso) => Math.round(Number(valor) * diasCobrados(ingreso) / 30 / 1000) * 1000;

// Cuánto vale la mensualidad de un mes según el día en que se paga.
// Mes adelantado: primer valor. Mes atrasado: último valor.
function valorMensualidad(cfg, dep, periodo, fecha) {
  if (periodo === 'INS') return +cfg.valorInscripcion || 0;
  const especial = dep && dep.especial !== '' && dep.especial != null;
  if (esProporcional(dep, periodo)) return proporcional(especial ? dep.especial : cfg.valor1, dep.ingreso);
  if (especial) return Number(dep.especial);
  const mes = fecha.slice(0, 7), dia = +fecha.slice(8, 10);
  if (mes < periodo) return +cfg.valor1;
  if (mes > periodo) return +cfg.valor3;
  return dia <= +cfg.hasta1 ? +cfg.valor1 : dia <= +cfg.hasta2 ? +cfg.valor2 : +cfg.valor3;
}

function seCobra(cfg, dep, periodo) {
  if (String(dep.especial) === '0') return false;
  if (periodo === 'INS') return dep.antiguo === 'no' && +cfg.valorInscripcion > 0;
  if (periodo < cfg.inicioCobros || periodo < String(dep.ingreso || '').slice(0, 7)) return false;
  return !String(cfg.mesesSinCobro || '').split(/[\s,]+/).includes(periodo);
}

// Meses cobrables hasta el actual, con su estado: pagado, revision o pendiente.
function cuotas(cfg, dep, pagos, hoy) {
  const fin = hoy.slice(0, 7), sal = [];
  const ing = String(dep.ingreso || '').slice(0, 7);
  let p = ing > cfg.inicioCobros ? ing : cfg.inicioCobros;
  const ult = pagos.filter(x => x.deportistaId === dep.id && x.estado !== 'rechazado');
  // 'INS' es la inscripción: la pagan una sola vez los deportistas nuevos.
  if (seCobra(cfg, dep, 'INS')) sal.push(estadoMes(cfg, dep, ult, 'INS', hoy));
  while (p <= fin && sal.length < 60) {
    if (seCobra(cfg, dep, p)) sal.push(estadoMes(cfg, dep, ult, p, hoy));
    p = siguienteMes(p);
  }
  // Meses pagados por adelantado
  ult.filter(x => x.periodo !== 'INS' && x.periodo > fin).forEach(x => sal.push(estadoMes(cfg, dep, ult, x.periodo, hoy)));
  return sal;
}

function estadoMes(cfg, dep, pagos, p, hoy) {
  const suyos = pagos.filter(x => x.deportistaId === dep.id && x.periodo === p && x.estado !== 'rechazado');
  const ok = suyos.find(x => x.estado === 'confirmado'), rev = suyos.find(x => x.estado === 'reportado');
  const g = ok || rev;
  return { periodo: p, parcial: esProporcional(dep, p), estado: ok ? 'pagado' : rev ? 'revision' : 'pendiente', valor: g ? +g.valor : valorMensualidad(cfg, dep, p, hoy), pago: g || null };
}

// Un documento por línea. "*" es obligatorio; "*7-17" o "*18+" es obligatorio solo en esas edades.
const tiposDocumento = cfg => String(cfg.documentos || '').split('\n').map(s => s.trim()).filter(Boolean).map(s => {
  const m = /^(.*?)\s*\*\s*(?:(\d+)\s*(?:-\s*(\d+)|\+)?)?$/.exec(s);
  return m ? { nombre: m[1].trim(), obligatorio: true, desde: +(m[2] || 0), hasta: +(m[3] || 200) } : { nombre: s, obligatorio: false, desde: 0, hasta: 200 };
});
const documentosDe = (cfg, dep) => { const e = edadEn(dep.nacimiento, new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10)); return tiposDocumento(cfg).filter(t => e === '' || (e >= t.desde && e <= t.hasta)); };

const documentosFaltantes = (cfg, dep, docs) => documentosDe(cfg, dep).filter(t => t.obligatorio &&
  !docs.some(d => d.deportistaId === dep.id && d.tipo === t.nombre && d.estado !== 'rechazado')).map(t => t.nombre);
