'use strict';
/* ---------- Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DEMO = !window.API_URL;
// Con window.FOTOS = false en config.js la página usa el escudo y la cancha en lugar de las fotos de los deportistas.
const conFotos = window.FOTOS !== false, foto = (con, sin) => conFotos ? con : sin;
document.documentElement.classList.toggle('sinfotos', !conFotos);
if (DEMO) document.head.insertAdjacentHTML('beforeend', '<meta name="robots" content="noindex">');
const PRUEBA = DEMO ? '<p class="alerta"><b>Página de prueba.</b> No escriba datos reales: nada de lo que envíe le llega al club.</p>' : '';
const guarda = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } } };
const S = { token: DEMO ? null : guarda.get('surnei_token'), e: null, vista: 'inicio', id: null, f: { q: '', cat: '', est: 'activo' }, mes: null, tab: 'pendiente', hijo: null, as: null };
let PUB = { config: CONFIG_BASE, categorias: CATEGORIAS_BASE };

const cat = id => CATEGORIAS_BASE.find(c => c.id === id) || { nombre: 'Sin categoría', edad: 99 };
const nomCats = t => lista(t).map(i => cat(i).nombre).join(', ');
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const fecha = (f, dia) => { if (!f) return ''; const [a, m, d] = f.slice(0, 10).split('-').map(Number); return (dia ? DIAS[new Date(a, m - 1, d).getDay()] + ' ' : '') + d + ' de ' + MESES[m - 1] + (S.e && String(a) === S.e.hoy.slice(0, 4) ? '' : ' de ' + a); };
const hora12 = t => { if (!t) return ''; const [a, b] = t.split(':'); return (a % 12 || 12) + ':' + b + (a < 12 ? ' a. m.' : ' p. m.'); };
const iniciales = n => n.split(' ').filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
const primer = n => String(n || '').split(' ')[0];
const enlace = () => location.origin.startsWith('http') ? location.origin + location.pathname.replace(/index\.html$/, '') : '(enlace de la página)';
const wa = (cel, msg) => 'https://wa.me/57' + cel + '?text=' + encodeURIComponent(msg);
const llenar = (t, d) => t.replace(/\{(\w+)\}/g, (m, k) => k in d ? d[k] : m).replace(/\n{2,}/g, '\n').trim();
const sinTilde = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cargando = t => `<div class="cargando" role="status"><img src="fotos/balon.webp" alt=""><i></i><p>${h(t)}</p></div>`;
const demoEspera = () => DEMO ? new Promise(r => setTimeout(r, 1100)) : null;
const orden = (a, b) => a.nombre.localeCompare(b.nombre, 'es');
const plural = (n, u, v) => n + ' ' + (n === 1 ? u : v);

let tAviso;
function avisar(m, mal) { const a = $('#aviso'); a.textContent = m; a.className = 'si' + (mal ? ' mal' : ''); clearTimeout(tAviso); tAviso = setTimeout(() => { a.className = ''; }, mal ? 6000 : 3000); }

async function api(accion, datos) {
  let r;
  if (DEMO) r = await window.SERVIDOR_DEMO({ accion, token: S.token, datos });
  else {
    try { r = await (await fetch(window.API_URL, { method: 'POST', body: JSON.stringify({ accion, token: S.token, datos }) })).json(); }
    catch (e) { throw new Error('No hay conexión con el servidor. Revise su internet e intente de nuevo.'); }
  }
  if (!r.ok) { if (r.codigo === 'sesion') salir(); throw new Error(r.error); }
  if (r.estado) S.e = r.estado;
  return r.datos;
}

// Bloquea el botón mientras guarda, muestra el error si falla y repinta si sale bien.
async function hacer(btn, accion, datos, ok) {
  if (btn) btn.disabled = true;
  try { const r = await api(accion, datos); if (ok) avisar(ok); pinta(); return r; }
  catch (e) { avisar(e.message, true); return null; }
  finally { if (btn) btn.disabled = false; }
}

function salir() { S.token = null; S.e = null; S.vista = 'inicio'; S.as = null; guarda.set('surnei_token', null); if ($('#dlg').open) $('#dlg').close(); ir('entrar'); }
const ir = p => { if (location.hash === '#' + p) pinta(); else location.hash = p; };

async function adjunto(file) {
  if (!file) return null;
  const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(b); });
  if (file.type === 'application/pdf') { if (file.size > 8e6) throw new Error('El PDF pesa más de 8 MB. Envíe uno más liviano.'); return { nombre: file.name, mime: file.type, base64: await b64(file) }; }
  if (!file.type.startsWith('image/')) throw new Error('Solo se aceptan fotos o archivos PDF.');
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url;
    await im.decode().catch(() => { throw new Error('No se pudo abrir la foto. Intente con una en formato JPG o PNG.'); });
    const k = Math.min(1, 1700 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    return { nombre: file.name, mime: 'image/jpeg', base64: c.toDataURL('image/jpeg', .82).split(',')[1] };
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- Diálogos ---------- */
const dlg = $('#dlg');
// Abre un formulario. "enviar" recibe los valores; si lanza un error se muestra y no se cierra.
function formulario(titulo, cuerpo, boton, enviar, alAbrir) {
  dlg.innerHTML = `<form novalidate><h2>${h(titulo)}</h2>${cuerpo}<p class="error" role="alert"></p><div class="pies"><button type="button" data-cerrar>Cancelar</button><button class="pri">${h(boton)}</button></div></form>`;
  const f = $('form', dlg), b = $('.pri', f), er = $('.error', f);
  f.onsubmit = async ev => {
    ev.preventDefault(); er.textContent = '';
    const falta = $$('[required]', f).find(i => i.type === 'file' ? !i.files.length : !i.value.trim());
    if (falta) { er.textContent = 'Falta: ' + (falta.dataset.n || 'un campo'); falta.focus(); return; }
    b.disabled = true;
    try { const sigue = await enviar(valores(f), f); if (sigue !== false) dlg.close(); pinta(); }
    catch (e) { er.textContent = e.message; } finally { b.disabled = false; }
  };
  if (!dlg.open) dlg.showModal();
  if (alAbrir) alAbrir(f);
}
const valores = f => { const o = {}; $$('[name]', f).forEach(i => { if (i.type === 'file') o[i.name] = i.files[0] || null; else if (i.type === 'checkbox') { if (i.value === 'on') o[i.name] = i.checked; else { o[i.name] = o[i.name] || []; if (i.checked) o[i.name].push(i.value); } } else o[i.name] = i.value; }); return o; };
function mostrar(html) { dlg.innerHTML = `<div class="in">${html}</div>`; if (!dlg.open) dlg.showModal(); }
const confirmar = (t, d, b, fn) => formulario(t, `<p>${h(d)}</p>`, b, fn);
dlg.addEventListener('click', e => { if (e.target.closest('[data-cerrar]')) dlg.close(); });

const campo = (n, et, v = '', o = {}) => {
  const at = `name="${n}" data-n="${h(et)}" ${o.req ? 'required' : ''} ${o.at || ''}`;
  const c = o.op ? `<select ${at}>${o.vacio === false ? '' : '<option value="">Elegir</option>'}${o.op.map(x => { const [a, b] = Array.isArray(x) ? x : [x, x]; return `<option value="${h(a)}" ${String(a) === String(v) ? 'selected' : ''}>${h(b)}</option>`; }).join('')}</select>`
    : o.area ? `<textarea ${at}>${h(v)}</textarea>` : `<input type="${o.t || 'text'}" value="${h(v)}" ${at}>`;
  return `<label class="${o.todo || o.area ? 'todo' : ''}">${h(et)}${o.req ? '' : o.op || o.quieto ? '' : ' <span class="nota">(opcional)</span>'}${c}${o.ayuda ? `<span class="nota" style="font-weight:400">${h(o.ayuda)}</span>` : ''}</label>`;
};
const opCats = CATEGORIAS_BASE.map(c => [c.id, c.nombre]);
const TIPOS = ['Registro civil', 'Tarjeta de identidad', 'Cédula de ciudadanía', 'Cédula de extranjería', 'Permiso por Protección Temporal', 'Pasaporte'];
const COMUNAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Zona rural', 'Fuera de Neiva'];

const camposFamilia = d => campo('barrio', 'Barrio', d.barrio, { req: 1 }) + campo('direccion', 'Dirección', d.direccion, { req: 1 }) + campo('comuna', 'Comuna', d.comuna, { op: COMUNAS, req: 1 }) + campo('estrato', 'Estrato', d.estrato, { op: ['1', '2', '3', '4', '5', '6'], req: 1 }) + campo('eps', 'EPS', d.eps, { req: 1 }) + campo('salud', '¿Sufre de alguna enfermedad o discapacidad?', d.salud, { op: [['no', 'No'], ['si', 'Sí'], ['reserva', 'Prefiero contarlo en persona']], req: 1 }) + campo('saludDetalle', '¿Cuál? Incluya cuidados o medicamentos', d.saludDetalle, { area: 1, quieto: 1 });
const camposPersona = d => campo('nombre', 'Nombre completo', d.nombre, { req: 1, todo: 1 }) + campo('tipoDoc', 'Tipo de documento', d.tipoDoc, { op: TIPOS, req: 1 }) + campo('numDoc', 'Número de documento', d.numDoc, { req: 1, at: 'inputmode="numeric"' }) + `<div>${campo('nacimiento', 'Fecha de nacimiento', d.nacimiento, { t: 'date', req: 1 })}<span class="nota" data-edad></span></div>` + campo('genero', 'Género', d.genero, { op: ['Masculino', 'Femenino'], req: 1 });
const camposAcu = (a, par) => campo('a_nombre', 'Nombre completo del acudiente', a.nombre, { req: 1, todo: 1 }) + campo('a_cedula', 'Cédula', a.cedula, { req: 1, at: 'inputmode="numeric"' }) + campo('a_celular', 'Celular con WhatsApp', a.celular, { req: 1, t: 'tel' }) + campo('parentesco', 'Parentesco', par, { op: ['Madre', 'Padre', 'Abuela o abuelo', 'Tía o tío', 'Hermana o hermano', 'Otro'], req: 1 });
const sepAcu = v => ({ nombre: v.a_nombre, cedula: v.a_cedula, celular: v.a_celular });

const parrafos = l => l.map(p => `<p>${h(p)}</p>`).join('');
const camposFirma = (img = '') => `<div class="firma"><h3>Tratamiento de datos personales</h3><div class="texto" tabindex="0">${parrafos(TEXTO_DATOS)}</div><label class="chk"><input type="checkbox" name="autoriza">Leí y autorizo. Soy el padre, la madre o el representante legal, o el deportista si es mayor de edad.</label></div>${firmaImagen(img)}`;
const firmaImagen = (img = '') => `<div class="firma"><h3>Uso de imagen</h3><div class="texto" tabindex="0">${parrafos(TEXTO_IMAGEN)}</div>${campo('imagen', '¿Autoriza el uso de imagen?', img, { op: [['si', 'Sí autorizo'], ['no', 'No autorizo']], req: 1 })}</div>`;
const camposIngreso = (ant, ing) => campo('antiguo', '¿Ya entrenaba en el club?', ant, { op: [['si', 'Sí, ya entrenaba'], ['no', 'No, es nuevo']], req: 1 }) + `<div data-ing>${campo('ingreso', 'Fecha de ingreso', ing, { t: 'date', quieto: 1 })}<span class="nota" data-prop></span></div>`;
function vivoIngreso(f) {
  const a = $('[name=antiguo]', f), i = $('[name=ingreso]', f), m = () => {
    $('[data-ing]', f).style.display = a.value === 'no' ? '' : 'none';
    const v = i.value, c = E().config;
    const ins = +c.valorInscripcion || 0;
    if (ins && fechaValida(v)) {
      const m1 = v.slice(0, 7), men = valorMensualidad(c, { ingreso: v, especial: '' }, m1, m1 + '-01');
      $('[data-prop]', f).textContent = m1 < c.inicioCobros ? `Paga ${pesos(ins)} de inscripción. La mensualidad empieza en ${nombreMes(c.inicioCobros)}.` : `Paga ${pesos(ins)} de inscripción más ${pesos(men)} de ${nombreMes(m1)}${+v.slice(8) > 1 ? ` (${plural(diasCobrados(v), 'día', 'días')})` : ''}. Total: ${pesos(ins + men)}.`;
      return;
    }
    $('[data-prop]', f).textContent = !fechaValida(v) ? '' : v.slice(0, 7) < c.inicioCobros ? 'Ese mes no se cobra. Empieza a pagar en ' + nombreMes(c.inicioCobros) + '.' : +v.slice(8) === 1 ? 'Ingresa el día 1: paga el mes completo.' : `Paga ${pesos(proporcional(c.valor1, v))} por ${nombreMes(v.slice(0, 7))} (${plural(diasCobrados(v), 'día', 'días')}). Desde el mes siguiente, completo.`;
  };
  a.addEventListener('change', m); i.addEventListener('change', m); m();
}
const etImagen = d => d.imagen === 'no' ? '<span class="et mal">No publicar imagen</span>' : d.imagen === 'si' ? '' : '<span class="et ojo">Imagen sin autorizar</span>';

// Edad automática y campo de salud que aparece solo si hace falta.
function vivo(f, hoy) {
  const n = $('[name=nacimiento]', f), s = $('[name=salud]', f), c = $('[name=categoria]', f);
  const ed = () => { const v = n.value, k = fechaValida(v) && v < hoy ? cat(categoriaSugerida(v, hoy.slice(0, 4))) : null; $('[data-edad]', f).textContent = k ? `Edad: ${edadEn(v, hoy)} años. Categoría por edad: ${k.nombre}` : ''; };
  if (n) { n.addEventListener('change', () => { ed(); if (c && fechaValida(n.value)) c.value = categoriaSugerida(n.value, hoy.slice(0, 4)); }); ed(); }
  if (s) { const t = $('[name=saludDetalle]', f).closest('label'), m = () => { t.hidden = s.value !== 'si'; t.style.display = t.hidden ? 'none' : ''; }; s.addEventListener('change', m); m(); }
}

