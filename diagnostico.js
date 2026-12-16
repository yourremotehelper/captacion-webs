/* Diagnóstico de cada negocio, siguiendo el método del médico:
   síntomas → tres preguntas → tres fallos traducidos a dinero → mensaje → receta. */

export const SINTOMAS = [
  ['abierto', 'Acaba de abrir', 'Ficha nueva, pocas reseñas o cartel de próxima apertura'],
  ['resenas', 'Muchas reseñas y sin web', 'Tiene clientes, pero pierde a los que quieren ver más'],
  ['anuncios', 'Paga anuncios', 'Sale como «Patrocinado» o en el Centro de anuncios'],
  ['contrata', 'Está contratando', 'Ofertas de empleo en redes o portales'],
  ['competencia', 'Su competencia sí tiene web', 'Alguno de los tres primeros tiene web']
];

// Cada comprobación: si la respuesta es «No», aparece su fallo.
export const PREGUNTAS = [
  { id: 'encuentro', titulo: '¿Le encuentro?', ayuda: 'Busca lo que buscaría un cliente.', checks: [
    ['top', 'Aparece entre los primeros resultados', 'no_aparece'],
    ['ficha', 'Su ficha de Google tiene horario, fotos y teléfono', 'ficha_incompleta'],
    ['resp', 'Sus reseñas recientes tienen respuesta', 'resenas_sin_resp']
  ]},
  { id: 'entiendo', titulo: '¿Le entiendo?', ayuda: 'Entra en su web y cuenta cinco segundos.', web: true, checks: [
    ['claro', 'Se entiende qué hace y dónde está', 'no_entiende'],
    ['rapido', 'Carga rápido en el móvil', 'lenta'],
    ['paginas', 'Cada servicio tiene su página', 'todo_mezclado'],
    ['pruebas', 'Hay fotos reales, precios orientativos o reseñas', 'sin_pruebas']
  ]},
  { id: 'contacto', titulo: '¿Puedo contactarle?', ayuda: 'Intenta pedirle algo como lo haría un cliente.', checks: [
    ['boton', 'Hay un botón para llamar o escribir sin bajar', 'boton_escondido', true],
    ['tel', 'El teléfono se puede pulsar', 'tel_no_pulsable', true],
    ['fuera', 'Se puede pedir presupuesto fuera de horario', 'sin_fuera_horario'],
    ['form', 'El formulario pide pocos datos', 'formulario_largo', true]
  ]}
];

