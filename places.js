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

// Fotos, reseñas, horario y dirección de su ficha, para montar la demo
export async function detalles(key, it){
  if (!key) throw new Error('Falta la clave de Google en Ajustes del panel.');
  const mask = ['id','displayName','nationalPhoneNumber','formattedAddress','regularOpeningHours.weekdayDescriptions','photos','reviews','rating','userRatingCount','googleMapsUri'].map(f => 'places.' + f).join(',');
  const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': mask },
    body: JSON.stringify({ textQuery: `${it.nombre} ${it.ciudad || ''}`.trim(), languageCode: 'es', regionCode: 'ES', pageSize: 5 })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(mensajeError(j?.error));
  const lista = (j.places || []).map((p, i) => ({ ...p, telefono: (p.nationalPhoneNumber || '').replace(/\s/g, ''), nombre: p.displayName?.text || '', id: p.id, pos: i + 1 }));
  const p = encontrar(lista, it);
  if (!p) throw new Error('No he encontrado su ficha en Google con ese nombre y teléfono.');
  const fotos = [];
  for (const ph of (p.photos || []).slice(0, 8)){
    try{
      const m = await fetch(`https://places.googleapis.com/v1/${ph.name}/media?maxWidthPx=1600&skipHttpRedirect=true&key=${encodeURIComponent(key)}`).then(x => x.json());
      if (m.photoUri) fotos.push({ src: m.photoUri, pie: '', autor: ph.authorAttributions?.[0]?.displayName || '' });
    }catch(e){}
  }
  const resenas = (p.reviews || []).filter(rv => rv.rating >= 4 && rv.text?.text).slice(0, 3)
    .map(rv => ({ autor: rv.authorAttribution?.displayName || '', texto: rv.text.text.length > 320 ? rv.text.text.slice(0, 317).trim() + '…' : rv.text.text }));
  const horario = resumirHorario(p.regularOpeningHours?.weekdayDescriptions || []);
  return { fotos, resenas, horario, direccion: (p.formattedAddress || '').replace(/,\s*España$/, ''), valoracion: p.rating || '', numResenas: p.userRatingCount || '' };
}
function resumirHorario(dias){
  if (!dias.length) return '';
  const h = dias.map(x => x.split(': ').slice(1).join(': ').replace(/ | /g, ' ').trim());
  const nombres = dias.map(x => x.split(': ')[0]);
  if (h.slice(0, 5).every(x => x === h[0])){
    const lv = `De lunes a viernes, ${h[0].replace(/–/g, ' a ')}`;
    const sab = /cerrado/i.test(h[5]) ? '' : `. Sábados, ${h[5].replace(/–/g, ' a ')}`;
    return lv + sab;
  }
  return dias.map((d, i) => `${nombres[i]}: ${h[i]}`).join(' · ');
}