/* ---------- Inicio público ---------- */
// Camiseta de espaldas con el número de la categoría.
const camiseta = n => `<svg viewBox="0 0 400 420" role="img" aria-label="Camiseta de Surnei con el número ${n}"><defs><clipPath id="cuerpo"><path d="M128 34 Q200 66 272 34 L304 48 L302 400 Q200 416 98 400 L96 48Z"/></clipPath></defs>
  <path d="M100 46 L22 104 L58 184 L112 152Z M300 46 L378 104 L342 184 L288 152Z" fill="#17233f" stroke="#3b4d78" stroke-width="2"/><path d="M50 168 L58 184 L112 152 L106 136Z M350 168 L342 184 L288 152 L294 136Z" fill="#fff"/>
  <g clip-path="url(#cuerpo)"><path d="M90 20h220v400H90z" fill="#fff"/><path d="M90 20h36v400H90zM168 20h64v400h-64zM274 20h36v400h-36z" fill="#39D600"/><path d="M126 20h8v400h-8zM160 20h8v400h-8zM232 20h8v400h-8zM266 20h8v400h-8z" fill="#11151c"/><path d="M90 20h220v74q-110 42-220 0z" fill="#11151c"/><path d="M244 20 L310 20 V420 H262Z" fill="#000" opacity=".1"/></g>
  <path d="M128 34 Q200 66 272 34" fill="none" stroke="#39D600" stroke-width="9"/><text x="200" y="92" text-anchor="middle" font-family="Anton" font-size="27" fill="#fff" letter-spacing="3">SURNEI</text>
  <text x="200" y="322" text-anchor="middle" font-family="Anton" font-size="${String(n).length > 1 ? 218 : 236}" fill="#fff" stroke="#11151c" stroke-width="16" paint-order="stroke" stroke-linejoin="round">${n}</text></svg>`;

const nacidosEn = id => { const i = CATEGORIAS_BASE.findIndex(c => c.id === id), a = +hoyLocal().slice(0, 4), e = CATEGORIAS_BASE[i].edad; if (!i) return `Nacidos desde ${a - e}`; const l = []; for (let x = e; x > CATEGORIAS_BASE[i - 1].edad; x--) l.push(a - x); return 'Nacidos en ' + (l.length > 2 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : l.join(' y ')); };
function fichaCat(id) {
  const k = PUB.categorias.find(x => x.id === id), b = cat(id), g = k.grupo === 'mayores' ? 'Mayores' : 'Menores';
  return `<strong>${b.nombre}${b.apodo ? `<em>${b.apodo}</em>` : ''}</strong><p>${nacidosEn(id)}</p><dl><div><dt>Entrenador</dt><dd>${h(k.entrenador || 'Por asignar')}</dd></div><div><dt>Horario</dt><dd>${h(PUB.config['horario' + g])}</dd></div><div><dt>Cancha</dt><dd>${h(PUB.config['lugar' + g])}</dd></div></dl><a class="bt" href="#inscripcion">Inscribir en ${b.nombre}</a>`;
}
function elegirCat(id) {
  S.dorsal = id; $('#camisa').innerHTML = camiseta(cat(id).edad); $('#bres').innerHTML = fichaCat(id);
  $$('.dorsales button').forEach(b => { const si = b.dataset.dorsal === id; b.setAttribute('aria-pressed', si); if (si) b.parentNode.scrollTo({ left: b.offsetLeft - b.parentNode.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); });
}
function vInicio() {
  const c = PUB.config, id = S.dorsal || 'S10';
  const quienes = g => PUB.categorias.filter(k => k.grupo === g).map(k => `<li><b>${cat(k.id).nombre}</b>${h(k.entrenador)}</li>`).join('');
  return `<div class="cancha"><svg class="trazo" aria-hidden="true"><path class="guia"/><path class="huella"/></svg><img class="balon" src="fotos/balon.webp" alt="" aria-hidden="true">
  <header class="nav"><a href="#inicio" class="marca"><img src="escudo.png" alt="">Surnei</a><nav aria-label="Principal"><button data-ir="horarios">Categorías</button><button data-ir="entrenos">Entrenamientos</button><button data-ir="club">El club</button></nav><a class="bt blanco" href="#entrar">Entrar</a></header>

  <section class="hero"><div class="luz"></div><div class="gigante" aria-hidden="true"><span>SUR</span><span>NEI</span></div>
   ${foto(`<div class="jugadores"><img src="fotos/corren.webp" alt="Dos jugadores de Surnei corren tras el balón" width="1048" height="924">`, `<div class="jugadores blason"><img src="escudo.png" alt="Escudo del Club Deportivo Surnei">`)}<i class="paso saque" data-paso></i></div>
   <div class="intro"><h1>Formando campeones</h1><p>Escuela de fútbol para niños, niñas y jóvenes de Neiva.</p><div class="fila"><a class="bt" href="#inscripcion">Inscribir</a><button class="bt linea" data-ir="horarios">Buscar categoría</button></div></div></section>

  <section class="lema"><i class="paso" data-paso style="--x:94%;--m:101%;top:16%"></i><div><p data-luz>${'Formando deportistas, construyendo valores y fortaleciendo comunidad.'.split(' ').map(w => `<span>${w}</span>`).join(' ')}</p><ul class="datos"><li><b>1994</b>año de fundación</li><li><b>13</b>categorías</li><li><b>4 a 20</b>años de edad</li></ul></div><figure>${foto(`<img src="fotos/abrazo.jpg" alt="Equipo de Surnei abrazado con su entrenador antes de jugar" loading="lazy">`, `<div class="pasto"></div>`)}</figure><i class="paso" data-paso style="--x:5%;--m:4%;top:96%"></i></section>

  <section class="dorsal" id="horarios"><i class="paso" data-paso style="--x:98%;--m:101%;top:3%"></i><h2>¿Qué número le toca?</h2><p class="sub">Elija la categoría o escriba la fecha de nacimiento.</p>
   <div class="dorsales" role="group" aria-label="Categorías">${CATEGORIAS_BASE.map(k => `<button data-dorsal="${k.id}" aria-pressed="${k.id === id}" aria-label="${k.nombre}">${k.edad}</button>`).join('')}</div>
   <div class="vestuario"><div id="camisa">${camiseta(cat(id).edad)}</div><div><label>Fecha de nacimiento<input type="date" id="bnac"></label><div id="bres" aria-live="polite">${fichaCat(id)}</div></div></div><i class="paso" data-paso style="--x:98%;--m:101%;top:46%"></i><i class="paso" data-paso style="--x:2%;--m:101%;top:97%"></i></section>

  <section class="turnos" id="entrenos"><article ${foto(`style="--f:url(fotos/menores.jpg)"`, ``)}><div><h2>Menores</h2><p>${h(c.horarioMenores)}</p><p><b>${h(c.lugarMenores)}</b></p><ul>${quienes('menores')}</ul></div></article><article ${foto(`style="--f:url(fotos/mayores.jpg)"`, ``)}><div><h2>Mayores</h2><p>${h(c.horarioMayores)}</p><p><b>${h(c.lugarMayores)}</b></p><ul>${quienes('mayores')}</ul></div></article><i class="paso" data-paso style="--x:0.4%;--m:101%;top:30%"></i><i class="paso" data-paso style="--x:0.4%;--m:101%;top:97%"></i></section>

  <section class="valores"><h2>Lo que se entrena</h2><ul>${['Responsabilidad', 'Honestidad', 'Disciplina', 'Perseverancia', 'Compromiso', 'Respeto'].map(v => `<li>${v}</li>`).join('')}</ul><i class="paso" data-paso style="--x:3%;--m:-1%;top:52%"></i><i class="paso" data-paso style="--x:99%;--m:101%;top:97%"></i></section>

  <section class="club" id="club">${foto(`<img src="fotos/equipo.jpg" alt="Equipo infantil de Surnei celebra con su entrenador" loading="lazy">`, `<div class="pasto"><img src="escudo.png" alt=""></div>`)}<div><h2>Del barrio a la liga</h2><p>Nacimos el 8 de marzo de 1994 como Granjas Fútbol Club. Desde 2006 somos Surnei, un club afiliado a la Liga de Fútbol del Huila.</p><p>Combinamos los fundamentos del fútbol con experiencias recreativas y competencias acordes a cada edad.</p><h3>Nuestras canchas</h3><ul><li>Canaima</li><li>Mirador del Sur</li><li>Fronteras del Milenio</li><li>Planeta Fútbol</li></ul></div><i class="paso" data-paso style="--x:99.4%;--m:101%;top:60%"></i><i class="paso" data-paso style="--x:97%;--m:101%;top:100%"></i></section>

  <section class="final"><div class="arco"><svg viewBox="0 0 900 360" preserveAspectRatio="none" aria-hidden="true"><g class="red">${Array.from({ length: 22 }, (x, i) => `<path d="M${20 + i * 41} 12 L${70 + i * 36.2} 348"/>`).join('')}${Array.from({ length: 11 }, (x, i) => `<path d="M${20 + i * 5} ${12 + i * 33.6} H${880 - i * 5}"/>`).join('')}</g><path class="palos" d="M12 360 V10 H888 V360"/></svg><i class="paso" data-paso style="--x:50%;--m:50%;top:58%"></i>${foto(`<img class="arquero" src="fotos/patea.webp" alt="" loading="lazy">`, ``)}<b class="gol" aria-hidden="true">¡Gol!</b></div><h2>Falta un jugador en el equipo</h2><p>La inscripción toma tres minutos.</p><div class="fila"><a class="bt" href="#inscripcion">Inscribir a un niño o niña</a><a class="bt linea" href="https://wa.me/57${h(c.whatsapp)}" target="_blank" rel="noopener">Escribir al club</a></div></section>

  <footer class="pie"><div class="ancho fila entre"><div><b>Club Deportivo Surnei Fútbol Club</b><br>Carrera 22 Sur No. 23A-05, barrio Canaima, Neiva<br>NIT 813.000.087-1</div><div>WhatsApp <a href="https://wa.me/57${h(c.whatsapp)}">${h(c.whatsapp)}</a><br><a href="mailto:${h(c.correo)}">${h(c.correo)}</a></div><div>Página hecha por <a href="https://camott.com">Camott</a></div></div></footer></div>`;
}
function buscarCat() {
  const v = $('#bnac').value, hoy = hoyLocal(); if (!fechaValida(v)) return;
  const id = v < hoy ? categoriaSugerida(v, hoy.slice(0, 4)) : '';
  if (id) elegirCat(id); else $('#bres').innerHTML = '<strong>Fuera de rango</strong><p>Recibimos deportistas hasta Sub 20.</p>';
}

/* El recorrido del balón: una curva une los puntos [data-paso] y el balón la sigue con el desplazamiento. */
const R = { y: 0, vivo: false };
const quieto = matchMedia('(prefers-reduced-motion:reduce)');
function trazar() {
  const m = $('.cancha'); if (!m) return;
  const o = m.getBoundingClientRect(), g = $('.guia', m), hu = $('.huella', m);
  const p = $$('[data-paso]', m).map(e => { const r = e.getBoundingClientRect(); return [r.left - o.left, r.top - o.top]; });
  let d = `M${p[0]}`; for (let i = 1; i < p.length; i++) { const my = (p[i - 1][1] + p[i][1]) / 2; d += `C${p[i - 1][0]} ${my} ${p[i][0]} ${my} ${p[i]}`; }
  g.setAttribute('d', d); hu.setAttribute('d', d);
  const L = g.getTotalLength(), n = 500; R.t = Array.from({ length: n + 1 }, (x, i) => { const q = g.getPointAtLength(L * i / n); return [q.x, q.y, L * i / n]; });
  R.L = L; R.y0 = p[0][1]; R.y1 = p[p.length - 1][1]; hu.style.strokeDasharray = L; R.palabras = $$('[data-luz] span', m); R.y = 0; mover();
}
function meta() { const v = innerHeight, y = scrollY, q = Math.min(1, y / v); return Math.min(R.y1, y + R.y0 + (v * .52 - R.y0) * q); }
function cuadro() {
  const m = $('.cancha'); if (!m || !R.t) { R.vivo = false; return; }
  const f = quieto.matches ? R.y1 : meta(), dy = f - R.y; R.y = Math.abs(dy) < .4 || quieto.matches || !R.y ? f : R.y + dy * .16;
  let a = 0, b = R.t.length - 1; while (b - a > 1) { const c = (a + b) >> 1; if (R.t[c][1] < R.y) a = c; else b = c; }
  const A = R.t[a], B = R.t[b], k = Math.max(0, Math.min(1, (R.y - A[1]) / ((B[1] - A[1]) || 1))), x = A[0] + (B[0] - A[0]) * k, l = A[2] + (B[2] - A[2]) * k, bal = $('.balon', m), w = bal.offsetWidth;
  bal.style.transform = `translate(${x - w / 2}px,${R.y - w / 2}px) rotate(${-(l / (w / 2)) * 57.3 % 360}deg)`; bal.style.opacity = 1;
  $('.huella', m).style.strokeDashoffset = R.L - l; $('.final', m).classList.toggle('dentro', R.y > R.y1 - 30);
  const pa = R.palabras[0] && R.palabras[0].parentNode.getBoundingClientRect(); if (pa) { const q = (innerHeight * .85 - pa.top) / (innerHeight * .6); R.palabras.forEach((s, i) => s.classList.toggle('on', quieto.matches || q > i / R.palabras.length)); }
  $('.nav', m).classList.toggle('baja', scrollY > 60); if (!quieto.matches) m.style.setProperty('--s', Math.min(1, scrollY / innerHeight));
  if (Math.abs(f - R.y) > .4) requestAnimationFrame(cuadro); else R.vivo = false;
}
function mover() { if (!R.vivo) { R.vivo = true; requestAnimationFrame(cuadro); } }
const medidas = new ResizeObserver(() => trazar());
function iniciarInicio() { medidas.disconnect(); medidas.observe($('.cancha')); trazar(); }
addEventListener('scroll', () => { if ($('.cancha')) mover(); }, { passive: true });
const hoyLocal = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x, i) => String(x).padStart(i ? 2 : 4, '0')).join('-'); };