// Orden = prioridad para proponer los tres fallos.
// visto: encaja detrás de «He buscado "…" como lo haría un cliente, y …»
export const FALLOS = {
  no_aparece: { nombre: 'No aparece al buscar',
    visto: 'los primeros que salen son {comp}. Vosotros no aparecéis entre ellos',
    cuesta: 'Quien va a gastarse miles en una reforma pide presupuesto a los primeros que encuentra. Esos clientes ni siquiera saben que existís.',
    cura: 'Web preparada para salir cuando buscan «{busqueda}», enlazada a vuestra ficha de Google' },
  sin_web: { nombre: 'Sin web',
    visto: 'en vuestra ficha de Google no hay ninguna web: quien quiere ver vuestras obras antes de llamar no tiene dónde mirarlas',
    cuesta: 'En una reforma se gasta mucho dinero y casi nadie llama sin ver antes trabajos hechos. Esos clientes se van al siguiente que sí los enseña.',
    cura: 'Web con vuestras obras reales, una página por tipo de reforma y fotos de antes y después' },
  ficha_redes: { nombre: 'La ficha enlaza a redes',
    visto: 'vuestra ficha de Google lleva a {redes} en vez de a una web',
    cuesta: 'Quien quiere saber precios o pedir presupuesto aterriza en vuestras fotos y tiene que escribiros por privado. Muchos no lo hacen.',
    cura: 'Web propia enlazada desde la ficha, con vuestros trabajos y un botón para pedir presupuesto' },
  competencia_mejor: { nombre: 'La competencia lo hace mejor',
    visto: '{comp1} tiene {compTiene}, y vosotros no',
    cuesta: 'Cuando alguien os compara, se lo ponéis fácil para que le elija a él.',
    cura: 'Fotos de vuestras obras y presupuesto online, para que al compararos salgáis ganando' },
  sin_fuera_horario: { nombre: 'Sin presupuesto fuera de horario',
    visto: 'la única forma de pediros presupuesto es llamar en horario de trabajo',
    cuesta: 'Mucha gente mira estas cosas por la noche, desde el sofá. Si no puede pedir presupuesto en ese momento, se le olvida.',
    cura: 'Formulario de presupuesto y botón de WhatsApp que funcionan a cualquier hora' },
  ficha_incompleta: { nombre: 'Ficha de Google incompleta',
    visto: 'en vuestra ficha de Google no aparece {faltan}',
    cuesta: 'Quien os encuentra en Google no sabe si estáis abiertos ni cómo trabajáis, y llama al siguiente.',
    cura: 'Ficha de Google completa: horario, fotos de obras y servicios' },
  resenas_sin_resp: { nombre: 'Reseñas sin responder',
    visto: 'tenéis {resenas} reseñas en Google y las más recientes no tienen respuesta',
    cuesta: 'Quien os mira por primera vez piensa que no os importan vuestros clientes.',
    cura: 'Respuesta a las reseñas y las mejores, destacadas en la web' },
  boton_escondido: { nombre: 'Botón de contacto escondido',
    visto: 'desde el móvil, el botón para llamar o pedir presupuesto no se ve sin bajar',
    cuesta: 'Si no hay una forma rápida de llamaros o escribiros, la mayoría se va sin pediros nada.',
    cura: 'Botones de llamar y de WhatsApp siempre a la vista en el móvil' },
  tel_no_pulsable: { nombre: 'Teléfono que no se pulsa',
    visto: 'el teléfono de vuestra web no se puede pulsar para llamar',
    cuesta: 'Quien quiere llamar tiene que copiarlo a mano, y muchos no lo hacen.',
    cura: 'Teléfono que se pulsa para llamar desde el móvil' },
  lenta: { nombre: 'Web lenta',
    visto: 'vuestra web tarda {seg} segundos en cargar en el móvil',
    cuesta: 'Mucha gente no espera y vuelve a Google a buscar al siguiente.',
    cura: 'Web rápida en el móvil' },
  no_entiende: { nombre: 'No se entiende qué hace',
    visto: 'al entrar en vuestra web no queda claro en los primeros segundos qué hacéis ni dónde',
    cuesta: 'Quien no lo entiende rápido se va.',
    cura: 'Portada que deja claro en cinco segundos qué hacéis y en qué zona' },
  todo_mezclado: { nombre: 'Todo en una página',
    visto: 'en vuestra web todas las reformas están mezcladas en una sola página',
    cuesta: 'Quien busca una reforma de baño no encuentra nada que hable solo de eso, y sigue buscando.',
    cura: 'Una página por tipo de reforma: baños, cocinas, integrales…' },
  sin_pruebas: { nombre: 'Sin fotos reales ni reseñas',
    visto: 'en vuestra web no hay fotos de obras reales ni reseñas',
    cuesta: 'Sin ver trabajos hechos, cuesta mucho confiar una reforma de miles de euros.',
    cura: 'Galería de obras reales y vuestras reseñas de Google en la web' },
  formulario_largo: { nombre: 'Formulario eterno',
    visto: 'el formulario para pedir presupuesto pide muchos datos',
    cuesta: 'Cuantos más campos, menos gente lo termina.',
    cura: 'Formulario corto: nombre, teléfono y qué reforma necesitan' }
};
const PRIORIDAD = Object.keys(FALLOS);

export function tieneWeb(it){ return !!it.web && !/instagram|facebook|tiktok/i.test(it.web); }
export function numResenas(it){ const m = String(it.valoracion || '').match(/(\d+)\s*rese/); return m ? Number(m[1]) : ''; }

export function dxDefault(it){
  const redes = /instagram|facebook/i.test(it.web || '') || it.instagram;
  const web = tieneWeb(it);
  const dx = {
    busqueda: `${(it.sector || 'reformas').toLowerCase()} en ${it.ciudad || '[ciudad]'}`,
    sintomas: [], comp: ['', '', ''], compTiene: '', enlace: web ? 'web' : (redes ? 'redes' : 'nada'),
    redes: /facebook/i.test(it.web || '') ? 'Facebook' : 'Instagram', faltan: '', seg: '',
    resenas: numResenas(it), resp: {}, elegidos: [], textos: {}, valorCliente: '', clientesMes: 1,
    precioBasica: '', precioRecomendada: '', fecha: ''
  };
  if (!web){ PREGUNTAS.forEach(p => p.checks.forEach(([k, , , soloWeb]) => { if (p.web || soloWeb) dx.resp[k] = 'na'; })); dx.resp.fuera = 'no'; }
  if (Number(dx.resenas) >= 100 && !web) dx.sintomas.push('resenas');
  return dx;
}
export function getDx(it){ return { ...dxDefault(it), ...(it.dx || {}) }; }

