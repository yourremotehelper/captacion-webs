import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, doc, setDoc, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';
import { equipoDe } from './equipo.js?v=1797439634';
let BASE = '';
import { renderSite, SERVICIOS, ESTILOS, DATOS_VACIOS } from './plantillas.js?v=1797439637';
import { renderCustom, normalizar } from './motor.js?v=1797439637';
import { getDx, elegidos, texto } from './diagnostico.js?v=1797439634';
import { detalles } from './places.js?v=1797439634';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = s => String(s || 'web').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'web';
function toast(msg){ const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), 3500); }

/* ---------- Firebase (o modo local de prueba) ---------- */
const LOCAL = location.hash === '#local';
let auth, db;
if (!LOCAL){ const app = initializeApp(firebaseConfig); auth = getAuth(app); db = getFirestore(app); }
let ajustes = {};
let user = null, negocios = [], unsub = null, unsubPl = null, plantillas = [];

const state = {
  negocioId: new URLSearchParams(location.search).get('negocio') || '',
  datos: structuredClone(DATOS_VACIOS),
  final: false,
  vista: 'escritorio',
  publicado: ''
};

/* ---------- Ajustes de publicación (solo en este navegador) ---------- */
const GH_KEY = 'gen-github';
const gh = () => { try{ return JSON.parse(localStorage.getItem(GH_KEY) || '{}'); }catch(e){ return {}; } };
const setGh = v => localStorage.setItem(GH_KEY, JSON.stringify(v));
const pagesUrl = (c, path) => `https://${c.owner.toLowerCase()}.github.io/${c.repo}/${path}`;

/* ---------- Fotos ---------- */
function resizeFile(file, max = 1600, q = 0.82){
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', q));
    };
    img.onerror = () => rej(new Error('No se ha podido leer la imagen'));
    img.src = url;
  });
}
const fotoSrc = i => state.datos.fotos[i]?.src || '';

function datosParaRender(){
  const d = structuredClone(state.datos);
  d.antes = d.antesIdx !== '' && d.antesIdx != null ? fotoSrc(+d.antesIdx) : '';
  d.despues = d.despuesIdx !== '' && d.despuesIdx != null ? fotoSrc(+d.despuesIdx) : '';
  // las fotos de antes y después no se repiten en la galería
  const skip = new Set([d.antesIdx, d.despuesIdx].filter(x => x !== '' && x != null).map(Number));
  if (conPortadaAntesDespues(d) && d.antes && d.despues) d.fotos = d.fotos.filter((f, i) => !skip.has(i));
  return d;
}

/* ---------- Plantillas propias ---------- */
// Una web hecha con una plantilla propia guarda su copia del diseño (plantillaCfg), así no cambia si luego se edita la plantilla
const esPropia = d => String(d.estilo || '').startsWith('p:');
const plantillaDe = d => plantillas.find(p => 'p:' + p.id === d.estilo);
const conPortadaAntesDespues = d => d.estilo === 'obra' || (esPropia(d) && d.plantillaCfg?.portada?.tipo === 'antesdespues');
function renderWeb(d, opts){
  if (esPropia(d)){
    const cfg = d.plantillaCfg || plantillaDe(d);
    if (cfg) return renderCustom(d, cfg, opts);
  }
  return renderSite({ ...d, estilo: esPropia(d) ? 'azulejo' : d.estilo }, opts);
}

/* ---------- Vista previa ---------- */
let prevTimer;
function refreshPreview(){
  clearTimeout(prevTimer);
  prevTimer = setTimeout(() => {
    const fr = $('#prev'); if (!fr) return;
    const y = fr.contentWindow?.scrollY || 0;
    fr.srcdoc = renderWeb(datosParaRender(), { demo: !state.final });
    fr.onload = () => { try{ fr.contentWindow.scrollTo(0, y); }catch(e){} };
  }, 250);
}

