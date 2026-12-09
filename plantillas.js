// Plantillas de webs para empresas de reformas.
// renderSite(datos, { demo }) devuelve el HTML completo de la web, listo para publicar.

export const SERVICIOS = [
  ['integral', 'Reforma integral', 'Vivienda completa: distribución, instalaciones y acabados.'],
  ['banos', 'Baños', 'Cambio de bañera por plato de ducha, alicatado, sanitarios y muebles.'],
  ['cocinas', 'Cocinas', 'Muebles, encimeras, alicatado e instalaciones de agua y luz.'],
  ['albanileria', 'Albañilería', 'Tabiques, regolas, solados y pequeñas obras.'],
  ['pintura', 'Pintura', 'Interior y exterior, alisado de paredes y eliminación de gotelé.'],
  ['pladur', 'Pladur', 'Tabiques, falsos techos y armarios empotrados.'],
  ['suelos', 'Suelos', 'Tarima, porcelánico, microcemento y nivelado.'],
  ['fontaneria', 'Fontanería', 'Tuberías, desagües, calentadores y reparación de fugas.'],
  ['electricidad', 'Electricidad', 'Cuadros, cableado nuevo, puntos de luz e iluminación LED.'],
  ['carpinteria', 'Puertas y ventanas', 'Carpintería interior, ventanas de aluminio o PVC y armarios.'],
  ['fachadas', 'Fachadas y tejados', 'Impermeabilización, goteras, revestimientos y rehabilitación.'],
  ['locales', 'Locales y oficinas', 'Adecuación de locales comerciales y oficinas.']
];

export const ESTILOS = [
  { id: 'plano', nombre: 'Plano', desc: 'Técnico y preciso, con cotas como en un plano. Para empresas serias o de obra grande.' },
  { id: 'azulejo', nombre: 'Azulejo', desc: 'Cálido y cercano, con un motivo de baldosa hidráulica. Para negocios familiares, baños y cocinas.' },
  { id: 'obra', nombre: 'Antes y después', desc: 'Directo y visual, con comparador de fotos de antes y después. Para quien tiene buenas fotos de trabajos.' }
];

export const DATOS_VACIOS = {
  estilo: 'plano', nombre: '', eslogan: '', intro: '', ciudad: '', provincia: '', zonas: '',
  telefono: '', whatsapp: '', email: '', direccion: '', horario: '', desde: '',
  servicios: ['integral', 'banos', 'cocinas', 'albanileria'], serviciosExtra: '',
  fotos: [], antes: '', despues: '', valoracion: '', numResenas: '', resenas: [],
  mostrarProceso: true, mostrarMapa: true, tuNombre: 'Paula'
};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const digits = p => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.length === 9) d = '34' + d; return d; };
const telFmt = p => { const d = String(p || '').replace(/\D/g, '').replace(/^34(?=\d{9}$)/, ''); return d.length === 9 ? `${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 7)} ${d.slice(7)}` : String(p || ''); };

function contenido(d){
  const serv = SERVICIOS.filter(([id]) => (d.servicios || []).includes(id)).map(([, t, x]) => ({ t, x }));
  String(d.serviciosExtra || '').split('\n').map(s => s.trim()).filter(Boolean).forEach(line => {
    const [t, ...rest] = line.split(':'); const x = rest.join(':').trim(); serv.push({ t: t.trim(), x: x.charAt(0).toUpperCase() + x.slice(1) });
  });
  const zonas = String(d.zonas || '').split(/[,\n]/).map(s => s.trim()).filter(Boolean);
  const wa = digits(d.whatsapp || d.telefono);
  const tel = digits(d.telefono);
  const rating = parseFloat(String(d.valoracion || '').replace(',', '.'));
  const fotos = (d.fotos || []).filter(f => f && f.src);
  const anios = d.desde && /^\d{4}$/.test(String(d.desde)) ? new Date().getFullYear() - Number(d.desde) : 0;
  const ciudad = d.ciudad || '';
  return {
    nombre: d.nombre || 'Tu empresa de reformas',
    eslogan: d.eslogan || (ciudad ? `Reformas en ${ciudad.replace(/ de la Plana$/,'')}` : 'Reformas de viviendas y locales'),
    intro: d.intro || `Reformamos baños, cocinas y viviendas completas${ciudad ? ` en ${ciudad}` : ''}. Vamos a verlo, te damos el presupuesto por escrito y nos encargamos de toda la obra.`,
    ciudad, serv, zonas, wa, tel, telTxt: telFmt(d.telefono), email: d.email, direccion: d.direccion, horario: d.horario,
    rating: rating > 0 ? rating : 0, num: parseInt(d.numResenas, 10) || 0,
    resenas: (d.resenas || []).filter(r => r && r.texto && r.texto.trim()), fotos,
    antes: d.antes, despues: d.despues, anios, desde: d.desde, proceso: d.mostrarProceso !== false,
    mapa: d.mostrarMapa !== false && String(d.direccion || '').trim() ? `${d.direccion}${d.ciudad && !String(d.direccion).toLowerCase().includes(d.ciudad.toLowerCase()) ? ', ' + d.ciudad : ''}` : ''
  };
}

