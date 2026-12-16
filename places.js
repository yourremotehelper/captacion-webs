/* Google Places API (New): búsqueda de negocios y diagnóstico automático.
   La clave se guarda en Ajustes y solo funciona desde yourremotehelper.github.io. */

const FIELDS = ['id','displayName','formattedAddress','nationalPhoneNumber','websiteUri','rating','userRatingCount',
  'googleMapsUri','regularOpeningHours.weekdayDescriptions','photos.name','businessStatus','types'].map(f => 'places.' + f).join(',') + ',nextPageToken';

export async function buscar(key, query, maxPaginas = 1){
  if (!key) throw new Error('Falta la clave de Google en Ajustes.');
  const out = []; let token = '';
  for (let p = 0; p < maxPaginas; p++){
    const body = { textQuery: query, languageCode: 'es', regionCode: 'ES', pageSize: 20 };
    if (token) body.pageToken = token;
    const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': FIELDS },
      body: JSON.stringify(body)
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(mensajeError(j?.error));
    (j.places || []).forEach(pl => out.push(normalizar(pl, out.length + 1)));
    token = j.nextPageToken; if (!token) break;
    await new Promise(res => setTimeout(res, 1500));
  }
  return out;
}
function mensajeError(e){
  const m = e?.message || '';
  if (/referer|referrer/i.test(m)) return 'Google ha rechazado la clave desde esta página (restricción de sitio web).';
  if (/billing/i.test(m)) return 'El proyecto de Google no tiene la facturación activada.';
  if (/not been used|disabled/i.test(m)) return 'La Places API (New) no está activada en el proyecto.';
  if (/API key not valid/i.test(m)) return 'La clave de Google no es válida. Revísala en Ajustes.';
  return 'Google no ha respondido bien: ' + (m || 'error desconocido');
}
const redes = u => /instagram\.com|facebook\.com|fb\.com|tiktok\.com|linktr\.ee|wa\.me|whatsapp/i.test(u || '');
function normalizar(p, pos){
  const tel = (p.nationalPhoneNumber || '').replace(/\s/g, '');
  const ciudad = (p.formattedAddress || '').split(',').map(s => s.trim()).filter(s => !/^\d{5}/.test(s) && s !== 'España').at(-1) || '';
  const cp = (p.formattedAddress || '').match(/\b(\d{5})\s+([^,]+)/);
  return {
    pos, id: p.id, nombre: p.displayName?.text || '', direccion: p.formattedAddress || '', ciudad: cp ? cp[2].trim() : ciudad,
    telefono: tel, movil: /^[67]\d{8}$/.test(tel), web: p.websiteUri || '', webReal: !!p.websiteUri && !redes(p.websiteUri), redes: redes(p.websiteUri),
    valoracion: p.rating || 0, resenas: p.userRatingCount || 0, maps: p.googleMapsUri || '',
    horario: !!p.regularOpeningHours?.weekdayDescriptions?.length, fotos: (p.photos || []).length,
    activo: !p.businessStatus || p.businessStatus === 'OPERATIONAL'
  };
}

// Rellena el diagnóstico de un negocio a partir de los resultados de su búsqueda
export function autoDx(dx, yo, lista){
  const otros = lista.filter(x => x.id !== yo?.id);
  const d = { ...dx, resp: { ...dx.resp }, sintomas: [...(dx.sintomas || [])] };
  d.comp = otros.slice(0, 3).map(x => x.nombre);
  const primeroConWeb = otros.slice(0, 3).find(x => x.webReal);
  if (primeroConWeb){
    if (!d.sintomas.includes('competencia')) d.sintomas.push('competencia');
    d.comp = [primeroConWeb.nombre, ...d.comp.filter(n => n !== primeroConWeb.nombre)].slice(0, 3);
  }
  d.resp.top = yo && yo.pos <= 3 ? 'si' : 'no';
  if (yo){
    const falta = [!yo.horario && 'el horario', yo.fotos < 3 && 'fotos de vuestras obras', !yo.telefono && 'el teléfono'].filter(Boolean);
    d.resp.ficha = falta.length ? 'no' : 'si';
    d.faltan = falta.length ? falta.join(' ni ') : d.faltan;
    d.enlace = yo.webReal ? 'web' : (yo.redes ? 'redes' : 'nada');
    if (yo.redes) d.redes = /facebook/i.test(yo.web) ? 'Facebook' : 'Instagram';
    d.resenas = yo.resenas;
    if (yo.resenas >= 100 && !yo.webReal && !d.sintomas.includes('resenas')) d.sintomas.push('resenas');
    if (yo.resenas > 0 && yo.resenas < 10 && !d.sintomas.includes('abierto')) d.sintomas.push('abierto');
  }
  d.auto = { fecha: new Date().toISOString().slice(0, 10), posicion: yo ? yo.pos : null, total: lista.length };
  return d;
}

export function encontrar(lista, it){
  const tel = String(it.telefono || '').replace(/\D/g, '').slice(-9);
  const n = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
  return lista.find(x => tel && x.telefono.slice(-9) === tel) || lista.find(x => n(x.nombre) === n(it.nombre));
}