function vInscripcion() {
  return `<div class="portada"></div><main class="hoja"><a href="#inicio">Volver al inicio</a><h1>Inscripción</h1>${PRUEBA}<p class="nota">Toma unos 3 minutos. Tenga a la mano el documento del deportista y el del acudiente.</p>
  <form id="fins" novalidate><fieldset><legend>Datos del deportista</legend><div class="campos">${campo('antiguo', '¿Ya entrena en el club?', '', { op: [['no', 'No, es nuevo'], ['si', 'Sí, ya entrena']], req: 1, todo: 1 })}${camposPersona({})}${camposFamilia({})}</div></fieldset>
  <fieldset><legend>Datos del acudiente</legend><div class="campos">${camposAcu({}, '')}</div></fieldset>
  <input class="oculto" name="sitio" tabindex="-1" autocomplete="off" aria-hidden="true">
  <fieldset><legend>Autorizaciones</legend>${camposFirma()}</fieldset>
  <p class="error" role="alert"></p><button class="pri" style="margin-top:14px">Enviar inscripción</button></form></main>`;
}
async function enviarInscripcion(ev) {
  ev.preventDefault(); const f = ev.target, er = $('.error', f), b = $('button', f), v = valores(f); er.textContent = '';
  const falta = $$('[required]', f).find(i => !i.value.trim());
  if (falta) { er.textContent = 'Falta: ' + falta.dataset.n; falta.focus(); return; }
  b.disabled = true;
  try {
    await api('inscribir', { deportista: v, acudiente: sepAcu(v), autoriza: v.autoriza, imagen: v.imagen, antiguo: v.antiguo, sitio: v.sitio });
    $('#app').innerHTML = `<main class="hoja"><h1>Recibimos la inscripción de ${h(primer(v.nombre))}</h1>${PRUEBA}<p>El club la revisará y le escribirá al ${h(v.a_celular)} con su PIN para entrar y subir los documentos.</p><p class="fila" style="margin-top:22px"><a class="btn pri" href="${h(wa(PUB.config.whatsapp, 'Hola, acabo de inscribir a ' + v.nombre + ' en la página del club.'))}" target="_blank" rel="noopener">Avisar por WhatsApp</a><a class="btn" href="#inicio">Volver al inicio</a></p></main>`; scrollTo({ top: 0, behavior: 'instant' });
  } catch (e) { er.textContent = e.message; b.disabled = false; }
}

function vEntrar() {
  return `<main class="entrar"><div class="lado foto2"><a href="#inicio"><img src="escudo.png" alt="Club Deportivo Surnei, volver al inicio"></a></div><form id="fent" novalidate><h1>Entrar</h1>
  <label>Cédula del acudiente<span class="nota" style="font-weight:400"> o celular, si es del club</span><input name="usuario" inputmode="numeric" autocomplete="username"></label>
  <label>PIN o contraseña<input name="clave" type="password" autocomplete="current-password"></label><p class="error" role="alert"></p><button class="pri">Entrar</button>
  <p class="nota">¿No tiene PIN o lo olvidó? <a href="${h(wa(PUB.config.whatsapp, 'Hola, necesito un PIN para entrar a la página del club.'))}" target="_blank" rel="noopener">Pídalo al club por WhatsApp</a>.</p>
  ${DEMO ? `<div class="vacio"><b>Demo: entre con un toque</b><div class="fila" style="margin-top:10px"><button type="button" class="chico" data-demo="3000000001|demo1234">Administrador</button><button type="button" class="chico" data-demo="${h(DEMO_ENT())}|123456">Entrenador</button><button type="button" class="chico" data-demo="10000001|123456">Acudiente</button></div></div>` : ''}</form></main>`;
}
const DEMO_ENT = () => A.tabla('Usuarios').find(u => u.nombre.startsWith('David')).usuario;
async function entrar(usuario, clave, f) {
  const er = $('.error', f), b = $('button.pri', f); er.textContent = ''; b.disabled = true;
  document.body.insertAdjacentHTML('beforeend', cargando('Entrando a la cancha…'));
  try { const [r] = await Promise.all([api('entrar', { usuario, clave }), demoEspera()]); S.token = r.token; S.e = r.estado; S.vista = 'inicio'; if (!DEMO) guarda.set('surnei_token', r.token); ir('panel'); }
  catch (e) { er.textContent = e.message; b.disabled = false; } finally { const k = $('body>.cargando'); if (k) k.remove(); }
}

/* ---------- Panel ---------- */
const MENU = {
  admin: [['inicio', 'Hoy'], ['deportistas', 'Deportistas'], ['pagos', 'Pagos'], ['entrenos', 'Entrenamientos'], ['torneos', 'Torneos'], ['cumple', 'Cumpleaños'], ['equipo', 'Equipo'], ['ajustes', 'Ajustes']],
  entrenador: [['inicio', 'Hoy'], ['deportistas', 'Deportistas'], ['entrenos', 'Entrenamientos'], ['torneos', 'Torneos'], ['cumple', 'Cumpleaños']],
  acudiente: [['inicio', 'Resumen'], ['pagos', 'Pagos'], ['documentos', 'Documentos'], ['asistencia', 'Asistencia'], ['torneos', 'Torneos'], ['datos', 'Datos']]
};
const E = () => S.e, rol = () => S.e.yo.rol, dep = id => (E().deportistas || []).find(d => d.id === id);
const acu = d => rol() === 'admin' ? (d.estado === 'pendiente' && d.solicitud ? JSON.parse(d.solicitud) : E().acudientes.find(a => a.id === d.acudienteId) || {}) : { nombre: d.acudiente, celular: d.celular };
const activos = () => E().deportistas.filter(d => d.estado === 'activo').sort(orden);
const nombreDe = id => (dep(id) || (E().nombres || []).find(n => n.id === id) || { nombre: 'Deportista eliminado' }).nombre;
const docsRev = () => E().documentos.filter(d => d.estado === 'revision'), pagosRev = () => E().pagos.filter(p => p.estado === 'reportado'), pend = () => E().deportistas.filter(d => d.estado === 'pendiente');
const debe = d => cuotas(E().config, d, E().pagos, E().hoy).filter(c => c.estado === 'pendiente');
const ultimoAviso = (tipo, id, clave) => E().avisos.filter(a => a.tipo === tipo && a.deportistaId === id && (!clave || a.clave === clave)).pop();
const cumples = n => activos().map(d => ({ d, c: proximoCumple(d.nacimiento, E().hoy) })).filter(x => x.c.faltan <= n).sort((a, b) => a.c.faltan - b.c.faltan);

function vPanel() {
  const e = E(); if (e.yo.cambiar) return vCambiar();
  const m = MENU[e.yo.rol], n = { };
  if (rol() === 'admin') { n.deportistas = pend().length + docsRev().length; n.pagos = pagosRev().length; n.cumple = cumples(0).length; }
  const act = { ficha: 'deportistas', tomar: 'entrenos', torneo: 'torneos' }[S.vista] || S.vista;
  return `${DEMO ? '<div class="demo">Demo con deportistas y pagos inventados. Los cambios se borran al recargar.</div>' : ''}<div class="panel"><nav class="menu" aria-label="Secciones"><img src="escudo.png" alt="">${m.map(([k, t]) => `<button data-v="${k}" ${act === k ? 'aria-current="page"' : ''}>${t}${n[k] ? `<span class="n">${n[k]}</span>` : ''}</button>`).join('')}<div class="fin"><span>${h(e.yo.nombre)}</span><button data-a="clave">Cambiar clave</button><button data-a="salir">Salir</button></div></nav><main class="zona">${(VISTAS[rol()][S.vista] || VISTAS[rol()].inicio)()}</main></div>`;
}
const vCambiar = () => `<main class="hoja"><h1>Cree su contraseña</h1><p>La clave que le dieron es temporal. Escriba una nueva de mínimo 8 caracteres.</p><p style="margin-top:20px"><button class="pri" data-a="clave">Cambiar clave</button></p></main>`;
const cab = (t, x = '') => `<div class="cab"><h1>${t}</h1><div class="fila">${x}</div></div>`;
const vacio = t => `<p class="vacio">${t}</p>`;
const btnWa = (cel, msg, t, dat = '') => `<a class="btn chico verde" target="_blank" rel="noopener" href="${h(wa(cel, msg))}" ${dat}>${t}</a>`;
const datAviso = (tipo, id, clave) => `data-a="avisado" data-tipo="${tipo}" data-id="${h(id)}" data-clave="${h(clave)}"`;
const etiq = { pagado: '<span class="et ok">Pagado</span>', revision: '<span class="et ojo">En revisión</span>', pendiente: '<span class="et mal">Pendiente</span>', confirmado: '<span class="et ok">Confirmado</span>', reportado: '<span class="et ojo">Por revisar</span>', rechazado: '<span class="et mal">Rechazado</span>', aprobado: '<span class="et ok">Aprobado</span>' };

// "la inscripción y la mensualidad de enero de 2027"
const conceptos = ds => { const m = ds.filter(x => x.periodo !== 'INS').map(x => nombreMes(x.periodo)), t = m.length ? (m.length > 1 ? 'las mensualidades de ' + m.slice(0, -1).join(', ') + ' y ' + m[m.length - 1] : 'la mensualidad de ' + m[0]) : ''; return [ds.some(x => x.periodo === 'INS') ? 'la inscripción' : '', t].filter(Boolean).join(' y '); };
const mayus = t => t.charAt(0).toUpperCase() + t.slice(1);
const detalle = ds => ds.map(x => nombreMes(x.periodo) + ' ' + pesos(x.valor)).join(', ');
function msgPago(d) {
  const c = E().config, hoy = E().hoy, ds = debe(d), tot = ds.reduce((s, x) => s + x.valor, 0), dia = +hoy.slice(8);
  let v;
  if (ds.length === 1 && ds[0].parcial) v = 'Por haber ingresado el ' + fecha(d.ingreso) + ', ese mes paga solo ' + pesos(tot) + '.';
  else if (ds.length === 1 && ds[0].periodo === hoy.slice(0, 7) && d.especial === '') {
    const t = [[+c.hasta1, c.valor1], [+c.hasta2, c.valor2]].filter(x => dia <= x[0]).map(x => 'hasta el día ' + x[0] + ' son ' + pesos(x[1])).concat(['hasta fin de mes son ' + pesos(c.valor3)]);
    v = 'Pagando ' + t.join(', ') + '.';
  } else v = 'El total a hoy es ' + pesos(tot) + (ds.length > 1 ? ' (' + detalle(ds) + ')' : '') + '.';
  return llenar(c.msgPago, { acudiente: primer(acu(d).nombre), deportista: d.nombre, mes: c.msgPago.includes('La mensualidad de {mes}') ? ds.map(x => nombreMes(x.periodo)).join(', ') : conceptos(ds), valores: v, medios: c.mediosPago ? 'Medios de pago: ' + c.mediosPago : '', enlace: enlace() });
}
const msgCumple = (d, c) => llenar(E().config.msgCumple, { acudiente: primer(acu(d).nombre), deportista: primer(d.nombre), edad: c.cumple });
const msgDocs = (d, f) => llenar(E().config.msgDocs, { acudiente: primer(acu(d).nombre), deportista: d.nombre, faltan: f.join(', '), enlace: enlace() });

/* --- Hoy --- */
function hoyAdmin() {
  const e = E(), mes = e.hoy.slice(0, 7), a = activos(), deben = a.filter(d => debe(d).length), rec = e.pagos.filter(p => p.estado === 'confirmado' && p.fechaPago.slice(0, 7) === mes).reduce((s, p) => s + +p.valor, 0);
  const sinDoc = a.filter(d => documentosFaltantes(e.config, d, e.documentos).length), cu = cumples(7);
  const f = (n, t, s, v, x) => n ? `<li><button class="q" data-v="${v}" ${x || ''}>${t}<small>${s}</small></button><button class="chico" data-v="${v}" ${x || ''}>Ver</button></li>` : '';
  const tareas = f(pend().length, plural(pend().length, 'inscripción nueva', 'inscripciones nuevas'), 'Revise los datos y apruebe', 'deportistas', 'data-est="pendiente"') + f(pagosRev().length, plural(pagosRev().length, 'comprobante por revisar', 'comprobantes por revisar'), 'Confirme que el dinero llegó', 'pagos', 'data-tab="revision"') + f(docsRev().length, plural(docsRev().length, 'documento por revisar', 'documentos por revisar'), 'Subidos por los acudientes', 'deportistas', 'data-est="revdocs"') + f(deben.length, plural(deben.length, 'deportista con pagos pendientes', 'deportistas con pagos pendientes'), 'Envíe el recordatorio por WhatsApp', 'pagos', 'data-tab="pendiente"') + f(sinDoc.length, plural(sinDoc.length, 'deportista sin documentos completos', 'deportistas sin documentos completos'), 'Pídalos o súbalos usted', 'deportistas', 'data-est="sindocs"');
  return cab('Hoy, ' + fecha(e.hoy, true)) + (e.config.mediosPago ? '' : '<p class="alerta">Falta escribir los medios de pago del club para que salgan en los recordatorios. <button class="liga" data-v="ajustes">Ir a Ajustes</button></p>') + `<div class="cifras"><div><strong>${a.length}</strong><span>deportistas activos</span></div><div><strong>${a.length - deben.length}</strong><span>al día</span></div><div><strong>${deben.length}</strong><span>con pago pendiente</span></div><div><strong>${pesos(rec)}</strong><span>recibido en ${MESES[+mes.slice(5) - 1]}</span></div></div>
  <section class="bloque"><h2>Por hacer</h2>${tareas ? `<ul class="lst">${tareas}</ul>` : vacio('No hay nada pendiente.')}</section><section class="bloque"><h2>Cumpleaños de la semana</h2>${listaCumple(cu)}</section>`;
}
function hoyEntrenador() {
  const e = E(), hechas = e.entrenamientos.filter(x => x.fecha === e.hoy).flatMap(x => lista(x.categorias)), faltan = e.misCategorias.filter(c => !hechas.includes(c));
  if (!e.misCategorias.length) return cab('Hola, ' + h(primer(e.yo.nombre))) + vacio('El club aún no le ha asignado una categoría.');
  const prox = e.partidos.filter(p => p.fecha >= e.hoy).sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 4);
  return cab('Hola, ' + h(primer(e.yo.nombre))) + `<div class="hoycard"><div><h2>${faltan.length ? 'Asistencia de hoy' : 'Asistencia de hoy lista'}</h2><p>${fecha(e.hoy, true)}. ${faltan.length ? h(nomCats(faltan.join(','))) : 'Ya registró todas sus categorías.'}</p></div>${faltan.length ? '<button data-a="tomar">Tomar asistencia</button>' : ''}</div>
  <section class="bloque"><h2>Próximos partidos</h2>${prox.length ? `<ul class="lst">${prox.map(p => filaPartido(p)).join('')}</ul>` : vacio('No hay partidos programados.')}</section><section class="bloque"><h2>Cumpleaños de la semana</h2>${listaCumple(cumples(7))}</section>`;
}
function listaCumple(l) {
  if (!l.length) return vacio('No hay cumpleaños en estos días.');
  return `<ul class="lst">${l.map(({ d, c }) => { const av = ultimoAviso('cumple', d.id, c.fecha.slice(0, 4)), cel = acu(d).celular; return `<li><span class="av">${iniciales(d.nombre)}</span><div class="q"><b>${h(d.nombre)}</b><small>${c.faltan === 0 ? 'Hoy' : c.faltan === 1 ? 'Mañana' : fecha(c.fecha, true)} cumple ${c.cumple} años · ${cat(d.categoria).nombre}</small></div>${c.faltan === 0 ? (av ? '<span class="et ok">Felicitado</span>' : '<span class="et ojo">Hoy</span>') + (cel ? btnWa(cel, msgCumple(d, c), 'Felicitar', datAviso('cumple', d.id, c.fecha.slice(0, 4))) : '') : ''}</li>`; }).join('')}</ul>`;
}
const vCumple = () => cab('Cumpleaños') + `<section class="bloque"><h2>Próximos 60 días</h2>${listaCumple(cumples(60))}</section>`;