const waHref = (c, txt) => c.wa ? `https://wa.me/${c.wa}?text=${encodeURIComponent(txt || `Hola, os escribo desde vuestra web. Quería pedir presupuesto para una reforma.`)}` : '#contacto';
const stars = r => '★★★★★'.slice(0, Math.round(r)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(r));
const ratingTxt = c => c.rating ? `${c.rating.toFixed(1).replace('.', ',')} de 5 en Google${c.num ? ` (${c.num} reseñas)` : ''}` : '';

const ICON_WA = '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.1.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z"/></svg>';
const ICON_TEL = '<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18"><path fill="currentColor" d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z"/></svg>';

/* ---------- Secciones comunes ---------- */
function secServicios(c, titulo){
  if (!c.serv.length) return '';
  return `<section class="sec servicios" id="servicios"><div class="in">
    <h2>${esc(titulo || 'Qué hacemos')}</h2>
    <ul class="serv-list">${c.serv.map(s => `<li><h3>${esc(s.t)}</h3>${s.x ? `<p>${esc(s.x)}</p>` : ''}</li>`).join('')}</ul>
  </div></section>`;
}
function secTrabajos(c, titulo, placeholder){
  // la primera foto ya sale en la portada: si hay suficientes, no se repite en la galería
  const lista = c.fotos.length >= 4 ? c.fotos.slice(1) : c.fotos;
  const fotos = lista.length ? lista : null;
  return `<section class="sec trabajos" id="trabajos"><div class="in">
    <h2>${esc(titulo || 'Trabajos recientes')}</h2>
    ${fotos ? `<div class="galeria">${fotos.map((f, i) => `<figure class="${i === 0 && fotos.length > 2 ? 'grande' : ''}"><img src="${esc(f.src)}" alt="${esc(f.pie || 'Trabajo de ' + c.nombre)}" loading="lazy">${f.pie ? `<figcaption>${esc(f.pie)}</figcaption>` : ''}</figure>`).join('')}</div>`
      : `<div class="galeria vacia">${[0, 1, 2].map(() => `<figure>${placeholder}</figure>`).join('')}</div><p class="nota">Aquí irán las fotos de vuestros trabajos.</p>`}
  </div></section>`;
}
function secProceso(c){
  if (!c.proceso) return '';
  const pasos = [
    ['Visita', 'Vamos a ver el espacio, tomamos medidas y escuchamos lo que quieres.'],
    ['Presupuesto', 'Te lo enviamos por escrito y detallado, partida por partida.'],
    ['Obra', 'Acordamos fechas y te mantenemos al día mientras trabajamos.'],
    ['Entrega', 'Revisamos juntos el resultado y dejamos todo limpio.']
  ];
  return `<section class="sec proceso" id="proceso"><div class="in">
    <h2>Cómo trabajamos</h2>
    <ol class="pasos">${pasos.map(([t, x]) => `<li><h3>${t}</h3><p>${x}</p></li>`).join('')}</ol>
  </div></section>`;
}
function secResenas(c){
  if (!c.rating && !c.resenas.length) return '';
  return `<section class="sec resenas" id="opiniones"><div class="in">
    <h2>Lo que dicen nuestros clientes</h2>
    ${c.rating ? `<p class="nota-google"><span class="estrellas" aria-hidden="true">${stars(c.rating)}</span> ${esc(ratingTxt(c))}</p>` : ''}
    ${c.resenas.length ? `<div class="citas">${c.resenas.slice(0, 3).map(r => `<blockquote><p>${esc(r.texto)}</p>${r.autor ? `<footer>${esc(r.autor)}</footer>` : ''}</blockquote>`).join('')}</div>` : ''}
  </div></section>`;
}
function secContacto(c){
  return `<section class="sec contacto" id="contacto"><div class="in contacto-grid">
    <div>
      <h2>Pide tu presupuesto</h2>
      <p class="lead">Cuéntanos qué quieres reformar y te contestamos lo antes posible.</p>
      <ul class="datos">
        ${c.tel ? `<li><span>Teléfono</span><a href="tel:+${c.tel}">${esc(c.telTxt)}</a></li>` : ''}
        ${c.email ? `<li><span>Correo</span><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></li>` : ''}
        ${c.direccion ? `<li><span>Dirección</span>${esc(c.direccion)}</li>` : ''}
        ${c.horario ? `<li><span>Horario</span>${esc(c.horario)}</li>` : ''}
        ${c.zonas.length ? `<li><span>Trabajamos en</span>${esc(c.zonas.join(', '))}</li>` : ''}
      </ul>
    </div>
    <form class="form" id="formPresupuesto">
      <label>Tu nombre<input name="nombre" autocomplete="name" required></label>
      <label>Qué quieres reformar<textarea name="mensaje" rows="4" required placeholder="Por ejemplo: cambiar la bañera por un plato de ducha en un baño de unos 5 m²"></textarea></label>
      <button class="btn primario" type="submit">${ICON_WA} Enviar por WhatsApp</button>
      <p class="mini">Se abrirá WhatsApp con tu mensaje ya escrito.</p>
    </form>
  </div>${c.mapa ? `<div class="in mapa"><iframe title="Mapa: ${esc(c.nombre)}" src="https://www.google.com/maps?q=${encodeURIComponent(c.mapa)}&output=embed&hl=es" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.mapa)}" target="_blank" rel="noopener">Cómo llegar</a></div>` : ''}</section>`;
}
function pie(c){
  return `<footer class="pie"><div class="in">
    <p><strong>${esc(c.nombre)}</strong>${c.ciudad ? `, reformas en ${esc(c.ciudad)}` : ''}.</p>
    <p class="legal"><a href="#" data-legal>Aviso legal</a> <a href="#" data-legal>Privacidad</a> <a href="#" data-legal>Cookies</a></p>
  </div></footer>`;
}
function flotante(c){
  return c.wa ? `<a class="wa-flotante" href="${waHref(c)}" target="_blank" rel="noopener" aria-label="Escribir por WhatsApp">${ICON_WA}</a>` : '';
}
function bannerDemo(d, c){
  return `<div class="demo-bar" role="note">Propuesta de web para ${esc(c.nombre)}, preparada por ${esc(d.tuNombre || 'Paula')}. Textos, fotos y colores se pueden cambiar.</div>`;
}
const SCRIPT = c => `<script>
(function(){
  var f=document.getElementById('formPresupuesto');
  if(f) f.addEventListener('submit',function(e){e.preventDefault();var n=f.nombre.value.trim(),m=f.mensaje.value.trim();
    var t='Hola, soy '+n+'. Os escribo desde vuestra web para pedir presupuesto: '+m;
    ${c.wa ? `window.open('https://wa.me/${c.wa}?text='+encodeURIComponent(t),'_blank');` : `alert('Añade un teléfono de WhatsApp en el generador.');`}});
  var ba=document.querySelector('.ba');
  if(ba){var r=ba.querySelector('input');var set=function(){ba.style.setProperty('--pos',r.value+'%');};r.addEventListener('input',set);set();}
})();
</script>`;

