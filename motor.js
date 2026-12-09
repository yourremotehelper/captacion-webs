// Motor de plantillas configurables.
// Una plantilla es un objeto de configuración (tipografías, colores, forma, portada, secciones y adornos)
// y renderCustom(datos, plantilla, { demo }) devuelve la web completa.
import {
  esc, contenido, waHref, stars, ratingTxt, ICON_WA, ICON_TEL,
  secServicios, secTrabajos, secProceso, secResenas, secContacto, pie, flotante, bannerDemo, SCRIPT,
  BASE_CSS, TILE, KRAFT, MUESTRAS, DATOS_VACIOS
} from './plantillas.js';

/* ---------- Catálogo de opciones ---------- */
// Fuentes de Google con los pesos que existen de verdad (pedir un peso que no existe rompe la carga)
export const FUENTES = [
  ['Archivo', 'wght@400;500;600;700;800', 'sans'], ['Barlow', 'wght@400;500;600;700', 'sans'], ['Barlow Condensed', 'wght@500;600;700;800', 'condensada'],
  ['Big Shoulders Display', 'wght@600;700;800;900', 'condensada'], ['Bricolage Grotesque', 'wght@400;500;600;700;800', 'sans'], ['Chivo', 'wght@400;500;600;700;800', 'sans'],
  ['Cormorant Garamond', 'wght@400;500;600;700', 'serif'], ['DM Serif Display', '', 'serif'], ['Familjen Grotesk', 'wght@400;500;600;700', 'sans'],
  ['Figtree', 'wght@400;500;600;700;800', 'sans'], ['Fraunces', 'wght@400;500;600;700;800', 'serif'], ['IBM Plex Sans', 'wght@400;500;600;700', 'sans'],
  ['Instrument Sans', 'wght@400;500;600;700', 'sans'], ['Inter Tight', 'wght@400;500;600;700;800', 'sans'], ['Jost', 'wght@400;500;600;700', 'sans'],
  ['Lexend', 'wght@400;500;600;700;800', 'sans'], ['Libre Franklin', 'wght@400;500;600;700;800', 'sans'], ['Lora', 'wght@400;500;600;700', 'serif'],
  ['Manrope', 'wght@400;500;600;700;800', 'sans'], ['Merriweather', 'wght@400;700;900', 'serif'], ['Oswald', 'wght@400;500;600;700', 'condensada'],
  ['Outfit', 'wght@400;500;600;700;800', 'sans'], ['Playfair Display', 'wght@400;500;600;700;800', 'serif'], ['Public Sans', 'wght@400;500;600;700;800', 'sans'],
  ['Red Hat Display', 'wght@400;500;600;700;800', 'sans'], ['Rubik', 'wght@400;500;600;700;800', 'sans'], ['Saira Stencil One', '', 'decorativa'],
  ['Sora', 'wght@400;500;600;700;800', 'sans'], ['Source Serif 4', 'wght@400;500;600;700', 'serif'], ['Space Grotesk', 'wght@400;500;600;700', 'sans'],
  ['Syne', 'wght@400;500;600;700;800', 'sans'], ['Unbounded', 'wght@400;500;600;700;800', 'decorativa'], ['Work Sans', 'wght@400;500;600;700', 'sans']
];
const FUENTE = Object.fromEntries(FUENTES.map(f => [f[0], f]));
const pesosDe = nombre => (FUENTE[nombre]?.[1] || '').replace('wght@', '').split(';').filter(Boolean).map(Number);
export const pesosFuente = nombre => { const p = pesosDe(nombre); return p.length ? p : [400]; };

export const OPCIONES = {
  radio: [['recto', 'Rectas', 0], ['suave', 'Suaves', 6], ['redondeado', 'Redondeadas', 16]],
  botones: [['relleno', 'Rellenos'], ['borde', 'Con borde'], ['pastilla', 'En pastilla']],
  portada: [
    ['lateral', 'Texto y foto al lado', 'Titular a la izquierda y la foto principal a la derecha.'],
    ['pantalla', 'Foto a pantalla completa', 'La foto ocupa toda la portada con el titular encima.'],
    ['mosaico', 'Mosaico de fotos', 'Cinco fotos en mosaico con un recuadro de texto encima.'],
    ['antesdespues', 'Comparador antes y después', 'Titular grande y debajo el comparador de dos fotos.'],
    ['presupuesto', 'Hoja de presupuesto', 'Al lado del titular, una hoja con los servicios como partidas.'],
    ['abanico', 'Abanico de muestras', 'Cartas de colores en abanico, la de delante con la foto.'],
    ['tarjeta', 'Botones grandes', 'Titular enorme, botones de llamar y WhatsApp y foto en tarjeta.'],
    ['columna', 'Columna lateral fija', 'Columna con el nombre y el contacto siempre a la vista.']
  ],
  fondoSeccion: [['normal', 'Fondo'], ['alterno', 'Alterno'], ['oscuro', 'Oscuro'], ['principal', 'Color principal']],
  secciones: {
    servicios: { nombre: 'Servicios', variantes: [['lista', 'Lista con líneas'], ['tarjetas', 'Tarjetas'], ['colores', 'Tarjetas de colores'], ['etiquetas', 'Etiquetas'], ['tabla', 'Tabla de partidas'], ['centrado', 'Centrado elegante']] },
    trabajos: { nombre: 'Trabajos', variantes: [['cuadricula', 'Cuadrícula con foto grande'], ['uniforme', 'Cuadrícula uniforme'], ['revista', 'Columnas tipo revista'], ['polaroid', 'Fotos con cinta']] },
    proceso: { nombre: 'Cómo trabajamos', variantes: [['numeros', 'Números grandes'], ['circulos', 'Círculos'], ['linea', 'Línea de tiempo'], ['tarjetas', 'Tarjetas']] },
    resenas: { nombre: 'Reseñas', variantes: [['tarjetas', 'Tarjetas'], ['citas', 'Citas con barra'], ['grande', 'Cita grande centrada']] },
    contacto: { nombre: 'Contacto', variantes: [['dividido', 'Datos y formulario']] }
  },
  adornos: [
    ['cuadricula', 'Cuadrícula de plano en la portada'], ['cotas', 'Cotas alrededor de la foto de portada'], ['azulejo', 'Motivo de azulejo'],
    ['cintaObra', 'Cinta de obra amarilla y negra'], ['carrocero', 'Cinta de carrocero en las fotos'], ['kraft', 'Fondo de papel kraft'],
    ['barraFija', 'Barra fija de llamar en el móvil']
  ]
};

const SEC_POR_DEFECTO = () => [
  { id: 'servicios', visible: true, variante: 'lista', fondo: 'normal', titulo: '' },
  { id: 'trabajos', visible: true, variante: 'cuadricula', fondo: 'alterno', titulo: '' },
  { id: 'proceso', visible: true, variante: 'numeros', fondo: 'normal', titulo: '' },
  { id: 'resenas', visible: true, variante: 'tarjetas', fondo: 'alterno', titulo: '' },
  { id: 'contacto', visible: true, variante: 'dividido', fondo: 'oscuro', titulo: '' }
];

