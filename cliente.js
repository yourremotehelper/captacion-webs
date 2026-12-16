/* Página del cliente: propuesta, aceptación de condiciones y envío del material.
   Se abre con cliente.html?c=<código>. No hace falta cuenta. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getFirestore, doc, getDoc, updateDoc } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => { n = Number(n) || 0; const [e, d] = n.toFixed(2).split('.'); return e.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d === '00' ? '' : ',' + d); };
const LOCAL = location.hash === '#local';
const codigo = new URLSearchParams(location.search).get('c') || '';
let db, datos = null;
if (!LOCAL) db = getFirestore(initializeApp(firebaseConfig));

async function leer(){
  if (LOCAL) return (JSON.parse(localStorage.getItem('cw-clientes') || '{}'))[codigo] || null;
  const s = await getDoc(doc(db, 'clientes', codigo));
  return s.exists() ? s.data() : null;
}
async function guardar(cambios){
  cambios.actualizadoCliente = Date.now();
  if (LOCAL){ const all = JSON.parse(localStorage.getItem('cw-clientes') || '{}'); all[codigo] = { ...all[codigo], ...cambios }; localStorage.setItem('cw-clientes', JSON.stringify(all)); }
  else await updateDoc(doc(db, 'clientes', codigo), cambios);
  Object.assign(datos, cambios);
}

const CAMPOS = [
  ['nombreComercial', 'Nombre del negocio tal como queréis que aparezca', 'text', ''],
  ['servicios', 'Qué reformas hacéis', 'area', 'Baños, cocinas, reformas integrales, pintura…'],
  ['zonas', 'Pueblos y barrios donde trabajáis', 'text', ''],
  ['desde', 'Desde qué año trabajáis', 'text', ''],
  ['diferencia', 'Qué os diferencia de otras empresas', 'area', 'Plazos, garantía, trato, un solo interlocutor…'],
  ['horario', 'Horario de atención', 'text', ''],
  ['whatsapp', 'WhatsApp para recibir los presupuestos', 'tel', ''],
  ['email', 'Correo de contacto', 'email', ''],
  ['redes', 'Instagram, Facebook u otras redes', 'text', ''],
  ['fotosEnlace', 'Enlace a las fotos de vuestras obras y al logo', 'url', 'Google Drive, WeTransfer, Dropbox…'],
  ['notas', 'Algo más que debamos saber', 'area', '']
];

function render(){
  const o = datos.oferta || {}, a = datos.aceptacion, m = datos.material;
  const elegida = a?.opcion || 'recomendada';
  $('#app').innerHTML = `
  <header><h1>Propuesta de web para ${esc(datos.nombre)}</h1><p>Preparada por ${esc(o.firma || '')}${o.fecha ? ' · ' + esc(o.fecha) : ''}</p></header>
  <nav class="pasos" aria-label="Pasos">
    <a href="#propuesta" class="${a ? 'hecho' : ''}"><b>1. Revisa y acepta</b><small>${a ? 'Aceptada' : 'La propuesta y las condiciones'}</small></a>
    <a href="#material" class="${m ? 'hecho' : ''}"><b>2. Envíanos el material</b><small>${m ? 'Recibido' : 'Textos, fotos y datos'}</small></a>
  </nav>

  <section id="propuesta">
    <h2>Lo que hemos visto</h2>
    <p class="lead">Lo que hoy os está costando clientes.</p>
    <ol class="visto">${(o.visto || []).map(v => `<li><b>${esc(v.visto)}.</b>${esc(v.cuesta)}</li>`).join('')}</ol>
    ${o.cuenta ? `<h3>La cuenta</h3><p class="cuenta">${esc(o.cuenta)}</p>` : ''}

    <h3>Elige una opción</h3>
    <div class="ops" role="radiogroup">${(o.opciones || []).map(op => `
      <label class="op"><input type="radio" name="opcion" value="${op.id}" ${op.id === elegida ? 'checked' : ''} ${a ? 'disabled' : ''}>
        ${op.id === 'recomendada' ? '<span class="tag">La que recomendamos</span>' : ''}
        <h4>${esc(op.titulo)}</h4><div class="sub">${esc(op.sub)}</div>
        <ul>${op.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
        <div class="precio">${op.precio ? eur(op.precio) + ' €' : 'Precio a consultar'}${op.cuota ? ` <small>+ ${eur(op.cuota)} € al mes</small>` : ''}</div>
        ${o.descuento ? `<div class="sub">Ya descontados los ${esc(String(o.descuento).replace('.', ','))} € del diagnóstico</div>` : ''}
      </label>`).join('')}</div>

    <h3>Condiciones</h3>
    <div class="cond" tabindex="0">${esc(o.condiciones || '')}</div>

    ${a ? `<div class="ok">Aceptada por ${esc(a.nombre)} el ${esc(new Date(a.fecha).toLocaleDateString('es-ES'))}: ${esc((o.opciones || []).find(x => x.id === a.opcion)?.titulo || a.opcion)}.</div>
      <div class="pago">${esc(o.pago || 'Os enviaremos los datos de pago por WhatsApp.')}</div>` : `
    <h3>Aceptar la propuesta</h3>
    <div class="fields">
      <div class="f"><label for="aNombre">Nombre y apellidos</label><input id="aNombre" type="text" autocomplete="name"></div>
      <div class="f"><label for="aEmpresa">Empresa o autónomo, y NIF <small>(para la factura)</small></label><input id="aEmpresa" type="text"></div>
      <div class="f full"><label for="aDir">Dirección de facturación</label><input id="aDir" type="text" autocomplete="street-address"></div>
    </div>
    <label class="check"><input type="checkbox" id="aOk"> He leído las condiciones y acepto la propuesta con la opción elegida.</label>
    <div class="acts"><button class="btn primary" id="aceptar" disabled>Aceptar la propuesta</button></div>
    <div id="aMsg"></div>`}
  </section>

  <section id="material">
    <h2>Envíanos el material</h2>
    <p class="lead">Con esto montamos vuestra web. Rellena lo que puedas: lo que falte lo hablamos.</p>
    <div class="fields">${CAMPOS.map(([k, l, t, ph]) => `<div class="f ${t === 'area' || k === 'fotosEnlace' || k === 'nombreComercial' ? 'full' : ''}"><label for="m_${k}">${esc(l)}</label>${t === 'area'
      ? `<textarea id="m_${k}" data-m="${k}" placeholder="${esc(ph)}">${esc(m?.[k] || '')}</textarea>`
      : `<input id="m_${k}" data-m="${k}" type="${t}" placeholder="${esc(ph)}" value="${esc(m?.[k] || '')}">`}</div>`).join('')}
      <div class="f full"><label>Dominio</label><div class="radios">
        <label><input type="radio" name="dom" value="tengo" ${m?.dominio === 'tengo' ? 'checked' : ''}> Ya tenemos uno</label>
        <label><input type="radio" name="dom" value="necesito" ${m?.dominio === 'necesito' ? 'checked' : ''}> Necesitamos uno</label></div></div>
      <div class="f full"><label for="m_dominioNombre">Cuál tenéis, o cuál os gustaría</label><input id="m_dominioNombre" data-m="dominioNombre" type="text" placeholder="reformasejemplo.es" value="${esc(m?.dominioNombre || '')}"></div>
    </div>
    ${o.whatsapp ? `<p style="margin:16px 0 0">¿Las fotos y el logo los tenéis en el móvil? <a href="https://wa.me/${esc(o.whatsapp)}?text=${encodeURIComponent('Hola, os mando las fotos y el logo para la web de ' + datos.nombre)}" target="_blank" rel="noopener">Mandádnoslos por WhatsApp</a>.</p>` : ''}
    <div class="acts"><button class="btn primary" id="enviar">${m ? 'Guardar cambios' : 'Enviar el material'}</button></div>
    <div id="mMsg"></div>
  </section>
  <footer>${esc(o.firma || '')}</footer>`;

  const ok = $('#aOk'), ac = $('#aceptar');
  if (ok){
    const val = () => { ac.disabled = !(ok.checked && $('#aNombre').value.trim().length > 3); };
    ok.onchange = val; $('#aNombre').oninput = val;
    ac.onclick = async () => {
      ac.disabled = true;
      try{
        await guardar({ aceptacion: { nombre: $('#aNombre').value.trim(), empresa: $('#aEmpresa').value.trim(), direccion: $('#aDir').value.trim(),
          opcion: $('input[name=opcion]:checked')?.value || 'recomendada', fecha: Date.now() } });
        render(); location.hash = 'propuesta';
      }catch(e){ $('#aMsg').innerHTML = '<div class="err">No se ha podido guardar. Prueba otra vez en un momento.</div>'; ac.disabled = false; }
    };
  }
  $('#enviar').onclick = async () => {
    const mat = { ...(datos.material || {}) };
    $$('[data-m]').forEach(el => mat[el.dataset.m] = el.value.trim());
    mat.dominio = $('input[name=dom]:checked')?.value || '';
    mat.fecha = Date.now();
    $('#enviar').disabled = true;
    try{ await guardar({ material: mat }); render(); $('#mMsg').innerHTML = '<div class="ok">¡Recibido! Nos ponemos con ello.</div>'; $('#material').scrollIntoView({ block: 'start' }); }
    catch(e){ $('#mMsg').innerHTML = '<div class="err">No se ha podido enviar. Prueba otra vez en un momento.</div>'; $('#enviar').disabled = false; }
  };
}

(async () => {
  try{
    datos = codigo ? await leer() : null;
    if (!datos){ $('#app').innerHTML = '<p class="cargando">Este enlace no es válido o ha caducado. Pídenos uno nuevo por WhatsApp.</p>'; return; }
    document.title = `Propuesta de web · ${datos.nombre}`;
    render();
  }catch(e){ $('#app').innerHTML = '<p class="cargando">No se ha podido cargar la propuesta. Prueba otra vez en un momento.</p>'; }
})();