/* ---------- Render del formulario ---------- */
function field(id, label, value, opts = {}){
  const full = opts.full ? ' full' : '';
  if (opts.area) return `<div class="f${full}"><label for="${id}">${label}</label><textarea id="${id}" data-k="${opts.k || id}" placeholder="${esc(opts.ph || '')}">${esc(value)}</textarea>${opts.hint ? `<span class="hint">${opts.hint}</span>` : ''}</div>`;
  return `<div class="f${full}"><label for="${id}">${label}</label><input id="${id}" data-k="${opts.k || id}" value="${esc(value)}" placeholder="${esc(opts.ph || '')}" ${opts.type ? `type="${opts.type}"` : ''}>${opts.hint ? `<span class="hint">${opts.hint}</span>` : ''}</div>`;
}

function render(){
  const d = state.datos;
  const opts = negocios.slice().sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es'))
    .map(n => `<option value="${n.id}" ${n.id === state.negocioId ? 'selected' : ''}>${esc(n.nombre)}${n.ciudad ? ' · ' + esc(n.ciudad) : ''}</option>`).join('');
  const fotoOpts = sel => `<option value="">Ninguna</option>` + d.fotos.map((f, i) => `<option value="${i}" ${String(sel) === String(i) ? 'selected' : ''}>Foto ${i + 1}${f.pie ? ': ' + esc(f.pie.slice(0, 30)) : ''}</option>`).join('');
  const cfg = gh();
  $('#app').innerHTML = `<div class="gen-wrap">
  <section class="gen-form" aria-label="Datos de la web">
    <div class="pick"><div class="f"><label for="selNeg">Negocio del panel</label><select id="selNeg"><option value="">Web sin vincular</option>${opts}</select></div></div>
    <div class="body">
      ${state.negocioId ? `<details open><summary>Personalizar con su diagnóstico</summary>
        <p class="hint" style="margin:0 0 10px">Trae de su ficha de Google las fotos, las mejores reseñas, el horario y la dirección. Revisa después que las fotos sean de sus obras.</p>
        <div class="acts" style="justify-content:flex-start;margin-bottom:12px"><button class="btn small primary" id="gTraer" type="button">Traer datos de Google</button></div>
        <div class="fields"><div class="f full"><label for="gArr">Lo que arregla esta web</label><textarea id="gArr" rows="4" placeholder="Una línea por cada fallo arreglado">${esc((d.arreglos || []).join('\n'))}</textarea><span class="hint">Sale en el aviso de la demo como «Lo que arregla esta web». Viene de los tres fallos del diagnóstico.</span></div></div>
      </details>` : ''}
      <details open><summary>Estilo</summary>
        <div class="estilos">${ESTILOS.map(e => `<button type="button" class="estilo" data-estilo="${e.id}" aria-pressed="${d.estilo === e.id}"><b>${e.nombre}</b><span>${esc(e.desc)}</span></button>`).join('')}</div>
        ${plantillas.length || esPropia(d) ? `<p style="font-weight:700;margin:4px 0 8px">Mis plantillas</p><div class="estilos">${plantillas.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map(p => `<button type="button" class="estilo" data-estilo="p:${p.id}" aria-pressed="${d.estilo === 'p:' + p.id}"><b>${esc(p.nombre)}</b><span>Plantilla propia</span></button>`).join('')}${esPropia(d) && !plantillaDe(d) ? `<button type="button" class="estilo" aria-pressed="true" disabled><b>${esc(d.plantillaCfg?.nombre || 'Plantilla propia')}</b><span>Ya no está en tu lista; la web conserva su diseño.</span></button>` : ''}</div>` : ''}
        ${esPropia(d) && plantillaDe(d) && d.plantillaCfg && plantillaDe(d).actualizado !== d.plantillaCfg.actualizado ? `<div class="out" style="background:var(--warn-bg);color:var(--warn);margin-bottom:12px"><span>Has cambiado esta plantilla después de usarla aquí.</span><button class="btn small" id="aplicarPl" type="button">Aplicar cambios</button></div>` : ''}
        <p class="hint" style="margin:0 0 14px"><a href="plantillas.html${esPropia(d) ? '?p=' + esc(d.estilo.slice(2)) : ''}">${plantillas.length ? 'Crear o editar plantillas' : 'Crear una plantilla propia'}</a></p>
      </details>
      <details open><summary>Datos del negocio</summary><div class="fields">
        ${field('nombre', 'Nombre', d.nombre, { full: true })}
        ${field('eslogan', 'Titular', d.eslogan, { full: true, ph: d.ciudad ? `Reformas en ${d.ciudad}` : 'Reformas en tu ciudad', hint: 'Si lo dejas vacío se pone "Reformas en (ciudad)".' })}
        ${field('intro', 'Presentación', d.intro, { full: true, area: true, ph: 'Dos o tres frases sobre qué hacen y cómo trabajan.' })}
        ${field('ciudad', 'Ciudad', d.ciudad)}
        ${field('desde', 'Año de inicio', d.desde, { ph: '2012' })}
        ${field('zonas', 'Otras localidades donde trabajan', d.zonas, { full: true, ph: 'Separadas por comas' })}
        ${field('telefono', 'Teléfono', d.telefono, { type: 'tel' })}
        ${field('whatsapp', 'WhatsApp', d.whatsapp, { type: 'tel', ph: 'Si es otro número' })}
        ${field('email', 'Correo', d.email, { type: 'email' })}
        ${field('horario', 'Horario', d.horario)}
        ${field('direccion', 'Dirección', d.direccion, { full: true, hint: 'Con calle, número y código postal el mapa sale con la chincheta exacta.' })}
      </div></details>
      <details><summary>Servicios</summary>
        <div class="servs">${SERVICIOS.map(([id, t]) => `<label><input type="checkbox" data-serv="${id}" ${d.servicios.includes(id) ? 'checked' : ''}> ${esc(t)}</label>`).join('')}</div>
        <div class="fields">${field('serviciosExtra', 'Otros servicios', d.serviciosExtra, { full: true, area: true, ph: 'Uno por línea. Ejemplo:\nPiscinas: construcción y rehabilitación', hint: 'Escribe "Nombre: descripción" en cada línea.' })}</div>
      </details>
      <details open><summary>Fotos (${d.fotos.length})</summary>
        <ul class="fotos">${d.fotos.map((f, i) => `<li><img src="${esc(f.src)}" alt=""><input data-pie="${i}" value="${esc(f.pie || '')}" placeholder="Pie de foto (opcional)"><span class="acts"><button class="btn ghost small" data-up="${i}" ${i ? '' : 'disabled'} aria-label="Subir">↑</button><button class="btn ghost small danger" data-del="${i}" aria-label="Quitar">✕</button></span></li>`).join('') || '<li class="hint" style="display:block">La primera foto sale en la portada. Las de su ficha de Google sirven para la demo.</li>'}</ul>
        <div class="add-foto"><label class="btn small">Subir fotos<input type="file" id="fFiles" accept="image/*" multiple class="sr"></label><button class="btn small" id="addUrl" type="button">Añadir por enlace</button></div>
        <div class="fields" ${conPortadaAntesDespues(d) ? '' : 'hidden'}>
          <div class="f"><label for="antesIdx">Foto de antes</label><select id="antesIdx" data-k="antesIdx">${fotoOpts(d.antesIdx)}</select></div>
          <div class="f"><label for="despuesIdx">Foto de después</label><select id="despuesIdx" data-k="despuesIdx">${fotoOpts(d.despuesIdx)}</select></div>
        </div>
      </details>
      <details><summary>Reseñas</summary><div class="fields">
        ${field('valoracion', 'Nota en Google', d.valoracion, { ph: '4,8' })}
        ${field('numResenas', 'Número de reseñas', d.numResenas, { ph: '35' })}
      </div>
        ${[0, 1, 2].map(i => `<div class="resena"><input data-res="${i}" data-rk="autor" value="${esc(d.resenas[i]?.autor || '')}" placeholder="Nombre (por ejemplo: María G.)"><textarea data-res="${i}" data-rk="texto" placeholder="Copia una reseña real de su ficha de Google">${esc(d.resenas[i]?.texto || '')}</textarea></div>`).join('')}
        <p class="hint">Usa solo reseñas reales de su ficha.</p>
      </details>
      <details><summary>Opciones</summary>
        <div class="checks" style="border:0;margin:0;padding:0 0 14px;flex-direction:column;gap:10px">
          <label><input type="checkbox" id="optProceso" ${d.mostrarProceso !== false ? 'checked' : ''}> Mostrar "Cómo trabajamos"</label>
          <label><input type="checkbox" id="optMapa" ${d.mostrarMapa !== false ? 'checked' : ''}> Mostrar el mapa de Google con la dirección</label>
          <label><input type="checkbox" id="optFinal" ${state.final ? 'checked' : ''}> Versión final (sin aviso de propuesta y visible en Google)</label>
        </div>
        <div class="fields">${field('tuNombre', 'Tu nombre en el aviso de propuesta', d.tuNombre, { full: true })}
          ${state.final ? field('repoFinal', 'Repositorio de la web final', d.repoFinal || '', { ph: 'reformas-ejemplo', hint: 'Uno por cliente, para poder conectar su dominio. Si lo dejas vacío, se publica junto a las demos.' }) + field('dominio', 'Su dominio', d.dominio || '', { ph: 'www.reformasejemplo.es' }) : ''}</div>
      </details>
    </div>
    <div class="foot">
      ${state.publicado ? `<div class="out"><a href="${esc(state.publicado)}" target="_blank" rel="noopener">${esc(state.publicado)}</a><button class="btn small" id="copyUrl" type="button">Copiar</button></div>` : ''}
      <div class="row">
        <button class="btn" id="saveBtn" type="button" ${state.negocioId ? '' : 'disabled title="Elige primero un negocio del panel"'}>Guardar en la ficha</button>
        <button class="btn" id="dlBtn" type="button">Descargar HTML</button>
      </div>
      <div class="row"><button class="btn primary" id="pubBtn" type="button">${state.final ? 'Publicar web' : 'Publicar demo'}</button><button class="btn ghost small" id="ghBtn" type="button" title="Ajustes de publicación">${cfg.token ? 'GitHub ✓' : 'Configurar GitHub'}</button></div>
    </div>
  </section>
  <section class="gen-prev" aria-label="Vista previa">
    <div class="prev-bar"><b>Vista previa</b><div class="seg"><button data-vista="escritorio" aria-pressed="${state.vista === 'escritorio'}">Escritorio</button><button data-vista="movil" aria-pressed="${state.vista === 'movil'}">Móvil</button></div></div>
    <div class="prev-stage ${state.vista === 'movil' ? 'movil' : ''}"><iframe id="prev" title="Vista previa de la web"></iframe></div>
  </section>
  </div>`;
  bind();
  refreshPreview();
}