/* ---------- Estilo: Plano ---------- */
const plano = {
  fonts: 'family=Archivo:wdth,wght@75..125,400..800',
  css: `
:root{--radio:2px;--papel:#F3F6F6;--tinta:#16283A;--linea:#2D6A99;--suave:#5B6B79;--regla:#C7D3DB;--blanco:#FFFFFF}
body{font-family:Archivo,system-ui,sans-serif;background:var(--papel);color:var(--tinta)}
h1,h2,h3{font-stretch:112%;letter-spacing:-.015em}
.cab{background:var(--papel);border-bottom:1px solid var(--regla)}
.marca{font-weight:800;font-stretch:118%;font-size:1.15rem}
.btn{border-radius:2px}
.btn.primario{background:var(--tinta);color:#fff}
.btn.secundario{border:1.5px solid var(--tinta);color:var(--tinta)}
.hero{background-image:linear-gradient(var(--regla) 1px,transparent 1px),linear-gradient(90deg,var(--regla) 1px,transparent 1px);background-size:32px 32px;background-position:-1px -1px;border-bottom:1px solid var(--regla)}
.hero .in{display:grid;grid-template-columns:1.05fr 1fr;gap:clamp(28px,5vw,72px);align-items:center;padding:clamp(48px,8vw,104px) 0}
.hero h1{font-size:clamp(2.3rem,5.2vw,4.1rem);line-height:1.02;font-weight:800;margin:0 0 20px}
.hero .sub{font-size:1.12rem;color:var(--suave);max-width:46ch;margin:0 0 28px;line-height:1.55}
.hero .acc{display:flex;gap:12px;flex-wrap:wrap}
.hero .nota-hero{margin-top:22px;font-size:.95rem;color:var(--suave)}
.hero .nota-hero b{color:var(--tinta)}
.lamina{position:relative;padding:34px 0 0 34px}
.lamina .marco{background:var(--blanco);padding:10px;border:1px solid var(--regla);box-shadow:0 18px 40px -24px rgba(22,40,58,.45)}
.lamina .marco img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover}
.lamina .marco .ph{width:100%;aspect-ratio:4/3}
.cota{position:absolute;color:var(--linea);font-size:.78rem;font-weight:600;font-stretch:100%}
.cota.h{top:0;left:34px;right:0;height:22px;border-left:1.5px solid currentColor;border-right:1.5px solid currentColor}
.cota.h::before{content:"";position:absolute;left:0;right:0;top:11px;border-top:1.5px solid currentColor}
.cota.h span{position:absolute;left:50%;top:2px;transform:translateX(-50%);background:var(--papel);padding:0 8px;white-space:nowrap}
.cota.v{left:0;top:34px;bottom:0;width:22px;border-top:1.5px solid currentColor;border-bottom:1.5px solid currentColor}
.cota.v::before{content:"";position:absolute;top:0;bottom:0;left:11px;border-left:1.5px solid currentColor}
.cota.v span{position:absolute;top:50%;left:11px;transform:translate(-50%,-50%) rotate(-90deg);background:var(--papel);padding:0 8px;white-space:nowrap}
.ph{background:repeating-linear-gradient(45deg,transparent 0 10px,rgba(45,106,153,.08) 10px 11px),var(--blanco);display:grid;place-items:center;color:var(--linea);font-size:.85rem}
.sec{border-bottom:1px solid var(--regla)}
.sec h2{font-size:clamp(1.7rem,3.2vw,2.4rem);font-weight:750;margin:0 0 32px}
.serv-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));border-top:1.5px solid var(--tinta)}
.serv-list li{padding:20px 22px 22px 0;border-bottom:1px solid var(--regla)}
.serv-list h3{font-size:1.15rem;margin:0 0 6px;font-weight:700}
.serv-list p{margin:0;color:var(--suave)}
.galeria figure{background:var(--blanco);padding:8px;border:1px solid var(--regla)}
.galeria figcaption{font-size:.88rem;color:var(--suave);padding:8px 2px 2px}
.pasos{counter-reset:p;display:grid;grid-template-columns:repeat(4,1fr);gap:0;border-top:1.5px solid var(--tinta)}
.pasos li{counter-increment:p;padding:22px 22px 0 0;position:relative}
.pasos li::before{content:counter(p);display:block;font-size:2.6rem;font-weight:300;font-stretch:75%;color:var(--linea);line-height:1;margin-bottom:10px}
.pasos h3{margin:0 0 6px;font-size:1.1rem}
.pasos p{margin:0;color:var(--suave)}
.estrellas{color:var(--linea);letter-spacing:2px}
.citas blockquote{background:var(--blanco);border-left:3px solid var(--linea);padding:20px 22px}
.contacto{background:var(--tinta);color:#fff;border:0}
.contacto .lead,.contacto .datos span{color:#A9BCCB}
.contacto .datos a{color:#fff}
.form{background:var(--blanco);color:var(--tinta);padding:26px;border-radius:2px}
.form input,.form textarea{border:1px solid var(--regla);border-radius:2px;background:var(--papel)}
.pie{background:var(--tinta);color:#A9BCCB;border-top:1px solid #2B4258}
.pie a{color:#A9BCCB}
@media (max-width:820px){.hero .in{grid-template-columns:1fr}.pasos{grid-template-columns:1fr 1fr;row-gap:26px}}
@media (max-width:520px){.pasos{grid-template-columns:1fr}.lamina{padding:28px 0 0 28px}.cota.h{left:28px}.cota.v{top:28px}}
`,
  hero(d, c){
    const foto = c.fotos[0];
    const etiquetaH = c.ciudad || 'Reformas';
    const etiquetaV = c.anios > 0 ? `${c.anios} años de oficio` : (c.rating ? `${c.rating.toFixed(1).replace('.', ',')} en Google` : (c.zonas.length ? `${c.zonas.length + 1} localidades` : 'Reformas y obras'));
    return `<section class="hero"><div class="in">
      <div>
        <h1>${esc(c.eslogan)}</h1>
        <p class="sub">${esc(c.intro)}</p>
        <div class="acc"><a class="btn primario" href="${waHref(c)}" target="_blank" rel="noopener">${ICON_WA} Pedir presupuesto</a>${c.tel ? `<a class="btn secundario" href="tel:+${c.tel}">${ICON_TEL} ${esc(c.telTxt)}</a>` : ''}</div>
        ${c.rating ? `<p class="nota-hero"><b>${c.rating.toFixed(1).replace('.', ',')}</b> de 5 en Google${c.num ? `, con ${c.num} reseñas` : ''}</p>` : ''}
      </div>
      <div class="lamina">
        <div class="cota h"><span>${esc(etiquetaH)}</span></div>
        <div class="cota v"><span>${esc(etiquetaV)}</span></div>
        <div class="marco">${foto ? `<img src="${esc(foto.src)}" alt="${esc(foto.pie || 'Reforma de ' + c.nombre)}">` : `<div class="ph">Foto de un trabajo</div>`}</div>
      </div>
    </div></section>`;
  },
  placeholder: '<div class="ph" style="aspect-ratio:4/3">Foto</div>'
};

