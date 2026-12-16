import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';
import { buscar, autoDx, encontrar } from './places.js?v=1797433087';
import { SINTOMAS, PREGUNTAS, FALLOS, getDx, candidatos, elegidos, texto, completo, receta, recetaHTML, cuenta, tieneWeb } from './diagnostico.js?v=1797433087';

/* ---------- Constantes ---------- */
const STAGES = [
  { id:'detectado',  name:'Detectado',            hint:'Negocio encontrado, sin contactar',
    next:'Haz el diagnóstico: busca como un cliente, contesta las tres preguntas y elige sus tres fallos. Después, el mensaje sale solo.' },
  { id:'contactado', name:'Mensaje enviado',      hint:'Esperando respuesta',
    next:'Si a los 3 días no contesta, mándale el seguimiento (ofrece contárselo en un audio). Si dice que sí, pásalo a "Quiere verlo". Si dice que no, se descarta y se apunta para volver con un diagnóstico nuevo en unos meses.' },
  { id:'interesado', name:'Quiere verlo',         hint:'Ha dicho que sí: toca la demo',
    next:'Prepara la demo arreglando sus tres fallos y enséñasela. Pregúntale cuánto le deja de media una reforma: con ese número haces la cuenta de la receta.' },
  { id:'demo',       name:'Demo enseñada',        hint:'Receta, dudas y precio',
    next:'Mándale la receta: primero lo que hemos visto y la cuenta, después las dos opciones con su precio. Apunta en "Acuerdos" lo que se hable. Un único recordatorio si no dice nada.' },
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
    diagnostico: '{saludo}, soy {minombre}.\n\nHe buscado "{busqueda}" como lo haría un cliente, y {visto}.\n\n{cuesta}\n\n¿Te enseño en cinco minutos cómo se arregla?',
    diagnosticoAnuncios: '{saludo}, soy {minombre}.\n\nHe visto que tenéis anuncios en Google para "{busqueda}". Cuando alguien hace clic, se encuentra con que {visto}.\n\nEsa persona ya os ha costado dinero, y se va sin pediros nada.\n\n¿Te enseño en cinco minutos lo que cambiaría?',
    seguimiento: '{saludo}, te escribí el {fechaMensaje} por lo que vi al buscar "{busqueda}". Sé que estáis a tope en obra.\n\n¿Te viene mejor que te lo cuente en un audio de un minuto?',
    ensenar: '¡Genial! Aquí tienes cómo quedaría, ya con lo que te comenté arreglado: {demo}\n\nUna pregunta para hacerte la cuenta: más o menos, ¿cuánto os deja de media una reforma?',
    receta: '{receta}',
    inicial: 'Hola, ¿qué tal? Soy {minombre}. He visto {negocio} en Google y me ha llamado la atención que {motivo}. Me he tomado la libertad de prepararos una propuesta de web, sin ningún compromiso. ¿Os la paso para que le echéis un vistazo?',
    demo: '¡Genial! Aquí la tenéis: {demo}\n\nLa he hecho con la información de vuestra ficha de Google, así que textos, fotos y colores se pueden cambiar todo lo que queráis. Si os gusta, os la dejo publicada con vuestro dominio por {precio} €. Cualquier duda me decís 😊',
    recordatorio: 'Hola, ¿pudisteis ver la web? Si queréis cambiar algo me decís y os lo ajusto sin problema.',
    vendida: '¡Perfecto, me alegro mucho! Para dejarla lista necesito:\n• El logo (si tenéis)\n• Unas cuantas fotos de trabajos hechos\n• Confirmar los servicios y la zona donde trabajáis\n\nEn cuanto lo tenga me pongo con ella.',
    entrega: '¡Ya está publicada! 🎉 {dominio}\n\nSi en algún momento queréis que me encargue yo del mantenimiento (cambios, actualizaciones y copias de seguridad), sería {cuota} €/mes, sin permanencia. Lo que necesitéis, me decís.'
  }
};
const TPL_INFO = {
  diagnostico: ['Mensaje del diagnóstico', 'El primero. Lo que has visto, lo que le cuesta y una pregunta pequeña. Sin precios, sin enlaces y sin decir que haces webs.'],
  diagnosticoAnuncios: ['Mensaje del diagnóstico (si paga anuncios)', 'Se usa solo cuando marcas el síntoma «Paga anuncios».'],
  seguimiento: ['Seguimiento a los 3 días', 'Solo uno, y ofreciendo un audio.'],
  ensenar: ['Enseñar la demo', 'Cuando ha dicho que sí. Le pregunta cuánto le deja una reforma para hacer la cuenta.'],
  receta: ['Receta', 'Lo que hemos visto, la cuenta y las dos opciones. Se escribe sola desde el diagnóstico.'],
  recordatorio: ['Recordatorio (una sola vez)', 'Solo si ya recibieron la demo y no han dicho nada en unos días.'],
  vendida: ['Venta cerrada', 'Para pedir el material.'],
  entrega: ['Entrega', 'Al publicar la web, con la oferta de mantenimiento.']
};
const PLACEHOLDERS = ['{saludo}','{negocio}','{contacto}','{ciudad}','{busqueda}','{visto}','{cuesta}','{fechaMensaje}','{demo}','{precio}','{cuota}','{dominio}','{minombre}','{receta}'];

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
  if (etapa === 'contactado'){ item.fechas.mensaje = item.fechas.mensaje || today; item.proxSeguimiento = addDays(3); }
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
  const dx = getDx(item), f1 = elegidos(dx)[0];
  const map = {
    '{saludo}': item.contacto ? `Hola ${item.contacto}` : 'Hola', '{busqueda}': dx.busqueda,
    '{visto}': f1 ? texto(dx, f1, 'visto') : '[lo que has visto]', '{cuesta}': f1 ? texto(dx, f1, 'cuesta') : '[lo que le cuesta]',
    '{fechaMensaje}': item.fechas?.mensaje ? fmtDay(item.fechas.mensaje).slice(0, 5) : '[día]', '{receta}': receta(item, dx, s),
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
  const seguido = (i.historial || []).some(h => h.texto === 'Seguimiento enviado');
  if (i.etapa === 'detectado') out.push(completo(getDx(i)) && i.dx ? ['ok', 'Diagnóstico listo'] : ['', 'Sin diagnóstico']);
  if (i.etapa === 'contactado' && daysSince(i.fechas?.mensaje) >= s.diasSinRespuesta) out.push(['bad', 'Sin respuesta: descartar']);
  else if (i.etapa === 'contactado' && !seguido && i.proxSeguimiento && i.proxSeguimiento <= isoDay()) out.push(['warn', 'Toca seguimiento']);
  else if (i.etapa !== 'contactado' && i.proxSeguimiento && !CLOSED.includes(i.etapa) && i.proxSeguimiento <= isoDay()) out.push(['warn', i.etapa === 'demo' ? 'Toca recordatorio' : 'Seguimiento hoy']);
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
  const followUps = Store.items.filter(i => itemAlerts(i).some(([k, t]) => t === 'Toca seguimiento' || t === 'Seguimiento hoy' || t === 'Toca recordatorio')).length;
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
  if ((key === 'demo' || key === 'ensenar') && !it.demoUrl) return toast('Primero guarda el enlace de la demo en la ficha.');
  const dx = getDx(it);
  if (key === 'diagnostico'){
    if (!it.dx || !completo(dx)) return toast('Primero haz el diagnóstico: si no puedes nombrar un fallo real, todavía no le escribas.');
    if (dx.sintomas.includes('anuncios')) key = 'diagnosticoAnuncios';
  }
  if (key === 'receta' && !completo(dx)) return toast('Primero haz el diagnóstico.');
  const text = fill(s.plantillas[key], it);
  const [title] = TPL_INFO[key];
  const after = {
    diagnostico: ['contactado', 'Mensaje del diagnóstico enviado'],
    diagnosticoAnuncios: ['contactado', 'Mensaje del diagnóstico enviado'],
    seguimiento: [null, 'Seguimiento enviado'],
    ensenar: ['demo', 'Demo enseñada'],
    receta: [null, 'Receta enviada'],
    inicial: ['contactado', 'Mensaje inicial enviado'],
    demo: ['demo', 'Demo enviada'],
    recordatorio: [null, 'Recordatorio enviado'],
    vendida: [null, 'Mensaje de venta cerrada enviado'],
    entrega: ['entregada', 'Mensaje de entrega enviado']
  }[key];
  openDialog(`<div class="dlg-head"><h2>${esc(title)}</h2><p>Revisa el texto, cámbialo si quieres y ábrelo en WhatsApp.</p></div>
    <div class="dlg-body"><div class="f"><label for="waText">Mensaje para ${esc(it.nombre)}</label><textarea id="waText" style="min-height:180px">${esc(text)}</textarea></div>
    ${key.startsWith('diagnostico') ? '<p class="hint" style="margin-top:10px">Mándalo a primera hora o al final de la tarde: el dueño vive en la obra. Sin precios ni enlaces.</p>' : ''}
    ${key === 'seguimiento' && (it.historial || []).some(h => h.texto === 'Seguimiento enviado') ? '<div class="dup">Ya le mandaste el seguimiento. Mejor no insistir más.</div>' : ''}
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
          if (key === 'seguimiento') it.proxSeguimiento = it.fechas?.mensaje ? addDays(Store.settings.diasSinRespuesta, new Date(it.fechas.mensaje)) : '';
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
    case 'detectado': return b('go-dx', 'Hacer diagnóstico') + b('wa-diagnostico', 'Escribir mensaje', true) + b('discard', 'Descartar');
    case 'contactado': return b('to-interesado', 'Ha dicho que sí', true) + b('wa-seguimiento', 'Seguimiento (una vez)') + b('discard', 'No responde / no le interesa');
    case 'interesado': return `<a class="btn" href="generador.html?negocio=${it.id}">Preparar la demo</a>` + b('wa-ensenar', 'Enseñar la demo', true);
    case 'demo': return b('receta', 'Ver la receta', true) + b('to-vendida', 'La ha comprado') + b('wa-recordatorio', 'Recordatorio (una vez)') + b('discard', 'No la quiere');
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
      ${['detectado','contactado'].includes(it.etapa) ? dxSection(it) : ''}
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

      ${!['detectado','contactado'].includes(it.etapa) ? `<details class="dxwrap"><summary>Ver el diagnóstico</summary>${dxSection(it)}</details>` : ''}
      <section class="sec"><h2>Datos del negocio</h2>${businessFields(it)}
        <p style="margin-top:12px"><button class="btn primary" id="saveBiz">Guardar datos</button></p></section>
    </div>

    <aside class="side">
      <div class="panel"><h2>Accesos rápidos</h2><div class="acts" style="justify-content:flex-start">${links || '<span class="hint">Añade la ficha de Google y el teléfono.</span>'}</div></div>
      <div class="panel"><h2>Mensajes de WhatsApp</h2><div class="stack">
        ${Object.entries(TPL_INFO).filter(([k]) => k !== 'diagnosticoAnuncios').map(([k, [t]]) => `<button class="btn" data-wa="${k}">${esc(t)}</button>`).join('')}
      </div><p class="fine">Se abre con el texto ya preparado; lo revisas antes de enviarlo.</p></div>
      <div class="panel"><h2>Fechas</h2><dl class="kv">
        <dt>Añadido</dt><dd>${fmtDT(it.creado)}</dd>
        <dt>Primer mensaje</dt><dd>${fmtDay(it.fechas?.mensaje)}</dd>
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
  mountDx(it);
  $('#back').onclick = () => { view.id = null; render(); };
  $('#stageSel').onchange = e => moveTo(it, e.target.value);
  $$('[data-act]', r).forEach(b => b.onclick = () => {
    const a = b.dataset.act;
    if (a.startsWith('wa-')) return openWhatsApp(it, a.slice(3));
    if (a.startsWith('to-')) return moveTo(it, a.slice(3));
    if (a === 'discard') return askDiscard(it);
    if (a === 'go-dx'){ const d = $('#dx'); if (d){ d.closest('details')?.setAttribute('open', ''); d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } return; }
    if (a === 'receta') return openReceta(it);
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

/* ---------- Diagnóstico ---------- */
function dxSection(it){
  const dx = getDx(it), web = tieneWeb(it), cands = candidatos(dx), picks = elegidos(dx);
  const q = encodeURIComponent(dx.busqueda);
  const links = [
    `<a class="btn small" href="https://www.google.com/search?q=${q}" target="_blank" rel="noopener">Buscar en Google</a>`,
    `<a class="btn small" href="https://www.google.com/maps/search/${q}" target="_blank" rel="noopener">Buscar en Maps</a>`,
    it.maps && `<a class="btn small" href="${esc(it.maps)}" target="_blank" rel="noopener">Su ficha</a>`,
    `<a class="btn small" href="https://adstransparency.google.com/?region=ES" target="_blank" rel="noopener">¿Paga anuncios?</a>`,
    web && `<a class="btn small" href="https://pagespeed.web.dev/analysis?url=${encodeURIComponent(it.web)}&form_factor=mobile" target="_blank" rel="noopener">Velocidad de su web</a>`
  ].filter(Boolean).join('');
  const seg = (k, v) => `<span class="seg" role="radiogroup">${['si','no'].map(o => `<label><input type="radio" name="r_${k}" value="${o}" data-resp="${k}" ${v === o ? 'checked' : ''}><span>${o === 'si' ? 'Sí' : 'No'}</span></label>`).join('')}</span>`;
  const extra = { ficha: ['faltan', 'Qué le falta', 'el horario ni fotos de vuestras obras'], rapido: ['seg', 'Segundos que tarda', '6'], resp: ['resenas', 'Número de reseñas', '30'] };
  const pregunta = p => {
    const filas = p.checks.filter(([k]) => dx.resp[k] !== 'na');
    const na = p.checks.length - filas.length;
    return `<div class="dxq"><h4>${esc(p.titulo)} <small>${esc(p.ayuda)}</small></h4>
      ${p.id === 'encuentro' ? `<div class="dxrow"><span>Su ficha de Google enlaza a</span><span class="dxin"><select data-dx="enlace">
        ${[['web','Una web'],['redes','Instagram o Facebook'],['nada','Nada']].map(([v, l]) => `<option value="${v}" ${dx.enlace === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
        ${dx.enlace === 'redes' ? `<select data-dx="redes">${['Instagram','Facebook'].map(v => `<option ${dx.redes === v ? 'selected' : ''}>${v}</option>`).join('')}</select>` : ''}</span></div>` : ''}
      ${filas.map(([k, l]) => `<div class="dxrow ${dx.resp[k] === 'no' ? 'is-no' : ''}"><span>${esc(l)}</span>${seg(k, dx.resp[k])}</div>
        ${dx.resp[k] === 'no' && extra[k] ? `<div class="dxrow sub"><label for="x_${k}">${extra[k][1]}</label><input id="x_${k}" data-dx="${extra[k][0]}" value="${esc(dx[extra[k][0]])}" placeholder="${esc(extra[k][2])}"></div>` : ''}`).join('')}
      ${na ? `<p class="hint">${na === p.checks.length ? 'No tiene web: estas comprobaciones no aplican.' : 'Las comprobaciones de su web no aplican porque no tiene.'}</p>` : ''}
    </div>`;
  };
  return `<section class="sec dx" id="dx"><h2>Diagnóstico</h2>
    <p class="lead">Haz como si fueras un cliente, desde el móvil. Cada «No» es un fallo. Si no puedes nombrar un fallo real, todavía no le escribas.</p>
    <div class="f"><label for="dxBusq">Lo que buscaría un cliente</label><input id="dxBusq" data-dx="busqueda" value="${esc(dx.busqueda)}"></div>
    <div class="acts dxlinks">${Store.settings.placesKey ? '<button class="btn small primary" data-dxact="auto">Diagnóstico automático</button>' : ''}${links}</div>
    ${dx.auto ? `<p class="hint">Rellenado automáticamente el ${fmtDay(dx.auto.fecha)}: ${dx.auto.posicion ? `sale el ${dx.auto.posicion}.º de ${dx.auto.total}` : `no sale entre los ${dx.auto.total} primeros`}. Revisa las reseñas sin responder a mano: Google no da ese dato.</p>` : ''}
    <p class="hint">No hagas clic en sus anuncios: cada clic le cuesta dinero.</p>

    <h3>Síntomas</h3>
    <div class="dxsint">${SINTOMAS.map(([k, l, h]) => `<label><input type="checkbox" data-sint="${k}" ${dx.sintomas.includes(k) ? 'checked' : ''}><span><b>${esc(l)}</b><small>${esc(h)}</small></span></label>`).join('')}</div>

    <h3>Los primeros que salen</h3>
    <div class="fields">${[0,1,2].map(i => `<div class="f"><label for="dxc${i}">${i + 1}.º</label><input id="dxc${i}" data-comp="${i}" value="${esc(dx.comp[i])}" placeholder="Nombre del negocio"></div>`).join('')}
      <div class="f" style="grid-column:1/-1"><label for="dxTiene">Qué tiene el primero que él no</label><input id="dxTiene" data-dx="compTiene" value="${esc(dx.compTiene)}" placeholder="su propia web (o lo que hayas visto: fotos de obras, presupuesto online…)"></div></div>

    <h3>Las tres preguntas</h3>
    ${PREGUNTAS.map(pregunta).join('')}

    <h3>Sus tres fallos</h3>
    ${cands.length ? `<p class="lead">Marca los tres que más clientes le estén costando. El primero es el que va en el mensaje. Puedes cambiar los textos.</p>
      ${cands.map(f => `<div class="dxfallo ${picks.includes(f) ? 'on' : ''}">
        <label class="dxpick"><input type="checkbox" data-pick="${f}" ${picks.includes(f) ? 'checked' : ''}> <b>${picks.includes(f) ? (picks.indexOf(f) + 1) + '. ' : ''}${esc(FALLOS[f].nombre)}</b></label>
        ${picks.includes(f) ? `<div class="f"><label>Lo que he visto</label><textarea data-txt="${f}|visto" rows="2">${esc(texto(dx, f, 'visto'))}</textarea></div>
        <div class="f"><label>Lo que le cuesta</label><textarea data-txt="${f}|cuesta" rows="2">${esc(texto(dx, f, 'cuesta'))}</textarea></div>` : ''}
      </div>`).join('')}` : '<p class="hint">Todavía no hay fallos: contesta las preguntas de arriba.</p>'}

    <h3>La cuenta</h3>
    <div class="fields">
      <div class="f"><label for="dxValor">Lo que le deja un cliente nuevo (€)</label><input id="dxValor" type="number" min="0" step="100" data-dx="valorCliente" value="${esc(dx.valorCliente)}" placeholder="Pregúntaselo"></div>
      <div class="f"><label for="dxMes">Clientes nuevos más al mes</label><input id="dxMes" type="number" min="1" data-dx="clientesMes" value="${esc(dx.clientesMes)}"></div>
      <div class="f"><label for="dxPb">Opción básica (€)</label><input id="dxPb" type="number" min="0" step="10" data-dx="precioBasica" value="${esc(dx.precioBasica)}" placeholder="${Store.settings.precio}"></div>
      <div class="f"><label for="dxPr">Opción recomendada (€)</label><input id="dxPr" type="number" min="0" step="10" data-dx="precioRecomendada" value="${esc(dx.precioRecomendada)}" placeholder="Según lo que añadas"></div>
    </div>
    ${cuenta(dx) ? `<p class="dxcuenta">${esc(cuenta(dx))}</p>` : ''}
    <div class="acts" style="justify-content:flex-start;margin-top:16px">
      <button class="btn primary" data-dxact="msg" ${picks.length ? '' : 'disabled'}>Escribir mensaje</button>
      <button class="btn" data-dxact="receta" ${picks.length ? '' : 'disabled'}>Ver la receta</button>
    </div>
  </section>`;
}
function readDx(root, it){
  const dx = getDx(it);
  $$('[data-dx]', root).forEach(el => { dx[el.dataset.dx] = el.type === 'number' ? (el.value === '' ? '' : Number(el.value)) : el.value.trim(); });
  dx.sintomas = $$('[data-sint]', root).filter(c => c.checked).map(c => c.dataset.sint);
  $$('[data-comp]', root).forEach(el => dx.comp[Number(el.dataset.comp)] = el.value.trim());
  $$('[data-resp]:checked', root).forEach(el => dx.resp = { ...dx.resp, [el.dataset.resp]: el.value });
  const picks = $$('[data-pick]', root);
  if (dx.pickManual && picks.length) dx.elegidos = picks.filter(c => c.checked).map(c => c.dataset.pick);
  dx.textos = { ...(dx.textos || {}) };
  $$('[data-txt]', root).forEach(el => {
    const [f, campo] = el.dataset.txt.split('|');
    const sinPropio = { ...dx, textos: {} };
    const t = el.value.trim();
    dx.textos[f] = { ...(dx.textos[f] || {}) };
    if (t && t !== texto(sinPropio, f, campo)) dx.textos[f][campo] = t; else delete dx.textos[f][campo];
  });
  dx.fecha = isoDay();
  return dx;
}
function mountDx(it){
  const root = $('#dx'); if (!root) return;
  const save = rerender => {
    const prev = JSON.stringify(it.dx || null);
    it.dx = readDx(root, it);
    if (JSON.stringify(it.dx) === prev) return;
    Store.save(it);
    if (rerender){ const y = window.scrollY; root.outerHTML = dxSection(it); mountDx(it); window.scrollTo(0, y); }
  };
  root.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.pick && t.checked && $$('[data-pick]:checked', root).length > 3){ t.checked = false; return toast('Elige como mucho tres fallos.'); }
    if (t.dataset.pick){ it.dx = { ...getDx(it), pickManual: true }; }
    const structural = t.type === 'radio' || t.type === 'checkbox' || t.tagName === 'SELECT' || ['comp','valorCliente','clientesMes','compTiene','faltan','seg','resenas','busqueda'].includes(t.dataset.dx) || t.dataset.comp != null;
    save(structural && !(t.tagName === 'TEXTAREA'));
  });
  $$('[data-dxact]', root).forEach(b => b.onclick = () => {
    save(false);
    if (b.dataset.dxact === 'msg') return openWhatsApp(it, 'diagnostico');
    if (b.dataset.dxact === 'auto') return runAutoDx(it, b);
    openReceta(it);
  });
}
const busquedas = new Map();
async function buscarCache(q, paginas = 1){
  const k = norm(q) + '|' + paginas;
  if (!busquedas.has(k)) busquedas.set(k, await buscar(Store.settings.placesKey, q, paginas));
  return busquedas.get(k);
}
async function runAutoDx(it, btn){
  const dx = getDx(it);
  btn.disabled = true; btn.textContent = 'Buscando…';
  try{
    const lista = await buscarCache(dx.busqueda);
    let yo = encontrar(lista, it);
    if (!yo){
      const propia = await buscar(Store.settings.placesKey, `${it.nombre} ${it.ciudad || ''}`.trim());
      yo = encontrar(propia, it) || null;
      if (yo) yo = { ...yo, pos: 99 };
    }
    it.dx = autoDx(dx, yo, lista);
    if (yo && yo.pos === 99) it.dx.auto.posicion = null;
    log(it, 'Diagnóstico automático'); Store.save(it);
    const y = window.scrollY; $('#dx').outerHTML = dxSection(it); mountDx(it); window.scrollTo(0, y);
    toast(yo ? 'Diagnóstico rellenado. Revísalo antes de escribirle.' : 'No he encontrado su ficha en Google: revisa el nombre o el teléfono.');
  }catch(e){ toast(e.message); btn.disabled = false; btn.textContent = 'Diagnóstico automático'; }
}