/* --- Deportistas --- */
function vDeportistas() {
  const e = E(), ad = rol() === 'admin', f = S.f, q = sinTilde(f.q);
  const est = { activo: d => d.estado === 'activo', pendiente: d => d.estado === 'pendiente', retirado: d => d.estado === 'retirado', sindocs: d => d.estado === 'activo' && documentosFaltantes(e.config, d, e.documentos).length, revdocs: d => docsRev().some(x => x.deportistaId === d.id), salud: d => d.estado === 'activo' && d.salud === 'si', imagen: d => d.estado === 'activo' && d.imagen !== 'si', firma: d => d.estado === 'activo' && !d.autoriza }[f.est] || (() => true);
  const l = e.deportistas.filter(d => est(d) && (!f.cat || d.categoria === f.cat) && (!q || sinTilde(d.nombre + ' ' + (d.numDoc || '') + ' ' + (acu(d).nombre || '')).includes(q))).sort(orden);
  const op = ad ? [['activo', 'Activos'], ['pendiente', `Inscripciones nuevas (${pend().length})`], ['revdocs', 'Documentos por revisar'], ['sindocs', 'Faltan documentos'], ['firma', 'Sin autorización de datos'], ['imagen', 'No publicar imagen'], ['salud', 'Con condición de salud'], ['retirado', 'Retirados']] : [['activo', 'Todos'], ['imagen', 'No publicar imagen'], ['salud', 'Con condición de salud']];
  const cs = ad ? opCats : opCats.filter(c => e.misCategorias.includes(c[0]));
  return cab('Deportistas', ad ? '<button data-a="recat">Actualizar categorías</button><button class="pri" data-a="nuevoDep">Agregar deportista</button>' : '') + `<div class="filtros"><input id="fq" type="search" placeholder="Buscar por nombre, documento o acudiente" aria-label="Buscar" value="${h(f.q)}"><select id="fcat" aria-label="Categoría"><option value="">Todas las categorías</option>${cs.map(([a, b]) => `<option value="${a}" ${f.cat === a ? 'selected' : ''}>${b}</option>`).join('')}</select><select id="fest" aria-label="Estado">${op.map(([a, b]) => `<option value="${a}" ${f.est === a ? 'selected' : ''}>${b}</option>`).join('')}</select></div><p class="nota">${plural(l.length, 'deportista', 'deportistas')}</p>${l.length ? `<ul class="lst">${l.map(d => {
    let et = '';
    if (ad && d.estado === 'activo') { const n = debe(d).length, fd = documentosFaltantes(e.config, d, e.documentos); et = (n ? `<span class="et mal">Debe ${plural(n, 'pago', 'pagos')}</span>` : '<span class="et ok">Al día</span>') + (fd.length ? '<span class="et ojo">Faltan documentos</span>' : ''); }
    if (d.estado === 'pendiente') et = '<span class="et ojo">Por aprobar</span>';
    if (!ad) et += etImagen(d);
    if (d.salud === 'si') et += '<span class="et mal">Salud</span>';
    return `<li><span class="av">${iniciales(d.nombre)}</span><button class="q" data-ficha="${d.id}">${h(d.nombre)}<small>${cat(d.categoria).nombre} · ${edadEn(d.nacimiento, e.hoy)} años · Acudiente: ${h(acu(d).nombre || 'sin acudiente')}</small></button><span class="fila">${et}</span></li>`; }).join('')}</ul>` : vacio('Nadie coincide con esta búsqueda.')}`;
}
const dl = p => `<dl>${p.map(([a, b]) => `<div><dt>${a}</dt><dd>${b === '' || b == null ? 'Sin dato' : h(b)}</dd></div>`).join('')}</dl>`;
const alSalud = d => d.salud === 'si' ? `<p class="alerta r"><b>Condición de salud:</b> ${h(d.saludDetalle)}</p>` : d.salud === 'reserva' && rol() !== 'acudiente' ? '<p class="alerta">El acudiente prefiere contar en persona si hay una condición de salud. Pregúntele antes del primer entrenamiento.</p>' : '';
const datosDep = d => dl([['Documento', d.tipoDoc + ' ' + d.numDoc], ['Fecha de nacimiento', fecha(d.nacimiento)], ['Edad', edadEn(d.nacimiento, E().hoy) + ' años'], ['Género', d.genero], ['Barrio', d.barrio], ['Dirección', d.direccion], ['Comuna', d.comuna], ['Estrato', d.estrato], ['EPS', d.eps], ['Enfermedad o discapacidad', d.salud === 'si' ? 'Sí: ' + d.saludDetalle : d.salud === 'reserva' ? 'Prefiere contarlo en persona' : 'No']]);

function vFicha() {
  const d = dep(S.id), e = E(); if (!d) return cab('Deportista') + vacio('Este deportista ya no está en la lista.');
  const vol = '<button class="liga" data-v="deportistas">Volver a la lista</button>', a = acu(d);
  if (rol() === 'entrenador') { const as = asistencia(d); return vol + cab(h(d.nombre), `<span class="et">${cat(d.categoria).nombre}</span>${etImagen(d)}`) + alSalud(d) + `<section class="bloque">${dl([['Edad', edadEn(d.nacimiento, e.hoy) + ' años'], ['Cumpleaños', fecha(proximoCumple(d.nacimiento, e.hoy).fecha)], ['EPS', d.eps], ['Acudiente', d.acudiente]])}<p style="margin-top:16px">${d.celular ? btnWa(d.celular, 'Hola ' + primer(d.acudiente) + ', le escribe ' + e.yo.nombre + ', entrenador de Surnei.', 'Escribir al acudiente') : ''}</p></section><section class="bloque"><h2>Asistencia</h2>${as}</section>`; }
  if (d.estado === 'pendiente') {
    const ex = e.acudientes.find(x => x.cedula === a.cedula);
    return vol + cab(h(d.nombre), '<span class="et ojo">Inscripción por aprobar</span>') + alSalud(d) + (ex ? `<p class="alerta">Esta cédula ya es de un acudiente del club: ${h(ex.nombre)}, celular ${h(ex.celular)}. Al aprobar se conservan los datos que el club ya tiene.</p>` : '') + `<section class="bloque"><h2>Datos</h2>${datosDep(d)}</section><section class="bloque"><h2>Acudiente</h2>${dl([['Nombre', a.nombre], ['Parentesco', d.parentesco], ['Cédula', a.cedula], ['Celular', a.celular], ['Autorizó el uso de datos', d.autoriza], ['Uso de imagen', d.imagen === 'si' ? 'Sí autorizó' : 'No autorizó'], ['Ya entrenaba en el club', d.antiguo === 'si' ? 'Sí' : 'No']])}</section><div class="fila"><button class="pri" data-a="aprobar" data-id="${d.id}">Aprobar inscripción</button>${btnWa(a.celular || '', 'Hola ' + primer(a.nombre) + ', le escribimos del Club Deportivo Surnei sobre la inscripción de ' + d.nombre + '.', 'Escribir al acudiente')}<button class="peligro" data-a="eliminar" data-id="${d.id}">Descartar</button></div>`;
  }
  const hijos = e.deportistas.filter(x => x.acudienteId === d.acudienteId && x.id !== d.id && x.estado === 'activo');
  return vol + cab(h(d.nombre), `<span class="et">${cat(d.categoria).nombre}</span>${d.estado === 'retirado' ? '<span class="et mal">Retirado</span>' : ''}${etImagen(d)}<button data-a="editarDep" data-id="${d.id}">Editar datos</button>`) + alSalud(d) + (d.nota ? `<p class="alerta"><b>Nota interna:</b> ${h(d.nota)}</p>` : '') +
  `<section class="bloque"><div class="cab2"><h2>Mensualidades</h2><button class="chico pri" data-a="pagar" data-id="${d.id}">Registrar pago</button></div>${bPagos(d)}</section>
  <section class="bloque"><div class="cab2"><h2>Documentos</h2><button class="chico pri" data-a="subir" data-id="${d.id}">Subir documento</button></div>${bDocs(d)}</section>
  <section class="bloque"><h2>Datos</h2>${datosDep(d)}</section>
  <section class="bloque"><div class="cab2"><h2>Acudiente</h2><button class="chico" data-a="pinAcu" data-id="${h(a.id)}">${a.tienePin ? 'Generar PIN nuevo' : 'Crear PIN de acceso'}</button></div>${dl([['Nombre', a.nombre], ['Parentesco', d.parentesco], ['Cédula', a.cedula], ['Celular', a.celular], ['Último ingreso', a.ultimo || 'Nunca ha entrado'], ['Autorización de datos', d.autoriza || 'Falta. Se le pide al acudiente cuando entre, o regístrela en Editar datos.'], ['Uso de imagen', d.imagen ? (d.imagen === 'si' ? 'Sí. ' : 'No. ') + d.imagenDetalle : 'Sin respuesta']])}${hijos.length ? `<p class="nota" style="margin-top:12px">También es acudiente de ${h(hijos.map(x => x.nombre).join(', '))}.</p>` : ''}</section>
  <section class="bloque"><h2>Asistencia</h2>${asistencia(d)}</section><section class="bloque"><h2>Torneos</h2>${bTorneos(d)}</section>
  <div class="fila"><button data-a="retirar" data-id="${d.id}">${d.estado === 'activo' ? 'Retirar del club' : 'Reactivar'}</button><button class="peligro" data-a="eliminar" data-id="${d.id}">Eliminar definitivamente</button></div>`;
}
function bPagos(d) {
  const e = E(), cs = cuotas(e.config, d, e.pagos, e.hoy).reverse(), ad = rol() === 'admin', rech = e.pagos.filter(p => p.deportistaId === d.id && p.estado === 'rechazado');
  if (d.especial === '0') return vacio('Becado: no paga mensualidad.');
  return (cs.length ? `<ul class="lst">${cs.map(c => `<li><div class="q"><b>${nombreMes(c.periodo)}</b><small>${pesos(c.valor)}${c.pago ? ' · pagó el ' + fecha(c.pago.fechaPago) + (c.pago.metodo ? ' · ' + h(c.pago.metodo) : '') : c.parcial ? '' : ' si paga hoy'}${c.parcial ? ' · proporcional, ingresó el ' + fecha(d.ingreso) : ''}</small></div>${etiq[c.estado]}<span class="acc">${c.pago && c.pago.tieneArchivo ? `<button class="chico" data-a="ver" data-t="Pagos" data-id="${c.pago.id}">Ver comprobante</button>` : ''}${ad && c.estado === 'revision' ? `<button class="chico pri" data-a="revPago" data-id="${c.pago.id}">Revisar</button>` : ''}${ad && c.estado === 'pagado' ? `<button class="chico" data-a="anular" data-id="${c.pago.id}">Anular</button>` : ''}</span></li>`).join('')}</ul>` : vacio('Todavía no hay pagos por cobrar.')) + rech.map(p => `<p class="nota" style="margin-top:8px">Pago de ${nombreMes(p.periodo)} rechazado${p.nota ? ': ' + h(p.nota) : ''}.</p>`).join('');
}
function bDocs(d) {
  const e = E(), ad = rol() === 'admin', ds = e.documentos.filter(x => x.deportistaId === d.id), f = documentosFaltantes(e.config, d, e.documentos);
  return (f.length ? `<div class="alerta fila entre"><span><b>Falta:</b> ${h(f.join(', '))}</span>${ad && acu(d).celular ? btnWa(acu(d).celular, msgDocs(d, f), 'Pedir por WhatsApp', datAviso('docs', d.id, e.hoy)) : ''}</div>` : '') + (ds.length ? `<ul class="lst">${ds.map(x => `<li><div class="q"><b>${h(x.tipo)}</b><small>${fecha(x.fecha)} · ${h(x.subidoPor)}${x.nota ? ' · ' + h(x.nota) : ''}</small></div>${etiq[x.estado] || '<span class="et ojo">En revisión</span>'}<span class="acc"><button class="chico" data-a="ver" data-t="Documentos" data-id="${x.id}">Ver</button>${ad && x.estado === 'revision' ? `<button class="chico pri" data-a="okDoc" data-id="${x.id}">Aprobar</button><button class="chico" data-a="noDoc" data-id="${x.id}">Rechazar</button>` : ''}${ad || x.estado !== 'aprobado' ? `<button class="chico peligro" data-a="borrarDoc" data-id="${x.id}">Borrar</button>` : ''}</span></li>`).join('')}</ul>` : f.length ? '' : vacio('No hay documentos.'));
}
function asistencia(d) {
  const es = E().entrenamientos.filter(x => lista(x.lista).includes(d.id)).sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (!es.length) return vacio('Aún no hay entrenamientos registrados.');
  const fal = es.filter(x => lista(x.faltaron).includes(d.id));
  return `<p>Fue a <b>${es.length - fal.length} de ${es.length}</b> entrenamientos.</p><div class="asisbar" aria-hidden="true">${es.slice(-40).map(x => `<i class="${fal.includes(x) ? 'f' : ''}" title="${fecha(x.fecha)}"></i>`).join('')}</div>${fal.length ? `<p class="nota">Faltó: ${fal.slice(-12).reverse().map(x => fecha(x.fecha)).join(', ')}</p>` : ''}`;
}
function bTorneos(d) {
  const e = E(), ts = e.torneos.filter(t => lista(t.convocados).includes(d.id)); if (!ts.length) return vacio('No ha sido seleccionado en torneos.');
  return `<ul class="lst">${ts.map(t => { const ps = e.partidos.filter(p => p.torneoId === t.id).sort((a, b) => a.fecha.localeCompare(b.fecha)); return `<li><div class="q"><b>${h(t.nombre)}</b><small>${h(t.lugar)} · desde ${fecha(t.inicio)}${+t.arbitraje ? ' · arbitraje ' + pesos(t.arbitraje) : ''}</small>${ps.map(p => `<p style="margin-top:8px">${fecha(p.fecha, true)}${p.hora ? ', ' + hora12(p.hora) : ''}, contra ${h(p.rival)}${p.marcador ? ' (' + h(p.marcador) + ')' : ''}${p.lugar ? ', ' + h(p.lugar) : ''} ${p.cerrado ? lista(p.llegaron).includes(d.id) ? '<span class="et ok">Asistió</span>' : '<span class="et mal">No llegó</span>' : ''} ${lista(p.debenArbitraje).includes(d.id) ? '<span class="et mal">Debe arbitraje</span>' : ''}</p>`).join('')}</div></li>`; }).join('')}</ul>`;
}