/* ---------- Estilo: Azulejo ---------- */
const TILE = (a, b, bg) => `background-color:${bg};background-image:radial-gradient(circle at 50% 50%,${a} 0 18%,transparent 19%),radial-gradient(circle at 0 0,${b} 0 30%,transparent 31%),radial-gradient(circle at 100% 0,${b} 0 30%,transparent 31%),radial-gradient(circle at 0 100%,${b} 0 30%,transparent 31%),radial-gradient(circle at 100% 100%,${b} 0 30%,transparent 31%),conic-gradient(from 45deg at 50% 50%,transparent 0 25%,${a}22 0 50%,transparent 0 75%,${a}22 0);background-size:64px 64px`;
const azulejo = {
  fonts: 'family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Figtree:wght@400;500;600',
  css: `
:root{--radio:18px;--verde:#1E5A4E;--verde-2:#2D7766;--ocre:#C99528;--tinta:#1C2321;--gris:#5F6967;--junta:#E2E8E5;--fondo:#FFFFFF;--suave:#F1F5F3}
body{font-family:Figtree,system-ui,sans-serif;background:var(--fondo);color:var(--tinta)}
h1,h2,h3,.marca{font-family:"Bricolage Grotesque",Figtree,sans-serif}
.cab{background:var(--fondo)}
.marca{font-weight:800;font-size:1.2rem;color:var(--verde)}
.btn{border-radius:999px}
.btn.primario{background:var(--verde);color:#fff}
.btn.secundario{background:var(--suave);color:var(--verde)}
.hero .in{display:grid;grid-template-columns:1.1fr .9fr;gap:clamp(24px,4vw,56px);align-items:stretch;padding:clamp(28px,5vw,56px) 0 clamp(40px,7vw,80px)}
.hero .texto{align-self:center}
.hero h1{font-size:clamp(2.4rem,5.6vw,4.4rem);line-height:1;font-weight:800;margin:0 0 20px;color:var(--verde);font-variation-settings:"opsz" 96}
.hero .sub{font-size:1.15rem;color:var(--gris);max-width:44ch;margin:0 0 28px;line-height:1.6}
.hero .acc{display:flex;gap:10px;flex-wrap:wrap}
.panel-azulejo{border-radius:28px;overflow:hidden;position:relative;min-height:380px;${TILE('#C99528', '#1E5A4E', '#F6F2E6')}}
.panel-azulejo img{position:absolute;inset:22px;width:calc(100% - 44px);height:calc(100% - 44px);object-fit:cover;border-radius:16px}
.sello{position:absolute;left:22px;bottom:22px;background:#fff;border-radius:16px;padding:12px 16px;box-shadow:0 10px 30px -12px rgba(28,35,33,.4);font-size:.95rem;line-height:1.3}
.sello b{display:block;font-family:"Bricolage Grotesque";font-size:1.5rem;color:var(--verde)}
.ph{${TILE('#C99528', '#1E5A4E', '#F6F2E6')};border-radius:16px}
.sec h2{font-size:clamp(1.8rem,3.6vw,2.7rem);font-weight:750;margin:0 0 30px;color:var(--verde)}
.servicios{background:var(--suave)}
.serv-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px}
.serv-list li{background:#fff;border-radius:18px;padding:22px 22px 22px 70px;position:relative}
.serv-list li::before{content:"";position:absolute;left:22px;top:24px;width:30px;height:30px;border-radius:7px;${TILE('#C99528', '#1E5A4E', '#F6F2E6').replace('64px 64px', '30px 30px')}}
.serv-list h3{margin:0 0 4px;font-size:1.15rem}
.serv-list p{margin:0;color:var(--gris)}
.galeria figure{border-radius:18px;overflow:hidden;background:var(--suave)}
.galeria figcaption{font-size:.9rem;color:var(--gris);padding:10px 14px}
.pasos{counter-reset:p;display:grid;grid-template-columns:repeat(4,1fr);gap:22px}
.pasos li{counter-increment:p}
.pasos li::before{content:counter(p);display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--ocre);color:#fff;font-family:"Bricolage Grotesque";font-weight:800;font-size:1.2rem;margin-bottom:14px}
.pasos h3{margin:0 0 6px;font-size:1.15rem}
.pasos p{margin:0;color:var(--gris)}
.estrellas{color:var(--ocre);letter-spacing:2px}
.citas blockquote{background:var(--suave);border-radius:18px;padding:22px 24px}
.contacto{background:var(--verde);color:#fff}
.contacto h2{color:#fff}
.contacto .lead,.contacto .datos span{color:#BFD8D0}
.contacto .datos a{color:#fff}
.form{background:#fff;color:var(--tinta);padding:26px;border-radius:22px}
.form input,.form textarea{border:1.5px solid var(--junta);border-radius:12px;background:#fff}
.form .btn.primario{background:var(--verde)}
.pie{background:#16443B;color:#BFD8D0}
.pie a{color:#BFD8D0}
@media (max-width:820px){.hero .in{grid-template-columns:1fr}.panel-azulejo{min-height:300px}.pasos{grid-template-columns:1fr 1fr}}
@media (max-width:520px){.pasos{grid-template-columns:1fr}}
`,
  hero(d, c){
    const foto = c.fotos[0];
    return `<section class="hero"><div class="in">
      <div class="texto">
        <h1>${esc(c.eslogan)}</h1>
        <p class="sub">${esc(c.intro)}</p>
        <div class="acc"><a class="btn primario" href="${waHref(c)}" target="_blank" rel="noopener">${ICON_WA} Pedir presupuesto</a>${c.tel ? `<a class="btn secundario" href="tel:+${c.tel}">${ICON_TEL} Llamar</a>` : ''}</div>
      </div>
      <div class="panel-azulejo">${foto ? `<img src="${esc(foto.src)}" alt="${esc(foto.pie || 'Reforma de ' + c.nombre)}">` : ''}
        ${c.rating ? `<div class="sello"><b>${c.rating.toFixed(1).replace('.', ',')} ★</b>${c.num ? `${c.num} reseñas en Google` : 'en Google'}</div>` : (c.anios > 0 ? `<div class="sello"><b>${c.anios} años</b>reformando${c.ciudad ? ` en ${esc(c.ciudad)}` : ''}</div>` : '')}
      </div>
    </div></section>`;
  },
  placeholder: '<div class="ph" style="aspect-ratio:4/3"></div>'
};