/* ---------- Buscar negocios en Google ---------- */
function openFind(){
  const s = Store.settings;
  if (!s.placesKey){ view.tab = 'settings'; view.id = null; render(); return toast('Primero pega la clave de Google en Ajustes.'); }
  openDialog(`<div class="dlg-head"><h2>Buscar negocios</h2><p>Busca en Google como un cliente y te enseña solo los que no tienen web (o solo tienen redes), con móvil y buenas reseñas. Los que ya están en el panel no salen.</p></div>
    <div class="dlg-body">
      <div class="fields">
        <div class="f"><label for="bqSector">Qué busca el cliente</label><input id="bqSector" value="${esc(s.sector.toLowerCase())}"></div>
        <div class="f"><label for="bqCiudad">Ciudad</label><input id="bqCiudad" placeholder="Huelva"></div>
        <div class="f"><label for="bqMin">Valoración mínima</label><input id="bqMin" type="number" step="0.1" min="0" max="5" value="4.3"></div>
        <div class="f"><label for="bqRes">Reseñas mínimas</label><input id="bqRes" type="number" min="0" value="3"></div>
      </div>
      <p class="hint" style="margin-top:10px">Cada búsqueda revisa los 60 primeros resultados de Google. Fuera quedan cadenas, negocios cerrados y los que no tienen móvil.</p>
      <div id="bqOut"></div>
    </div>
    <div class="dlg-foot"><button class="btn" data-close>Cerrar</button><span class="acts"><button class="btn primary" id="bqGo">Buscar</button><button class="btn" id="bqAdd" disabled>Añadir</button></span></div>`, d => {
    let lista = [], cands = [], q = '';
    const go = async () => {
      const ciudad = $('#bqCiudad', d).value.trim(); if (!ciudad) return toast('Escribe la ciudad.');
      q = `${$('#bqSector', d).value.trim()} en ${ciudad}`;
      $('#bqGo', d).disabled = true; $('#bqOut', d).innerHTML = '<p class="hint" style="margin-top:14px">Buscando en Google…</p>';
      try{ lista = await buscarCache(q, 3); }catch(e){ $('#bqOut', d).innerHTML = `<div class="dup">${esc(e.message)}</div>`; $('#bqGo', d).disabled = false; return; }
      $('#bqGo', d).disabled = false;
      const min = Number($('#bqMin', d).value) || 0, minRes = Number($('#bqRes', d).value) || 0;
      cands = lista.filter(x => x.activo && !x.webReal && x.movil && x.valoracion >= min && x.resenas >= minRes && !findDuplicate({ telefono: x.telefono, nombre: x.nombre, ciudad: x.ciudad || ciudad }));
      const conWeb = lista.filter(x => x.webReal).length;
      $('#bqOut', d).innerHTML = `<p style="margin:14px 0 8px"><b>${cands.length} sin web</b> de ${lista.length} resultados (${conWeb} tienen web).</p>
        ${cands.length ? `<div class="bqlist">${cands.map((x, i) => `<label class="bqrow"><input type="checkbox" data-i="${i}" checked><span><b>${esc(x.nombre)}</b><small>${x.pos}.º · ${String(x.valoracion).replace('.', ',')} ★ · ${x.resenas} reseñas · ${esc(x.telefono)}${x.redes ? ' · solo redes' : ''}</small></span></label>`).join('')}</div>` : ''}`;
      const upd = () => { const n = $$('[data-i]:checked', d).length; $('#bqAdd', d).disabled = !n; $('#bqAdd', d).textContent = n ? `Añadir ${n}` : 'Añadir'; $('#bqAdd', d).classList.toggle('primary', !!n); $('#bqGo', d).classList.toggle('primary', !n); };
      $$('[data-i]', d).forEach(c => c.onchange = upd); upd();
    };
    $('#bqGo', d).onclick = go;
    $$('input', d).forEach(i => i.onkeydown = e => { if (e.key === 'Enter') go(); });
    $('#bqAdd', d).onclick = async () => {
      const ciudad = $('#bqCiudad', d).value.trim();
      const elegidos = $$('[data-i]:checked', d).map(c => cands[Number(c.dataset.i)]);
      for (const x of elegidos){
        const it = newItem({ nombre: x.nombre, telefono: x.telefono, ciudad: x.ciudad || ciudad, provincia: PROVINCIAS.find(p => norm(p) === norm(ciudad)) || '',
          maps: x.maps, web: x.redes ? x.web : '', webEstado: 'sin', valoracion: `${String(x.valoracion).replace('.', ',')} · ${x.resenas} reseñas`,
          notas: `Encontrado en Google buscando "${q}" (puesto ${x.pos}).` });
        log(it, 'Negocio añadido desde la búsqueda de Google');
        it.dx = autoDx({ ...getDx(it), busqueda: q }, x, lista);
        log(it, 'Diagnóstico automático');
        await Store.save(it);
      }
      closeDialog(); render(); toast(`${elegidos.length} negocios añadidos, con el diagnóstico ya rellenado`);
    };
  });
}

