import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, doc, setDoc, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';
import { equipoDe } from './equipo.js?v=1797439634';
let BASE = '';
import { DATOS_VACIOS } from './plantillas.js?v=1797439637';
import { renderCustom, PRESETS, PLANTILLA_BASE, FUENTES, OPCIONES, pesosFuente, normalizar, avisosColor } from './motor.js?v=1797439637';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function toast(msg){ const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), 3500); }

/* ---------- Firebase (o modo local de prueba) ---------- */
const LOCAL = location.hash === '#local';
let auth, db;
if (!LOCAL){ const app = initializeApp(firebaseConfig); auth = getAuth(app); db = getFirestore(app); }
let user = null, negocios = [], unsubs = [];

const state = {
  lista: [],          // plantillas guardadas
  actualId: '',       // plantilla abierta ('' = sin guardar todavía)
  cfg: normalizar(PRESETS.azulejo),
  sucio: false,
  ejemplo: '',        // id del negocio cuyos datos se usan en la vista previa
  vista: 'escritorio'
};

/* ---------- Datos de ejemplo para la vista previa ---------- */
const EJEMPLO = { ...DATOS_VACIOS, nombre: 'Reformas Ejemplo', ciudad: 'Valencia', zonas: 'Paterna, Torrent, Mislata', telefono: '600000000', email: 'hola@reformasejemplo.es', direccion: '', horario: 'L-V 8:00-18:00',
  servicios: ['integral', 'banos', 'cocinas', 'pintura', 'pladur', 'suelos'], valoracion: '4,8', numResenas: '32', mostrarMapa: false,
  resenas: [{ autor: 'Cliente de ejemplo', texto: 'Aquí saldrán las reseñas reales del negocio.' }, { autor: 'Otro cliente', texto: 'Texto de muestra para ver cómo queda.' }] };
function datosEjemplo(){
  const n = negocios.find(x => x.id === state.ejemplo);
  if (!n?.sitio) return EJEMPLO;
  const d = { ...DATOS_VACIOS, ...structuredClone(n.sitio) };
  const src = i => d.fotos?.[+i]?.src || '';
  d.antes = d.antesIdx !== '' && d.antesIdx != null ? src(d.antesIdx) : (d.fotos?.[1]?.src || '');
  d.despues = d.despuesIdx !== '' && d.despuesIdx != null ? src(d.despuesIdx) : (d.fotos?.[2]?.src || '');
  return d;
}

/* ---------- Guardado ---------- */
const LS = 'cw-plantillas';
async function guardarLista(lista){
  if (LOCAL){ localStorage.setItem(LS, JSON.stringify(lista)); state.lista = lista; return; }
  await setDoc(doc(db, `${BASE}/ajustes/plantillas`), { lista, actualizado: new Date().toISOString() });
}
async function guardar(){
  const nombre = state.cfg.nombre.trim();
  if (!nombre){ toast('Ponle un nombre a la plantilla antes de guardarla.'); $('#pNombre')?.focus(); return; }
  if (state.lista.some(p => p.id !== state.actualId && p.nombre.trim().toLowerCase() === nombre.toLowerCase())){ toast('Ya tienes otra plantilla con ese nombre.'); return; }
  const id = state.actualId || nuevoId();
  const item = { ...structuredClone(state.cfg), id, actualizado: new Date().toISOString() };
  const lista = state.actualId ? state.lista.map(p => p.id === id ? item : p) : [...state.lista, item];
  try{ await guardarLista(lista); state.actualId = id; state.sucio = false; render(); toast('Plantilla guardada. Ya la puedes elegir en el generador.'); }
  catch(e){ toast('No se ha podido guardar. Revisa la conexión.'); }
}
async function eliminar(){
  if (!state.actualId) return;
  const p = state.lista.find(x => x.id === state.actualId);
  abrirDialogo(`<div class="dlg-head"><h2>Eliminar plantilla</h2><p>Se borrará "${esc(p?.nombre)}" de tu lista. Las webs que ya hiciste con ella no cambian, porque cada web guarda su propia copia del diseño.</p></div>
    <div class="dlg-foot"><button class="btn" data-close>Cancelar</button><button class="btn primary" id="okDel">Eliminar</button></div>`, d => {
    $('#okDel', d).onclick = async () => {
      try{ await guardarLista(state.lista.filter(x => x.id !== state.actualId)); cerrarDialogo(); state.actualId = ''; state.cfg = normalizar(PRESETS.azulejo); state.cfg.nombre = ''; state.sucio = false; render(); toast('Plantilla eliminada.'); }
      catch(e){ toast('No se ha podido eliminar.'); }
    };
  });
}