// Fallos que salen de las respuestas, en orden de prioridad
export function candidatos(dx){
  const ids = new Set();
  PREGUNTAS.forEach(p => p.checks.forEach(([k, , f]) => { if (dx.resp[k] === 'no') ids.add(f); }));
  if (dx.enlace === 'nada') ids.add('sin_web');
  if (dx.enlace === 'redes') ids.add('ficha_redes');
  if (dx.sintomas.includes('competencia')) ids.add('competencia_mejor');
  return PRIORIDAD.filter(f => ids.has(f));
}
// Los tres elegidos (o los tres primeros si aún no ha elegido)
export function elegidos(dx){
  const c = candidatos(dx);
  const e = dx.pickManual ? (dx.elegidos || []).filter(f => c.includes(f)) : [];
  return (e.length ? e : c).slice(0, 3);
}

const lista = arr => { const a = arr.filter(Boolean); return a.length < 2 ? (a[0] || '[competidores]') : a.slice(0, -1).join(', ') + ' y ' + a.at(-1); };
export function rellenar(t, dx){
  const vars = {
    '{comp}': lista(dx.comp.slice(0, 2)), '{comp1}': dx.comp[0] || '[competidor]',
    '{compTiene}': dx.compTiene || 'su propia web', '{busqueda}': dx.busqueda,
    '{redes}': dx.redes || 'Instagram', '{faltan}': dx.faltan || 'el horario ni fotos de vuestras obras',
    '{seg}': dx.seg || '[X]', '{resenas}': dx.resenas || 'muchas'
  };
  return Object.entries(vars).reduce((s, [k, v]) => s.split(k).join(v), t || '');
}
export function texto(dx, f, campo){
  const own = dx.textos?.[f]?.[campo];
  return own != null && own !== '' ? own : rellenar(FALLOS[f][campo], dx);
}

export function completo(dx){ return elegidos(dx).length > 0; }

const eurN = n => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export function cuenta(dx){
  const v = Number(dx.valorCliente), n = Number(dx.clientesMes) || 1;
  if (!v) return '';
  return `Si un cliente nuevo os deja ${eurN(v)} € y esto os trae solo ${n === 1 ? 'uno' : n} más al mes, son ${eurN(v * n)} € al mes: ${eurN(v * n * 12)} € al año.`;
}

export function precios(dx, s){
  const desc = dx.pagoDiagnostico ? Number(s.precioDiagnostico) || 0 : 0;
  const pb = Number(dx.precioBasica || s.precio) || 0, pr = Number(dx.precioRecomendada) || 0;
  return { desc, pb: pb ? Math.round((pb - desc) * 100) / 100 : 0, pr: pr ? Math.round((pr - desc) * 100) / 100 : 0 };
}
const eur2 = n => Number.isInteger(n) ? eurN(n) : String(n.toFixed(2)).replace('.', ',');
export function receta(it, dx, s){
  const f = elegidos(dx), fecha = new Date().toLocaleDateString('es-ES');
  const { desc, pb, pr } = precios(dx, s);
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const lineas = [
    `Receta para ${it.nombre} · ${fecha}`, '',
    'Lo que hemos visto',
    ...f.map((x, i) => `${i + 1}. ${cap(texto(dx, x, 'visto'))}. ${texto(dx, x, 'cuesta')}`), ''
  ];
  const c = cuenta(dx); if (c) lineas.push('La cuenta', c, '');
  lineas.push('Opción básica: arregla lo más urgente', ...f.slice(0, 2).map(x => '• ' + texto(dx, x, 'cura')), `${eur2(pb)} €`, '');
  lineas.push('Opción recomendada: arregla los tres fallos', ...f.map(x => '• ' + texto(dx, x, 'cura')), '• Revisión mensual con informe',
    `${pr ? eur2(pr) + ' €' : '[precio]'} + ${eurN(it.cuota || s.cuota)} € al mes`);
  if (desc) lineas.push('', `Los dos precios ya tienen descontados los ${eur2(desc)} € del diagnóstico.`);
  return lineas.join('\n');
}