function openReceta(it){
  const dx = getDx(it), s = Store.settings;
  if (!completo(dx)) return toast('Primero haz el diagnóstico.');
  const text = receta(it, dx, s);
  openDialog(`<div class="dlg-head"><h2>Receta para ${esc(it.nombre)}</h2><p>Primero lo que hemos visto y la cuenta; el precio, siempre después. ${dx.valorCliente ? '' : '<b>Falta lo que le deja un cliente:</b> sin ese número no hay cuenta.'}</p></div>
    <div class="dlg-body"><div class="f"><label for="recText">Texto para WhatsApp</label><textarea id="recText" style="min-height:300px">${esc(text)}</textarea></div></div>
    <div class="dlg-foot"><span class="acts"><button class="btn" data-close>Cerrar</button><button class="btn" id="recPrint">Versión para imprimir o PDF</button></span><span class="acts"><button class="btn" id="recCopy">Copiar</button><button class="btn primary" id="recWa">Abrir WhatsApp</button></span></div>`, d => {
    $('#recCopy', d).onclick = async () => { try{ await navigator.clipboard.writeText($('#recText', d).value); toast('Receta copiada'); }catch(e){ toast('No se ha podido copiar'); } };
    $('#recPrint', d).onclick = () => { const url = URL.createObjectURL(new Blob([recetaHTML(it, dx, s)], { type: 'text/html' })); window.open(url, '_blank', 'noopener'); };
    $('#recWa', d).onclick = () => {
      if (phoneDigits(it.telefono).length < 9) return toast('Falta un teléfono válido en la ficha.');
      window.open(waLink(it.telefono, $('#recText', d).value), '_blank', 'noopener');
      log(it, 'Receta enviada'); it.proxSeguimiento = addDays(4); Store.save(it); closeDialog(); render(); toast('Apuntado');
    };
  });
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
    <li><h3>Elegir al paciente</h3><p>Negocios de ${esc(s.sector.toLowerCase())} sin web que muestren síntomas: acaban de abrir, tienen muchas reseñas pero no web, pagan anuncios, están contratando o su competencia sí tiene web. Fuera cadenas, franquicias y negocios en traspaso.</p></li>
    <li><h3>Diagnóstico (10 minutos)</h3><p>En la ficha, <b>Hacer diagnóstico</b>. Busca como un cliente con los botones preparados, apunta los primeros que salen y contesta las tres preguntas: ¿le encuentro?, ¿le entiendo?, ¿puedo contactarle? Cada «No» es un fallo. Elige los tres que más clientes le cuestan.</p></li>
    <li><h3>Explicar el diagnóstico</h3><p><b>Escribir mensaje</b>: lo que has visto, lo que le cuesta y una pregunta pequeña. Sin precios, sin enlaces y sin decir que haces webs. A primera hora o al final de la tarde.</p>
      <ul><li>Si a los 3 días no contesta, un único <b>seguimiento</b> ofreciéndole un audio.</li><li>A los ${s.diasSinRespuesta} días sin respuesta, se descarta. El «no» muchas veces es «ahora no»: vuelve en unos meses con un diagnóstico nuevo.</li></ul></li>
    <li><h3>Enseñar la demo</h3><p>Si dice que sí, prepara la demo arreglando sus tres fallos y envíala con <b>Enseñar la demo</b>, que le pregunta cuánto le deja una reforma.</p></li>
    <li><h3>La receta</h3><p>Con ese número, <b>Ver la receta</b>: lo que hemos visto, la cuenta y dos opciones (básica y recomendada). El precio siempre después de la cuenta. Si te pide rebaja, no bajes la recomendada: para eso está la básica.</p></li>
    <li><h3>Montar y entregar</h3><p>Cobra la mitad por adelantado, pide el material y ve marcando el <b>checklist de entrega</b>. Antes de publicar, apunta cuántas llamadas o mensajes le llegan al mes, para tener su caso con números.</p></li>
    <li><h3>Revisiones</h3><p>Una al mes con números. Después de un buen mes, pide una recomendación concreta y el testimonio.</p></li>
  </ol>
  <div class="rule"><b>Para no tener problemas:</b> cada mensaje nombra un fallo real que has visto tú. Un solo seguimiento, y si dice que no, no se insiste. No mandes muchos mensajes seguidos desde el mismo número para que WhatsApp no te lo bloquee.</div>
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
  <section class="sec"><h2>Google (búsqueda y diagnóstico automático)</h2>
    <p class="lead">Pega aquí la clave de la Places API (New). Solo funciona desde esta web.</p>
    <div class="fields"><div class="f" style="grid-column:1/-1"><label for="aKey">Clave de Google</label><input id="aKey" type="password" autocomplete="off" value="${esc(s.placesKey || '')}" placeholder="Pega la clave aquí"></div></div>
    <p class="hint" style="margin-top:8px">${s.placesKey ? 'Clave guardada.' : 'Sin clave: la búsqueda y el diagnóstico automático no funcionarán.'}</p>
  </section>
  <section class="sec"><h2>Plantillas de WhatsApp</h2>
    <p class="lead">Puedes usar estos huecos, que se rellenan solos con los datos de cada negocio:</p>
    <div class="ph">${PLACEHOLDERS.map(p => `<code>${p}</code>`).join('')}</div>
    <p class="hint" style="margin:-6px 0 14px">{visto} y {cuesta} salen del primer fallo del diagnóstico; {receta}, de todo el diagnóstico.</p>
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
      diasSinRespuesta: num('#aDias', 7), plantillas, placesKey: $('#aKey').value.trim() });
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
$('#findBtn').onclick = openFind;
$('#homeBtn').onclick = () => { view.tab = 'board'; view.id = null; render(); };
$$('.tabs button').forEach(b => b.onclick = () => { view.tab = b.dataset.tab; view.id = null; render(); });
$('#search').oninput = e => { view.q = e.target.value; renderBoard(); };
$('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') closeDialog(); });

if (LOCAL) onUser({ uid: 'local', email: 'Modo local (prueba)' });
else onAuthStateChanged(auth, onUser);