function bind(){
  const d = state.datos;
  $('#selNeg').onchange = e => loadNegocio(e.target.value);
  const ga = $('#gArr'); if (ga) ga.addEventListener('input', () => { d.arreglos = ga.value.split('\n').map(x => x.trim()).filter(Boolean); refreshPreview(); });
  const gt = $('#gTraer'); if (gt) gt.onclick = async () => {
    const n = negocios.find(x => x.id === state.negocioId); if (!n) return;
    gt.disabled = true; gt.textContent = 'Buscando en Google…';
    try{
      const g = await detalles(ajustes.placesKey, { ...n, nombre: d.nombre || n.nombre, ciudad: d.ciudad || n.ciudad });
      const ya = new Set(d.fotos.map(f => f.src));
      g.fotos.forEach(f => { if (!ya.has(f.src)) d.fotos.push({ src: f.src, pie: '' }); });
      if (!(d.resenas || []).some(r => r && r.texto)) d.resenas = g.resenas;
      if (!d.horario) d.horario = g.horario;
      if (!d.direccion) d.direccion = g.direccion;
      if (g.valoracion) d.valoracion = String(g.valoracion).replace('.', ',');
      if (g.numResenas) d.numResenas = String(g.numResenas);
      render(); toast(`Traídas ${g.fotos.length} fotos y ${g.resenas.length} reseñas de su ficha.`);
    }catch(e){ toast(e.message); gt.disabled = false; gt.textContent = 'Traer datos de Google'; }
  };
  $$('.estilo[data-estilo]').forEach(b => b.onclick = () => {
    d.estilo = b.dataset.estilo;
    const p = plantillaDe(d);
    if (p) d.plantillaCfg = { ...normalizar(p), id: p.id, actualizado: p.actualizado }; else delete d.plantillaCfg;
    render();
  });
  const ap = $('#aplicarPl'); if (ap) ap.onclick = () => { const p = plantillaDe(d); d.plantillaCfg = { ...normalizar(p), id: p.id, actualizado: p.actualizado }; render(); toast('Diseño actualizado. Guarda en la ficha para conservarlo.'); };
  $$('[data-k]').forEach(el => el.addEventListener('input', () => { d[el.dataset.k] = el.value; refreshPreview(); }));
  $$('[data-serv]').forEach(el => el.onchange = () => {
    d.servicios = $$('[data-serv]').filter(x => x.checked).map(x => x.dataset.serv); refreshPreview();
  });
  $$('[data-pie]').forEach(el => el.addEventListener('input', () => { d.fotos[+el.dataset.pie].pie = el.value; refreshPreview(); }));
  $$('[data-del]').forEach(b => b.onclick = () => {
    const i = +b.dataset.del; d.fotos.splice(i, 1);
    ['antesIdx', 'despuesIdx'].forEach(k => { if (d[k] === '' || d[k] == null) return; if (+d[k] === i) d[k] = ''; else if (+d[k] > i) d[k] = String(+d[k] - 1); });
    render();
  });
  $$('[data-up]').forEach(b => b.onclick = () => { const i = +b.dataset.up; [d.fotos[i - 1], d.fotos[i]] = [d.fotos[i], d.fotos[i - 1]]; render(); });
  $('#fFiles').onchange = async e => {
    const files = [...e.target.files];
    for (const f of files){ try{ d.fotos.push({ src: await resizeFile(f), pie: '' }); }catch(err){ toast(err.message); } }
    render(); toast(`${files.length} foto${files.length > 1 ? 's' : ''} añadida${files.length > 1 ? 's' : ''}`);
  };
  $('#addUrl').onclick = () => {
    openDialog(`<div class="dlg-head"><h2>Añadir foto por enlace</h2><p>En Google Maps, abre una foto de su ficha, pulsa con el botón derecho sobre ella y elige "Copiar dirección de la imagen".</p></div>
      <div class="dlg-body"><div class="f"><label for="urlIn">Enlace de la imagen</label><input id="urlIn" type="url" placeholder="https://…"></div></div>
      <div class="dlg-foot"><button class="btn" data-close>Cancelar</button><button class="btn primary" id="urlOk">Añadir</button></div>`, dl => {
      $('#urlIn', dl).focus();
      $('#urlOk', dl).onclick = () => {
        let u = $('#urlIn', dl).value.trim(); if (!/^https?:\/\//.test(u)) return toast('Pega un enlace que empiece por https://');
        u = u.replace(/=w\d+-h\d+[^&]*$/, '=w1600-h1200-k-no'); // fotos de Google en tamaño grande
        d.fotos.push({ src: u, pie: '' }); closeDialog(); render();
      };
    });
  };
  $$('[data-res]').forEach(el => el.addEventListener('input', () => {
    const i = +el.dataset.res; d.resenas[i] = d.resenas[i] || { autor: '', texto: '' }; d.resenas[i][el.dataset.rk] = el.value; refreshPreview();
  }));
  $('#optProceso').onchange = e => { d.mostrarProceso = e.target.checked; refreshPreview(); };
  $('#optMapa').onchange = e => { d.mostrarMapa = e.target.checked; refreshPreview(); };
  $('#optFinal').onchange = e => { state.final = e.target.checked; render(); };
  $$('[data-vista]').forEach(b => b.onclick = () => { state.vista = b.dataset.vista; $$('[data-vista]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('.prev-stage').classList.toggle('movil', state.vista === 'movil'); });
  $('#saveBtn').onclick = () => saveToNegocio();
  $('#dlBtn').onclick = download;
  $('#pubBtn').onclick = publish;
  $('#ghBtn').onclick = () => openGhSettings();
  const cu = $('#copyUrl'); if (cu) cu.onclick = async () => { try{ await navigator.clipboard.writeText(state.publicado); toast('Enlace copiado'); }catch(e){ toast('No se ha podido copiar'); } };
}

/* ---------- Diálogos ---------- */
function openDialog(html, onMount){ $('#dlgIn').innerHTML = html; const d = $('#dlg'); if (!d.open) d.showModal(); $$('[data-close]', d).forEach(b => b.onclick = () => d.close()); onMount && onMount(d); }
function closeDialog(){ $('#dlg').close(); }

function openGhSettings(then){
  const c = gh();
  openDialog(`<div class="dlg-head"><h2>Publicar en GitHub</h2><p>Las webs se suben a un repositorio tuyo y GitHub Pages las publica gratis. Esto se guarda solo en este navegador.</p></div>
    <div class="dlg-body"><div class="fields" style="grid-template-columns:1fr 1fr">
      <div class="f"><label for="ghOwner">Usuario de GitHub</label><input id="ghOwner" value="${esc(c.owner || 'yourremotehelper')}"></div>
      <div class="f"><label for="ghRepo">Repositorio</label><input id="ghRepo" value="${esc(c.repo || 'webs')}"></div>
      <div class="f full"><label for="ghToken">Clave de acceso (token)</label><input id="ghToken" type="password" value="${esc(c.token || '')}" placeholder="github_pat_…" autocomplete="off"><span class="hint">Créala en GitHub: Settings > Developer settings > Fine-grained tokens. Dale acceso solo a ese repositorio, con permiso "Contents: Read and write".</span></div>
    </div></div>
    <div class="dlg-foot"><button class="btn" data-close>Cancelar</button><button class="btn primary" id="ghOk">Guardar</button></div>`, d => {
    $('#ghOk', d).onclick = () => {
      setGh({ owner: $('#ghOwner', d).value.trim(), repo: $('#ghRepo', d).value.trim(), token: $('#ghToken', d).value.trim() });
      closeDialog(); render(); toast('Ajustes guardados'); then && then();
    };
  });
}

/* ---------- Guardar, descargar, publicar ---------- */
const sinFotosLocales = d => ({ ...d, fotos: d.fotos.filter(f => !f.src.startsWith('data:')) });

async function saveToNegocio(extra = {}){
  const n = negocios.find(x => x.id === state.negocioId); if (!n) return toast('Elige un negocio del panel.');
  const locales = state.datos.fotos.filter(f => f.src.startsWith('data:')).length;
  const it = { ...n, sitio: JSON.parse(JSON.stringify(sinFotosLocales(state.datos))), sitioFinal: state.final, actualizado: Date.now(), ...extra };
  if (LOCAL){ const all = JSON.parse(localStorage.getItem('cw-items') || '[]').map(x => x.id === it.id ? it : x); localStorage.setItem('cw-items', JSON.stringify(all)); negocios = all; }
  else{ try{ await setDoc(doc(db, `${BASE}/negocios`, it.id), JSON.parse(JSON.stringify(it))); }catch(e){ return toast('No se ha podido guardar: ' + (e.code || e.message)); } }
  toast(locales && !extra.demoUrl ? `Guardado. Las ${locales} fotos subidas desde tu equipo se guardan al publicar.` : 'Guardado en la ficha');
}

function download(){
  const html = renderWeb(datosParaRender(), { demo: !state.final });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  a.download = `${slugify(state.datos.nombre)}.html`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

const b64 = str => { const bytes = new TextEncoder().encode(str); let bin = ''; bytes.forEach(b => bin += String.fromCharCode(b)); return btoa(bin); };
async function ghPut(c, path, contentB64, message){
  const api = `https://api.github.com/repos/${c.owner}/${c.repo}/contents/${path}`;
  const headers = { Authorization: `Bearer ${c.token}`, Accept: 'application/vnd.github+json' };
  let sha;
  const g = await fetch(api, { headers });
  if (g.status === 200) sha = (await g.json()).sha;
  else if (g.status === 401 || g.status === 403) throw new Error('GitHub no acepta la clave de acceso. Revísala en "Configurar GitHub".');
  else if (g.status !== 404) throw new Error(`GitHub respondió ${g.status} al leer ${path}`);
  const r = await fetch(api, { method: 'PUT', headers, body: JSON.stringify({ message, content: contentB64, ...(sha ? { sha } : {}) }) });
  if (!r.ok){
    if (r.status === 404) throw new Error(`No encuentro el repositorio ${c.owner}/${c.repo}, o la clave no tiene acceso a él.`);
    throw new Error(`GitHub respondió ${r.status} al subir ${path}`);
  }
}

async function publish(){
  const c = gh();
  if (!c.token || !c.owner || !c.repo) return openGhSettings(publish);
  if (!state.datos.nombre.trim()) return toast('Falta el nombre del negocio.');
  const slug = slugify(state.datos.nombre);
  const btn = $('#pubBtn'); btn.disabled = true; btn.textContent = 'Publicando…';
  try{
    const d = state.datos;
    const propio = state.final && (d.repoFinal || '').trim();
    const dest = propio ? { ...c, repo: d.repoFinal.trim() } : c;
    const pre = propio ? '' : `${slug}/`;
    // 1. Fotos subidas desde el equipo: se suben como archivos
    let n = 0;
    for (let i = 0; i < d.fotos.length; i++){
      const f = d.fotos[i];
      if (!f.src.startsWith('data:')) continue;
      n++; btn.textContent = `Subiendo foto ${n}…`;
      const name = `img/${Date.now().toString(36)}-${i + 1}.jpg`;
      await ghPut(dest, `${pre}${name}`, f.src.split(',')[1], `Foto de ${d.nombre}`);
      f.src = propio && d.dominio ? `https://${d.dominio.replace(/^https?:\/\//, '').replace(/\/$/, '')}/${name}` : pagesUrl(dest, `${pre}${name}`);
    }
    // 2. La página
    btn.textContent = 'Subiendo la web…';
    const html = renderWeb(datosParaRender(), { demo: !state.final });
    await ghPut(dest, `${pre}index.html`, b64(html), `${state.final ? 'Web' : 'Demo'} de ${d.nombre}`);
    if (propio && d.dominio){
      const dom = d.dominio.replace(/^https?:\/\//, '').replace(/\/$/, '');
      await ghPut(dest, 'CNAME', b64(dom + '\n'), `Dominio ${dom}`);
      state.publicado = `https://${dom}/`;
    } else state.publicado = pagesUrl(dest, pre);
    // 3. Guardar en la ficha del panel
    if (state.negocioId){
      const neg = negocios.find(x => x.id === state.negocioId);
      const historial = [{ ts: Date.now(), texto: `${state.final ? 'Web publicada' : 'Demo publicada'}: ${state.publicado}` }, ...((neg && neg.historial) || [])];
      await saveToNegocio({ demoUrl: state.publicado, historial });
    }
    render();
    toast('Publicada. GitHub tarda uno o dos minutos en mostrar los cambios.');
  }catch(e){
    toast(e.message || 'No se ha podido publicar.'); btn.disabled = false; btn.textContent = state.final ? 'Publicar web' : 'Publicar demo';
  }
}

/* ---------- Cargar un negocio ---------- */
function loadNegocio(id){
  state.negocioId = id; state.publicado = '';
  const n = negocios.find(x => x.id === id);
  const url = new URL(location.href); if (id) url.searchParams.set('negocio', id); else url.searchParams.delete('negocio'); history.replaceState(null, '', url);
  if (!n){ state.datos = structuredClone(DATOS_VACIOS); render(); return; }
  const dx = n.dx ? getDx(n) : null;
  const arreglos = dx ? elegidos(dx).map(f => texto(dx, f, 'cura')) : [];
  if (n.sitio){ state.datos = { ...structuredClone(DATOS_VACIOS), ...structuredClone(n.sitio) }; if (!state.datos.arreglos?.length) state.datos.arreglos = arreglos; state.final = !!n.sitioFinal; state.publicado = n.demoUrl || ''; }
  else{
    const m = String(n.valoracion || '').match(/(\d+[.,]?\d*)\D+(\d+)/);
    state.datos = { ...structuredClone(DATOS_VACIOS), nombre: n.nombre || '', ciudad: n.ciudad || '', telefono: n.telefono || '', email: n.email || '',
      valoracion: m ? m[1] : '', numResenas: m ? m[2] : '', estilo: state.datos.estilo, arreglos, tuNombre: ajustes.tuNombre || DATOS_VACIOS.tuNombre };
    state.final = false;
  }
  // Lo que el cliente mandó desde su página rellena lo que aún esté vacío
  const mt = n.material;
  if (mt){
    const dd = state.datos, put = (k, v) => { if (v && !String(dd[k] || '').trim()) dd[k] = v; };
    put('nombre', mt.nombreComercial); put('zonas', mt.zonas); put('desde', mt.desde); put('horario', mt.horario);
    put('email', mt.email); put('whatsapp', mt.whatsapp); put('intro', mt.diferencia); put('serviciosExtra', mt.servicios);
    if (mt.dominio === 'tengo' || mt.dominioNombre) put('dominio', mt.dominioNombre);
  }
  render();
}

/* ---------- Acceso ---------- */
function renderLogin(msg){
  $('#app').innerHTML = `<div class="login"><h1>Generador de webs</h1><p>Entra con la misma cuenta de Google que usas en el panel.</p>${msg ? `<p class="err">${esc(msg)}</p>` : ''}<button class="btn primary" id="loginBtn">Entrar con Google</button></div>`;
  $('#loginBtn').onclick = async () => { try{ await signInWithPopup(auth, new GoogleAuthProvider()); }catch(e){ renderLogin('No se pudo iniciar sesión.'); } };
}
async function onUser(u){
  user = u;
  if (!u){ unsub && unsub(); unsubPl && unsubPl(); document.body.classList.add('auth-out'); $('#userBox').innerHTML = ''; return renderLogin(); }
  document.body.classList.remove('auth-out');
  $('#userBox').innerHTML = `<span>${esc(u.email)}</span>${LOCAL ? '' : '<button class="btn ghost small" id="logoutBtn">Salir</button>'}`;
  const lo = $('#logoutBtn'); if (lo) lo.onclick = () => signOut(auth);
  let first = true;
  const ready = () => { if (first){ first = false; if (state.negocioId) loadNegocio(state.negocioId); else render(); } else { const sel = $('#selNeg'); if (sel && document.activeElement !== sel) { const v = sel.value; sel.innerHTML = '<option value="">Web sin vincular</option>' + negocios.slice().sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es')).map(n => `<option value="${n.id}">${esc(n.nombre)}${n.ciudad ? ' · ' + esc(n.ciudad) : ''}</option>`).join(''); sel.value = v; } } };
  if (LOCAL){ try{ ajustes = JSON.parse(localStorage.getItem('cw-settings') || '{}'); }catch(e){} negocios = JSON.parse(localStorage.getItem('cw-items') || '[]'); plantillas = JSON.parse(localStorage.getItem('cw-plantillas') || '[]'); ready(); return; }
  try{ BASE = (await equipoDe(db, u)).base; }catch(e){ return renderLogin('Esta cuenta no tiene acceso.'); }
  unsubPl && unsubPl();
  onSnapshot(doc(db, `${BASE}/ajustes/general`), snap => { ajustes = snap.exists() ? snap.data() : {}; }, () => {});
  unsubPl = onSnapshot(doc(db, `${BASE}/ajustes/plantillas`), snap => {
    plantillas = snap.exists() ? (snap.data().lista || []) : [];
    if (!first && !document.activeElement?.matches('input,textarea,select')) render();
  }, () => {});
  unsub = onSnapshot(collection(db, `${BASE}/negocios`), snap => { negocios = snap.docs.map(x => x.data()); ready(); },
    err => renderLogin(err.code === 'permission-denied' ? 'Esta cuenta no tiene acceso.' : 'No se han podido leer los negocios.'));
}
$('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') closeDialog(); });
if (LOCAL) onUser({ uid: 'local', email: 'Modo local (prueba)' }); else onAuthStateChanged(auth, onUser);