/* ---------- Abrir, nueva, duplicar ---------- */
function confirmarSiSucio(seguir){
  if (!state.sucio) return seguir();
  abrirDialogo(`<div class="dlg-head"><h2>Cambios sin guardar</h2><p>Tienes cambios en "${esc(state.cfg.nombre || 'esta plantilla')}" que no has guardado. Si sigues, se pierden.</p></div>
    <div class="dlg-foot"><button class="btn" data-close>Volver</button><button class="btn primary" id="okSeguir">Seguir sin guardar</button></div>`, d => { $('#okSeguir', d).onclick = () => { cerrarDialogo(); seguir(); }; });
}
function abrir(id){
  confirmarSiSucio(() => {
    const p = state.lista.find(x => x.id === id); if (!p) return;
    state.actualId = id; state.cfg = normalizar(p); state.sucio = false; render();
  });
}
function nueva(){
  confirmarSiSucio(() => {
    const presets = Object.entries(PRESETS).map(([k, p]) => `<button type="button" class="estilo" data-preset="${k}"><b>${esc(p.nombre)}</b><span>${esc(OPCIONES.portada.find(x => x[0] === p.portada.tipo)?.[1] || '')} · ${esc(p.fuentes.titulo)}</span></button>`).join('');
    const mias = state.lista.map(p => `<button type="button" class="estilo" data-mia="${p.id}"><b>${esc(p.nombre)}</b><span>Una de tus plantillas</span></button>`).join('');
    abrirDialogo(`<div class="dlg-head"><h2>Nueva plantilla</h2><p>Elige de cuál partir. Luego cambias lo que quieras.</p></div>
      <div class="dlg-body"><div class="estilos">${presets}</div>${mias ? `<p style="font-weight:700;margin:6px 0 8px">Tus plantillas</p><div class="estilos">${mias}</div>` : ''}</div>
      <div class="dlg-foot"><button class="btn" data-close>Cancelar</button></div>`, d => {
      $$('[data-preset]', d).forEach(b => b.onclick = () => { const p = PRESETS[b.dataset.preset]; empezarDesde(p, `${p.nombre} (copia)`); });
      $$('[data-mia]', d).forEach(b => b.onclick = () => { const p = state.lista.find(x => x.id === b.dataset.mia); empezarDesde(p, `${p.nombre} (copia)`); });
    });
  });
}
function empezarDesde(p, nombre){
  cerrarDialogo();
  const cfg = normalizar(p); delete cfg.id; delete cfg.actualizado; cfg.nombre = nombre;
  state.actualId = ''; state.cfg = cfg; state.sucio = true; render(); $('#pNombre')?.select();
}

/* ---------- Vista previa ---------- */
let prevTimer;
function refrescar(){
  clearTimeout(prevTimer);
  prevTimer = setTimeout(() => {
    const fr = $('#prev'); if (!fr) return;
    const y = fr.contentWindow?.scrollY || 0;
    fr.srcdoc = renderCustom(datosEjemplo(), state.cfg, { demo: false });
    fr.onload = () => { try{ fr.contentWindow.scrollTo(0, y); }catch(e){} };
  }, 200);
}
function cambiado(){ state.sucio = true; const s = $('#sucio'); if (s) s.hidden = false; refrescar(); pintarAvisos(); }
function pintarAvisos(){ const ul = $('#avisos'); if (ul) ul.innerHTML = avisosColor(state.cfg).map(a => `<li>${esc(a)}</li>`).join(''); }

// Carga las dos fuentes elegidas en el propio editor, para la muestra
function cargarFuentes(){
  const fams = [...new Set([state.cfg.fuentes.titulo, state.cfg.fuentes.texto])];
  fams.forEach(n => {
    const id = 'ff-' + n.replace(/\W/g, '');
    if (document.getElementById(id)) return;
    const f = FUENTES.find(x => x[0] === n); if (!f) return;
    const l = document.createElement('link'); l.id = id; l.rel = 'stylesheet';
    l.href = `https://fonts.googleapis.com/css2?family=${n.replace(/ /g, '+')}${f[1] ? ':' + f[1] : ''}&display=swap`;
    document.head.appendChild(l);
  });
}