/* --- Pagos (club) --- */
function vPagos() {
  const e = E(), c = e.config, mes = S.mes || e.hoy.slice(0, 7), a = activos(), ult = e.pagos;
  const filas = a.filter(d => seCobra(c, d, mes)).map(d => ({ d, m: estadoMes(c, d, ult, mes, e.hoy) }));
  const n = k => filas.filter(x => x.m.estado === k).length, sel = filas.filter(x => x.m.estado === S.tab);
  const ms = []; let p = c.inicioCobros < e.hoy.slice(0, 7) ? c.inicioCobros : e.hoy.slice(0, 7); const fin = siguienteMes(e.hoy.slice(0, 7)); while (p <= fin && ms.length < 60) { ms.unshift(p); p = siguienteMes(p); }
  if (+c.valorInscripcion) ms.unshift('INS');
  const debenIns = mes === 'INS' ? [] : a.filter(d => seCobra(c, d, 'INS') && estadoMes(c, d, ult, 'INS', e.hoy).estado === 'pendiente');
  const rec = filas.filter(x => x.m.estado === 'pagado').reduce((s, x) => s + +x.m.valor, 0);
  const otros = pagosRev().filter(x => x.periodo !== mes);
  return cab('Pagos', `<select id="fmes" aria-label="Mes" style="width:auto;margin:0">${ms.map(m => `<option value="${m}" ${m === mes ? 'selected' : ''}>${m === 'INS' ? 'Inscripciones' : nombreMes(m)}</option>`).join('')}</select>`) + (otros.length ? `<p class="alerta">Hay ${plural(otros.length, 'comprobante', 'comprobantes')} por revisar de: ${[...new Set(otros.map(x => x.periodo))].map(m => `<button class="liga" data-mes="${m}">${nombreMes(m)}</button>`).join(' ')}</p>` : '') + (debenIns.length ? `<p class="alerta">${plural(debenIns.length, 'deportista nuevo debe', 'deportistas nuevos deben')} la inscripción. <button class="liga" data-mes="INS" data-tabm="pendiente">Ver</button></p>` : '') + `<p style="margin-bottom:14px">Van <b>${pesos(rec)}</b> confirmados de ${mes === 'INS' ? 'inscripciones' : 'la mensualidad de ' + nombreMes(mes)}.</p><div class="tabs">${[['pendiente', 'Pendientes'], ['revision', 'Por revisar'], ['pagado', 'Pagados']].map(([k, t]) => `<button aria-pressed="${S.tab === k}" data-tabp="${k}">${t} (${n(k)})</button>`).join('')}</div>` + (sel.length ? `<ul class="lst">${sel.map(({ d, m }) => {
    const av = ultimoAviso('pago', d.id), at = debe(d).filter(x => x.periodo !== mes), cel = acu(d).celular;
    return `<li><button class="q" data-ficha="${d.id}">${h(d.nombre)}<small>${cat(d.categoria).nombre} · ${pesos(m.valor)}${m.parcial ? ' proporcional' : ''}${m.pago ? ' · ' + fecha(m.pago.fechaPago) + (m.pago.metodo ? ' · ' + h(m.pago.metodo) : '') : ''}${at.length ? ' · Debe también ' + at.map(x => nombreMes(x.periodo)).join(', ') : ''}${S.tab === 'pendiente' && av ? ' · Recordado el ' + fecha(av.fecha) : ''}</small></button><span class="acc">${m.estado === 'pendiente' ? `${cel && (mes === 'INS' || mes <= e.hoy.slice(0, 7)) ? btnWa(cel, msgPago(d), av && av.fecha.slice(0, 10) === e.hoy ? 'Recordar otra vez' : 'Recordar', datAviso('pago', d.id, mes)) : ''}<button class="chico" data-a="pagar" data-id="${d.id}" data-mesp="${mes}">Registrar pago</button>` : m.estado === 'revision' ? `<button class="chico pri" data-a="revPago" data-id="${m.pago.id}">Revisar</button>` : m.pago.tieneArchivo ? `<button class="chico" data-a="ver" data-t="Pagos" data-id="${m.pago.id}">Ver comprobante</button>` : ''}</span></li>`; }).join('')}</ul>` : vacio({ pendiente: 'Nadie tiene pagos pendientes aquí.', revision: 'No hay comprobantes por revisar.', pagado: 'Aún no hay pagos confirmados aquí.' }[S.tab]));
}

/* --- Entrenamientos --- */
function vEntrenos() {
  const e = E(), l = e.entrenamientos.filter(x => !S.f.ecat || lista(x.categorias).includes(S.f.ecat)).sort((a, b) => b.fecha.localeCompare(a.fecha)), cs = rol() === 'admin' ? opCats : opCats.filter(c => e.misCategorias.includes(c[0]));
  return cab('Entrenamientos', '<button class="pri" data-a="tomar">Tomar asistencia</button>') + `<p style="max-width:280px;margin-bottom:12px"><select id="fecat" aria-label="Categoría" style="margin:0"><option value="">Todas las categorías</option>${cs.map(([a, b]) => `<option value="${a}" ${S.f.ecat === a ? 'selected' : ''}>${b}</option>`).join('')}</select></p>` + (l.length ? `<ul class="lst">${l.slice(0, 120).map(x => { const n = lista(x.lista).length, f = lista(x.faltaron); return `<li><div class="q"><b>${fecha(x.fecha, true)} · ${nomCats(x.categorias)}</b><small>${h(x.lugar)} · ${n - f.length} de ${n} asistieron · ${h(x.registradoPor)}, ${h(hora12(x.creado.slice(11)))}</small>${f.length ? `<small>Faltaron: ${h(f.map(nombreDe).join(', '))}</small>` : ''}${x.nota ? `<small>Nota: ${h(x.nota)}</small>` : ''}</div><span class="acc"><button class="chico" data-a="ver" data-t="Entrenamientos" data-id="${x.id}">Ver foto</button>${rol() === 'admin' || x.fecha === e.hoy ? `<button class="chico" data-a="corregir" data-id="${x.id}">Corregir</button>` : ''}${rol() === 'admin' ? `<button class="chico peligro" data-a="borrarEnt" data-id="${x.id}">Borrar</button>` : ''}</span></li>`; }).join('')}</ul>` : vacio('Aún no hay entrenamientos registrados.'));
}
function nuevaAsistencia(x) {
  const e = E(), hechas = e.entrenamientos.filter(t => t.fecha === e.hoy).flatMap(t => lista(t.categorias));
  S.as = x ? { id: x.id, editar: true, cats: lista(x.categorias), fecha: x.fecha, lugar: x.lugar, lista: lista(x.lista), faltaron: new Set(lista(x.faltaron)), nota: x.nota }
    : { id: 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10), cats: rol() === 'admin' ? [] : e.misCategorias.filter(c => !hechas.includes(c)), fecha: e.hoy, lugar: '', faltaron: new Set(), nota: '' };
  S.vista = 'tomar'; pinta(); scrollTo({ top: 0, behavior: 'instant' });
}
function vTomar() {
  const e = E(), a = S.as; if (!a) return vEntrenos();
  const cs = rol() === 'admin' ? CATEGORIAS_BASE.map(c => c.id) : e.misCategorias;
  const l = a.editar ? a.lista.map(id => ({ id, nombre: nombreDe(id), salud: (dep(id) || {}).salud, categoria: (dep(id) || {}).categoria })) : activos().filter(d => a.cats.includes(d.categoria));
  const f = l.filter(d => a.faltaron.has(d.id)).length;
  return `<button class="liga" data-v="entrenos">Volver</button>` + cab(a.editar ? 'Corregir asistencia' : 'Tomar asistencia') + (a.editar ? `<p>${fecha(a.fecha, true)}, ${nomCats(a.cats.join(','))}</p>` : `<section class="bloque"><h3>Categorías que entrenan hoy juntas</h3><div class="fila" style="margin-top:8px">${cs.map(c => `<button class="chico ${a.cats.includes(c) ? 'pri' : ''}" aria-pressed="${a.cats.includes(c)}" data-ascat="${c}">${cat(c).nombre}</button>`).join('')}</div>${rol() === 'admin' ? `<label style="margin-top:14px;max-width:260px">Fecha<input type="date" id="asfecha" max="${e.hoy}" value="${a.fecha}"></label>` : ''}</section>`) +
  `<section class="bloque"><h2>1. Foto grupal</h2><label class="fototoma">${a.foto ? `<img src="data:${a.foto.mime};base64,${a.foto.base64}" alt="Foto del entrenamiento">` : a.editar ? 'Toque para cambiar la foto (opcional)' : 'Toque para tomar la foto'}<input type="file" id="asfoto" class="oculto" accept="image/*" capture="environment"></label>${a.foto ? '<p class="nota" style="margin-top:6px">Toque la foto para repetirla.</p>' : ''}</section>
  <section class="bloque"><h2>2. ¿Quién faltó?</h2><p class="nota" style="margin-bottom:12px">Todos empiezan como presentes. Toque solo a quienes no están.</p>${l.length ? `<div class="asis">${l.map(d => `<button aria-pressed="${a.faltaron.has(d.id)}" data-falta="${d.id}"><span>${h(d.nombre)}</span><span class="et ${a.faltaron.has(d.id) ? 'mal' : 'ok'}">${a.faltaron.has(d.id) ? 'Faltó' : 'Presente'}</span></button>`).join('')}</div>` : vacio('Elija una categoría con deportistas.')}</section>
  <label>Nota <span class="nota">(opcional)</span><input id="asnota" value="${h(a.nota)}" maxlength="300"></label>
  <div class="fijo fila entre"><span><b>${l.length - f}</b> presentes, <b>${f}</b> ${f === 1 ? 'falta' : 'faltas'}</span><button class="pri" data-a="guardarAs">Guardar asistencia</button></div>`;
}

