# Captación de webs

Panel para llevar la venta de webs a negocios sin web o con la web anticuada: desde que encuentras el negocio hasta que entregas la web y, si lo contrata, el mantenimiento.

- Tablero kanban por etapas: Detectado → Mensaje enviado → Quiere ver la demo → Demo enviada → Vendida → Entregada (y Descartado).
- Ficha de cada negocio con sus datos, los **acuerdos** con el cliente, la demo y la venta, el checklist de entrega y un historial automático.
- Mensajes de WhatsApp con plantillas que se rellenan solas con los datos del negocio.
- Aviso si intentas añadir un negocio que ya está en el panel, para no escribir dos veces a nadie.
- Objetivos del día y del mes, resumen del embudo, dinero y mantenimientos.
- Guía con el flujo de trabajo y ajustes para cambiar precios, objetivos y plantillas.

## Cómo está montado (todo gratis)

| Qué | Dónde |
|---|---|
| Web | GitHub Pages |
| Acceso | Firebase Authentication con tu cuenta de Google |
| Datos | Firestore, en `usuarios/{uid}/negocios/{id}` y `usuarios/{uid}/ajustes/general` |

Usa el mismo proyecto de Firebase que la herramienta de expedientes (`expedientes-thp`), así que el acceso con Google y el dominio `yourremotehelper.github.io` ya están configurados. Los datos van en colecciones distintas, no se mezclan.

## Puesta en marcha (una sola vez)

1. **Reglas de Firestore:** en la consola de Firebase (proyecto expedientes-thp) > Firestore Database > Reglas, añade los dos bloques marcados como "Captación de webs (nuevo)" de `firestore.rules` y pulsa Publicar. No cambies el resto.
2. **GitHub Pages:** en el repositorio, Settings > Pages > Branch `main`, carpeta `/ (root)` > Save. Si el repositorio es privado, antes hay que hacerlo público (Settings > General > Danger Zone > Change visibility), porque Pages gratis solo funciona con repositorios públicos. Los datos no quedan a la vista: solo tu cuenta puede leerlos.

## Probar sin Firebase

Abre la web añadiendo `#local` al final de la dirección: funciona con datos guardados solo en ese navegador, para hacer pruebas.