export function recetaHTML(it, dx, s){
  const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const f = elegidos(dx), { desc, pb, pr } = precios(dx, s), c = cuenta(dx);
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Receta · ${esc(it.nombre)}</title>
<style>
body{font:15px/1.55 "Public Sans",system-ui,sans-serif;color:#152C44;max-width:720px;margin:40px auto;padding:0 24px}
h1{font-size:26px;margin:0}.sub{color:#51657A;margin:4px 0 28px}
h2{font-size:15px;margin:28px 0 10px;padding-bottom:6px;border-bottom:2px solid #152C44}
ol{padding-left:20px}li{margin:0 0 10px}li b{display:block}
.cuenta{background:#E2F1E9;border-radius:8px;padding:14px 16px;font-weight:600}
.ops{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:10px}
.op{border:1px solid #D5DFE9;border-radius:10px;padding:16px}.op.rec{border:2px solid #1D6457}
.op h3{margin:0 0 2px;font-size:16px}.op small{color:#51657A}.op ul{padding-left:18px;margin:12px 0}
.precio{font-size:20px;font-weight:700}.tag{display:inline-block;background:#1D6457;color:#fff;font-size:12px;border-radius:4px;padding:2px 8px;margin-bottom:8px}
.firma{margin-top:36px;color:#51657A}button{margin-top:24px;padding:8px 14px;border-radius:8px;border:1px solid #D5DFE9;background:#fff;cursor:pointer}
@media print{button{display:none}body{margin:0 auto}}@media(max-width:560px){.ops{grid-template-columns:1fr}}
</style></head><body>
<h1>Receta para ${esc(it.nombre)}</h1><p class="sub">${esc(new Date().toLocaleDateString('es-ES', { day:'numeric', month:'long', year:'numeric' }))}</p>
<h2>Lo que hemos visto</h2><ol>${f.map(x => `<li><b>${esc(cap(texto(dx, x, 'visto')))}.</b>${esc(texto(dx, x, 'cuesta'))}</li>`).join('')}</ol>
${c ? `<h2>La cuenta</h2><p class="cuenta">${esc(c)}</p>` : ''}
<h2>Las dos opciones</h2><div class="ops">
<div class="op"><h3>Opción básica</h3><small>Arregla lo más urgente</small><ul>${f.slice(0, 2).map(x => `<li>${esc(texto(dx, x, 'cura'))}</li>`).join('')}</ul><div class="precio">${esc(eur2(pb))} €</div></div>
<div class="op rec"><span class="tag">La que recomendamos</span><h3>Opción recomendada</h3><small>Arregla los tres fallos</small><ul>${f.map(x => `<li>${esc(texto(dx, x, 'cura'))}</li>`).join('')}<li>Revisión mensual con informe</li></ul><div class="precio">${pr ? esc(eur2(pr)) + ' €' : '[precio]'} <small>+ ${esc(eurN(it.cuota || s.cuota))} € al mes</small></div></div>
</div>
${desc ? `<p class="sub">Los dos precios ya tienen descontados los ${esc(eur2(desc))} € del diagnóstico.</p>` : ''}
<p class="firma">${esc(s.tuNombre || '')}</p>
<button onclick="print()">Imprimir o guardar en PDF</button>
</body></html>`;
}

export function oferta(it, dx, s){
  const f = elegidos(dx), { desc, pb, pr } = precios(dx, s);
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const cuota = Number(it.cuota || s.cuota) || 0;
  return {
    fecha: new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }),
    firma: s.marca || s.tuNombre || '', whatsapp: String(s.telefonoContacto || '').replace(/\D/g, '').replace(/^(?=[67]\d{8}$)/, '34'),
    visto: f.map(x => ({ visto: cap(texto(dx, x, 'visto')), cuesta: texto(dx, x, 'cuesta') })),
    cuenta: cuenta(dx), descuento: desc || 0,
    opciones: [
      { id: 'basica', titulo: 'Opción básica', sub: 'Arregla lo más urgente', items: f.slice(0, 2).map(x => texto(dx, x, 'cura')), precio: pb, cuota: 0 },
      { id: 'recomendada', titulo: 'Opción recomendada', sub: 'Arregla los tres fallos', items: [...f.map(x => texto(dx, x, 'cura')), 'Revisión mensual con informe'], precio: pr, cuota }
    ],
    condiciones: String(s.condiciones || '').split('{cuota}').join(String(cuota)),
    pago: s.datosPago || ''
  };
}