/* --- Torneos --- */
const filaPartido = p => { const t = E().torneos.find(x => x.id === p.torneoId) || {}; return `<li><div class="q"><b>Contra ${h(p.rival)}</b><small>${fecha(p.fecha, true)}${p.hora ? ', ' + hora12(p.hora) : ''}${p.lugar ? ' · ' + h(p.lugar) : ''} · ${h(t.nombre)}</small></div><button class="chico" data-tor="${t.id}">Abrir</button></li>`; };
function vTorneos() {
  const e = E(), l = [...e.torneos].sort((a, b) => b.inicio.localeCompare(a.inicio));
  return cab('Torneos', '<button class="pri" data-a="nuevoTor">Agregar torneo</button>') + (l.length ? `<ul class="lst">${l.map(t => { const ps = e.partidos.filter(p => p.torneoId === t.id), db = ps.reduce((s, p) => s + lista(p.debenArbitraje).length, 0); return `<li><button class="q" data-tor="${t.id}">${h(t.nombre)}<small>${nomCats(t.categorias)} · ${h(t.lugar)} · ${fecha(t.inicio)}${t.fin ? ' al ' + fecha(t.fin) : ''}</small></button><span class="fila"><span class="et">${lista(t.convocados).length} seleccionados</span><span class="et">${plural(ps.length, 'partido', 'partidos')}</span>${db ? `<span class="et mal">${plural(db, 'arbitraje pendiente', 'arbitrajes pendientes')}</span>` : ''}</span></li>`; }).join('')}</ul>` : vacio('Agregue el primer torneo para seleccionar jugadores y registrar partidos.'));
}
function vTorneo() {
  const e = E(), t = e.torneos.find(x => x.id === S.id); if (!t) return vTorneos();
  const ps = e.partidos.filter(p => p.torneoId === t.id).sort((a, b) => b.fecha.localeCompare(a.fecha)), cv = lista(t.convocados);
  return '<button class="liga" data-v="torneos">Volver a torneos</button>' + cab(h(t.nombre), `<button data-a="editTor" data-id="${t.id}">Editar y seleccionar</button><button class="pri" data-a="nuevoPar" data-id="${t.id}">Agregar partido</button>`) + `<p>${nomCats(t.categorias)} · ${h(t.lugar)} · ${fecha(t.inicio)}${t.fin ? ' al ' + fecha(t.fin) : ''}${+t.arbitraje ? ' · Arbitraje ' + pesos(t.arbitraje) + ' por jugador' : ''}</p>
  <section class="bloque" style="margin-top:26px"><h2>Partidos</h2>${ps.length ? `<ul class="lst">${ps.map(p => { const ll = lista(p.llegaron), db = lista(p.debenArbitraje); return `<li><div class="q"><b>Contra ${h(p.rival)}${p.marcador ? ' · ' + h(p.marcador) : ''}</b><small>${fecha(p.fecha, true)}${p.hora ? ', ' + hora12(p.hora) : ''}${p.lugar ? ' · ' + h(p.lugar) : ''}</small>${p.cerrado ? `<small>Llegaron ${ll.length} de ${new Set(cv.concat(ll)).size}</small>` : ''}${db.map(i => { const d = dep(i), cel = d && acu(d).celular; return `<div class="fila" style="margin-top:8px"><span class="et mal">Debe arbitraje</span><span>${h(nombreDe(i))}</span>${cel ? btnWa(cel, llenar(e.config.msgArbitraje, { acudiente: primer(acu(d).nombre), deportista: d.nombre, partido: 'contra ' + p.rival + ' (' + fecha(p.fecha) + ')', valor: +t.arbitraje ? 'El valor es ' + pesos(t.arbitraje) + '. ' : '' }), 'Recordar', datAviso('arbitraje', i, p.id)) : ''}<button class="chico" data-a="pagoArb" data-id="${p.id}" data-dep="${i}">Ya pagó</button></div>`; }).join('')}</div><span class="acc"><button class="chico pri" data-a="planilla" data-id="${p.id}">${p.cerrado ? 'Corregir planilla' : 'Llenar planilla'}</button><button class="chico" data-a="editPar" data-id="${p.id}">Editar</button><button class="chico peligro" data-a="borrarPar" data-id="${p.id}">Borrar</button></span></li>`; }).join('')}</ul>` : vacio('Agregue un partido para marcar quién llegó y quién debe arbitraje.')}</section>
  <section class="bloque"><h2>Seleccionados (${cv.length})</h2>${cv.length ? `<ul class="campos" style="gap:6px 20px">${cv.map(i => `<li>${h(nombreDe(i))}</li>`).join('')}</ul>` : vacio('Aún no hay jugadores seleccionados.')}</section><button class="peligro" data-a="borrarTor" data-id="${t.id}">Borrar torneo</button>`;
}
function formTorneo(t = {}) {
  const e = E(), todos = (e.nombres ? e.nombres.filter(n => n.activo) : activos()).slice().sort((a, b) => cat(a.categoria).edad - cat(b.categoria).edad || orden(a, b)), sel = new Set(lista(t.convocados)), cs = new Set(t.id ? lista(t.categorias) : e.misCategorias || []);
  formulario(t.id ? 'Editar torneo' : 'Agregar torneo', `<div class="campos">${campo('nombre', 'Nombre del torneo', t.nombre, { req: 1, todo: 1 })}${campo('lugar', 'Lugar', t.lugar)}${campo('arbitraje', 'Arbitraje por jugador', t.arbitraje, { at: 'inputmode="numeric"' })}${campo('inicio', 'Empieza', t.inicio || e.hoy, { t: 'date', req: 1 })}${campo('fin', 'Termina', t.fin, { t: 'date' })}</div><div><b>Categorías</b><div class="fila">${CATEGORIAS_BASE.map(c => `<label class="chk"><input type="checkbox" name="categorias" value="${c.id}" ${cs.has(c.id) ? 'checked' : ''}>${c.nombre}</label>`).join('')}</div></div><div><b>Jugadores seleccionados</b><p class="nota">Se muestran los de las categorías marcadas y los que ya eligió.</p><div class="campos" style="gap:0 16px" data-js>${todos.map(d => `<label class="chk" data-c="${d.categoria}"><input type="checkbox" name="convocados" value="${d.id}" ${sel.has(d.id) ? 'checked' : ''}><span>${h(d.nombre)} <span class="nota">${cat(d.categoria).nombre}</span></span></label>`).join('')}</div></div>`, 'Guardar torneo',
    async v => { const r = await api('guardarTorneo', Object.assign(v, { id: t.id })); S.vista = 'torneo'; S.id = r.id; avisar('Torneo guardado'); },
    f => { const m = () => { const k = valores(f).categorias || []; $$('[data-c]', f).forEach(l => { l.style.display = k.includes(l.dataset.c) || $('input', l).checked ? '' : 'none'; }); }; $$('[name=categorias]', f).forEach(i => i.addEventListener('change', m)); m(); });
}
const formPartido = (tid, p = {}) => formulario(p.id ? 'Editar partido' : 'Agregar partido', `<div class="campos">${campo('rival', 'Rival', p.rival, { req: 1, todo: 1 })}${campo('fecha', 'Fecha', p.fecha || E().hoy, { t: 'date', req: 1 })}${campo('hora', 'Hora', p.hora, { t: 'time' })}${campo('lugar', 'Cancha', p.lugar)}${campo('marcador', 'Marcador', p.marcador, { at: 'placeholder="2 - 1"' })}</div>`, 'Guardar partido', async v => { await api('guardarPartido', Object.assign(v, { id: p.id, torneoId: tid, nota: p.nota })); avisar('Partido guardado'); });
function planilla(p) {
  const t = E().torneos.find(x => x.id === p.torneoId), ids = [...new Set(lista(t.convocados).concat(lista(p.llegaron)))], ll = new Set(lista(p.llegaron)), db = new Set(lista(p.debenArbitraje));
  if (!ids.length) { avisar('Primero seleccione los jugadores del torneo.', true); return; }
  formulario('Planilla contra ' + p.rival, `<p class="nota">Marque quién llegó. Si llegó y no pagó el arbitraje, marque también la segunda casilla.</p><ul class="lst">${ids.map(i => `<li data-j="${i}"><b class="q">${h(nombreDe(i))}</b><label class="chk"><input type="checkbox" name="llegaron" value="${i}" ${ll.has(i) ? 'checked' : ''}>Llegó</label><label class="chk"><input type="checkbox" name="debenArbitraje" value="${i}" ${db.has(i) ? 'checked' : ''}>No pagó arbitraje</label></li>`).join('')}</ul>${campo('marcador', 'Marcador', p.marcador, { at: 'placeholder="2 - 1"' })}`, 'Guardar planilla',
    async v => { await api('guardarPartido', Object.assign({}, p, v)); avisar('Planilla guardada'); },
    f => f.addEventListener('change', ev => { const li = ev.target.closest('[data-j]'); if (!li) return; const [a, b] = $$('input', li); if (ev.target === b && b.checked) a.checked = true; if (ev.target === a && !a.checked) b.checked = false; }));
}

/* --- Equipo y ajustes --- */
function vEquipo() {
  const e = E(), l = [...e.usuarios].sort((a, b) => a.rol.localeCompare(b.rol) || orden(a, b)), g = r => l.filter(u => u.rol === r).map(u => `<li><span class="av">${iniciales(u.nombre)}</span><div class="q"><b>${h(u.nombre)}</b><small>${h(u.usuario)}${r === 'entrenador' ? ' · ' + (nomCats(e.categorias.filter(c => c.entrenadorId === u.id).map(c => c.id).join(',')) || 'Sin categoría') : ''} · ${u.ultimo ? 'Entró el ' + fecha(u.ultimo) : 'Nunca ha entrado'}</small></div>${u.activo === 'si' ? '' : '<span class="et mal">Sin acceso</span>'}<span class="acc"><button class="chico" data-a="editUs" data-id="${u.id}">Editar</button>${u.id !== e.yo.id && u.activo === 'si' ? `<button class="chico" data-a="pinUs" data-id="${u.id}">${u.tieneClave ? 'Clave nueva' : 'Dar acceso'}</button>` : ''}</span></li>`).join('');
  return cab('Equipo', '<button class="pri" data-a="nuevoUs">Agregar persona</button>') + `<section class="bloque"><h2>Administradores</h2><ul class="lst">${g('admin')}</ul></section><section class="bloque"><h2>Entrenadores</h2><ul class="lst">${g('entrenador')}</ul></section><section class="bloque"><h2>Últimos movimientos</h2>${e.bitacora.length ? `<ul class="lst">${e.bitacora.slice(0, 25).map(b => `<li><div class="q">${h(b.accion)}: ${h(b.detalle)}<small>${h(b.quien)} · ${fecha(b.fecha)}, ${hora12(b.fecha.slice(11))}</small></div></li>`).join('')}</ul>` : vacio('Aquí queda registrado quién hizo cada cambio.')}</section>`;
}
const formUsuario = (u = { rol: 'entrenador', activo: 'si' }) => formulario(u.id ? 'Editar persona' : 'Agregar persona', `<div class="campos">${campo('nombre', 'Nombre completo', u.nombre, { req: 1, todo: 1 })}${campo('usuario', 'Celular (con este entra)', u.usuario, { req: 1, t: 'tel' })}${campo('rol', 'Tipo de acceso', u.rol, { op: [['entrenador', 'Entrenador'], ['admin', 'Administrador']], vacio: false })}</div><div data-cats><b>Categorías a cargo</b><div class="fila">${E().categorias.map(c => `<label class="chk"><input type="checkbox" name="categorias" value="${c.id}" ${u.id && c.entrenadorId === u.id ? 'checked' : ''}>${cat(c.id).nombre}</label>`).join('')}</div></div>${u.id ? `<label class="chk"><input type="checkbox" name="activo" ${u.activo === 'si' ? 'checked' : ''}>Tiene acceso a la página</label>` : ''}`, 'Guardar', async v => { await api('guardarUsuario', Object.assign(v, { id: u.id })); avisar(u.id ? 'Cambios guardados' : 'Persona agregada. Use "Dar acceso" para crear su clave.'); });

function vAjustes() {
  const c = E().config, q = { quieto: 1 };
  return cab('Ajustes') + `<form id="faj" novalidate><section class="bloque"><h2>Mensualidad</h2><div class="campos">${campo('valorInscripcion', 'Inscripción (solo nuevos)', c.valorInscripcion, q)}${campo('valor1', 'Primer valor', c.valor1, q)}${campo('hasta1', 'Hasta el día', c.hasta1, q)}${campo('valor2', 'Segundo valor', c.valor2, q)}${campo('hasta2', 'Hasta el día', c.hasta2, q)}${campo('valor3', 'Valor hasta fin de mes y meses atrasados', c.valor3, q)}${campo('inicioCobros', 'Cobrar desde el mes', c.inicioCobros, { t: 'month', quieto: 1, ayuda: 'Los meses anteriores no aparecen como deuda.' })}${campo('mesesSinCobro', 'Meses sin cobro', c.mesesSinCobro, { ayuda: 'Vacaciones, por ejemplo: 2027-12' })}${campo('mediosPago', 'Medios de pago', c.mediosPago, { area: 1, quieto: 1, ayuda: 'Nequi, Bancolombia, efectivo... Sale en los recordatorios y en la página del acudiente.' })}</div></section>
  <section class="bloque"><h2>Horarios</h2><div class="campos">${campo('horarioMenores', 'Horario de menores', c.horarioMenores, q)}${campo('lugarMenores', 'Lugar de menores', c.lugarMenores, q)}${campo('horarioMayores', 'Horario de mayores', c.horarioMayores, q)}${campo('lugarMayores', 'Lugar de mayores', c.lugarMayores, q)}</div><div class="campos" style="margin-top:16px;grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">${E().categorias.map(k => campo('g_' + k.id, cat(k.id).nombre, k.grupo, { op: [['menores', 'Menores'], ['mayores', 'Mayores']], vacio: false })).join('')}</div></section>
  <section class="bloque"><h2>Contacto y documentos</h2><div class="campos">${campo('whatsapp', 'WhatsApp del club', c.whatsapp, q)}${campo('correo', 'Correo', c.correo, q)}${campo('documentos', 'Documentos que se piden', c.documentos, { area: 1, quieto: 1, ayuda: 'Uno por línea. Con * es obligatorio; con *7-17 o *18+, solo en esas edades.' })}</div></section>
  <section class="bloque"><h2>Mensajes de WhatsApp</h2><p class="nota" style="margin-bottom:12px">Las palabras entre llaves se reemplazan solas. No las borre.</p><div class="campos">${campo('msgPago', 'Recordatorio de pago', c.msgPago, { area: 1, quieto: 1 })}${campo('msgCumple', 'Cumpleaños', c.msgCumple, { area: 1, quieto: 1 })}${campo('msgDocs', 'Documentos pendientes', c.msgDocs, { area: 1, quieto: 1 })}${campo('msgArbitraje', 'Arbitraje pendiente', c.msgArbitraje, { area: 1, quieto: 1 })}${campo('msgPin', 'Entrega del PIN', c.msgPin, { area: 1, quieto: 1 })}</div></section><div class="fijo"><button class="pri">Guardar ajustes</button></div></form>`;
}

/* --- Acudiente --- */
const hijo = () => dep(S.hijo) || E().deportistas[0];
const vFirmar = d => cab('Autorizaciones de ' + h(primer(d.nombre))) + `<p style="margin-bottom:20px">Antes de continuar, lea y responda estas dos autorizaciones. Solo se piden una vez.</p><form id="ffir" data-id="${d.id}" novalidate>${d.autoriza ? firmaImagen(d.imagen) : camposFirma(d.imagen)}<p class="error" role="alert"></p><button class="pri">Guardar y continuar</button></form>`;
const conHijo = (tit, ver, x) => () => { let t = tit, fn = ver; const d = hijo(); if (!d) return cab('Bienvenido') + vacio('No hay deportistas asociados a esta cédula. Escríbale al club.'); if (!d.autoriza || !d.imagen) { fn = vFirmar; t = null; } const hs = E().deportistas; return (hs.length > 1 ? `<div class="tabs">${hs.map(y => `<button aria-pressed="${y.id === d.id}" data-hijo="${y.id}">${h(primer(y.nombre))}</button>`).join('')}</div>` : '') + (t ? cab(t(d), x ? x(d) : '') : '') + fn(d); };
const bPagar = d => d.especial === '0' ? '' : `<button class="pri" data-a="pagar" data-id="${d.id}">Reportar un pago</button>`;
function resumenHijo(d) {
  const e = E(), c = e.config, ds = debe(d), tot = ds.reduce((s, x) => s + x.valor, 0), f = documentosFaltantes(c, d, e.documentos), k = e.categorias.find(x => x.id === d.categoria) || {}, g = k.grupo === 'mayores' ? 'Mayores' : 'Menores', dia = +e.hoy.slice(8);
  const parc = ds.find(x => x.parcial);
  const rev = cuotas(c, d, e.pagos, e.hoy).filter(x => x.estado === 'revision'), actual = ds.some(x => x.periodo === e.hoy.slice(0, 7) && !x.parcial) && d.especial === '';
  const prox = actual ? dia <= +c.hasta1 ? `Después del día ${c.hasta1}, este mes sube a ${pesos(c.valor2)}.` : dia <= +c.hasta2 ? `Después del día ${c.hasta2}, este mes sube a ${pesos(c.valor3)}.` : '' : '';
  return alSalud(d) + `<div class="deuda"><div>${ds.length ? `<span>Por pagar hoy</span><strong>${pesos(tot)}</strong><span>${mayus(ds.length > 1 ? detalle(ds) : nombreMes(ds[0].periodo))}. ${prox}${parc ? `En ${nombreMes(parc.periodo)} paga solo los días desde su ingreso (${fecha(d.ingreso)}).` : ''}</span>` : `<strong>${d.especial === '0' ? 'Becado' : rev.length ? 'Pago en revisión' : 'Al día'}</strong><span>${d.especial === '0' ? 'No paga mensualidad.' : rev.length ? 'El club está confirmando su comprobante.' : 'Gracias por su puntualidad.'}</span>`}${ds.length && c.mediosPago ? `<p style="margin-top:10px;white-space:pre-line">${h(c.mediosPago)}</p>` : ''}</div>${ds.length ? `<button class="verde" data-a="pagar" data-id="${d.id}">Ya pagué, subir comprobante</button>` : ''}</div>` +
  (f.length ? `<div class="alerta fila entre"><span><b>Falta subir:</b> ${h(f.join(', '))}</span><button class="chico pri" data-a="subir" data-id="${d.id}">Subir</button></div>` : '') + `<section class="bloque"><h2>Entrenamientos</h2>${dl([['Horario', c['horario' + g]], ['Lugar', c['lugar' + g]], ['Entrenador', k.entrenador]])}${k.celular ? `<p style="margin-top:14px">${btnWa(k.celular, 'Hola, soy ' + e.yo.nombre + ', acudiente de ' + d.nombre + '.', 'Escribir al entrenador')}</p>` : ''}</section><section class="bloque"><h2>Asistencia</h2>${asistencia(d)}</section>`;
}