export const PLANTILLA_BASE = {
  nombre: 'Nueva plantilla',
  fuentes: { titulo: 'Archivo', texto: 'Archivo', pesoTitulo: 700, escalaTitulo: 1, interletra: -0.01 },
  colores: { fondo: '#FFFFFF', alterno: '#F2F4F5', texto: '#1C2430', suave: '#5D6875', principal: '#1E3A5F', acento: '#D08A2C', oscuro: '#1C2430' },
  radio: 'suave', botones: 'relleno',
  portada: { tipo: 'lateral', fondo: 'normal' },
  cabecera: 'normal',
  secciones: SEC_POR_DEFECTO(),
  adornos: {}
};

const sec = (id, variante, fondo) => ({ id, visible: true, variante, fondo, titulo: '' });
// Equivalentes configurables de las 10 plantillas, para duplicarlas y retocarlas
export const PRESETS = {
  plano: { nombre: 'Plano', fuentes: { titulo: 'Archivo', texto: 'Archivo', pesoTitulo: 800, escalaTitulo: 1, interletra: -0.015 }, colores: { fondo: '#F3F6F6', alterno: '#EAF0F2', texto: '#16283A', suave: '#5B6B79', principal: '#16283A', acento: '#2D6A99', oscuro: '#16283A' }, radio: 'recto', botones: 'relleno', portada: { tipo: 'lateral', fondo: 'normal' }, cabecera: 'normal', secciones: [sec('servicios', 'lista', 'normal'), sec('trabajos', 'cuadricula', 'normal'), sec('proceso', 'numeros', 'normal'), sec('resenas', 'citas', 'normal'), sec('contacto', 'dividido', 'oscuro')], adornos: { cuadricula: true, cotas: true } },
  azulejo: { nombre: 'Azulejo', fuentes: { titulo: 'Bricolage Grotesque', texto: 'Figtree', pesoTitulo: 800, escalaTitulo: 1.05, interletra: -0.01 }, colores: { fondo: '#FFFFFF', alterno: '#F1F5F3', texto: '#1C2321', suave: '#5F6967', principal: '#1E5A4E', acento: '#C99528', oscuro: '#16443B' }, radio: 'redondeado', botones: 'pastilla', portada: { tipo: 'lateral', fondo: 'normal' }, cabecera: 'normal', secciones: [sec('servicios', 'tarjetas', 'alterno'), sec('trabajos', 'cuadricula', 'normal'), sec('proceso', 'circulos', 'normal'), sec('resenas', 'tarjetas', 'normal'), sec('contacto', 'dividido', 'principal')], adornos: { azulejo: true } },
  obra: { nombre: 'Antes y después', fuentes: { titulo: 'Barlow Condensed', texto: 'Barlow', pesoTitulo: 800, escalaTitulo: 1.2, interletra: 0 }, colores: { fondo: '#FFFFFF', alterno: '#ECEDEA', texto: '#24282C', suave: '#5D6369', principal: '#F2B705', acento: '#F2B705', oscuro: '#24282C' }, radio: 'suave', botones: 'relleno', portada: { tipo: 'antesdespues', fondo: 'oscuro' }, cabecera: 'normal', secciones: [sec('servicios', 'lista', 'normal'), sec('trabajos', 'cuadricula', 'alterno'), sec('proceso', 'numeros', 'normal'), sec('resenas', 'citas', 'normal'), sec('contacto', 'dividido', 'oscuro')], adornos: { cintaObra: true } },
  presupuesto: { nombre: 'Presupuesto', fuentes: { titulo: 'Instrument Sans', texto: 'Instrument Sans', pesoTitulo: 700, escalaTitulo: 1, interletra: -0.01 }, colores: { fondo: '#E6EAEE', alterno: '#FFFFFF', texto: '#1E2B45', suave: '#5E6A7E', principal: '#1E2B45', acento: '#B83A2F', oscuro: '#1E2B45' }, radio: 'suave', botones: 'relleno', portada: { tipo: 'presupuesto', fondo: 'normal' }, cabecera: 'normal', secciones: [sec('servicios', 'tabla', 'alterno'), sec('trabajos', 'cuadricula', 'alterno'), sec('proceso', 'linea', 'alterno'), sec('resenas', 'citas', 'alterno'), sec('contacto', 'dividido', 'oscuro')], adornos: {} },
  marmol: { nombre: 'Mármol', fuentes: { titulo: 'Cormorant Garamond', texto: 'Jost', pesoTitulo: 500, escalaTitulo: 1.25, interletra: 0 }, colores: { fondo: '#FFFFFF', alterno: '#ECEAE6', texto: '#2D2C2A', suave: '#6D6A65', principal: '#2D2C2A', acento: '#9C7A45', oscuro: '#2D2C2A' }, radio: 'recto', botones: 'borde', portada: { tipo: 'pantalla', fondo: 'oscuro' }, cabecera: 'normal', secciones: [sec('servicios', 'centrado', 'normal'), sec('trabajos', 'revista', 'alterno'), sec('proceso', 'numeros', 'normal'), sec('resenas', 'grande', 'normal'), sec('contacto', 'dividido', 'oscuro')], adornos: {} },
  muestrario: { nombre: 'Muestrario', fuentes: { titulo: 'Familjen Grotesk', texto: 'Familjen Grotesk', pesoTitulo: 700, escalaTitulo: 1.1, interletra: -0.02 }, colores: { fondo: '#FBFBFA', alterno: '#F3F2EE', texto: '#1E1E1C', suave: '#5E5E5A', principal: '#1F5E69', acento: '#E2A52E', oscuro: '#174A53' }, radio: 'redondeado', botones: 'relleno', portada: { tipo: 'abanico', fondo: 'normal' }, cabecera: 'normal', secciones: [sec('servicios', 'colores', 'normal'), sec('trabajos', 'cuadricula', 'normal'), sec('proceso', 'tarjetas', 'normal'), sec('resenas', 'tarjetas', 'normal'), sec('contacto', 'dividido', 'principal')], adornos: {} },
  taller: { nombre: 'Taller', fuentes: { titulo: 'Saira Stencil One', texto: 'Work Sans', pesoTitulo: 400, escalaTitulo: 1.15, interletra: 0 }, colores: { fondo: '#C9A178', alterno: '#C9A178', texto: '#25201A', suave: '#4D4136', principal: '#25201A', acento: '#7A5534', oscuro: '#25201A' }, radio: 'recto', botones: 'relleno', portada: { tipo: 'lateral', fondo: 'normal' }, cabecera: 'normal', secciones: [sec('servicios', 'etiquetas', 'oscuro'), sec('trabajos', 'polaroid', 'normal'), sec('proceso', 'numeros', 'normal'), sec('resenas', 'tarjetas', 'normal'), sec('contacto', 'dividido', 'oscuro')], adornos: { carrocero: true, kraft: true } },
  mosaico: { nombre: 'Mosaico', fuentes: { titulo: 'Inter Tight', texto: 'Inter Tight', pesoTitulo: 800, escalaTitulo: 1, interletra: -0.03 }, colores: { fondo: '#FFFFFF', alterno: '#F4F4F4', texto: '#151515', suave: '#666666', principal: '#2442C9', acento: '#2442C9', oscuro: '#151515' }, radio: 'recto', botones: 'relleno', portada: { tipo: 'mosaico', fondo: 'normal' }, cabecera: 'normal', secciones: [sec('servicios', 'lista', 'normal'), sec('trabajos', 'uniforme', 'normal'), sec('proceso', 'numeros', 'normal'), sec('resenas', 'citas', 'normal'), sec('contacto', 'dividido', 'oscuro')], adornos: {} },
  placa: { nombre: 'Placa', fuentes: { titulo: 'Libre Franklin', texto: 'Libre Franklin', pesoTitulo: 800, escalaTitulo: 1, interletra: -0.02 }, colores: { fondo: '#F6F6F3', alterno: '#F6F6F3', texto: '#1B2433', suave: '#5B6474', principal: '#1C4C9C', acento: '#D8A23E', oscuro: '#16407F' }, radio: 'redondeado', botones: 'relleno', portada: { tipo: 'columna', fondo: 'normal' }, cabecera: 'normal', secciones: [sec('servicios', 'tarjetas', 'normal'), sec('trabajos', 'cuadricula', 'normal'), sec('proceso', 'tarjetas', 'normal'), sec('resenas', 'tarjetas', 'normal'), sec('contacto', 'dividido', 'principal')], adornos: {} },
  expres: { nombre: 'Exprés', fuentes: { titulo: 'Big Shoulders Display', texto: 'Rubik', pesoTitulo: 900, escalaTitulo: 1.35, interletra: 0 }, colores: { fondo: '#F1F4F8', alterno: '#F1F4F8', texto: '#0F2540', suave: '#5A6678', principal: '#FF7A1A', acento: '#FF7A1A', oscuro: '#0F2540' }, radio: 'redondeado', botones: 'relleno', portada: { tipo: 'tarjeta', fondo: 'oscuro' }, cabecera: 'oscuro', secciones: [sec('servicios', 'tarjetas', 'normal'), sec('trabajos', 'cuadricula', 'normal'), sec('proceso', 'tarjetas', 'normal'), sec('resenas', 'tarjetas', 'normal'), sec('contacto', 'dividido', 'oscuro')], adornos: { barraFija: true } }
};

