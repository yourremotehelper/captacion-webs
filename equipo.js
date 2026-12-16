/* Panel compartido: todos los datos viven en equipos/{id}. Los miembros (por correo) ven y editan lo mismo.
   La primera vez que entra la propietaria, se copian sus datos antiguos de usuarios/{uid}. */
import { collection, doc, getDoc, getDocs, setDoc, updateDoc, query, where, writeBatch } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

export async function equipoDe(db, user){
  const email = String(user.email || '').toLowerCase();
  const q = await getDocs(query(collection(db, 'equipos'), where('miembros', 'array-contains', email)));
  if (!q.empty){
    const d = q.docs.find(x => x.id === user.uid) || q.docs[0];
    return { id: d.id, base: `equipos/${d.id}`, ...d.data() };
  }
  // Primera vez: crear el equipo y traer los datos de antes
  const id = user.uid;
  await setDoc(doc(db, 'equipos', id), { miembros: [email], propietaria: email, creado: Date.now() });
  try{
    const negs = await getDocs(collection(db, `usuarios/${id}/negocios`));
    let batch = writeBatch(db), n = 0;
    for (const d of negs.docs){
      batch.set(doc(db, `equipos/${id}/negocios`, d.id), d.data());
      if (++n % 400 === 0){ await batch.commit(); batch = writeBatch(db); }
    }
    await batch.commit();
    for (const a of ['general', 'plantillas']){
      const s = await getDoc(doc(db, `usuarios/${id}/ajustes`, a));
      if (s.exists()) await setDoc(doc(db, `equipos/${id}/ajustes`, a), s.data());
    }
  }catch(e){ console.warn('Sin datos antiguos que copiar', e); }
  return { id, base: `equipos/${id}`, miembros: [email], propietaria: email };
}

export async function guardarMiembros(db, id, miembros){
  const limpios = [...new Set(miembros.map(m => String(m).trim().toLowerCase()).filter(m => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)))];
  await updateDoc(doc(db, 'equipos', id), { miembros: limpios });
  return limpios;
}