const VISTAS = {
  admin: { inicio: hoyAdmin, deportistas: vDeportistas, ficha: vFicha, pagos: vPagos, entrenos: vEntrenos, tomar: vTomar, torneos: vTorneos, torneo: vTorneo, cumple: vCumple, equipo: vEquipo, ajustes: vAjustes },
  entrenador: { inicio: hoyEntrenador, deportistas: vDeportistas, ficha: vFicha, entrenos: vEntrenos, tomar: vTomar, torneos: vTorneos, torneo: vTorneo, cumple: vCumple },
  acudiente: {
    inicio: conHijo(d => h(d.nombre), resumenHijo, d => `<span class="et">${cat(d.categoria).nombre}</span>`),
    pagos: conHijo(() => 'Pagos', d => (E().config.mediosPago ? `<p class="vacio" style="margin-bottom:18px;color:inherit;white-space:pre-line"><b>Medios de pago</b><br>${h(E().config.mediosPago)}</p>` : '') + bPagos(d), bPagar),
    documentos: conHijo(() => 'Documentos', bDocs, d => `<button class="pri" data-a="subir" data-id="${d.id}">Subir documento</button>`),
    asistencia: conHijo(() => 'Asistencia', asistencia), torneos: conHijo(() => 'Torneos', bTorneos),
    datos: conHijo(() => 'Datos', d => datosDep(d) + `<p class="nota" style="margin:16px 0 26px">Para cambiar el nombre, el documento o la fecha de nacimiento, escríbale al club.</p><h2>Acudiente</h2><div class="it"><span>${h(E().yo.nombre)}, celular ${h(E().yo.celular)}</span><button class="chico" data-a="miCel">Cambiar celular</button></div><h2 style="margin-top:26px">Autorizaciones</h2><div class="it"><span class="q">Tratamiento de datos: autorizado</span></div><div class="it"><span class="q">Uso de imagen: ${d.imagen === 'si' ? 'autorizado' : 'no autorizado'}</span><button class="chico" data-a="cambiarImg" data-id="${d.id}">Cambiar</button></div>`, d => `<button class="pri" data-a="editarFam" data-id="${d.id}">Editar datos</button>`)
  }
};

/* ---------- Acciones ---------- */
function mostrarPin(r, d) {
  const ds = d ? debe(d) : [];
  const msg = llenar(E().config.msgPin, { nombre: primer(r.nombre), usuario: r.usuario, pin: r.pin, enlace: enlace() }) + (ds.length ? '\nPara comenzar está pendiente el pago de ' + conceptos(ds) + ' de ' + primer(d.nombre) + ': ' + pesos(ds.reduce((s, x) => s + x.valor, 0)) + '.' : '');
  mostrar(`<h2>Clave de ${h(r.nombre)}</h2><p>Envíesela ahora. Por seguridad no se vuelve a mostrar.</p><div class="pin">${h(r.pin)}</div><p>Usuario: <b>${h(r.usuario)}</b></p><div class="pies"><button data-cerrar>Cerrar</button>${btnWa(r.celular, msg, 'Enviar por WhatsApp')}</div>`);
}
function formPago(d, mes) {
  const e = E(), c = e.config, ad = rol() === 'admin', act = e.hoy.slice(0, 7), ocup = e.pagos.filter(p => p.deportistaId === d.id && p.estado !== 'rechazado').map(p => p.periodo);
  const ms = []; let p = c.inicioCobros < act ? c.inicioCobros : act; const fin = siguienteMes(siguienteMes(act)); while (p <= fin && ms.length < 60) { if (!ocup.includes(p) && seCobra(c, d, p)) ms.push([p, nombreMes(p)]); p = siguienteMes(p); }
  // El nuevo puede pagar inscripción y primer mes juntos, con un solo comprobante.
  if (!ocup.includes('INS') && seCobra(c, d, 'INS')) { const m1 = ms[0]; ms.unshift(['INS', 'Solo la inscripción']); if (m1) ms.unshift(['INS+' + m1[0], 'Inscripción y ' + m1[1]]); }
  if (!ms.length) { avisar('No hay pagos pendientes.'); return; }
  if (mes === 'INS') mes = ms[0][0];
  formulario(ad ? 'Registrar pago' : 'Reportar un pago', `<p><b>${h(d.nombre)}</b></p><div class="campos">${campo('periodo', 'Qué paga', mes || ms[0][0], { op: ms, vacio: false })}${campo('fechaPago', 'Fecha del pago', e.hoy, { t: 'date', req: 1, at: `max="${e.hoy}"` })}${ad ? campo('valor', 'Valor recibido', '', { quieto: 1, at: 'inputmode="numeric"' }) : ''}${campo('metodo', 'Medio de pago', '', { op: ['Nequi', 'Bancolombia', 'Davivienda', 'Efectivo', 'Tarjeta', 'Otro'], req: 1 })}${ad ? campo('nota', 'Nota', '') : ''}</div>${ad ? '' : '<p>Valor que corresponde: <b data-val></b></p>'}<label>${ad ? 'Comprobante <span class="nota">(opcional)</span>' : 'Foto del comprobante'}<input type="file" name="archivo" data-n="Foto del comprobante" accept="image/*,application/pdf" ${ad ? '' : 'required'}></label>`, ad ? 'Registrar pago' : 'Enviar al club',
    async v => { v.archivo = await adjunto(v.archivo); await api('guardarPago', Object.assign(v, { deportistaId: d.id })); avisar(ad ? 'Pago registrado' : 'Comprobante enviado. El club lo revisará.'); },
    f => { const m = () => { const F = $('[name=fechaPago]', f).value; if (!fechaValida(F)) return; const ps = $('[name=periodo]', f).value.split('+'), vs = ps.map(p => valorMensualidad(c, d, p, F)), v = vs.reduce((s, x) => s + x, 0); if (ad) { const i = $('[name=valor]', f); i.value = v; i.readOnly = ps.length > 1; } else $('[data-val]', f).textContent = pesos(v) + (ps.length > 1 ? ' (' + ps.map((p, i) => nombreMes(p) + ' ' + pesos(vs[i])).join(' + ') + ')' : ''); }; $('[name=periodo]', f).addEventListener('change', m); $('[name=fechaPago]', f).addEventListener('change', m); m(); });
}
async function verArchivo(btn, t, id, extra = '') {
  btn.disabled = true;
  try {
    const r = await api('archivo', { tabla: t, id });
    if (r.mime === 'application/pdf') { const u = URL.createObjectURL(new Blob([Uint8Array.from(atob(r.base64), c => c.charCodeAt(0))], { type: r.mime })); mostrar(`<h2>Archivo PDF</h2><p>Ábralo en otra pestaña.</p>${extra}<div class="pies"><button data-cerrar>Cerrar</button><a class="btn pri" href="${u}" target="_blank">Abrir PDF</a></div>`); }
    else mostrar(`<img class="ver" alt="Archivo" src="data:${h(r.mime)};base64,${r.base64}">${extra}<div class="pies"><button data-cerrar>Cerrar</button></div>`);
  } catch (e) { avisar(e.message, true); } finally { btn.disabled = false; }
}
const papel = (aut, img) => (aut ? '<p>Tratamiento de datos: ya autorizado.</p>' : '<label class="chk"><input type="checkbox" name="autoriza">El club tiene firmada la autorización de datos</label>') + campo('imagen', 'Uso de imagen', img, { op: [['si', 'Sí autorizó'], ['no', 'No autorizó']] });
const rechazo = (t, fn) => formulario(t, campo('nota', '¿Por qué? El acudiente lo verá', '', { req: 1, at: 'placeholder="La foto está borrosa"' }), 'Rechazar', fn);