/* ---------- Estilo: Antes y después ---------- */
const obra = {
  fonts: 'family=Barlow+Condensed:wght@600;700;800&family=Barlow:wght@400;500;600',
  css: `
:root{--radio:6px;--blanco:#FFFFFF;--carbon:#24282C;--hormigon:#ECEDEA;--amarillo:#F2B705;--gris:#5D6369;--regla:#D6D8D4}
body{font-family:Barlow,system-ui,sans-serif;background:var(--blanco);color:var(--carbon)}
h1,h2,h3,.marca{font-family:"Barlow Condensed",Barlow,sans-serif}
.cinta{height:10px;background:repeating-linear-gradient(-45deg,var(--amarillo) 0 14px,var(--carbon) 14px 28px)}
.cab{background:var(--blanco)}
.marca{font-weight:800;font-size:1.45rem;letter-spacing:.01em}
.btn{border-radius:4px;font-weight:600}
.btn.primario{background:var(--amarillo);color:var(--carbon)}
.btn.secundario{background:var(--carbon);color:#fff}
.hero{background:var(--carbon);color:#fff}
.hero .in{padding:clamp(36px,6vw,72px) 0}
.hero .top{display:grid;grid-template-columns:1fr auto;gap:24px;align-items:end;margin-bottom:28px}
.hero h1{font-size:clamp(2.8rem,7.4vw,6rem);line-height:.92;font-weight:800;margin:0;max-width:14ch}
.hero .sub{font-size:1.1rem;color:#C9CDD1;max-width:42ch;margin:14px 0 0;line-height:1.55}
.hero .acc{display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end}
.ba{position:relative;aspect-ratio:16/8;border-radius:6px;overflow:hidden;background:#3A3F44;--pos:50%}
.ba img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ba .despues{clip-path:inset(0 0 0 var(--pos))}
.ba .linea{position:absolute;top:0;bottom:0;left:var(--pos);width:3px;margin-left:-1.5px;background:var(--amarillo);pointer-events:none}
.ba .linea::after{content:"⟷";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:44px;height:44px;border-radius:50%;background:var(--amarillo);color:var(--carbon);display:grid;place-items:center;font-weight:700}
.ba input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}
.ba .tag{position:absolute;top:14px;background:rgba(36,40,44,.85);color:#fff;font-family:"Barlow Condensed";font-weight:700;font-size:1.05rem;padding:4px 12px;border-radius:3px;pointer-events:none}
.ba .tag.a{left:14px}.ba .tag.d{right:14px;background:var(--amarillo);color:var(--carbon)}
.hero-foto img,.hero-foto .ph{display:block;width:100%;aspect-ratio:16/8;object-fit:cover;border-radius:6px}
.datos-hero{display:flex;gap:36px;flex-wrap:wrap;margin-top:22px;color:#C9CDD1}
.datos-hero b{display:block;font-family:"Barlow Condensed";font-size:2rem;color:#fff;line-height:1}
.ph{background:repeating-linear-gradient(-45deg,#3A3F44 0 14px,#33383C 14px 28px);display:grid;place-items:center;color:#8B9196}
.sec h2{font-size:clamp(2rem,4.4vw,3.2rem);font-weight:800;margin:0 0 28px;line-height:1}
.serv-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:0 36px}
.serv-list li{padding:18px 0;border-top:2px solid var(--carbon)}
.serv-list h3{font-size:1.5rem;margin:0 0 4px;font-weight:700}
.serv-list p{margin:0;color:var(--gris)}
.trabajos{background:var(--hormigon)}
.galeria figure{border-radius:6px;overflow:hidden;background:#fff}
.galeria figcaption{font-size:.95rem;padding:10px 12px;font-weight:500}
.trabajos .ph{background:repeating-linear-gradient(-45deg,#E1E2DE 0 14px,#D8DAD5 14px 28px);color:var(--gris)}
.pasos{counter-reset:p;display:grid;grid-template-columns:repeat(4,1fr);gap:24px}
.pasos li{counter-increment:p;border-top:6px solid var(--amarillo);padding-top:14px}
.pasos li::before{content:counter(p);font-family:"Barlow Condensed";font-weight:800;font-size:1.1rem;color:var(--gris)}
.pasos h3{margin:2px 0 6px;font-size:1.5rem}
.pasos p{margin:0;color:var(--gris)}
.estrellas{color:var(--amarillo);letter-spacing:2px;font-size:1.2rem}
.citas blockquote{border-left:6px solid var(--amarillo);padding:6px 0 6px 20px}
.contacto{background:var(--carbon);color:#fff}
.contacto .lead,.contacto .datos span{color:#A7ADB2}
.contacto .datos a{color:var(--amarillo)}
.form{background:#fff;color:var(--carbon);padding:26px;border-radius:6px}
.form input,.form textarea{border:2px solid var(--regla);border-radius:4px;background:#fff}
.pie{background:#1B1E21;color:#A7ADB2}
.pie a{color:#A7ADB2}
@media (max-width:820px){.hero .top{grid-template-columns:1fr}.hero .acc{justify-content:flex-start}.ba,.hero-foto img,.hero-foto .ph{aspect-ratio:4/3}.pasos{grid-template-columns:1fr 1fr}}
@media (max-width:520px){.pasos{grid-template-columns:1fr}}
`,
  hero(d, c){
    const media = c.antes && c.despues
      ? `<div class="ba"><img src="${esc(c.antes)}" alt="Antes de la reforma"><img class="despues" src="${esc(c.despues)}" alt="Después de la reforma"><span class="linea"></span><span class="tag a">Antes</span><span class="tag d">Después</span><input type="range" min="0" max="100" value="50" aria-label="Comparar antes y después"></div>`
      : `<div class="hero-foto">${c.fotos[0] ? `<img src="${esc(c.fotos[0].src)}" alt="${esc(c.fotos[0].pie || 'Reforma de ' + c.nombre)}">` : `<div class="ph">Foto de antes y después</div>`}</div>`;
    const datos = [
      c.rating && [`${c.rating.toFixed(1).replace('.', ',')} ★`, c.num ? `${c.num} reseñas en Google` : 'en Google'],
      c.anios > 0 && [`${c.anios} años`, 'de oficio'],
      c.ciudad && [c.ciudad, c.zonas.length ? `y ${c.zonas.length} localidades más` : 'y alrededores']
    ].filter(Boolean);
    return `<div class="cinta" aria-hidden="true"></div><section class="hero"><div class="in">
      <div class="top"><div><h1>${esc(c.eslogan)}</h1><p class="sub">${esc(c.intro)}</p></div>
      <div class="acc"><a class="btn primario" href="${waHref(c)}" target="_blank" rel="noopener">${ICON_WA} Pedir presupuesto</a>${c.tel ? `<a class="btn secundario" href="tel:+${c.tel}">${ICON_TEL} ${esc(c.telTxt)}</a>` : ''}</div></div>
      ${media}
      ${datos.length ? `<div class="datos-hero">${datos.map(([a, b]) => `<div><b>${esc(a)}</b>${esc(b)}</div>`).join('')}</div>` : ''}
    </div></section>`;
  },
  placeholder: '<div class="ph" style="aspect-ratio:4/3">Foto</div>'
};

