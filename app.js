import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

/* ---------- Constantes ---------- */
const STAGES = [
  { id:'detectado',  name:'Detectado',            hint:'Negocio encontrado, sin contactar',
    next:'Revisa su ficha de Google y su web (si tiene). Cuando lo tengas claro, mándale el mensaje inicial por WhatsApp.' },
  { id:'contactado', name:'Mensaje enviado',      hint:'Esperando respuesta',
    next:'Espera su respuesta. Si dice que sí, pásalo a "Quiere ver la demo". Si en 7 días no contesta o dice que no, descártalo: no se insiste.' },
  { id:'interesado', name:'Quiere ver la demo',   hint:'Ha dicho que sí: toca preparar la demo',
    next:'Prepara la demo en el generador con sus datos, fotos y servicios de Google. Al publicarla, el enlace se guarda solo en esta ficha.' },
  { id:'demo',       name:'Demo enviada',         hint:'Dudas, cambios y precio',
    next:'Resuelve sus dudas y apunta en "Acuerdos" todo lo que pida o se acuerde. Un único recordatorio amable si en unos días no dice nada.' },
  { id:'vendida',    name:'Vendida · en marcha',  hint:'Montando la web definitiva',
    next:'Cobra la señal, pide el material (logo, fotos, servicios) y ve marcando el checklist de entrega.' },
  { id:'entregada',  name:'Entregada',            hint:'Publicada y cobrada',
    next:'Comprueba que está todo cobrado y ofrécele el mantenimiento opcional.' },
  { id:'descartado', name:'Descartado',           hint:'No interesa o no responde',
    next:'No volver a escribirle. Si fue él quien volvió a escribir, puedes moverlo de nuevo.' }
];
const STAGE = Object.fromEntries(STAGES.map(s => [s.id, s]));
const ORDER = STAGES.map(s => s.id);
const CLOSED = ['entregada','descartado'];

const CHECKLIST = [
  ['senal','Señal cobrada'],
  ['material','Material recibido (logo, fotos de trabajos, servicios, zona)'],
  ['dominio','Dominio comprado o transferido'],
  ['hosting','Hosting preparado'],
  ['montada','Web montada con su contenido definitivo'],
  ['form','Formulario de contacto / presupuesto probado'],
  ['legal','Aviso legal, privacidad y cookies'],
  ['seo','Ficha de Google enlazada y SEO básico (títulos, descripción)'],
  ['revision','Revisión del cliente y cambios hechos'],
  ['publicada','Web publicada en su dominio'],
  ['cobrado','Pago final cobrado'],
  ['accesos','Accesos entregados al cliente']
];

const PROVINCIAS = ['A Coruña','Álava','Albacete','Alicante','Almería','Asturias','Ávila','Badajoz','Barcelona','Bizkaia','Burgos','Cáceres','Cádiz','Cantabria','Castellón','Ceuta','Ciudad Real','Córdoba','Cuenca','Gipuzkoa','Girona','Granada','Guadalajara','Huelva','Huesca','Illes Balears','Jaén','La Rioja','Las Palmas','León','Lleida','Lugo','Madrid','Málaga','Melilla','Murcia','Navarra','Ourense','Palencia','Pontevedra','Salamanca','Santa Cruz de Tenerife','Segovia','Sevilla','Soria','Tarragona','Teruel','Toledo','Valencia','Valladolid','Zamora','Zaragoza'];

const MOTIVOS_DESCARTE = ['No responde','Dice que no le interesa','Ya tiene web nueva','Precio','Negocio cerrado','Número no válido','Otro'];

const DEFAULT_SETTINGS = {
  tuNombre: 'Paula',
  sector: 'Reformas',
  precio: 500,
  cuota: 30,
  objetivoVentas: 3,
  mensajesDia: 5,
  diasSinRespuesta: 7,
  plantillas: {
    inicial: 'Hola, ¿qué tal? Soy {minombre}. He visto {negocio} en Google y me ha llamado la atención que {motivo}. Me he tomado la libertad de prepararos una propuesta de web, sin ningún compromiso. ¿Os la paso para que le echéis un vistazo?',
    demo: '¡Genial! Aquí la tenéis: {demo}\n\nLa he hecho con la información de vuestra ficha de Google, así que textos, fotos y colores se pueden cambiar todo lo que queráis. Si os gusta, os la dejo publicada con vuestro dominio por {precio} €. Cualquier duda me decís 😊',
    recordatorio: 'Hola, ¿pudisteis ver la web? Si queréis cambiar algo me decís y os lo ajusto sin problema.',
    vendida: '¡Perfecto, me alegro mucho! Para dejarla lista necesito:\n• El logo (si tenéis)\n• Unas cuantas fotos de trabajos hechos\n• Confirmar los servicios y la zona donde trabajáis\n\nEn cuanto lo tenga me pongo con ella.',
    entrega: '¡Ya está publicada! 🎉 {dominio}\n\nSi en algún momento queréis que me encargue yo del mantenimiento (cambios, actualizaciones y copias de seguridad), sería {cuota} €/mes, sin permanencia. Lo que necesitéis, me decís.'
  }
};
const TPL_INFO = {
  inicial: ['Mensaje inicial', 'El único mensaje que se manda sin que te lo hayan pedido. Corto, personal y preguntando si quieren verla.'],
  demo: ['Envío de la demo', 'Cuando han dicho que sí.'],
  recordatorio: ['Recordatorio (una sola vez)', 'Solo si ya recibieron la demo y no han dicho nada en unos días.'],
  vendida: ['Venta cerrada', 'Para pedir el material.'],
  entrega: ['Entrega', 'Al publicar la web, con la oferta de mantenimiento.']
};
const PLACEHOLDERS = ['{negocio}','{contacto}','{ciudad}','{motivo}','{demo}','{precio}','{cuota}','{dominio}','{minombre}'];

/* ---------- Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const isoDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const addDays = (n, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() + n); return isoDay(d); };
const fmtDay = iso => { if (!iso) return '—'; const [y,m,d] = iso.slice(0,10).split('-'); return `${d}/${m}/${y.slice(2)}`; };
const fmtDT = ts => { const d = new Date(ts); return `${pad(d.getDate())}/${pad(d.getMonth()+1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const eur = n => (Number(n) || 0).toLocaleString('es-ES', { maximumFractionDigits: 0 }) + ' €';
const thisMonth = () => isoDay().slice(0, 7);
const daysSince = iso => iso ? Math.floor((new Date(isoDay()) - new Date(iso.slice(0,10))) / 864e5) : null;
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

function phoneDigits(p){
  let d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 9 && /^[6789]/.test(d)) d = '34' + d;
  return d;
}
function waLink(phone, text){
  const d = phoneDigits(phone);
  return `https://wa.me/${d}${text ? '?text=' + encodeURIComponent(text) : ''}`;
}
function toast(msg){
  const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), 3200);
}

/* ---------- Almacenamiento ---------- */
const LOCAL = location.hash === '#local'; // modo de prueba sin Firebase (datos solo en este navegador)
let fbApp, auth, db;
if (!LOCAL){
  fbApp = initializeApp(firebaseConfig);
  auth = getAuth(fbApp);
  db = getFirestore(fbApp);
}
const provider = LOCAL ? null : new GoogleAuthProvider();