/* ---------- Formulario ---------- */
const COLORES = [['fondo', 'Fondo'], ['alterno', 'Fondo alterno'], ['texto', 'Texto'], ['suave', 'Texto secundario'], ['principal', 'Principal'], ['acento', 'Acento'], ['oscuro', 'Oscuro']];
const opt = (list, val) => list.map(([v, t]) => `<option value="${v}" ${String(v) === String(val) ? 'selected' : ''}>${esc(t)}</option>`).join('');
const fuenteOpts = val => ['sans', 'serif', 'condensada', 'decorativa'].map(g => `<optgroup label="${{ sans: 'Sin remate', serif: 'Con remate', condensada: 'Estrechas', decorativa: 'Con carácter' }[g]}">${FUENTES.filter(f => f[2] === g).map(f => `<option ${f[0] === val ? 'selected' : ''}>${esc(f[0])}</option>`).join('')}</optgroup>`).join('');

function render(){
  const c = state.cfg;
  cargarFuentes();
  const listaOpts = state.lista.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map(p => `<option value="${p.id}" ${p.id === state.actualId ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('');
  const ejemplos = negocios.filter(n => n.sitio).sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es')).map(n => `<option value="${n.id}" ${n.id === state.ejemplo ? 'selected' : ''}>${esc(n.nombre)}</option>`).join('');
  const pesos = pesosFuente(c.fuentes.titulo);
  const secciones = c.secciones.map((s, i) => {
    const o = OPCIONES.secciones[s.id];
    return `<div class="sec-row ${s.visible ? '' : 'oculta'}" data-i="${i}">
      <div class="h"><label><input type="checkbox" data-sv="${i}" ${s.visible ? 'checked' : ''}> ${esc(o.nombre)}</label>
        <button class="btn ghost small" data-mv="${i}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Subir ${esc(o.nombre)}">↑</button>
        <button class="btn ghost small" data-mv="${i}" data-d="1" ${i < c.secciones.length - 1 ? '' : 'disabled'} aria-label="Bajar ${esc(o.nombre)}">↓</button></div>
      <div class="g">
        ${o.variantes.length > 1 ? `<select data-sk="variante" data-si="${i}" aria-label="Diseño de ${esc(o.nombre)}">${opt(o.variantes, s.variante)}</select>` : ''}
        <select data-sk="fondo" data-si="${i}" aria-label="Fondo de ${esc(o.nombre)}" ${o.variantes.length > 1 ? '' : 'style="grid-column:1/-1"'}>${opt(OPCIONES.fondoSeccion, s.fondo)}</select>
        <input type="text" data-sk="titulo" data-si="${i}" value="${esc(s.titulo)}" placeholder="Título (vacío = el de siempre)" aria-label="Título de ${esc(o.nombre)}">
      </div></div>`;
  }).join('');

  $('#app').innerHTML = `<div class="gen-wrap">
  <section class="gen-form" aria-label="Ajustes de la plantilla">
    <div class="ed-top">
      <div class="f"><label for="selPl">Plantilla</label><select id="selPl"><option value="" ${state.actualId ? '' : 'selected'}>${state.actualId ? 'Elige una…' : 'Sin guardar'}</option>${listaOpts}</select></div>
      <button class="btn small" id="nuevaBtn" type="button">Nueva</button>
    </div>
    <div class="body">
      <div class="fields" style="grid-template-columns:1fr;padding-bottom:6px">
        <div class="f"><label for="pNombre">Nombre de la plantilla</label><input id="pNombre" value="${esc(c.nombre)}" placeholder="Por ejemplo: Fontanería azul"></div>
      </div>

      <details open><summary>Tipografía</summary><div class="fields">
        <div class="f"><label for="fTit">Títulos</label><select id="fTit" data-fk="titulo">${fuenteOpts(c.fuentes.titulo)}</select></div>
        <div class="f"><label for="fTxt">Texto</label><select id="fTxt" data-fk="texto">${fuenteOpts(c.fuentes.texto)}</select></div>
      </div>
      <div class="muestra-fuente"><b style="font-family:'${esc(c.fuentes.titulo)}';font-weight:${c.fuentes.pesoTitulo};letter-spacing:${c.fuentes.interletra}em">Reformas en Valencia</b><span style="font-family:'${esc(c.fuentes.texto)}'">Baños, cocinas y viviendas completas. Te damos el presupuesto por escrito.</span></div>
      <div class="fields">
        <div class="f"><label for="fPeso">Grosor de los títulos</label><select id="fPeso">${pesos.map(p => `<option value="${p}" ${p === Number(c.fuentes.pesoTitulo) ? 'selected' : ''}>${{ 400: 'Normal', 500: 'Medio', 600: 'Seminegrita', 700: 'Negrita', 800: 'Extra negrita', 900: 'Máximo' }[p] || p}</option>`).join('')}</select></div>
        <div class="f"><label for="fEsc">Tamaño de los títulos</label><div class="rango"><input type="range" id="fEsc" min="0.8" max="1.5" step="0.05" value="${c.fuentes.escalaTitulo}"><output id="oEsc">${Math.round(c.fuentes.escalaTitulo * 100)} %</output></div></div>
        <div class="f full"><label for="fInt">Separación entre letras de los títulos</label><div class="rango"><input type="range" id="fInt" min="-0.04" max="0.06" step="0.005" value="${c.fuentes.interletra}"><output id="oInt">${c.fuentes.interletra > 0 ? '+' : ''}${(c.fuentes.interletra * 100).toFixed(1).replace('.', ',')}</output></div></div>
      </div></details>

      <details open><summary>Colores</summary>
        <div class="colores">${COLORES.map(([k, t]) => `<div class="color"><input type="color" id="c-${k}" data-ck="${k}" value="${esc(c.colores[k])}" aria-label="${t}"><span>${t}</span><input type="text" data-ckt="${k}" value="${esc(c.colores[k])}" aria-label="${t} en hexadecimal" maxlength="7"></div>`).join('')}</div>
        <ul class="avisos" id="avisos"></ul>
        <p class="hint" style="margin:0 0 12px">El color del texto sobre el principal y sobre el oscuro se elige solo (blanco o negro) para que se lea bien.</p>
      </details>

      <details><summary>Forma</summary><div class="fields">
        <div class="f"><label for="oRad">Esquinas</label><select id="oRad">${opt(OPCIONES.radio, c.radio)}</select></div>
        <div class="f"><label for="oBtn">Botones</label><select id="oBtn">${opt(OPCIONES.botones, c.botones)}</select></div>
        <div class="f full"><label for="oCab">Barra de arriba</label><select id="oCab">${opt([['normal', 'Del color del fondo'], ['oscuro', 'Oscura'], ['principal', 'Color principal']], c.cabecera)}</select><span class="hint">No se ve con la portada "Columna lateral fija".</span></div>
      </div></details>

      <details open><summary>Portada</summary>
        <div class="portadas">${OPCIONES.portada.map(([v, t, desc]) => `<button type="button" class="estilo" data-portada="${v}" aria-pressed="${c.portada.tipo === v}"><b>${esc(t)}</b><span>${esc(desc)}</span></button>`).join('')}</div>
        <div class="fields" style="grid-template-columns:1fr"><div class="f"><label for="oHeroF">Fondo de la portada</label><select id="oHeroF">${opt(OPCIONES.fondoSeccion, c.portada.fondo)}</select></div></div>
      </details>

      <details open><summary>Secciones</summary>
        <p class="hint" style="margin:0 0 10px">Cambia el orden con las flechas. Quita la marca para ocultar una sección.</p>
        ${secciones}
      </details>

      <details><summary>Detalles</summary>
        <div class="adornos">${OPCIONES.adornos.map(([k, t]) => `<label><input type="checkbox" data-ad="${k}" ${c.adornos[k] ? 'checked' : ''}> ${esc(t)}</label>`).join('')}</div>
      </details>
    </div>
    <div class="foot">
      <span class="sucio" id="sucio" ${state.sucio ? '' : 'hidden'}>Hay cambios sin guardar</span>
      <div class="row">
        <button class="btn primary" id="guardarBtn" type="button">Guardar plantilla</button>
        ${state.actualId ? '<button class="btn ghost small danger" id="eliminarBtn" type="button">Eliminar</button>' : ''}
      </div>
    </div>
  </section>
  <section class="gen-prev" aria-label="Vista previa">
    <div class="prev-bar"><select id="selEj" aria-label="Datos de la vista previa" style="border:1px solid var(--line);border-radius:8px;padding:6px 8px;background:var(--surface);max-width:260px"><option value="">Datos de ejemplo</option>${ejemplos}</select>
      <div class="seg"><button data-vista="escritorio" aria-pressed="${state.vista === 'escritorio'}">Escritorio</button><button data-vista="movil" aria-pressed="${state.vista === 'movil'}">Móvil</button></div></div>
    <div class="prev-stage ${state.vista === 'movil' ? 'movil' : ''}"><iframe id="prev" title="Vista previa de la plantilla"></iframe></div>
  </section>
  </div>`;
  bind();
  pintarAvisos();
  refrescar();
}

function bind(){
  const c = state.cfg;
  $('#selPl').onchange = e => { const v = e.target.value; if (v) abrir(v); };
  $('#nuevaBtn').onclick = nueva;
  $('#guardarBtn').onclick = guardar;
  const del = $('#eliminarBtn'); if (del) del.onclick = eliminar;
  $('#pNombre').oninput = e => { c.nombre = e.target.value; state.sucio = true; $('#sucio').hidden = false; };

  // tipografía
  $$('[data-fk]').forEach(s => s.onchange = () => {
    c.fuentes[s.dataset.fk] = s.value;
    if (s.dataset.fk === 'titulo'){ const p = pesosFuente(s.value); if (!p.includes(Number(c.fuentes.pesoTitulo))) c.fuentes.pesoTitulo = p.reduce((a, b) => Math.abs(b - c.fuentes.pesoTitulo) < Math.abs(a - c.fuentes.pesoTitulo) ? b : a); }
    state.sucio = true; render();
  });
  $('#fPeso').onchange = e => { c.fuentes.pesoTitulo = Number(e.target.value); state.sucio = true; render(); };
  $('#fEsc').oninput = e => { c.fuentes.escalaTitulo = Number(e.target.value); $('#oEsc').textContent = Math.round(c.fuentes.escalaTitulo * 100) + ' %'; cambiado(); };
  $('#fInt').oninput = e => { c.fuentes.interletra = Number(e.target.value); $('#oInt').textContent = (c.fuentes.interletra > 0 ? '+' : '') + (c.fuentes.interletra * 100).toFixed(1).replace('.', ','); $('.muestra-fuente b').style.letterSpacing = c.fuentes.interletra + 'em'; cambiado(); };

  // colores
  $$('[data-ck]').forEach(i => i.oninput = () => { const k = i.dataset.ck; c.colores[k] = i.value.toUpperCase(); $(`[data-ckt="${k}"]`).value = c.colores[k]; cambiado(); });
  $$('[data-ckt]').forEach(i => i.oninput = () => {
    let v = i.value.trim(); if (v && v[0] !== '#') v = '#' + v;
    if (!/^#[0-9a-f]{6}$/i.test(v)) return;
    const k = i.dataset.ckt; c.colores[k] = v.toUpperCase(); $(`[data-ck="${k}"]`).value = v; cambiado();
  });

  // forma
  $('#oRad').onchange = e => { c.radio = e.target.value; cambiado(); };
  $('#oBtn').onchange = e => { c.botones = e.target.value; cambiado(); };
  $('#oCab').onchange = e => { c.cabecera = e.target.value; cambiado(); };

  // portada
  $$('[data-portada]').forEach(b => b.onclick = () => { c.portada.tipo = b.dataset.portada; $$('[data-portada]').forEach(x => x.setAttribute('aria-pressed', x === b)); cambiado(); });
  $('#oHeroF').onchange = e => { c.portada.fondo = e.target.value; cambiado(); };

  // secciones
  $$('[data-sv]').forEach(i => i.onchange = () => { c.secciones[+i.dataset.sv].visible = i.checked; i.closest('.sec-row').classList.toggle('oculta', !i.checked); cambiado(); });
  $$('[data-mv]').forEach(b => b.onclick = () => {
    const i = +b.dataset.mv, j = i + Number(b.dataset.d);
    [c.secciones[i], c.secciones[j]] = [c.secciones[j], c.secciones[i]];
    state.sucio = true; render();
  });
  $$('[data-sk]').forEach(el => el[el.tagName === 'INPUT' ? 'oninput' : 'onchange'] = () => { c.secciones[+el.dataset.si][el.dataset.sk] = el.value; cambiado(); });

  // detalles
  $$('[data-ad]').forEach(i => i.onchange = () => { c.adornos[i.dataset.ad] = i.checked; cambiado(); });

  // vista previa
  $('#selEj').onchange = e => { state.ejemplo = e.target.value; localStorage.setItem('cw-plantillas-ejemplo', state.ejemplo); refrescar(); };
  $$('[data-vista]').forEach(b => b.onclick = () => { state.vista = b.dataset.vista; $$('[data-vista]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('.prev-stage').classList.toggle('movil', state.vista === 'movil'); });
}

/* ---------- Diálogos ---------- */
function abrirDialogo(html, onMount){ $('#dlgIn').innerHTML = html; const d = $('#dlg'); if (!d.open) d.showModal(); $$('[data-close]', d).forEach(b => b.onclick = () => d.close()); onMount && onMount(d); }
function cerrarDialogo(){ $('#dlg').close(); }
$('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') cerrarDialogo(); });
window.addEventListener('beforeunload', e => { if (state.sucio){ e.preventDefault(); e.returnValue = ''; } });

/* ---------- Acceso ---------- */
function renderLogin(msg){
  $('#app').innerHTML = `<div class="login"><h1>Editor de plantillas</h1><p>Entra con la misma cuenta de Google que usas en el panel.</p>${msg ? `<p class="err">${esc(msg)}</p>` : ''}<button class="btn primary" id="loginBtn">Entrar con Google</button></div>`;
  $('#loginBtn').onclick = async () => { try{ await signInWithPopup(auth, new GoogleAuthProvider()); }catch(e){ renderLogin('No se pudo iniciar sesión.'); } };
}
async function onUser(u){
  user = u;
  if (!u){ unsubs.forEach(f => f()); unsubs = []; document.body.classList.add('auth-out'); $('#userBox').innerHTML = ''; return renderLogin(); }
  document.body.classList.remove('auth-out');
  $('#userBox').innerHTML = `<span>${esc(u.email)}</span>${LOCAL ? '' : '<button class="btn ghost small" id="logoutBtn">Salir</button>'}`;
  const lo = $('#logoutBtn'); if (lo) lo.onclick = () => signOut(auth);
  state.ejemplo = localStorage.getItem('cw-plantillas-ejemplo') || '';
  const pedir = new URLSearchParams(location.search).get('p');
  let listo = { lista: false, negocios: false }, primera = true;
  const arrancar = () => {
    if (!listo.lista || !listo.negocios) return;
    if (primera){
      primera = false;
      const p = state.lista.find(x => x.id === pedir) || null;
      if (p){ state.actualId = p.id; state.cfg = normalizar(p); }
      else { state.cfg = normalizar(PRESETS.azulejo); state.cfg.nombre = ''; }
      render();
    } else {
      // cambios llegados de otra pestaña: solo se refresca la lista de plantillas
      const sel = $('#selPl');
      if (sel && document.activeElement !== sel) sel.innerHTML = `<option value="">${state.actualId ? 'Elige una…' : 'Sin guardar'}</option>` + state.lista.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map(p => `<option value="${p.id}" ${p.id === state.actualId ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('');
    }
  };
  if (LOCAL){
    negocios = JSON.parse(localStorage.getItem('cw-items') || '[]');
    state.lista = JSON.parse(localStorage.getItem(LS) || '[]');
    listo = { lista: true, negocios: true }; arrancar(); return;
  }
  try{ BASE = (await equipoDe(db, u)).base; }catch(e){ return renderLogin('Esta cuenta no tiene acceso.'); }
  const fallo = err => renderLogin(err.code === 'permission-denied' ? 'Esta cuenta no tiene acceso.' : 'No se han podido leer los datos.');
  unsubs.push(onSnapshot(doc(db, `${BASE}/ajustes/plantillas`), snap => { state.lista = snap.exists() ? (snap.data().lista || []) : []; listo.lista = true; arrancar(); }, fallo));
  unsubs.push(onSnapshot(collection(db, `${BASE}/negocios`), snap => { negocios = snap.docs.map(x => x.data()); listo.negocios = true; arrancar(); }, fallo));
}
if (LOCAL) onUser({ uid: 'local', email: 'Modo local (prueba)' }); else onAuthStateChanged(auth, onUser);