const STYLES = { plano, azulejo, obra };

const BASE_CSS = `
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{margin:0;font-size:17px;line-height:1.6;-webkit-font-smoothing:antialiased}
img{max-width:100%}
a{color:inherit}
:focus-visible{outline:3px solid currentColor;outline-offset:3px}
.in{width:min(1160px,calc(100% - 40px));margin:0 auto}
.cab{position:sticky;top:0;z-index:20}
.cab .in{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 0}
.marca{text-decoration:none}
.cab nav{display:flex;gap:22px;align-items:center;font-weight:500}
.cab nav a{text-decoration:none}
.btn{display:inline-flex;align-items:center;gap:9px;padding:13px 20px;text-decoration:none;font-weight:600;border:0;cursor:pointer;font:inherit;font-weight:600;line-height:1.2}
.btn.peq{padding:9px 14px}
.sec{padding:clamp(56px,8vw,96px) 0}
.sec h3{line-height:1.2}
ul,ol{list-style:none;margin:0;padding:0}
.galeria{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;align-items:start}
.galeria figure{margin:0}
.galeria img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover}
.galeria .grande{grid-column:span 2;grid-row:span 2;align-self:stretch;display:flex;flex-direction:column}
.galeria .grande img{aspect-ratio:auto;flex:1;min-height:0;height:100%}
.galeria.vacia figure{opacity:.9}
.nota{color:inherit;opacity:.7;margin:14px 0 0;font-size:.95rem}
.nota-google{font-size:1.05rem;margin:-10px 0 26px}
.citas{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px}
.citas blockquote{margin:0}
.citas p{margin:0 0 10px}
.citas footer{font-weight:600;font-size:.95rem}
.contacto-grid{display:grid;grid-template-columns:1fr 1fr;gap:clamp(28px,5vw,64px);align-items:start}
.contacto h2{margin-top:0}
.contacto .lead{font-size:1.1rem;margin:-14px 0 24px;max-width:40ch}
.datos li{display:grid;grid-template-columns:120px 1fr;gap:12px;padding:10px 0;border-top:1px solid rgba(255,255,255,.15)}
.datos span{font-size:.92rem}
.form{display:flex;flex-direction:column;gap:14px}
.form label{display:flex;flex-direction:column;gap:6px;font-weight:600;font-size:.95rem}
.form input,.form textarea{font:inherit;padding:12px 14px;width:100%;color:inherit}
.form .btn{justify-content:center}
.form .mini{margin:0;font-size:.85rem;opacity:.7}
.mapa{margin-top:clamp(28px,4vw,44px);position:relative}
.mapa iframe{display:block;width:100%;height:clamp(260px,32vw,380px);border:0;border-radius:var(--radio,8px);background:rgba(127,127,127,.15)}
.mapa a{position:absolute;right:14px;bottom:14px;background:#fff;color:#1d1d1d;text-decoration:none;font-weight:600;font-size:.92rem;padding:9px 14px;border-radius:var(--radio,8px);box-shadow:0 6px 18px -6px rgba(0,0,0,.35)}
.pie .in{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:26px 0;font-size:.92rem}
.pie p{margin:0}
.pie .legal{display:flex;gap:16px}
.wa-flotante{position:fixed;right:18px;bottom:18px;width:56px;height:56px;border-radius:50%;background:#25D366;color:#fff;display:none;place-items:center;box-shadow:0 8px 24px -6px rgba(0,0,0,.4);z-index:30}
.wa-flotante svg{width:28px;height:28px}
.demo-bar{background:#FFF4C2;color:#3D3300;text-align:center;font:500 14px/1.4 system-ui,sans-serif;padding:9px 16px}
@media (max-width:820px){.cab nav .lnk{display:none}.contacto-grid{grid-template-columns:1fr}.galeria .grande{grid-column:auto;grid-row:auto}.galeria .grande img{aspect-ratio:4/3;height:auto}}
@media (max-width:640px){.wa-flotante{display:grid}body{font-size:16px}.datos li{grid-template-columns:1fr;gap:2px}}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
`;