const Store = {
  user: null, items: [], settings: structuredClone(DEFAULT_SETTINGS), unsub: [],
  start(user){
    this.user = user;
    if (LOCAL){
      try{ this.items = JSON.parse(localStorage.getItem('cw-items') || '[]'); }catch(e){ this.items = []; }
      try{ this.settings = mergeSettings(JSON.parse(localStorage.getItem('cw-settings') || '{}')); }catch(e){}
      render(); return;
    }
    const base = `usuarios/${user.uid}`;
    this.unsub.push(onSnapshot(collection(db, base, 'negocios'), snap => {
      this.items = snap.docs.map(d => d.data()); render(true);
    }, err => {
      if (err.code === 'permission-denied'){ signOut(auth).finally(() => renderLogin('Esta cuenta de Google no tiene acceso. Revisa las reglas de Firestore (ver README).')); }
      else toast('Error al leer los datos: ' + err.code);
    }));
    this.unsub.push(onSnapshot(doc(db, base, 'ajustes', 'general'), snap => {
      this.settings = mergeSettings(snap.exists() ? snap.data() : {}); if (view.tab !== 'settings') render(true);
    }, () => {}));
  },
  stop(){ this.unsub.forEach(u => u()); this.unsub = []; this.items = []; this.user = null; },
  get(id){ return this.items.find(i => i.id === id); },
  async save(item){
    item.actualizado = Date.now();
    const i = this.items.findIndex(x => x.id === item.id);
    if (i >= 0) this.items[i] = item; else this.items.push(item);
    if (LOCAL){ localStorage.setItem('cw-items', JSON.stringify(this.items)); return; }
    try{ await setDoc(doc(db, `usuarios/${this.user.uid}/negocios`, item.id), JSON.parse(JSON.stringify(item))); }
    catch(e){ toast('No se ha podido guardar: ' + (e.code || e.message)); }
  },
  async remove(id){
    this.items = this.items.filter(i => i.id !== id);
    if (LOCAL){ localStorage.setItem('cw-items', JSON.stringify(this.items)); return; }
    try{ await deleteDoc(doc(db, `usuarios/${this.user.uid}/negocios`, id)); }catch(e){ toast('No se ha podido eliminar.'); }
  },
  async saveSettings(s){
    this.settings = s;
    if (LOCAL){ localStorage.setItem('cw-settings', JSON.stringify(s)); return; }
    try{ await setDoc(doc(db, `usuarios/${this.user.uid}/ajustes`, 'general'), JSON.parse(JSON.stringify(s))); }
    catch(e){ toast('No se han podido guardar los ajustes.'); }
  }
};
function mergeSettings(s){
  const d = structuredClone(DEFAULT_SETTINGS);
  return { ...d, ...s, plantillas: { ...d.plantillas, ...(s.plantillas || {}) } };
}

/* ---------- Modelo ---------- */
function newItem(data){
  const n = Store.items.reduce((m, i) => Math.max(m, i.num || 0), 0) + 1;
  return {
    id: uid(), num: n, etapa: 'detectado', creado: Date.now(), actualizado: Date.now(),
    nombre:'', sector: Store.settings.sector, ciudad:'', provincia:'', telefono:'', contacto:'', email:'',
    maps:'', web:'', webEstado:'sin', instagram:'', valoracion:'', notas:'',
    demoUrl:'', precio: Store.settings.precio, senal:'', cobrado:'', mantenimiento:false, cuota: Store.settings.cuota, dominio:'',
    proxSeguimiento:'', motivoDescarte:'', checklist:{}, acuerdos:[], historial:[], fechas:{},
    ...data
  };
}
function log(item, texto){ item.historial = [{ ts: Date.now(), texto }, ...(item.historial || [])].slice(0, 200); }
function setStage(item, etapa, extra){
  if (item.etapa === etapa) return;
  const prev = item.etapa; item.etapa = etapa;
  item.fechas = item.fechas || {};
  const today = isoDay();
  if (etapa === 'contactado'){ item.fechas.mensaje = item.fechas.mensaje || today; item.proxSeguimiento = addDays(Store.settings.diasSinRespuesta); }
  if (etapa === 'interesado'){ item.fechas.interesado = item.fechas.interesado || today; item.proxSeguimiento = ''; }
  if (etapa === 'demo'){ item.fechas.demo = item.fechas.demo || today; item.proxSeguimiento = addDays(4); }
  if (etapa === 'vendida'){ item.fechas.vendida = item.fechas.vendida || today; item.proxSeguimiento = ''; }
  if (etapa === 'entregada'){ item.fechas.entregada = item.fechas.entregada || today; item.proxSeguimiento = ''; }
  if (etapa === 'descartado'){ item.fechas.descartado = today; item.proxSeguimiento = ''; }
  log(item, `Etapa: ${STAGE[prev]?.name || prev} → ${STAGE[etapa].name}${extra ? ' (' + extra + ')' : ''}`);
}
function fill(tpl, item){
  const s = Store.settings;
  const motivo = item.webEstado === 'anticuada' ? 'vuestra web podría sacaros bastante más partido' : 'todavía no tenéis página web';
  const map = {
    '{negocio}': item.nombre || '', '{contacto}': item.contacto || '', '{ciudad}': item.ciudad || '', '{motivo}': motivo,
    '{demo}': item.demoUrl || '[enlace de la demo]', '{precio}': item.precio || s.precio, '{cuota}': item.cuota || s.cuota,
    '{dominio}': item.dominio || '', '{minombre}': s.tuNombre || ''
  };
  return Object.entries(map).reduce((t, [k, v]) => t.split(k).join(v), tpl || '').replace(/[ \t]+\n/g, '\n').trim();
}
function findDuplicate(data, exceptId){
  const ph = phoneDigits(data.telefono);
  return Store.items.find(i => i.id !== exceptId && (
    (ph.length >= 9 && phoneDigits(i.telefono) === ph) ||
    (norm(data.nombre) && norm(i.nombre) === norm(data.nombre) && norm(i.ciudad) === norm(data.ciudad))
  ));
}
function itemAlerts(i){
  const out = [];
  const s = Store.settings;
  if (i.etapa === 'contactado' && daysSince(i.fechas?.mensaje) >= s.diasSinRespuesta) out.push(['bad', 'Sin respuesta: descartar']);
  else if (i.proxSeguimiento && !CLOSED.includes(i.etapa) && i.proxSeguimiento <= isoDay()) out.push(['warn', i.etapa === 'demo' ? 'Toca recordatorio' : 'Seguimiento hoy']);
  if (i.etapa === 'interesado') out.push(['warn', 'Preparar demo']);
  if (i.etapa === 'vendida'){ const done = CHECKLIST.filter(([k]) => i.checklist?.[k]).length; out.push(['ok', `Checklist ${done}/${CHECKLIST.length}`]); }
  if (i.mantenimiento && i.etapa === 'entregada') out.push(['ok', `Mant. ${eur(i.cuota)}/mes`]);
  return out;
}

/* ---------- Vista ---------- */
const view = { tab:'board', id:null, q:'', statsRange:'mes' };