/* ---------- Color ---------- */
const hexRgb = h => { const m = String(h || '').replace('#', '').match(/^([0-9a-f]{6})$/i); if (!m) return [0, 0, 0]; const n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const lum = h => { const [r, g, b] = hexRgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const sobre = h => contraste(h, '#FFFFFF') >= contraste(h, '#141414') ? '#FFFFFF' : '#141414';
const mezcla = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

export function normalizar(p){
  const b = structuredClone(PLANTILLA_BASE);
  const r = { ...b, ...(p || {}), fuentes: { ...b.fuentes, ...(p?.fuentes || {}) }, colores: { ...b.colores, ...(p?.colores || {}) }, portada: { ...b.portada, ...(p?.portada || {}) }, adornos: { ...(p?.adornos || {}) } };
  const vistos = new Set();
  r.secciones = (p?.secciones || b.secciones).filter(s => OPCIONES.secciones[s.id] && !vistos.has(s.id) && vistos.add(s.id)).map(s => ({ ...sec(s.id, OPCIONES.secciones[s.id].variantes[0][0], 'normal'), ...s }));
  SEC_POR_DEFECTO().forEach(s => { if (!vistos.has(s.id)) r.secciones.push({ ...s, visible: false }); });
  return r;
}

export function avisosColor(p){
  const c = normalizar(p).colores, out = [];
  if (contraste(c.texto, c.fondo) < 4.5) out.push('El texto se lee mal sobre el fondo. Oscurece el texto o aclara el fondo.');
  if (contraste(c.suave, c.fondo) < 3) out.push('El texto secundario apenas se distingue del fondo.');
  if (contraste(c.texto, c.alterno) < 4.5) out.push('El texto se lee mal sobre el fondo alterno.');
  if (contraste(sobre(c.oscuro), c.oscuro) < 4.5) out.push('El color oscuro no es lo bastante oscuro para poner texto blanco encima.');
  return out;
}

/* ---------- CSS ---------- */
function fontsUrl(p){
  const fams = [...new Set([p.fuentes.titulo, p.fuentes.texto])].map(n => { const f = FUENTE[n] || FUENTE.Archivo; return `family=${f[0].replace(/ /g, '+')}${f[1] ? ':' + f[1] : ''}`; });
  return `https://fonts.googleapis.com/css2?${fams.join('&')}&display=swap`;
}
function cssVars(p){
  const c = p.colores, rad = (OPCIONES.radio.find(r => r[0] === p.radio) || OPCIONES.radio[1])[2];
  const ft = FUENTE[p.fuentes.titulo] || FUENTE.Archivo, fb = FUENTE[p.fuentes.texto] || FUENTE.Archivo;
  const fallback = f => f[2] === 'serif' ? 'Georgia,serif' : 'system-ui,sans-serif';
  const pesoT = pesosDe(ft[0]).length ? pesosDe(ft[0]).reduce((a, b) => Math.abs(b - p.fuentes.pesoTitulo) < Math.abs(a - p.fuentes.pesoTitulo) ? b : a) : 400;
  return `:root{--fondo:${c.fondo};--alterno:${c.alterno};--texto:${c.texto};--suave:${c.suave};--principal:${c.principal};--sobre-principal:${sobre(c.principal)};--acento:${c.acento};--sobre-acento:${sobre(c.acento)};--oscuro:${c.oscuro};--sobre-oscuro:${sobre(c.oscuro)};--suave-oscuro:${mezcla(sobre(c.oscuro), c.oscuro, .32)};--linea:${mezcla(c.texto, c.fondo, .82)};--tarjeta:${lum(c.fondo) > 0.35 ? '#FFFFFF' : mezcla('#FFFFFF', c.fondo, .08)};--radio:${rad}px;--radio-btn:${p.botones === 'pastilla' ? '999px' : rad + 'px'};--ft:"${ft[0]}",${fallback(ft)};--fb:"${fb[0]}",${fallback(fb)};--peso-t:${pesoT};--escala-t:${Number(p.fuentes.escalaTitulo) || 1};--interletra:${Number(p.fuentes.interletra) || 0}em}`;
}

const CSS_MOTOR = `
body{font-family:var(--fb);background:var(--fondo);color:var(--texto)}
h1,h2,h3,.marca{font-family:var(--ft);font-weight:var(--peso-t);letter-spacing:var(--interletra)}
h3{font-weight:min(var(--peso-t),700)}
.cab{background:var(--fondo);border-bottom:1px solid var(--linea)}
.cab.c-oscuro{background:var(--oscuro);color:var(--sobre-oscuro);border:0}
.cab.c-principal{background:var(--principal);color:var(--sobre-principal);border:0}
.marca{font-size:1.25rem}
.btn{border-radius:var(--radio-btn)}
.btn.primario{background:var(--principal);color:var(--sobre-principal)}
.btn.secundario{background:transparent;color:inherit;box-shadow:inset 0 0 0 1.5px currentColor}
.b-borde .btn.primario{background:transparent;color:inherit;box-shadow:inset 0 0 0 1.5px currentColor}
.cab .btn.primario{background:var(--acento);color:var(--sobre-acento);box-shadow:none}
.estrellas{color:var(--acento);letter-spacing:2px}
.f-normal{background:var(--fondo)}
.f-alterno{background:var(--alterno)}
.f-oscuro{background:var(--oscuro);color:var(--sobre-oscuro);--suave:var(--suave-oscuro);--linea:rgba(255,255,255,.18)}
.f-principal{background:var(--principal);color:var(--sobre-principal);--suave:currentColor;--linea:rgba(255,255,255,.25)}
.f-oscuro .btn.primario,.f-principal .btn.primario{background:var(--acento);color:var(--sobre-acento);box-shadow:none}
.sec h2{font-size:calc(clamp(1.8rem,3.6vw,2.7rem) * var(--escala-t));line-height:1.05;margin:0 0 30px}
.sec p,.sec .lead{color:var(--suave)}
.f-principal .lead,.f-principal .datos span{opacity:.8}
.tarjeta-base,.serv-list li,.citas blockquote,.pasos li{color:inherit}

/* Portadas */
.hero{position:relative}
.hero .in{padding:clamp(40px,7vw,90px) 0}
.hero h1{font-size:calc(clamp(2.3rem,5.4vw,4.3rem) * var(--escala-t));line-height:1.02;margin:0 0 20px}
.hero .sub{font-size:1.12rem;color:var(--suave);max-width:46ch;margin:0 0 28px;line-height:1.6}
.hero.f-oscuro .sub,.hero.f-principal .sub{color:inherit;opacity:.82}
.acc{display:flex;gap:10px;flex-wrap:wrap}
.nota-hero{margin:22px 0 0;font-size:.98rem}
.p-lateral .in{display:grid;grid-template-columns:1.05fr .95fr;gap:clamp(28px,5vw,64px);align-items:center}
.foto-portada{position:relative}
.foto-portada img,.foto-portada .ph{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:var(--radio)}
.ph{background:repeating-linear-gradient(45deg,var(--alterno) 0 12px,var(--linea) 12px 13px)}
.p-pantalla{min-height:min(84vh,800px);display:flex;align-items:flex-end;color:#fff}
.p-pantalla>img,.p-pantalla>.ph{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.p-pantalla::after{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.72),rgba(0,0,0,.12) 60%,transparent)}
.p-pantalla .in{position:relative;z-index:1;text-align:center}
.p-pantalla h1{margin-inline:auto;max-width:16ch}.p-pantalla .sub{margin-inline:auto;color:#fff;opacity:.9}.p-pantalla .acc{justify-content:center}
.p-pantalla .btn.primario{background:#fff;color:#141414;box-shadow:none}
.p-mosaico{display:grid;grid-template-columns:2fr 1fr 1fr;grid-template-rows:1fr 1fr;gap:4px;height:min(80vh,740px)}
.p-mosaico .t{background:var(--alterno);overflow:hidden}.p-mosaico .t:first-child{grid-row:span 2}
.p-mosaico .t img{width:100%;height:100%;object-fit:cover;display:block}
.p-mosaico .caja{position:absolute;left:clamp(16px,4vw,48px);bottom:clamp(16px,4vw,48px);background:var(--fondo);color:var(--texto);padding:clamp(22px,3vw,34px);max-width:560px;border-radius:var(--radio);box-shadow:0 20px 50px -20px rgba(0,0,0,.4)}
.p-mosaico .caja h1{font-size:calc(clamp(2rem,4.2vw,3.4rem) * var(--escala-t))}
.p-antesdespues .top{display:grid;grid-template-columns:1fr auto;gap:24px;align-items:end;margin-bottom:28px}
.p-antesdespues h1{font-size:calc(clamp(2.6rem,7vw,5.6rem) * var(--escala-t));line-height:.95;margin:0;max-width:14ch}
.p-antesdespues .sub{margin:14px 0 0}
.ba{position:relative;aspect-ratio:16/8;border-radius:var(--radio);overflow:hidden;background:var(--alterno);--pos:50%}
.ba img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ba .despues{clip-path:inset(0 0 0 var(--pos))}
.ba .linea{position:absolute;top:0;bottom:0;left:var(--pos);width:3px;margin-left:-1.5px;background:var(--acento);pointer-events:none}
.ba .linea::after{content:"⟷";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:44px;height:44px;border-radius:50%;background:var(--acento);color:var(--sobre-acento);display:grid;place-items:center;font-weight:700}
.ba input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}
.ba .tag{position:absolute;top:14px;background:rgba(0,0,0,.7);color:#fff;font-weight:700;padding:4px 12px;border-radius:4px;pointer-events:none}
.ba .tag.a{left:14px}.ba .tag.d{right:14px;background:var(--acento);color:var(--sobre-acento)}
.p-presupuesto .in{display:grid;grid-template-columns:.9fr 1.1fr;gap:clamp(28px,5vw,72px);align-items:center}
.hoja{position:relative;background:var(--tarjeta);color:var(--texto);border-radius:var(--radio);padding:30px 32px 86px;box-shadow:0 30px 60px -30px rgba(0,0,0,.4);transform:rotate(.6deg)}
.hoja-cab{display:flex;justify-content:space-between;gap:16px;border-bottom:2px solid var(--texto);padding-bottom:12px;margin-bottom:6px}
.hoja-cab b{font-family:var(--ft);font-size:1.4rem}.hoja-cab span{color:var(--suave);font-size:.9rem;text-align:right}
.partida{display:flex;gap:10px;align-items:baseline;padding:11px 0;border-bottom:1px dashed var(--linea)}
.partida i{flex:1;border-bottom:1.5px dotted var(--linea);transform:translateY(-4px)}
.partida span:last-child{color:var(--suave);font-size:.92rem}
.hoja-total{display:flex;justify-content:space-between;padding-top:14px;font-weight:700}.hoja-total span:last-child{color:var(--acento)}
.sello{position:absolute;right:-26px;bottom:-34px;width:122px;height:122px;border:3px solid var(--acento);border-radius:50%;color:var(--acento);display:grid;place-items:center;text-align:center;font-weight:700;font-size:.76rem;line-height:1.25;transform:rotate(-14deg);background:rgba(255,255,255,.6);padding:14px}
.p-abanico .in{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}
.abanico{position:relative;height:430px}
.carta{position:absolute;left:50%;bottom:10px;width:min(210px,42vw);height:370px;border-radius:12px;box-shadow:0 18px 40px -18px rgba(0,0,0,.45);transform-origin:50% 100%;display:flex;flex-direction:column;justify-content:flex-end;padding:16px;background:#fff;color:#1E1E1C;overflow:hidden;font-weight:600}
.carta .color,.carta img{position:absolute;inset:0 0 64px 0;width:100%;height:calc(100% - 64px);object-fit:cover}
.carta b,.carta small{position:relative}.carta small{opacity:.6;font-weight:500}
.p-tarjeta .in{display:grid;grid-template-columns:1.2fr .8fr;gap:clamp(24px,5vw,60px);align-items:center}
.p-tarjeta h1{font-size:calc(clamp(2.8rem,8vw,6.4rem) * var(--escala-t));line-height:.9}
.botones{display:grid;grid-template-columns:1fr 1fr;gap:12px;max-width:520px}
.botones .btn{justify-content:center;padding:20px 18px;font-size:1.12rem}
.botones .btn.secundario{background:var(--tarjeta);color:var(--texto);box-shadow:none}
.chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:22px}
.chips span{border:1px solid var(--linea);padding:7px 12px;border-radius:999px;font-size:.92rem}
.tarjeta-hero{background:var(--tarjeta);color:var(--texto);border-radius:calc(var(--radio) + 4px);overflow:hidden}
.tarjeta-hero img,.tarjeta-hero .ph{width:100%;aspect-ratio:4/3;object-fit:cover;display:block}
.tarjeta-hero .datos-t{display:flex;justify-content:space-between;gap:12px;padding:16px 18px;align-items:center}
.tarjeta-hero b{font-family:var(--ft);font-size:2rem;line-height:1}

/* Columna lateral */
.layout{display:grid;grid-template-columns:minmax(300px,370px) 1fr;min-height:100vh}
.lateral{position:sticky;top:0;height:100vh;overflow:auto;background:var(--principal);color:var(--sobre-principal);padding:28px;display:flex;flex-direction:column;gap:20px}
.lateral .placa-n{border:3px solid currentColor;border-radius:calc(var(--radio) + 4px);padding:24px 20px;text-align:center;margin:6px}
.lateral .placa-n small{display:block;opacity:.85;margin-bottom:6px}
.lateral .placa-n b{display:block;font-family:var(--ft);font-weight:var(--peso-t);font-size:clamp(1.5rem,2.4vw,2.1rem);line-height:1.05}
.lateral .placa-n span{display:block;margin-top:10px;padding-top:8px;border-top:2px solid currentColor;color:var(--acento);font-weight:600}
.lateral .btn{justify-content:center}.lateral .btn.primario{background:var(--acento);color:var(--sobre-acento)}
.lateral dl{margin:0;display:grid;gap:10px;font-size:.95rem}.lateral dt{opacity:.7;font-size:.85rem}.lateral dd{margin:0}.lateral a{color:inherit}
.lateral nav{display:flex;gap:16px;margin-top:auto;font-weight:600}.lateral nav a{text-decoration:none}
.contenido{min-width:0}.contenido .in{width:min(860px,calc(100% - 48px))}
.intro-col .foto{border-radius:var(--radio);overflow:hidden;aspect-ratio:16/9;background:var(--alterno)}
.intro-col .foto img{width:100%;height:100%;object-fit:cover;display:block}
.intro-col h1{font-size:calc(clamp(2rem,4vw,3.1rem) * var(--escala-t));line-height:1.05;margin:26px 0 14px}

/* Servicios */
.v-lista .serv-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:0 32px}
.v-lista .serv-list li{padding:18px 0;border-top:2px solid currentColor}
.v-tarjetas .serv-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}
.v-tarjetas .serv-list li{background:var(--tarjeta);color:var(--texto);border-radius:var(--radio);padding:20px 22px;border:1px solid var(--linea)}
.v-tarjetas .serv-list li p{color:var(--suave)}
.v-colores .serv-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px}
.v-colores .serv-list li{border-radius:var(--radio);min-height:190px;padding:20px;display:flex;flex-direction:column;justify-content:flex-end}
.v-colores .serv-list li p{color:inherit;opacity:.85}
${MUESTRAS.map((m, i) => `.v-colores .serv-list li:nth-child(6n+${i + 1}){background:${m[0]};color:${m[2]}}`).join('')}
.v-etiquetas .serv-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:16px}
.v-etiquetas .serv-list li{background:var(--tarjeta);color:var(--texto);padding:22px 20px 20px 46px;position:relative;clip-path:polygon(22px 0,100% 0,100% 100%,22px 100%,0 50%)}
.v-etiquetas .serv-list li::before{content:"";position:absolute;left:18px;top:50%;width:10px;height:10px;border-radius:50%;background:var(--texto);transform:translateY(-50%)}
.v-etiquetas .serv-list li p{color:var(--suave)}
.v-tabla .serv-list li{display:grid;grid-template-columns:minmax(150px,240px) 1fr;gap:20px;padding:16px 0;border-bottom:1px dashed var(--linea)}
.v-tabla .serv-list li:first-child{border-top:2px solid currentColor}
.v-centrado{text-align:center}.v-centrado h2::after{content:"";display:block;width:56px;height:1px;background:var(--acento);margin:18px auto 0}
.v-centrado .serv-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:32px 46px;text-align:left;max-width:980px;margin:0 auto}
.v-centrado .serv-list li{padding-left:22px;position:relative}
.v-centrado .serv-list li::before{content:"";position:absolute;left:0;top:.6em;width:8px;height:8px;background:var(--acento);transform:rotate(45deg)}
.serv-list h3{margin:0 0 4px;font-size:1.15rem}.serv-list p{margin:0}

/* Trabajos */
.galeria figure{border-radius:var(--radio);overflow:hidden;background:var(--tarjeta)}
.galeria figcaption{padding:9px 12px;font-size:.92rem;color:var(--suave)}
.v-uniforme .galeria .grande{grid-column:auto;grid-row:auto;display:block}.v-uniforme .galeria .grande img{aspect-ratio:4/3;height:auto}
.v-revista .galeria{display:block;columns:3 280px;column-gap:16px}
.v-revista .galeria figure{break-inside:avoid;margin:0 0 16px}
.v-revista .galeria img{aspect-ratio:auto!important;height:auto!important}
.v-revista .galeria .grande{display:block}
.v-polaroid .galeria{gap:26px}
.v-polaroid .galeria figure{position:relative;background:#FFFDF8;padding:10px 10px 12px;border-radius:2px;overflow:visible;box-shadow:0 14px 24px -14px rgba(0,0,0,.5)}
.v-polaroid .galeria figure:nth-child(odd){transform:rotate(-1.2deg)}.v-polaroid .galeria figure:nth-child(even){transform:rotate(1.4deg)}
.v-polaroid .galeria figcaption{color:#2B2620}

/* Proceso */
.pasos{display:grid;grid-template-columns:repeat(4,1fr);gap:22px;counter-reset:p}
.pasos li{counter-increment:p}
.pasos h3{margin:0 0 6px;font-size:1.12rem}.pasos p{margin:0}
.v-numeros .pasos li{border-top:2px solid currentColor;padding-top:14px}
.v-numeros .pasos li::before{content:counter(p);display:block;font-family:var(--ft);font-size:2.6rem;line-height:1;margin-bottom:8px;color:var(--acento)}
.v-circulos .pasos li::before{content:counter(p);display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--acento);color:var(--sobre-acento);font-weight:800;margin-bottom:14px}
.v-linea .pasos{gap:0}
.v-linea .pasos li{position:relative;padding-right:20px}
.v-linea .pasos li::before{content:counter(p);display:grid;place-items:center;width:34px;height:34px;border-radius:50%;border:2px solid currentColor;background:var(--fondo);color:var(--texto);font-weight:700;position:relative;z-index:1;margin-bottom:12px}
.v-linea .pasos li::after{content:"";position:absolute;top:17px;left:34px;right:0;border-top:2px dashed var(--linea)}
.v-linea .pasos li:last-child::after{display:none}
.v-tarjetas .pasos li{background:var(--tarjeta);color:var(--texto);border-radius:var(--radio);padding:20px;border:1px solid var(--linea)}
.v-tarjetas .pasos li p{color:var(--suave)}
.v-tarjetas .pasos li::before{content:counter(p);display:block;font-family:var(--ft);font-size:2.2rem;line-height:1;margin-bottom:8px;color:var(--acento)}

/* Reseñas */
.citas p{margin:0 0 10px}
.v-tarjetas .citas blockquote{background:var(--tarjeta);color:var(--texto);border-radius:var(--radio);padding:22px;border:1px solid var(--linea)}
.v-citas .citas blockquote{border-left:4px solid var(--acento);padding-left:20px}
.v-grande{text-align:center}
.v-grande .citas{max-width:880px;margin:0 auto}
.v-grande .citas blockquote p{font-family:var(--ft);font-size:1.3rem;line-height:1.45;color:inherit}
.v-grande .citas footer{color:var(--acento)}

/* Contacto */
.contacto .form{background:var(--tarjeta);color:var(--texto);padding:24px;border-radius:var(--radio)}
.contacto .form input,.contacto .form textarea{border:1.5px solid var(--linea);border-radius:calc(var(--radio) * .6);background:#fff}
.f-oscuro .form .btn.primario,.f-principal .form .btn.primario{background:var(--principal);color:var(--sobre-principal)}
.f-principal .form .btn.primario{background:var(--oscuro);color:var(--sobre-oscuro)}
.contacto .datos a{color:inherit}
.pie{background:var(--oscuro);color:var(--suave-oscuro)}.pie a{color:inherit}

/* Adornos */
.a-cuadricula .hero:not(.p-pantalla){background-image:linear-gradient(var(--linea) 1px,transparent 1px),linear-gradient(90deg,var(--linea) 1px,transparent 1px);background-size:32px 32px}
.a-cotas .foto-portada{padding:34px 0 0 34px}
.a-cotas .foto-portada img,.a-cotas .foto-portada .ph{border-radius:0;box-shadow:0 18px 40px -24px rgba(0,0,0,.45);border:10px solid var(--tarjeta)}
.cota{position:absolute;color:var(--acento);font-size:.78rem;font-weight:600}
.cota.h{top:0;left:34px;right:0;height:22px;border-left:1.5px solid currentColor;border-right:1.5px solid currentColor}
.cota.h::before{content:"";position:absolute;left:0;right:0;top:11px;border-top:1.5px solid currentColor}
.cota.h span{position:absolute;left:50%;top:2px;transform:translateX(-50%);background:var(--fondo);padding:0 8px;white-space:nowrap}
.cota.v{left:0;top:34px;bottom:0;width:22px;border-top:1.5px solid currentColor;border-bottom:1.5px solid currentColor}
.cota.v::before{content:"";position:absolute;top:0;bottom:0;left:11px;border-left:1.5px solid currentColor}
.cota.v span{position:absolute;top:50%;left:11px;transform:translate(-50%,-50%) rotate(-90deg);background:var(--fondo);padding:0 8px;white-space:nowrap}
.a-azulejo .foto-portada{padding:22px;border-radius:calc(var(--radio) + 10px);background-color:var(--alterno)}
.a-cintaObra .cinta-obra{height:10px;background:repeating-linear-gradient(-45deg,#F2B705 0 14px,#24282C 14px 28px)}
.a-carrocero .foto-portada{background:#FFFDF8;padding:12px 12px 40px;transform:rotate(-2deg);box-shadow:0 18px 30px -16px rgba(0,0,0,.5)}
.a-carrocero .foto-portada img,.a-carrocero .foto-portada .ph{border-radius:0}
.a-carrocero .foto-portada::before,.a-carrocero .foto-portada::after{content:"";position:absolute;top:-12px;width:110px;height:30px;background:rgba(236,224,190,.9);z-index:1}
.a-carrocero .foto-portada::before{left:-18px;transform:rotate(-32deg)}.a-carrocero .foto-portada::after{right:-18px;transform:rotate(30deg)}
.a-carrocero .galeria figure::before{content:"";position:absolute;top:-10px;left:50%;width:90px;height:24px;margin-left:-45px;background:rgba(236,224,190,.9);transform:rotate(-3deg);z-index:1}
.a-carrocero .galeria figure{position:relative;overflow:visible}
.a-kraft{${KRAFT}}
.a-kraft .f-normal,.a-kraft .f-alterno,.a-kraft .cab:not(.c-oscuro):not(.c-principal){background:transparent}
.barra-fija{position:fixed;left:0;right:0;bottom:0;z-index:40;display:none;grid-template-columns:1fr 1fr;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));background:var(--oscuro)}
.barra-fija .btn{justify-content:center;padding:15px 10px}
.barra-fija .btn.secundario{background:#fff;color:#141414;box-shadow:none}

@media (max-width:860px){
  .p-lateral .in,.p-presupuesto .in,.p-abanico .in,.p-tarjeta .in{grid-template-columns:1fr}
  .p-antesdespues .top{grid-template-columns:1fr}
  .hoja{transform:none;padding:24px 20px 76px}.sello{right:-8px;bottom:-26px;width:92px;height:92px;font-size:.6rem}
  .pasos{grid-template-columns:1fr 1fr;row-gap:24px}.v-linea .pasos li::after{display:none}
  .v-tabla .serv-list li{grid-template-columns:1fr;gap:4px}
  .layout{grid-template-columns:1fr}.lateral{position:static;height:auto}.lateral nav{display:none}
  .ba{aspect-ratio:4/3}
}
@media (max-width:640px){
  .p-mosaico{height:auto;grid-template-columns:1fr 1fr;grid-template-rows:200px 120px}
  .p-mosaico .t:first-child{grid-column:span 2;grid-row:auto}.p-mosaico .t:nth-child(n+4){display:none}
  .p-mosaico .caja{position:static;grid-column:1/-1;box-shadow:none;max-width:none;border-radius:0}
  .pasos{grid-template-columns:1fr}.botones{grid-template-columns:1fr}
  .abanico{height:330px}.carta{height:280px;width:44vw}
  .a-barraFija .barra-fija{display:grid}.a-barraFija{padding-bottom:80px}.a-barraFija .wa-flotante{display:none!important}
}
`;

/* ---------- Portadas ---------- */
const btnPedir = c => `<a class="btn primario" href="${waHref(c)}" target="_blank" rel="noopener">${ICON_WA} Pedir presupuesto</a>`;
const btnTel = c => c.tel ? `<a class="btn secundario" href="tel:+${c.tel}">${ICON_TEL} ${esc(c.telTxt)}</a>` : '';
const notaG = c => c.rating ? `<p class="nota-hero"><span class="estrellas" aria-hidden="true">${stars(c.rating)}</span> ${esc(ratingTxt(c))}</p>` : '';
const img = (f, c, cls = '') => f ? `<img ${cls ? `class="${cls}"` : ''} src="${esc(f.src)}" alt="${esc(f.pie || 'Trabajo de ' + c.nombre)}">` : '<div class="ph"></div>';

function fotoPortada(c, p){
  const f = c.fotos[0];
  const cotas = p.adornos.cotas ? `<div class="cota h" aria-hidden="true"><span>${esc(c.ciudad || 'Reformas')}</span></div><div class="cota v" aria-hidden="true"><span>${esc(c.rating ? `${c.rating.toFixed(1).replace('.', ',')} en Google` : (c.anios > 0 ? `${c.anios} años de oficio` : 'Reformas y obras'))}</span></div>` : '';
  const az = p.adornos.azulejo ? ` style="${TILE(p.colores.acento, p.colores.principal, p.colores.alterno)}"` : '';
  return `<div class="foto-portada"${az}>${cotas}${img(f, c)}</div>`;
}

const PORTADAS = {
  lateral: (c, p, cls) => `<section class="hero p-lateral ${cls}"><div class="in"><div><h1>${esc(c.eslogan)}</h1><p class="sub">${esc(c.intro)}</p><div class="acc">${btnPedir(c)}${btnTel(c)}</div>${notaG(c)}</div>${fotoPortada(c, p)}</div></section>`,
  pantalla: (c, p, cls) => `<section class="hero p-pantalla ${cls}">${img(c.fotos[0], c)}<div class="in"><h1>${esc(c.eslogan)}</h1><p class="sub">${esc(c.intro)}</p><div class="acc">${btnPedir(c)}${btnTel(c)}</div></div></section>`,
  mosaico: (c, p, cls) => `<section class="hero p-mosaico ${cls}">${[0, 1, 2, 3, 4].map(i => `<div class="t">${c.fotos[i] ? img(c.fotos[i], c) : ''}</div>`).join('')}<div class="caja"><h1>${esc(c.eslogan)}</h1><p class="sub">${esc(c.intro)}</p><div class="acc">${btnPedir(c)}${btnTel(c)}</div>${notaG(c)}</div></section>`,
  antesdespues: (c, p, cls) => {
    const media = c.antes && c.despues
      ? `<div class="ba"><img src="${esc(c.antes)}" alt="Antes de la reforma"><img class="despues" src="${esc(c.despues)}" alt="Después de la reforma"><span class="linea"></span><span class="tag a">Antes</span><span class="tag d">Después</span><input type="range" min="0" max="100" value="50" aria-label="Comparar antes y después"></div>`
      : `<div class="foto-portada">${img(c.fotos[0], c)}</div>`;
    return `<section class="hero p-antesdespues ${cls}"><div class="in"><div class="top"><div><h1>${esc(c.eslogan)}</h1><p class="sub">${esc(c.intro)}</p></div><div class="acc">${btnPedir(c)}${btnTel(c)}</div></div>${media}${notaG(c)}</div></section>`;
  },
  presupuesto: (c, p, cls) => {
    const partidas = (c.serv.length ? c.serv : [{ t: 'Reformas' }]).slice(0, 5);
    return `<section class="hero p-presupuesto ${cls}"><div class="in"><div><h1>${esc(c.eslogan)}</h1><p class="sub">${esc(c.intro)}</p><div class="acc">${btnPedir(c)}${btnTel(c)}</div>${notaG(c)}</div>
      <div class="hoja"><div class="hoja-cab"><b>Presupuesto</b><span>${esc(c.nombre)}${c.ciudad ? `<br>${esc(c.ciudad)}` : ''}</span></div>${partidas.map(x => `<div class="partida"><span>${esc(x.t)}</span><i></i><span>A medida</span></div>`).join('')}<div class="hoja-total"><span>Total</span><span>Lo vemos en la visita</span></div><div class="sello">${esc(c.nombre)}${c.ciudad ? `<br>${esc(c.ciudad)}` : ''}</div></div></div></section>`;
  },
  abanico: (c, p, cls) => {
    const cartas = [-24, -12, 0, 12, 24].map((a, i) => { const m = MUESTRAS[i]; const f = i === 4 ? c.fotos[0] : null; const label = i === 4 ? (c.serv[0]?.t || 'Reformas') : (c.serv[i + 1]?.t || m[1]); return `<div class="carta" style="transform:translateX(-50%) rotate(${a}deg);z-index:${i}">${f ? `<img src="${esc(f.src)}" alt="">` : `<span class="color" style="background:${m[0]}"></span>`}<b>${esc(label)}</b><small>${esc(m[1])}</small></div>`; }).join('');
    return `<section class="hero p-abanico ${cls}"><div class="in"><div><h1>${esc(c.eslogan)}</h1><p class="sub">${esc(c.intro)}</p><div class="acc">${btnPedir(c)}${btnTel(c)}</div>${notaG(c)}</div><div class="abanico" aria-hidden="true">${cartas}</div></div></section>`;
  },
  tarjeta: (c, p, cls) => `<section class="hero p-tarjeta ${cls}"><div class="in"><div><h1>${esc(c.eslogan)}</h1><p class="sub">${esc(c.intro)}</p>
      <div class="botones">${c.tel ? `<a class="btn primario" href="tel:+${c.tel}">${ICON_TEL} Llamar ahora</a>` : ''}<a class="btn secundario" href="${waHref(c)}" target="_blank" rel="noopener">${ICON_WA} WhatsApp</a></div>
      ${c.serv.length ? `<div class="chips">${c.serv.slice(0, 6).map(s => `<span>${esc(s.t)}</span>`).join('')}</div>` : ''}</div>
      <div class="tarjeta-hero">${img(c.fotos[0], c)}<div class="datos-t">${c.rating ? `<div><b>${c.rating.toFixed(1).replace('.', ',')} ★</b><div>${c.num ? `${c.num} reseñas en Google` : 'en Google'}</div></div>` : `<div><b>${esc(c.ciudad || 'Tu zona')}</b><div>y alrededores</div></div>`}</div></div>
    </div></section>`,
  columna: (c, p, cls) => `<section class="hero intro-col ${cls}"><div class="in"><div class="foto">${c.fotos[0] ? img(c.fotos[0], c) : ''}</div><h1>${esc(c.eslogan)}</h1><p class="sub">${esc(c.intro)}</p></div></section>`
};

/* ---------- Secciones ---------- */
function marcar(html, s){
  return html.replace(/class="sec (\w+)"/, `class="sec $1 v-${s.variante} f-${s.fondo}"`);
}
function seccion(s, c, p){
  const t = s.titulo || undefined;
  if (s.id === 'servicios') return marcar(secServicios(c, t), s);
  if (s.id === 'trabajos'){
    const sinPortada = ['lateral', 'pantalla', 'tarjeta', 'columna', 'abanico'].includes(p.portada.tipo);
    let lista = c.fotos;
    if (p.portada.tipo === 'mosaico' && c.fotos.length >= 8) lista = c.fotos.slice(5);
    else if (sinPortada && c.fotos.length >= 4) lista = c.fotos.slice(1);
    return marcar(secTrabajos({ ...c, fotos: lista }, t, '<div class="ph" style="aspect-ratio:4/3"></div>', true), s);
  }
  if (s.id === 'proceso') return marcar(secProceso(c), s).replace('<h2>Cómo trabajamos</h2>', `<h2>${esc(t || 'Cómo trabajamos')}</h2>`);
  if (s.id === 'resenas') return marcar(secResenas(c), s).replace('<h2>Lo que dicen nuestros clientes</h2>', `<h2>${esc(t || 'Lo que dicen nuestros clientes')}</h2>`);
  if (s.id === 'contacto') return marcar(secContacto(c), s).replace('<h2>Pide tu presupuesto</h2>', `<h2>${esc(t || 'Pide tu presupuesto')}</h2>`);
  return '';
}

/* ---------- Render ---------- */
export function renderCustom(datos, plantilla, { demo = false } = {}){
  const p = normalizar(plantilla);
  const d = { ...DATOS_VACIOS, ...datos };
  const c = contenido(d);
  const titulo = `${c.nombre}${c.ciudad ? ` | Reformas en ${c.ciudad}` : ''}`;
  const clsBody = [`b-${p.botones}`, ...Object.entries(p.adornos).filter(([, v]) => v).map(([k]) => `a-${k}`)].join(' ');
  const heroCls = `f-${p.portada.fondo}`;
  const hero = (PORTADAS[p.portada.tipo] || PORTADAS.lateral)(c, p, heroCls);
  const secs = p.secciones.filter(s => s.visible).map(s => seccion(s, c, p)).join('\n');
  const cab = `<header class="cab c-${p.cabecera}"><div class="in"><a class="marca" href="#">${esc(c.nombre)}</a><nav aria-label="Secciones">${c.serv.length ? '<a class="lnk" href="#servicios">Servicios</a>' : ''}<a class="lnk" href="#trabajos">Trabajos</a><a class="lnk" href="#contacto">Contacto</a>${c.tel ? `<a class="btn primario peq" href="tel:+${c.tel}">${ICON_TEL} Llamar</a>` : ''}</nav></div></header>`;
  const barra = p.adornos.barraFija ? `<div class="barra-fija">${c.tel ? `<a class="btn primario" href="tel:+${c.tel}">${ICON_TEL} Llamar</a>` : ''}<a class="btn secundario" href="${waHref(c)}" target="_blank" rel="noopener">${ICON_WA} WhatsApp</a></div>` : '';
  const cinta = p.adornos.cintaObra ? '<div class="cinta-obra" aria-hidden="true"></div>' : '';
  let cuerpo;
  if (p.portada.tipo === 'columna'){
    const lateral = `<aside class="lateral"><div class="placa-n"><small>${esc(c.ciudad ? `Reformas en ${c.ciudad}` : 'Reformas')}</small><b>${esc(c.nombre)}</b>${c.rating ? `<span>${c.rating.toFixed(1).replace('.', ',')} ★ en Google${c.num ? ` (${c.num} reseñas)` : ''}</span>` : ''}</div>${btnPedir(c)}${c.tel ? `<a class="btn secundario" href="tel:+${c.tel}">${ICON_TEL} ${esc(c.telTxt)}</a>` : ''}<dl>${c.direccion ? `<div><dt>Dirección</dt><dd>${esc(c.direccion)}</dd></div>` : ''}${c.horario ? `<div><dt>Horario</dt><dd>${esc(c.horario)}</dd></div>` : ''}${c.email ? `<div><dt>Correo</dt><dd><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></dd></div>` : ''}${c.zonas.length ? `<div><dt>Trabajamos en</dt><dd>${esc(c.zonas.join(', '))}</dd></div>` : ''}</dl><nav aria-label="Secciones">${c.serv.length ? '<a href="#servicios">Servicios</a>' : ''}<a href="#trabajos">Trabajos</a><a href="#contacto">Contacto</a></nav></aside>`;
    cuerpo = `<div class="layout">${lateral}<div class="contenido"><main>${hero}${secs}</main>${pie(c)}</div></div>`;
  } else {
    cuerpo = `${cab}<main>${cinta}${hero}${secs}</main>${pie(c)}`;
  }
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(c.intro.slice(0, 155))}">
${demo ? '<meta name="robots" content="noindex, nofollow">' : ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${fontsUrl(p)}" rel="stylesheet">
<style>${BASE_CSS}${cssVars(p)}${CSS_MOTOR}</style>
</head>
<body class="${clsBody}">
${demo ? bannerDemo(d, c) : ''}
${cuerpo}
${barra || ''}${p.adornos.barraFija ? '' : flotante(c)}
${SCRIPT(c)}
</body>
</html>`;
}