const AC = {
  salir, clave: () => formulario('Cambiar clave', `${campo('actual', 'Clave actual', '', { t: 'password', req: 1 })}${campo('nueva', 'Clave nueva', '', { t: 'password', req: 1 })}${campo('otra', 'Repita la clave nueva', '', { t: 'password', req: 1 })}`, 'Cambiar', async v => { if (v.nueva !== v.otra) throw new Error('Las dos claves nuevas no son iguales.'); const r = await api('cambiarClave', v); S.token = r.token; if (!DEMO) guarda.set('surnei_token', r.token); avisar('Clave cambiada'); }),
  avisado: b => { const x = b.dataset; setTimeout(() => api('marcarAviso', { tipo: x.tipo, deportistaId: x.id, clave: x.clave }).then(pinta).catch(e => avisar(e.message, true)), 300); },
  nuevoDep: () => formulario('Agregar deportista', `<div class="campos">${camposPersona({})}${campo('categoria', 'Categoría', '', { op: opCats, req: 1 })}${camposIngreso('', E().hoy)}${camposFamilia({ salud: 'no' })}</div><h3>Acudiente</h3><div class="campos">${camposAcu({}, '')}</div><h3>Autorizaciones en papel</h3><p class="nota">Si el acudiente no ha firmado, déjelas vacías: se le piden cuando entre con su PIN.</p>${papel('', '')}`, 'Agregar', async v => { const r = await api('guardarDeportista', { deportista: v, acudiente: sepAcu(v), autoriza: v.autoriza, imagen: v.imagen, antiguo: v.antiguo }); S.vista = 'ficha'; S.id = r.id; avisar('Deportista agregado'); }, f => { vivo(f, E().hoy); vivoIngreso(f); }),
  editarDep: b => { const d = dep(b.dataset.id); formulario('Editar datos', `<div class="campos">${camposPersona(d)}${campo('categoria', 'Categoría', d.categoria, { op: opCats, req: 1 })}${campo('ingreso', 'Fecha de ingreso', d.ingreso, { t: 'date', req: 1, ayuda: 'Si no es el día 1, ese primer mes se cobra proporcional.' })}${campo('antiguo', '¿Paga inscripción?', d.antiguo || 'si', { op: [['si', 'No, ya estaba en el club'], ['no', 'Sí, es nuevo']], vacio: false })}${campo('especial', 'Mensualidad especial', d.especial, { ayuda: 'Vacío: valor normal. 0: becado. Otro número: valor fijo.' })}${camposFamilia(d)}${campo('nota', 'Nota interna', d.nota, { area: 1, quieto: 1, ayuda: 'Solo la ven los administradores.' })}</div><h3>Acudiente</h3><div class="campos">${camposAcu(acu(d), d.parentesco)}</div><h3>Autorizaciones en papel</h3>${papel(d.autoriza, d.imagen)}`, 'Guardar', async v => { await api('guardarDeportista', { id: d.id, deportista: v, acudiente: sepAcu(v), autoriza: v.autoriza, imagen: v.imagen }); avisar('Cambios guardados'); }, f => vivo(f, E().hoy)); },
  editarFam: b => { const d = dep(b.dataset.id); formulario('Editar datos de ' + primer(d.nombre), `<div class="campos">${camposFamilia(d)}</div>`, 'Guardar', async v => { await api('guardarDeportista', { id: d.id, deportista: v }); avisar('Cambios guardados'); }, f => vivo(f, E().hoy)); },
  miCel: () => formulario('Cambiar celular', campo('celular', 'Celular con WhatsApp', E().yo.celular, { t: 'tel', req: 1 }), 'Guardar', async v => { await api('miCelular', v); avisar('Celular actualizado'); }),
  aprobar: b => { const d = dep(b.dataset.id); formulario('Aprobar a ' + d.nombre, campo('categoria', 'Categoría', d.categoria, { op: opCats, vacio: false }) + camposIngreso(d.antiguo || 'no', E().hoy) + '<p class="nota">Al aprobar se crea el acceso del acudiente.</p>', 'Aprobar', async v => { const r = await api('aprobar', { id: d.id, categoria: v.categoria, antiguo: v.antiguo, ingreso: v.ingreso }); if (r.tienePin) { avisar('Inscripción aprobada. El acudiente ya tenía acceso.'); return; } mostrarPin(await api('pinAcudiente', { id: r.acudienteId }), dep(d.id)); return false; }, vivoIngreso); },
  cambiarImg: b => { const d = dep(b.dataset.id); formulario('Autorización de ' + primer(d.nombre), firmaImagen(d.imagen), 'Guardar', async v => { await api('autorizar', { id: d.id, imagen: v.imagen }); avisar('Decisión guardada'); }); },
  pinAcu: b => { const a = E().acudientes.find(x => x.id === b.dataset.id); const f = async () => { mostrarPin(await api('pinAcudiente', { id: a.id })); return false; }; confirmar(a.tienePin ? 'Generar PIN nuevo' : 'Crear PIN de acceso', a.tienePin ? 'El PIN anterior de ' + a.nombre + ' deja de servir.' : 'Se crea el acceso de ' + a.nombre + ' a la página.', 'Generar PIN', f); },
  retirar: b => { const d = dep(b.dataset.id), r = d.estado === 'activo'; confirmar(r ? 'Retirar del club' : 'Reactivar', r ? d.nombre + ' deja de salir en listas, asistencia y cobros. Su historial se conserva.' : d.nombre + ' vuelve a salir en listas y cobros. Revise si debe meses del tiempo que estuvo retirado.', r ? 'Retirar' : 'Reactivar', async () => { await api('estadoDeportista', { id: d.id, estado: r ? 'retirado' : 'activo' }); avisar('Listo'); }); },
  eliminar: b => { const d = dep(b.dataset.id); confirmar('Eliminar a ' + d.nombre, 'Se borran sus datos, documentos y pagos. No se puede deshacer desde la página.', 'Eliminar', async () => { await api('eliminarDeportista', { id: d.id }); S.vista = 'deportistas'; avisar('Registro eliminado'); }); },
  recat: () => {
    const e = E(), a = +e.hoy.slice(0, 4), an = e.hoy.slice(5) >= '11-01' ? a + 1 : a, l = y => activos().map(d => ({ d, n: categoriaSugerida(d.nacimiento, y) })).filter(x => x.n && x.n !== x.d.categoria);
    const rows = y => { const k = l(y); return k.length ? k.map(x => `<label class="chk"><input type="checkbox" name="ids" value="${x.d.id}" checked><span>${h(x.d.nombre)}: ${cat(x.d.categoria).nombre} pasa a ${cat(x.n).nombre}</span></label>`).join('') : '<p class="vacio">Todos están en la categoría que les corresponde.</p>'; };
    formulario('Actualizar categorías por edad', `${campo('anio', 'Temporada', an, { op: [a, a + 1], vacio: false })}<p class="nota">Desmarque a quien deba quedarse donde está.</p><div data-l>${rows(an)}</div>`, 'Actualizar', async v => { await api('recategorizar', { anio: v.anio, ids: v.ids || [] }); avisar('Categorías actualizadas'); }, f => $('[name=anio]', f).addEventListener('change', ev => { $('[data-l]', f).innerHTML = rows(ev.target.value); }));
  },
  subir: b => { const d = dep(b.dataset.id), f = documentosFaltantes(E().config, d, E().documentos); formulario('Subir documento de ' + primer(d.nombre), campo('tipo', '¿Qué documento es?', f[0] || '', { op: documentosDe(E().config, d).map(t => t.nombre), req: 1 }) + '<label>Foto o PDF<input type="file" name="archivo" data-n="Foto o PDF" accept="image/*,application/pdf" required></label><p class="nota">Si es foto, que se lea completa y sin sombras.</p>', 'Subir', async v => { await api('subirDocumento', { deportistaId: d.id, tipo: v.tipo, archivo: await adjunto(v.archivo) }); avisar('Documento guardado'); }); },
  okDoc: b => hacer(b, 'revisarDocumento', { id: b.dataset.id, estado: 'aprobado' }, 'Documento aprobado'),
  noDoc: b => rechazo('Rechazar documento', async v => { await api('revisarDocumento', { id: b.dataset.id, estado: 'rechazado', nota: v.nota }); avisar('Documento rechazado'); }),
  borrarDoc: b => confirmar('Borrar documento', 'Este archivo se quita del perfil.', 'Borrar', async () => { await api('borrarDocumento', { id: b.dataset.id }); avisar('Documento borrado'); }),
  ver: b => verArchivo(b, b.dataset.t, b.dataset.id),
  pagar: b => formPago(dep(b.dataset.id), b.dataset.mesp),
  revPago: async b => {
    const p = E().pagos.find(x => x.id === b.dataset.id), d = dep(p.deportistaId), js = p.grupo ? E().pagos.filter(x => x.grupo === p.grupo && x.estado === 'reportado') : [p]; let img = '';
    b.disabled = true; try { if (p.tieneArchivo) { const r = await api('archivo', { tabla: 'Pagos', id: p.id }); img = r.mime === 'application/pdf' ? `<a class="btn" target="_blank" href="${URL.createObjectURL(new Blob([Uint8Array.from(atob(r.base64), c => c.charCodeAt(0))], { type: r.mime }))}">Abrir comprobante PDF</a>` : `<img class="ver" style="max-height:45vh" alt="Comprobante" src="data:${h(r.mime)};base64,${r.base64}">`; } } catch (e) { avisar(e.message, true); return; } finally { b.disabled = false; }
    formulario('Pago de ' + d.nombre, `<p>${mayus(js.map(x => nombreMes(x.periodo)).join(' y '))}${js.length > 1 ? ', total ' + pesos(js.reduce((s, x) => s + +x.valor, 0)) : ''}${p.metodo ? ', ' + h(p.metodo) : ''}. Reportado por ${h(p.registradoPor)}.</p>${img}<div class="campos">${campo('fechaPago', 'Fecha del comprobante', p.fechaPago, { t: 'date', req: 1 })}${js.map(x => campo('valor_' + x.id, js.length > 1 ? 'Valor de ' + nombreMes(x.periodo) : 'Valor recibido', x.valor, { req: 1 })).join('')}</div><button type="button" class="liga peligro" data-rech style="justify-self:start">No llegó o está mal: rechazar</button>`, 'Confirmar pago', async v => { await api('revisarPago', { id: p.id, estado: 'confirmado', fechaPago: v.fechaPago, valor: v['valor_' + p.id], valores: Object.fromEntries(js.map(x => [x.id, v['valor_' + x.id]])) }); avisar('Pago confirmado'); },
      f => { $('[name=fechaPago]', f).addEventListener('change', ev => { if (fechaValida(ev.target.value)) js.forEach(x => { $(`[name=valor_${x.id}]`, f).value = valorMensualidad(E().config, d, x.periodo, ev.target.value); }); }); $('[data-rech]', f).onclick = () => AC.anular({ dataset: { id: p.id } }); });
  },
  anular: b => rechazo('Rechazar pago', async v => { await api('revisarPago', { id: b.dataset.id, estado: 'rechazado', nota: v.nota }); avisar('Vuelve a quedar pendiente'); }),
  tomar: () => nuevaAsistencia(), corregir: b => nuevaAsistencia(E().entrenamientos.find(x => x.id === b.dataset.id)),
  guardarAs: async b => { const a = S.as; if (!a.editar && !a.foto) { avisar('Primero tome la foto grupal.', true); return; } b.disabled = true; try { await api('guardarEntrenamiento', { id: a.id, categorias: a.cats, fecha: a.fecha, faltaron: [...a.faltaron], nota: a.nota, archivo: a.foto || undefined }); S.as = null; S.vista = 'entrenos'; avisar('Asistencia guardada'); pinta(); scrollTo({ top: 0, behavior: 'instant' }); } catch (e) { avisar(e.message, true); b.disabled = false; } },
  borrarEnt: b => confirmar('Borrar entrenamiento', 'Se borran la foto y la asistencia de ese día.', 'Borrar', async () => { await api('borrarEntrenamiento', { id: b.dataset.id }); avisar('Entrenamiento borrado'); }),
  nuevoTor: () => formTorneo(), editTor: b => formTorneo(E().torneos.find(t => t.id === b.dataset.id)),
  borrarTor: b => confirmar('Borrar torneo', 'Se borran también sus partidos y planillas.', 'Borrar', async () => { await api('borrarTorneo', { id: b.dataset.id }); S.vista = 'torneos'; avisar('Torneo borrado'); }),
  nuevoPar: b => formPartido(b.dataset.id), editPar: b => { const p = E().partidos.find(x => x.id === b.dataset.id); formPartido(p.torneoId, p); },
  borrarPar: b => confirmar('Borrar partido', 'Se borra con su planilla.', 'Borrar', async () => { await api('borrarPartido', { id: b.dataset.id }); avisar('Partido borrado'); }),
  planilla: b => planilla(E().partidos.find(x => x.id === b.dataset.id)),
  pagoArb: b => { const p = E().partidos.find(x => x.id === b.dataset.id); hacer(b, 'guardarPartido', Object.assign({}, p, { llegaron: lista(p.llegaron), debenArbitraje: lista(p.debenArbitraje).filter(i => i !== b.dataset.dep) }), 'Arbitraje pagado'); },
  nuevoUs: () => formUsuario(), editUs: b => formUsuario(E().usuarios.find(u => u.id === b.dataset.id)),
  pinUs: b => { const u = E().usuarios.find(x => x.id === b.dataset.id); confirmar(u.tieneClave ? 'Generar clave nueva' : 'Dar acceso', u.tieneClave ? 'La clave anterior de ' + u.nombre + ' deja de servir.' : 'Se crea la clave de ' + u.nombre + '.', 'Generar', async () => { mostrarPin(await api('pinUsuario', { id: u.id })); return false; }); }
};

/* ---------- Pintar y escuchar ---------- */
function pinta() {
  const p = location.hash.slice(1), app = $('#app');
  if (p === 'horarios' && $('.hero')) return;
  if (p === 'inscripcion') { app.innerHTML = vInscripcion(); vivo($('#fins'), hoyLocal()); return; }
  if (S.token && p !== 'inicio' && p !== 'horarios') {
    if (!S.e) { app.innerHTML = cargando('Cargando su información…'); api('sesion').then(pinta).catch(e => { if (S.token) app.innerHTML = `<div class="carga"><div><p>${h(e.message)}</p><button onclick="location.reload()">Reintentar</button></div></div>`; }); return; }
    const m = $('.menu'), x = m ? m.scrollLeft : 0; app.innerHTML = vPanel(); if ($('.menu')) $('.menu').scrollLeft = x; return;
  }
  app.innerHTML = p === 'entrar' || p === 'panel' ? vEntrar() : vInicio();
  if ($('.cancha')) iniciarInicio();
  if (p === 'horarios') $('#horarios').scrollIntoView();
}
document.addEventListener('click', e => {
  const b = e.target.closest('button,a'); if (!b || b.disabled) return; const x = b.dataset;
  if (x.ir) { $('#' + x.ir).scrollIntoView(); return; }
  if (x.dorsal) { $('#bnac').value = ''; elegirCat(x.dorsal); return; }
  if (x.demo) { const [u, c] = x.demo.split('|'); entrar(u, c, $('#fent')); return; }
  if (x.a) { AC[x.a](b); return; }
  if (x.v) { if (x.est) Object.assign(S.f, { est: x.est, q: '', cat: '' }); else if (x.v === 'deportistas' && S.vista !== 'ficha') Object.assign(S.f, { est: 'activo', q: '', cat: '' }); if (x.tab) { S.tab = x.tab; S.mes = null; } S.vista = x.v; if (x.v !== 'tomar') S.as = null; pinta(); scrollTo({ top: 0, behavior: 'instant' }); return; }
  if (x.ficha) { S.vista = 'ficha'; S.id = x.ficha; pinta(); scrollTo({ top: 0, behavior: 'instant' }); return; }
  if (x.tor) { S.vista = 'torneo'; S.id = x.tor; pinta(); scrollTo({ top: 0, behavior: 'instant' }); return; }
  if (x.tabp) { S.tab = x.tabp; pinta(); return; }
  if (x.mes) { S.mes = x.mes; S.tab = x.tabm || 'revision'; pinta(); return; }
  if (x.hijo) { S.hijo = x.hijo; pinta(); return; }
  if (x.falta) { const f = S.as.faltaron; f.has(x.falta) ? f.delete(x.falta) : f.add(x.falta); pinta(); const n = $(`[data-falta="${x.falta}"]`); if (n) n.focus({ preventScroll: true }); return; }
  if (x.ascat) { const c = S.as.cats; S.as.cats = c.includes(x.ascat) ? c.filter(k => k !== x.ascat) : c.concat(x.ascat); pinta(); }
});
document.addEventListener('submit', async e => {
  if (e.target.id === 'fins') enviarInscripcion(e);
  if (e.target.id === 'fent') { e.preventDefault(); const v = valores(e.target); entrar(v.usuario, v.clave, e.target); }
  if (e.target.id === 'ffir') { e.preventDefault(); const f = e.target, v = valores(f); $('.error', f).textContent = ''; const b = $('button', f); b.disabled = true; try { await api('autorizar', { id: f.dataset.id, autoriza: v.autoriza, imagen: v.imagen }); avisar('Autorizaciones guardadas'); pinta(); scrollTo({ top: 0, behavior: 'instant' }); } catch (x) { $('.error', f).textContent = x.message; b.disabled = false; } }
  if (e.target.id === 'faj') { e.preventDefault(); const v = valores(e.target), g = {}; Object.keys(v).filter(k => k.startsWith('g_')).forEach(k => { g[k.slice(2)] = v[k]; delete v[k]; }); hacer($('button', e.target), 'guardarConfig', { config: v, grupos: g }, 'Ajustes guardados'); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'fq') { S.f.q = e.target.value; const p = e.target.selectionStart; pinta(); const i = $('#fq'); i.focus(); i.setSelectionRange(p, p); }
  if (e.target.id === 'asnota') S.as.nota = e.target.value;
});
document.addEventListener('change', async e => {
  const i = e.target;
  if (i.id === 'bnac') buscarCat();
  if (i.id === 'fcat') { S.f.cat = i.value; pinta(); } if (i.id === 'fest') { S.f.est = i.value; pinta(); } if (i.id === 'fecat') { S.f.ecat = i.value; pinta(); }
  if (i.id === 'fmes') { S.mes = i.value; pinta(); } if (i.id === 'asfecha') S.as.fecha = i.value;
  if (i.id === 'asfoto' && i.files[0]) { try { S.as.foto = await adjunto(i.files[0]); pinta(); } catch (x) { avisar(x.message, true); } }
});
addEventListener('hashchange', () => { pinta(); if (location.hash !== '#horarios') scrollTo({ top: 0, behavior: 'instant' }); });

try { const g = JSON.parse(guarda.get('surnei_pub')); if (g && !DEMO) PUB = g; } catch (e) { /* primera visita */ }
pinta();
api('publico').then(r => { const igual = JSON.stringify(r) === JSON.stringify(PUB); PUB = r; guarda.set('surnei_pub', JSON.stringify(r)); if (!igual && $('.hero') && !$('#bnac').value) pinta(); }).catch(() => { /* quedan los datos base */ });