function render(fromSnapshot){
  if (!Store.user) return;
  // No repintar una ficha mientras se escribe en ella
  if (fromSnapshot && view.id && document.activeElement && $('#app').contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  $$('.tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === view.tab && !view.id ? 'page' : 'false'));
  $('#search').classList.toggle('hidden', view.tab !== 'board' || !!view.id);
  if (view.id){ const it = Store.get(view.id); if (it) return renderDetail(it); view.id = null; }
  if (view.tab === 'stats') return renderStats();
  if (view.tab === 'guide') return renderGuide();
  if (view.tab === 'settings') return renderSettings();
  renderBoard();
}

function goalStrip(){
  const s = Store.settings, today = isoDay(), m = thisMonth();
  const sentToday = Store.items.filter(i => i.fechas?.mensaje === today).length;
  const soldMonth = Store.items.filter(i => (i.fechas?.vendida || '').startsWith(m));
  const income = soldMonth.reduce((t, i) => t + (Number(i.precio) || 0), 0);
  const demosPend = Store.items.filter(i => i.etapa === 'interesado').length;
  const toDiscard = Store.items.filter(i => i.etapa === 'contactado' && daysSince(i.fechas?.mensaje) >= s.diasSinRespuesta).length;
  const followUps = Store.items.filter(i => !CLOSED.includes(i.etapa) && i.etapa !== 'contactado' && i.proxSeguimiento && i.proxSeguimiento <= today).length;
  const mrr = Store.items.filter(i => i.mantenimiento && i.etapa === 'entregada').reduce((t, i) => t + (Number(i.cuota) || 0), 0);
  const pct = (a, b) => Math.min(100, Math.round(a / Math.max(1, b) * 100));
  return `<section class="goal" aria-label="Hoy y este mes">
    <div class="g ${sentToday >= s.mensajesDia ? 'ok' : ''}"><span>Mensajes enviados hoy</span><strong class="num">${sentToday} <small>/ ${s.mensajesDia}</small></strong><div class="bar ${sentToday >= s.mensajesDia ? 'done' : ''}"><i style="width:${pct(sentToday, s.mensajesDia)}%"></i></div></div>
    <div class="g ${demosPend ? 'warn' : ''}"><span>Demos por preparar</span><strong class="num">${demosPend}</strong></div>
    <div class="g ${toDiscard + followUps ? 'bad' : ''}"><span>Pendientes de revisar</span><strong class="num">${toDiscard + followUps}</strong>${toDiscard ? `<div class="hint">${toDiscard} sin respuesta para descartar</div>` : ''}${followUps ? `<div class="hint">${followUps} seguimiento${followUps > 1 ? 's' : ''} para hoy</div>` : ''}</div>
    <div class="g ${soldMonth.length >= s.objetivoVentas ? 'ok' : ''}"><span>Ventas este mes</span><strong class="num">${soldMonth.length} <small>/ ${s.objetivoVentas} · ${eur(income)}</small></strong><div class="bar ${soldMonth.length >= s.objetivoVentas ? 'done' : ''}"><i style="width:${pct(soldMonth.length, s.objetivoVentas)}%"></i></div></div>
    <div class="g"><span>Mantenimientos activos</span><strong class="num">${eur(mrr)} <small>/mes</small></strong></div>
  </section>`;
}

function renderBoard(){
  const q = norm(view.q);
  const items = Store.items.filter(i => !q || [i.nombre, i.ciudad, i.provincia, i.telefono, i.contacto, i.sector].some(v => norm(v).includes(q)));
  if (!Store.items.length){
    $('#app').innerHTML = goalStrip() + `<div class="board-empty"><h2>Todavía no hay negocios</h2><p>Empieza añadiendo el primer negocio que encuentres sin web o con la web anticuada.</p><p><button class="btn primary" id="emptyNew">Añadir negocio</button> <button class="btn" id="emptyGuide">Ver la guía</button></p></div>`;
    $('#emptyNew').onclick = openNew; $('#emptyGuide').onclick = () => { view.tab = 'guide'; render(); };
    return;
  }
  const cols = STAGES.map(st => {
    const list = items.filter(i => i.etapa === st.id).sort((a, b) => {
      const aa = itemAlerts(a).some(x => x[0] !== 'ok'), bb = itemAlerts(b).some(x => x[0] !== 'ok');
      return (bb - aa) || (b.actualizado - a.actualizado);
    });
    const shown = CLOSED.includes(st.id) ? list.slice(0, 30) : list;
    return `<section class="col ${CLOSED.includes(st.id) ? 'closed' : ''}" data-stage="${st.id}">
      <h3><div>${esc(st.name)}<small>${esc(st.hint)}</small></div><span class="num">${list.length}</span></h3>
      ${shown.map(card).join('') || '<p class="empty">Nada por aquí</p>'}
      ${list.length > shown.length ? `<p class="empty">… y ${list.length - shown.length} más (usa el buscador)</p>` : ''}
    </section>`;
  }).join('');
  $('#app').innerHTML = goalStrip() + `<div class="board">${cols}</div>`;
  $$('.card').forEach(c => {
    c.onclick = () => openDetail(c.dataset.id);
    c.onkeydown = e => { if (e.key === 'Enter') openDetail(c.dataset.id); };
    c.ondragstart = e => { e.dataTransfer.setData('text/plain', c.dataset.id); c.classList.add('dragging'); };
    c.ondragend = () => c.classList.remove('dragging');
  });
  $$('.col').forEach(col => {
    col.ondragover = e => { e.preventDefault(); col.classList.add('over'); };
    col.ondragleave = () => col.classList.remove('over');
    col.ondrop = e => {
      e.preventDefault(); col.classList.remove('over');
      const it = Store.get(e.dataTransfer.getData('text/plain')); if (!it || it.etapa === col.dataset.stage) return;
      moveTo(it, col.dataset.stage);
    };
  });
}
function card(i){
  const alerts = itemAlerts(i);
  const loc = [i.ciudad, i.provincia].filter(Boolean).join(', ');
  return `<article class="card" draggable="true" tabindex="0" data-id="${i.id}" data-ref="#${i.num} · ${esc(i.webEstado === 'anticuada' ? 'Web anticuada' : 'Sin web')}">
    <h4>${esc(i.nombre || 'Sin nombre')}</h4>
    <div class="sub">${esc(loc || 'Sin ubicación')}${i.sector ? ' · ' + esc(i.sector) : ''}</div>
    <div class="meta"><span>${i.precio && ['demo','vendida','entregada'].includes(i.etapa) ? eur(i.precio) : esc(i.contacto || '')}</span><span>${i.proxSeguimiento && !CLOSED.includes(i.etapa) ? 'Seguim. ' + fmtDay(i.proxSeguimiento) : 'Act. ' + fmtDT(i.actualizado)}</span></div>
    ${alerts.length ? `<div class="tags">${alerts.map(([k, t]) => `<span class="tag ${k}">${esc(t)}</span>`).join('')}</div>` : ''}
  </article>`;
}
function moveTo(it, etapa){
  if (etapa === 'descartado') return askDiscard(it);
  if (etapa === 'vendida' && !it.precio) it.precio = Store.settings.precio;
  setStage(it, etapa); Store.save(it); render();
  toast(`${it.nombre} → ${STAGE[etapa].name}`);
}

/* ---------- Diálogos ---------- */
function openDialog(html, onMount){
  $('#dlgIn').innerHTML = html; const d = $('#dlg');
  if (!d.open) d.showModal();
  $$('[data-close]', d).forEach(b => b.onclick = () => d.close());
  onMount && onMount(d);
}
function closeDialog(){ $('#dlg').close(); }

function businessFields(i){
  return `<div class="fields">
    <div class="f full"><label for="fNombre">Nombre del negocio *</label><input id="fNombre" value="${esc(i.nombre)}" required></div>
    <div class="f"><label for="fTel">Teléfono / WhatsApp *</label><input id="fTel" type="tel" inputmode="tel" value="${esc(i.telefono)}" placeholder="600 000 000"></div>
    <div class="f"><label for="fContacto">Persona de contacto</label><input id="fContacto" value="${esc(i.contacto)}" placeholder="Si lo sabes"></div>
    <div class="f"><label for="fCiudad">Ciudad</label><input id="fCiudad" value="${esc(i.ciudad)}"></div>
    <div class="f"><label for="fProv">Provincia</label><select id="fProv"><option value="">—</option>${PROVINCIAS.map(p => `<option ${p === i.provincia ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
    <div class="f"><label for="fSector">Sector</label><input id="fSector" value="${esc(i.sector)}"></div>
    <div class="f"><label for="fWebEstado">Situación de su web</label><select id="fWebEstado"><option value="sin" ${i.webEstado !== 'anticuada' ? 'selected' : ''}>No tiene web</option><option value="anticuada" ${i.webEstado === 'anticuada' ? 'selected' : ''}>Tiene web anticuada</option></select></div>
    <div class="f full"><label for="fMaps">Enlace a su ficha de Google Maps</label><input id="fMaps" type="url" value="${esc(i.maps)}" placeholder="https://maps.app.goo.gl/…"></div>
    <div class="f"><label for="fWeb">Web actual</label><input id="fWeb" type="url" value="${esc(i.web)}" placeholder="Si tiene"></div>
    <div class="f"><label for="fInsta">Instagram / Facebook</label><input id="fInsta" value="${esc(i.instagram)}"></div>
    <div class="f"><label for="fEmail">Correo</label><input id="fEmail" type="email" value="${esc(i.email)}"></div>
    <div class="f"><label for="fVal">Reseñas en Google</label><input id="fVal" value="${esc(i.valoracion)}" placeholder="Ej.: 4,7 · 85 reseñas"></div>
    <div class="f full"><label for="fNotas">Notas al encontrarlo</label><textarea id="fNotas" style="min-height:70px" placeholder="Qué hacen, qué te llamó la atención, fotos buenas en su ficha…">${esc(i.notas)}</textarea></div>
  </div>`;
}
function readBusiness(r){
  return {
    nombre: $('#fNombre', r).value.trim(), telefono: $('#fTel', r).value.trim(), contacto: $('#fContacto', r).value.trim(),
    ciudad: $('#fCiudad', r).value.trim(), provincia: $('#fProv', r).value, sector: $('#fSector', r).value.trim(),
    webEstado: $('#fWebEstado', r).value, maps: $('#fMaps', r).value.trim(), web: $('#fWeb', r).value.trim(),
    instagram: $('#fInsta', r).value.trim(), email: $('#fEmail', r).value.trim(), valoracion: $('#fVal', r).value.trim(),
    notas: $('#fNotas', r).value.trim()
  };
}

function openNew(){
  const draft = newItem({});
  openDialog(`<div class="dlg-head"><h2>Añadir negocio</h2><p>Con el nombre y el teléfono basta para empezar. Lo demás puedes completarlo luego.</p></div>
    <div class="dlg-body">${businessFields(draft)}<div id="dupBox"></div></div>
    <div class="dlg-foot"><button class="btn" data-close>Cancelar</button><span class="acts"><button class="btn" id="saveMore">Guardar y añadir otro</button><button class="btn primary" id="saveNew">Guardar</button></span></div>`, d => {
    const checkDup = () => {
      const data = readBusiness(d); const dup = findDuplicate(data);
      $('#dupBox', d).innerHTML = dup ? `<div class="dup">⚠ Ya está en el panel: ${esc(dup.nombre)} (${esc(STAGE[dup.etapa].name)}). No le escribas dos veces.</div>` : '';
      return dup;
    };
    ['#fTel','#fNombre','#fCiudad'].forEach(s => $(s, d).addEventListener('change', checkDup));
    const save = async more => {
      const data = readBusiness(d);
      if (!data.nombre){ $('#fNombre', d).focus(); return toast('Falta el nombre del negocio.'); }
      const dup = checkDup();
      if (dup && !confirmDup(dup)) return;
      const it = newItem(data); log(it, 'Negocio añadido'); await Store.save(it);
      toast(`${it.nombre} añadido`);
      if (more){ openNew(); } else { closeDialog(); render(); }
    };
    $('#saveNew', d).onclick = () => save(false);
    $('#saveMore', d).onclick = () => save(true);
    $('#fNombre', d).focus();
  });
}
function confirmDup(dup){ return window.confirm(`"${dup.nombre}" ya está en el panel. ¿Guardarlo igualmente?`); }

function askDiscard(it){
  openDialog(`<div class="dlg-head"><h2>Descartar ${esc(it.nombre)}</h2><p>Queda guardado para que no vuelvas a escribirle.</p></div>
    <div class="dlg-body"><div class="chips">${MOTIVOS_DESCARTE.map(m => `<button class="chip" data-m="${esc(m)}" aria-pressed="false">${esc(m)}</button>`).join('')}</div></div>
    <div class="dlg-foot"><button class="btn" data-close>Cancelar</button><button class="btn primary" id="okDiscard" disabled>Descartar</button></div>`, d => {
    let motivo = '';
    $$('.chip', d).forEach(c => c.onclick = () => { $$('.chip', d).forEach(x => x.setAttribute('aria-pressed', 'false')); c.setAttribute('aria-pressed', 'true'); motivo = c.dataset.m; $('#okDiscard', d).disabled = false; });
    $('#okDiscard', d).onclick = () => { it.motivoDescarte = motivo; setStage(it, 'descartado', motivo); Store.save(it); closeDialog(); render(); toast(`${it.nombre} descartado`); };
  });
}

function openWhatsApp(it, key){
  const s = Store.settings;
  if (phoneDigits(it.telefono).length < 9) return toast('Falta un teléfono válido en la ficha.');
  if (key === 'demo' && !it.demoUrl) return toast('Primero guarda el enlace de la demo en la ficha.');
  const text = fill(s.plantillas[key], it);
  const [title] = TPL_INFO[key];
  const after = {
    inicial: ['contactado', 'Mensaje inicial enviado'],
    demo: ['demo', 'Demo enviada'],
    recordatorio: [null, 'Recordatorio enviado'],
    vendida: [null, 'Mensaje de venta cerrada enviado'],
    entrega: ['entregada', 'Mensaje de entrega enviado']
  }[key];
  openDialog(`<div class="dlg-head"><h2>${esc(title)}</h2><p>Revisa el texto, cámbialo si quieres y ábrelo en WhatsApp.</p></div>
    <div class="dlg-body"><div class="f"><label for="waText">Mensaje para ${esc(it.nombre)}</label><textarea id="waText" style="min-height:180px">${esc(text)}</textarea></div>
    ${key === 'inicial' ? '<p class="hint" style="margin-top:10px">Recuerda: un único mensaje, y si no contesta o dice que no, no se insiste.</p>' : ''}
    ${key === 'recordatorio' && (it.historial || []).some(h => h.texto === 'Recordatorio enviado') ? '<div class="dup">Ya le mandaste un recordatorio. Mejor no insistir más.</div>' : ''}
    </div>
    <div class="dlg-foot"><button class="btn" data-close>Cancelar</button><span class="acts"><button class="btn" id="copyWa">Copiar</button><button class="btn primary" id="openWa">Abrir WhatsApp</button></span></div>`, d => {
    $('#copyWa', d).onclick = async () => { try{ await navigator.clipboard.writeText($('#waText', d).value); toast('Mensaje copiado'); }catch(e){ toast('No se ha podido copiar'); } };
    $('#openWa', d).onclick = () => {
      window.open(waLink(it.telefono, $('#waText', d).value), '_blank', 'noopener');
      openDialog(`<div class="dlg-head"><h2>¿Lo has enviado?</h2><p>Así queda apuntado${after[0] ? ` y pasa a "${esc(STAGE[after[0]].name)}"` : ''}.</p></div>
        <div class="dlg-foot"><button class="btn" data-close>No, todavía no</button><button class="btn primary" id="sentOk">Sí, enviado</button></div>`, d2 => {
        $('#sentOk', d2).onclick = () => {
          log(it, after[1]);
          if (after[0] && ORDER.indexOf(after[0]) > ORDER.indexOf(it.etapa)) setStage(it, after[0]);
          if (key === 'recordatorio') it.proxSeguimiento = addDays(5);
          Store.save(it); closeDialog(); render(); toast('Apuntado');
        };
      });
    };
  });
}


/* ---------- Importar ---------- */
function parseCSV(text){
  const rows = []; let row = [], cell = '', q = false;
  const sep = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  for (let i = 0; i < text.length; i++){
    const ch = text[i];
    if (q){ if (ch === '"' && text[i+1] === '"'){ cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === sep){ row.push(cell); cell = ''; }
    else if (ch === '\n'){ row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length){ row.push(cell); rows.push(row); }
  const head = (rows.shift() || []).map(h => norm(h));
  return rows.filter(r => r.some(c => c.trim())).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
}
function toItemData(o){
  const g = (...keys) => { for (const k of keys){ const v = o[k] ?? o[norm(k)]; if (v) return String(v).trim(); } return ''; };
  const web = norm(g('webEstado','web estado','situacion web'));
  return {
    nombre: g('nombre','negocio','name'), telefono: g('telefono','teléfono','phone','movil'), contacto: g('contacto'),
    ciudad: g('ciudad','localidad','city'), provincia: g('provincia','prov'), sector: g('sector') || Store.settings.sector,
    maps: g('maps','google maps','ficha'), web: g('web','url web'), webEstado: web.startsWith('antic') ? 'anticuada' : 'sin',
    instagram: g('instagram','redes'), email: g('email','correo'), valoracion: g('valoracion','valoración','reseñas','resenas'),
    notas: g('notas','nota')
  };
}
function openImport(){
  openDialog(`<div class="dlg-head"><h2>Importar negocios</h2><p>Sube un archivo CSV o JSON con una lista de negocios. Los que ya estén en el panel se saltan.</p></div>
    <div class="dlg-body">
      <div class="f"><label for="impFile">Archivo</label><input id="impFile" type="file" accept=".csv,.json,text/csv,application/json"></div>
      <p class="hint" style="margin-top:10px">Columnas que reconoce: nombre, telefono, ciudad, provincia, sector, maps, web, webEstado (sin / anticuada), valoracion, notas.</p>
      <div id="impPrev"></div>
    </div>
    <div class="dlg-foot"><button class="btn" data-close>Cancelar</button><button class="btn primary" id="impOk" disabled>Importar</button></div>`, d => {
    let list = [];
    $('#impFile', d).onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      const text = await f.text();
      try{
        const raw = /\.json$/i.test(f.name) || text.trim().startsWith('[') ? JSON.parse(text) : parseCSV(text);
        const all = raw.map(toItemData).filter(x => x.nombre);
        const seen = [];
        list = all.filter(x => { const dup = findDuplicate(x) || seen.find(s => phoneDigits(s.telefono) && phoneDigits(s.telefono) === phoneDigits(x.telefono)); if (!dup) seen.push(x); return !dup; });
        $('#impPrev', d).innerHTML = `<div class="${list.length ? 'next' : 'dup'}" style="margin-top:14px"><div><b>${list.length} negocios nuevos</b><p>${all.length - list.length ? `${all.length - list.length} ya estaban en el panel y se saltan.` : 'Ninguno estaba ya en el panel.'}</p></div></div>
          <ul class="log" style="margin-top:10px">${list.slice(0, 50).map(x => `<li><span>${esc(x.nombre)}</span><span class="hint">${esc([x.ciudad, x.telefono].filter(Boolean).join(' · '))}</span></li>`).join('')}</ul>`;
        $('#impOk', d).disabled = !list.length;
      }catch(err){ $('#impPrev', d).innerHTML = `<p class="err">No se ha podido leer el archivo: ${esc(err.message)}</p>`; }
    };
    $('#impOk', d).onclick = async () => {
      $('#impOk', d).disabled = true;
      for (const x of list){ const it = newItem(x); log(it, 'Importado'); await Store.save(it); }
      closeDialog(); view.tab = 'board'; view.id = null; render(); toast(`${list.length} negocios importados`);
    };
  });
}

/* ---------- Ficha ---------- */
function openDetail(id){ view.id = id; render(); window.scrollTo(0, 0); }

function stageActions(it){
  const b = (id, label, primary) => `<button class="btn ${primary ? 'primary' : ''}" data-act="${id}">${label}</button>`;
  switch (it.etapa){
    case 'detectado': return b('wa-inicial', 'Escribir mensaje inicial', true) + b('discard', 'Descartar');
    case 'contactado': return b('to-interesado', 'Ha dicho que sí', true) + b('discard', 'No responde / no le interesa');
    case 'interesado': return `<a class="btn" href="generador.html?negocio=${it.id}">Preparar la demo</a>` + b('wa-demo', 'Enviar la demo', true);
    case 'demo': return b('to-vendida', 'La ha comprado', true) + b('wa-recordatorio', 'Recordatorio (una vez)') + b('discard', 'No la quiere');
    case 'vendida': return b('wa-vendida', 'Pedir el material') + b('wa-entrega', 'Mensaje de entrega', true);
    case 'entregada': return it.mantenimiento ? '' : b('maint-on', 'Ha contratado mantenimiento');
    case 'descartado': return b('to-detectado', 'Volver a activar');
  }
  return '';
}

function renderDetail(it){
  const st = STAGE[it.etapa];
  const done = CHECKLIST.filter(([k]) => it.checklist?.[k]).length;
  const showChecklist = ['vendida','entregada'].includes(it.etapa);
  const showSale = ['interesado','demo','vendida','entregada'].includes(it.etapa) || it.demoUrl;
  const progress = Math.round((ORDER.indexOf(it.etapa) + 1) / (ORDER.length - 1) * 100);
  const links = [
    `<a class="btn small" href="generador.html?negocio=${it.id}">${it.sitio ? 'Editar su web' : 'Crear su web'}</a>`,
    it.maps && `<a class="btn small" href="${esc(it.maps)}" target="_blank" rel="noopener">Ficha de Google</a>`,
    it.web && `<a class="btn small" href="${esc(it.web)}" target="_blank" rel="noopener">Su web actual</a>`,
    it.instagram && /^https?:/.test(it.instagram) && `<a class="btn small" href="${esc(it.instagram)}" target="_blank" rel="noopener">Redes</a>`,
    it.demoUrl && `<a class="btn small" href="${esc(it.demoUrl)}" target="_blank" rel="noopener">Ver demo</a>`,
    phoneDigits(it.telefono).length >= 9 && `<a class="btn small" href="${waLink(it.telefono)}" target="_blank" rel="noopener">Abrir chat</a>`
  ].filter(Boolean).join('');

  $('#app').innerHTML = `
  <p><button class="btn ghost" id="back">← Volver al tablero</button></p>
  <div class="folder">
    <span class="ref">#${it.num} · ${esc(it.webEstado === 'anticuada' ? 'Web anticuada' : 'Sin web')}</span>
    <div class="folder-head">
      <div class="grow"><h1>${esc(it.nombre)}</h1><p>${esc([it.contacto, it.ciudad, it.provincia, it.sector].filter(Boolean).join(' · ') || 'Completa los datos del negocio')}</p></div>
      <div class="stage-pick"><label for="stageSel">Etapa</label><select id="stageSel">${STAGES.map(s => `<option value="${s.id}" ${s.id === it.etapa ? 'selected' : ''}>${s.name}</option>`).join('')}</select></div>
    </div>
    <div class="next"><div><b>Siguiente paso</b><p>${esc(st.next)}</p></div><div class="acts">${stageActions(it)}</div></div>
    <div class="folder-edge ${it.etapa === 'entregada' ? 'done' : ''}"><i style="width:${it.etapa === 'descartado' ? 0 : progress}%"></i></div>
  </div>

  <div class="detail">
    <div>
      <section class="sec"><h2>Acuerdos con el cliente</h2>
        <p class="lead">Todo lo que pida o se acuerde: cambios, precio, plazos, forma de pago…</p>
        <ul class="agree">${(it.acuerdos || []).map(a => `<li><time>${fmtDay(a.fecha)}</time><p>${esc(a.texto)}</p><button class="btn ghost small" data-delagree="${a.id}" aria-label="Eliminar acuerdo">✕</button></li>`).join('') || '<li><span></span><p class="hint">Todavía no hay nada apuntado.</p></li>'}</ul>
        <div class="addrow"><textarea id="newAgree" placeholder="Ej.: Quiere quitar la sección de blog y añadir fotos de baños. Precio cerrado en 500 €, 50 % de señal."></textarea><button class="btn primary" id="addAgree">Apuntar</button></div>
      </section>

      ${showSale ? `<section class="sec"><h2>Demo y venta</h2>
        <div class="fields">
          <div class="f full"><label for="sDemo">Enlace de la demo</label><input id="sDemo" type="url" value="${esc(it.demoUrl)}" placeholder="https://…"></div>
          <div class="f"><label for="sPrecio">Precio acordado (€)</label><input id="sPrecio" type="number" min="0" step="10" value="${esc(it.precio)}"></div>
          <div class="f"><label for="sSenal">Señal cobrada (€)</label><input id="sSenal" type="number" min="0" step="10" value="${esc(it.senal)}"></div>
          <div class="f"><label for="sCobrado">Total cobrado (€)</label><input id="sCobrado" type="number" min="0" step="10" value="${esc(it.cobrado)}"></div>
          <div class="f"><label for="sDominio">Dominio</label><input id="sDominio" value="${esc(it.dominio)}" placeholder="reformasejemplo.es"></div>
        </div>
        <div class="checks"><label><input type="checkbox" id="sMant" ${it.mantenimiento ? 'checked' : ''}> Ha contratado mantenimiento</label>
          <label>Cuota: <input id="sCuota" type="number" min="0" step="5" value="${esc(it.cuota)}" style="width:90px;border:1px solid var(--line);border-radius:6px;padding:5px 8px;background:var(--bg)"> €/mes</label></div>
      </section>` : ''}

      ${showChecklist ? `<section class="sec"><h2>Checklist de entrega</h2>
        <p class="lead">${done} de ${CHECKLIST.length} hechos</p>
        ${CHECKLIST.map(([k, l]) => `<label class="item ${it.checklist?.[k] ? 'ok' : ''}" style="cursor:pointer"><input type="checkbox" class="sr" data-check="${k}" ${it.checklist?.[k] ? 'checked' : ''}><span class="box">${it.checklist?.[k] ? '✓' : ''}</span><span class="lbl">${esc(l)}</span><span></span></label>`).join('')}
      </section>` : ''}

      <section class="sec"><h2>Datos del negocio</h2>${businessFields(it)}
        <p style="margin-top:12px"><button class="btn primary" id="saveBiz">Guardar datos</button></p></section>
    </div>

    <aside class="side">
      <div class="panel"><h2>Accesos rápidos</h2><div class="acts" style="justify-content:flex-start">${links || '<span class="hint">Añade la ficha de Google y el teléfono.</span>'}</div></div>
      <div class="panel"><h2>Mensajes de WhatsApp</h2><div class="stack">
        ${Object.entries(TPL_INFO).map(([k, [t]]) => `<button class="btn" data-wa="${k}">${esc(t)}</button>`).join('')}
      </div><p class="fine">Se abre con el texto ya preparado; lo revisas antes de enviarlo.</p></div>
      <div class="panel"><h2>Fechas</h2><dl class="kv">
        <dt>Añadido</dt><dd>${fmtDT(it.creado)}</dd>
        <dt>Mensaje inicial</dt><dd>${fmtDay(it.fechas?.mensaje)}</dd>
        <dt>Demo enviada</dt><dd>${fmtDay(it.fechas?.demo)}</dd>
        <dt>Vendida</dt><dd>${fmtDay(it.fechas?.vendida)}</dd>
        <dt>Entregada</dt><dd>${fmtDay(it.fechas?.entregada)}</dd>
        ${it.motivoDescarte && it.etapa === 'descartado' ? `<dt>Descartado</dt><dd class="bad">${esc(it.motivoDescarte)}</dd>` : ''}
      </dl>
      ${!CLOSED.includes(it.etapa) ? `<div class="f" style="margin-top:12px"><label for="nextDate">Próximo seguimiento</label><input id="nextDate" type="date" value="${esc(it.proxSeguimiento)}"></div>` : ''}
      </div>
      <div class="panel"><h2>Historial</h2><ul class="log">${(it.historial || []).map(h => `<li><time>${fmtDT(h.ts)}</time><span>${esc(h.texto)}</span></li>`).join('')}</ul></div>
      <button class="linkish" id="delItem">Eliminar este negocio</button>
    </aside>
  </div>`;

  const r = $('#app');
  $('#back').onclick = () => { view.id = null; render(); };
  $('#stageSel').onchange = e => moveTo(it, e.target.value);
  $$('[data-act]', r).forEach(b => b.onclick = () => {
    const a = b.dataset.act;
    if (a.startsWith('wa-')) return openWhatsApp(it, a.slice(3));
    if (a.startsWith('to-')) return moveTo(it, a.slice(3));
    if (a === 'discard') return askDiscard(it);
    if (a === 'maint-on'){ it.mantenimiento = true; log(it, `Mantenimiento contratado (${eur(it.cuota)}/mes)`); Store.save(it); render(); }
  });
  $$('[data-wa]', r).forEach(b => b.onclick = () => openWhatsApp(it, b.dataset.wa));
  $('#addAgree').onclick = () => {
    const t = $('#newAgree').value.trim(); if (!t) return;
    it.acuerdos = [{ id: uid(), fecha: isoDay(), texto: t }, ...(it.acuerdos || [])];
    log(it, 'Acuerdo apuntado'); Store.save(it); render(); toast('Apuntado');
  };
  $$('[data-delagree]', r).forEach(b => b.onclick = () => {
    if (!confirm('¿Eliminar este acuerdo?')) return;
    it.acuerdos = it.acuerdos.filter(a => a.id !== b.dataset.delagree); Store.save(it); render();
  });
  $('#saveBiz').onclick = () => {
    const data = readBusiness(r);
    if (!data.nombre) return toast('Falta el nombre del negocio.');
    const dup = findDuplicate(data, it.id); if (dup && !confirmDup(dup)) return;
    Object.assign(it, data); log(it, 'Datos del negocio actualizados'); Store.save(it); render(); toast('Datos guardados');
  };
  const saleField = (sel, key, num) => { const el = $(sel, r); if (el) el.onchange = () => { it[key] = num ? (el.value === '' ? '' : Number(el.value)) : el.value.trim(); Store.save(it); toast('Guardado'); }; };
  saleField('#sDemo', 'demoUrl'); saleField('#sPrecio', 'precio', true); saleField('#sSenal', 'senal', true);
  saleField('#sCobrado', 'cobrado', true); saleField('#sDominio', 'dominio'); saleField('#sCuota', 'cuota', true);
  const m = $('#sMant', r); if (m) m.onchange = () => { it.mantenimiento = m.checked; log(it, m.checked ? `Mantenimiento contratado (${eur(it.cuota)}/mes)` : 'Mantenimiento quitado'); Store.save(it); render(); };
  $$('[data-check]', r).forEach(c => c.onchange = () => {
    it.checklist = { ...(it.checklist || {}), [c.dataset.check]: c.checked };
    if (c.checked) log(it, 'Checklist: ' + CHECKLIST.find(x => x[0] === c.dataset.check)[1]);
    Store.save(it); render();
  });
  const nd = $('#nextDate', r); if (nd) nd.onchange = () => { it.proxSeguimiento = nd.value; Store.save(it); toast('Seguimiento guardado'); };
  $('#delItem').onclick = () => {
    if (!confirm(`¿Eliminar ${it.nombre} definitivamente? Si solo no le interesa, es mejor descartarlo para no volver a escribirle.`)) return;
    Store.remove(it.id); view.id = null; render(); toast('Eliminado');
  };
}

/* ---------- Resumen ---------- */
function renderStats(){
  const range = view.statsRange, m = thisMonth();
  const inRange = d => d && (range === 'todo' || d.startsWith(m));
  const I = Store.items;
  const c = {
    mensajes: I.filter(i => inRange(i.fechas?.mensaje)).length,
    interesados: I.filter(i => inRange(i.fechas?.interesado)).length,
    demos: I.filter(i => inRange(i.fechas?.demo)).length,
    ventas: I.filter(i => inRange(i.fechas?.vendida)).length,
    entregas: I.filter(i => inRange(i.fechas?.entregada)).length
  };
  const sold = I.filter(i => inRange(i.fechas?.vendida));
  const facturado = sold.reduce((t, i) => t + (Number(i.precio) || 0), 0);
  const cobrado = sold.reduce((t, i) => t + (Number(i.cobrado) || Number(i.senal) || 0), 0);
  const mrr = I.filter(i => i.mantenimiento && i.etapa === 'entregada').reduce((t, i) => t + (Number(i.cuota) || 0), 0);
  const pct = (a, b) => b ? Math.round(a / b * 100) + ' %' : '—';
  const max = Math.max(1, c.mensajes);
  const row = (l, n, extra) => `<div class="fr"><span>${l}</span><span class="track"><i style="width:${Math.round(n / max * 100)}%"></i></span><span>${n}${extra ? ' · ' + extra : ''}</span></div>`;
  const motivos = {};
  I.filter(i => i.etapa === 'descartado' && inRange(i.fechas?.descartado)).forEach(i => motivos[i.motivoDescarte || 'Sin motivo'] = (motivos[i.motivoDescarte || 'Sin motivo'] || 0) + 1);
  const byProv = {};
  I.filter(i => inRange(i.fechas?.mensaje)).forEach(i => { const p = i.provincia || 'Sin provincia'; byProv[p] = byProv[p] || [0, 0]; byProv[p][0]++; if (i.fechas?.interesado) byProv[p][1]++; });
  const need = c.ventas ? Math.ceil(c.mensajes / c.ventas * Store.settings.objetivoVentas) : null;

  $('#app').innerHTML = `
  <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px">
    <h1 style="margin:0;font-size:22px">Resumen</h1>
    <div class="seg"><button data-r="mes" aria-pressed="${range === 'mes'}">Este mes</button><button data-r="todo" aria-pressed="${range === 'todo'}">Desde el principio</button></div>
  </div>
  <div class="stats-grid">
    <section class="sec"><h2>Embudo</h2><div class="funnel">
      ${row('Mensajes iniciales', c.mensajes)}
      ${row('Quieren ver la demo', c.interesados, pct(c.interesados, c.mensajes))}
      ${row('Demos enviadas', c.demos)}
      ${row('Ventas', c.ventas, pct(c.ventas, c.demos) + ' de las demos')}
      ${row('Entregadas', c.entregas)}
    </div>
    <p class="fine">${need ? `Con tus números actuales, para ${Store.settings.objetivoVentas} ventas al mes necesitas unos <b>${need} mensajes</b> al mes (${Math.ceil(need / 21)} por día laborable).` : 'Cuando tengas las primeras ventas, aquí verás cuántos mensajes necesitas para llegar a tu objetivo.'}</p></section>
    <section class="sec"><h2>Dinero</h2><dl class="kv">
      <dt>Vendido</dt><dd>${eur(facturado)}</dd>
      <dt>Cobrado de esas ventas</dt><dd class="${cobrado < facturado ? 'warn' : 'ok'}">${eur(cobrado)}</dd>
      <dt>Precio medio</dt><dd>${sold.length ? eur(facturado / sold.length) : '—'}</dd>
      <dt>Mantenimientos activos</dt><dd>${eur(mrr)}/mes</dd>
    </dl></section>
    <section class="sec"><h2>Por qué se descartan</h2>${Object.keys(motivos).length ? `<dl class="kv">${Object.entries(motivos).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>` : '<p class="hint">Nada descartado en este periodo.</p>'}</section>
    <section class="sec"><h2>Por provincia</h2>${Object.keys(byProv).length ? `<dl class="kv">${Object.entries(byProv).sort((a, b) => b[1][0] - a[1][0]).slice(0, 12).map(([k, [n, y]]) => `<dt>${esc(k)}</dt><dd>${n} msj · ${y} sí</dd>`).join('')}</dl><p class="fine">Te ayuda a ver en qué zonas responden mejor.</p>` : '<p class="hint">Todavía no hay mensajes en este periodo.</p>'}</section>
  </div>`;
  $$('[data-r]').forEach(b => b.onclick = () => { view.statsRange = b.dataset.r; render(); });
}

/* ---------- Guía ---------- */
function renderGuide(){
  const s = Store.settings;
  $('#app').innerHTML = `<div class="guide">
  <h1 style="margin:0 0 6px;font-size:22px">Cómo funciona</h1>
  <p class="hint" style="margin:0 0 18px">El flujo de trabajo de principio a fin. Cada ficha te recuerda también cuál es el siguiente paso.</p>
  <ol class="flow">
    <li><h3>Buscar negocios</h3><p>En Google Maps, busca "${esc(s.sector.toLowerCase())}" en una ciudad. Fíjate en los que tienen buenas reseñas y fotos pero no tienen web, o la tienen anticuada (no se ve bien en el móvil, diseño antiguo, sin formulario).</p>
      <ul><li>Añádelos con <b>Añadir negocio</b>: nombre, teléfono y enlace a su ficha. El panel te avisa si ya lo tenías.</li><li>Objetivo: unos ${s.mensajesDia} negocios nuevos al día.</li></ul></li>
    <li><h3>Mensaje inicial</h3><p>Desde la ficha, <b>Escribir mensaje inicial</b>: se abre WhatsApp con el texto preparado. Al volver, confirma que lo has enviado y pasa solo a "Mensaje enviado".</p></li>
    <li><h3>Esperar respuesta</h3><p>Si dice que sí → <b>Ha dicho que sí</b>. Si a los ${s.diasSinRespuesta} días no contesta, la ficha se marca en rojo para descartarla.</p></li>
    <li><h3>Preparar la demo</h3><p>Duplica la plantilla, pon su nombre, logo (si lo tiene), fotos y servicios de su ficha de Google y su zona. Guarda el enlace en la ficha y pulsa <b>Enviar la demo</b>.</p></li>
    <li><h3>Cerrar la venta</h3><p>Apunta en <b>Acuerdos</b> todo lo que pida: cambios, precio, plazos. Si no dice nada, un único recordatorio a los pocos días. Cuando acepte → <b>La ha comprado</b>.</p></li>
    <li><h3>Montar y entregar</h3><p>Cobra la señal, pide el material con el mensaje de venta cerrada y ve marcando el <b>checklist de entrega</b>. Al publicar, envía el mensaje de entrega, que incluye la oferta de mantenimiento.</p></li>
    <li><h3>Mantenimiento (opcional)</h3><p>Si lo contrata, márcalo en la ficha con su cuota. En el Resumen ves lo que suma cada mes.</p></li>
  </ol>
  <div class="rule"><b>Para no tener problemas:</b> el mensaje inicial es el único que se manda sin que te lo pidan. Que sea uno solo y personalizado. Si no contesta o dice que no, se descarta y no se le vuelve a escribir. No mandes muchos mensajes seguidos desde el mismo número para que WhatsApp no te lo bloquee.</div>
  </div>`;
}

/* ---------- Ajustes ---------- */
function renderSettings(){
  const s = Store.settings;
  $('#app').innerHTML = `<div class="guide">
  <h1 style="margin:0 0 14px;font-size:22px">Ajustes</h1>
  <section class="sec"><h2>Objetivos y precios</h2><div class="fields">
    <div class="f"><label for="aNombre">Tu nombre (para los mensajes)</label><input id="aNombre" value="${esc(s.tuNombre)}"></div>
    <div class="f"><label for="aSector">Sector por defecto</label><input id="aSector" value="${esc(s.sector)}"></div>
    <div class="f"><label for="aPrecio">Precio de la web (€)</label><input id="aPrecio" type="number" min="0" step="10" value="${s.precio}"></div>
    <div class="f"><label for="aCuota">Cuota de mantenimiento (€/mes)</label><input id="aCuota" type="number" min="0" step="5" value="${s.cuota}"></div>
    <div class="f"><label for="aObj">Objetivo de ventas al mes</label><input id="aObj" type="number" min="1" value="${s.objetivoVentas}"></div>
    <div class="f"><label for="aMsg">Mensajes iniciales al día</label><input id="aMsg" type="number" min="1" value="${s.mensajesDia}"></div>
    <div class="f"><label for="aDias">Días sin respuesta para descartar</label><input id="aDias" type="number" min="1" value="${s.diasSinRespuesta}"></div>
  </div></section>
  <section class="sec"><h2>Plantillas de WhatsApp</h2>
    <p class="lead">Puedes usar estos huecos, que se rellenan solos con los datos de cada negocio:</p>
    <div class="ph">${PLACEHOLDERS.map(p => `<code>${p}</code>`).join('')}</div>
    <p class="hint" style="margin:-6px 0 14px">{motivo} dice "todavía no tenéis página web" o "vuestra web podría sacaros bastante más partido", según la ficha.</p>
    ${Object.entries(TPL_INFO).map(([k, [t, h]]) => `<div class="tpl"><h3>${esc(t)}</h3><p class="hint">${esc(h)}</p><textarea data-tpl="${k}">${esc(s.plantillas[k])}</textarea></div>`).join('')}
    <button class="linkish" id="resetTpl">Restaurar las plantillas originales</button>
  </section>
  <p><button class="btn primary" id="saveSet">Guardar ajustes</button></p>
  </div>`;
  const num = (sel, def) => { const v = Number($(sel).value); return v > 0 ? v : def; };
  $('#saveSet').onclick = async () => {
    const plantillas = {}; $$('[data-tpl]').forEach(t => plantillas[t.dataset.tpl] = t.value);
    await Store.saveSettings({ ...s, tuNombre: $('#aNombre').value.trim(), sector: $('#aSector').value.trim() || 'Reformas',
      precio: num('#aPrecio', 500), cuota: num('#aCuota', 30), objetivoVentas: num('#aObj', 3), mensajesDia: num('#aMsg', 5),
      diasSinRespuesta: num('#aDias', 7), plantillas });
    toast('Ajustes guardados');
  };
  $('#resetTpl').onclick = () => {
    if (!confirm('¿Volver a las plantillas originales? Se perderán tus cambios en los textos al guardar.')) return;
    $$('[data-tpl]').forEach(t => t.value = DEFAULT_SETTINGS.plantillas[t.dataset.tpl]);
    toast('Restauradas. Pulsa "Guardar ajustes" para aplicarlas.');
  };
}

/* ---------- Acceso ---------- */
function renderLogin(msg){
  $('#app').innerHTML = `<div class="login"><h1>Captación de webs</h1><p>Entra con tu cuenta de Google.</p>
    ${msg ? `<p class="err">${esc(msg)}</p>` : ''}<button class="btn primary" id="loginBtn">Entrar con Google</button></div>`;
  $('#loginBtn').onclick = async () => {
    try{ await signInWithPopup(auth, provider); }
    catch(err){
      const m = { 'auth/popup-closed-by-user':'Has cerrado la ventana de Google antes de terminar.', 'auth/popup-blocked':'El navegador ha bloqueado la ventana de Google. Permite las ventanas emergentes para esta web.', 'auth/unauthorized-domain':'Este dominio no está autorizado en Firebase (Authentication > Settings > Dominios autorizados).', 'auth/operation-not-allowed':'El acceso con Google no está activado en Firebase.', 'auth/network-request-failed':'Sin conexión a internet.' }[err.code] || 'No se pudo iniciar sesión.';
      renderLogin(m);
    }
  };
}
function onUser(user){
  if (user){
    document.body.classList.remove('auth-out');
    $('#userBox').innerHTML = `<span>${esc(user.email || 'Modo local')}</span>${LOCAL ? '' : '<button class="btn ghost small" id="logoutBtn">Salir</button>'}`;
    const lo = $('#logoutBtn'); if (lo) lo.onclick = () => signOut(auth);
    Store.start(user);
  } else {
    Store.stop(); document.body.classList.add('auth-out'); $('#userBox').innerHTML = ''; renderLogin();
  }
}

/* ---------- Arranque ---------- */
$('#newBtn').onclick = openNew;
$('#importBtn').onclick = openImport;
$('#homeBtn').onclick = () => { view.tab = 'board'; view.id = null; render(); };
$$('.tabs button').forEach(b => b.onclick = () => { view.tab = b.dataset.tab; view.id = null; render(); });
$('#search').oninput = e => { view.q = e.target.value; renderBoard(); };
$('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') closeDialog(); });

if (LOCAL) onUser({ uid: 'local', email: 'Modo local (prueba)' });
else onAuthStateChanged(auth, onUser);