export function renderSite(datos, { demo = false } = {}){
  const d = { ...DATOS_VACIOS, ...datos };
  const st = STYLES[d.estilo] || plano;
  const c = contenido(d);
  const titulo = `${c.nombre}${c.ciudad ? ` | Reformas en ${c.ciudad}` : ''}`;
  const desc = c.intro.slice(0, 155);
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
${demo ? '<meta name="robots" content="noindex, nofollow">' : ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?${st.fonts}&display=swap" rel="stylesheet">
<style>${BASE_CSS}${st.css}</style>
</head>
<body>
${demo ? bannerDemo(d, c) : ''}
<header class="cab"><div class="in">
  <a class="marca" href="#">${esc(c.nombre)}</a>
  <nav aria-label="Secciones">${c.serv.length ? '<a class="lnk" href="#servicios">Servicios</a>' : ''}<a class="lnk" href="#trabajos">Trabajos</a><a class="lnk" href="#contacto">Contacto</a>${c.tel ? `<a class="btn primario peq" href="tel:+${c.tel}">${ICON_TEL} Llamar</a>` : ''}</nav>
</div></header>
<main>
${st.hero(d, c)}
${secServicios(c)}
${secTrabajos(c, null, st.placeholder)}
${secProceso(c)}
${secResenas(c)}
${secContacto(c)}
</main>
${pie(c)}
${flotante(c)}
${SCRIPT(c)}
</body>
</html>`;
}
