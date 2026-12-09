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

Tiene su propio proyecto de Firebase (`captacion-webs-547f8`, en la cuenta pyecustomsshop@gmail.com), separado del de la herramienta de expedientes. Pueden entrar tus dos cuentas de Google (your.remote.helper y pyecustomsshop), pero cada una ve sus propios datos: usa siempre la misma.

## Puesta en marcha (una sola vez)

1. **Firebase:** crea un proyecto, activa Authentication con Google, añade `yourremotehelper.github.io` en los dominios autorizados, crea la base de datos de Firestore y pega `firestore.rules` (con tu correo) en Reglas. Copia la configuración de la app web en `firebase-config.js`.
2. **GitHub Pages:** en el repositorio, Settings > Pages > Branch `main`, carpeta `/ (root)` > Save. Si el repositorio es privado, antes hay que hacerlo público (Settings > General > Danger Zone > Change visibility), porque Pages gratis solo funciona con repositorios públicos. Los datos no quedan a la vista: solo tu cuenta puede leerlos.

## Probar sin Firebase

Abre la web añadiendo `#local` al final de la dirección: funciona con datos guardados solo en ese navegador, para hacer pruebas.

## Generador de webs

`generador.html` crea la web de cada negocio con una de las diez plantillas de reformas: Plano, Azulejo, Antes y después, Presupuesto, Mármol, Muestrario, Taller, Mosaico, Placa y Exprés.

- Se abre desde la ficha del negocio ("Crear su web" o "Preparar la demo") o desde el enlace "Generador" del panel.
- Rellenas los datos, subes fotos y ves la vista previa en escritorio y móvil.
- **Publicar demo** la sube al repositorio `webs` y la deja en `https://yourremotehelper.github.io/webs/nombre-del-negocio/`. El enlace se guarda solo en la ficha.
- **Versión final** quita el aviso de propuesta y deja que Google la indexe.
- **Descargar HTML** te da el archivo para subirlo a otro hosting.

## Editor de plantillas

`plantillas.html` (enlace "Plantillas" del panel) sirve para crear plantillas propias sin tocar código.

- **Nueva**: partes de una de las diez plantillas o de una tuya y le cambias lo que quieras.
- Eliges las fuentes de títulos y texto, el grosor, el tamaño y la separación entre letras.
- Siete colores (fondo, fondo alterno, texto, texto secundario, principal, acento y oscuro). Si el texto se va a leer mal, sale un aviso.
- Esquinas, botones y barra de arriba.
- Ocho portadas distintas y, para cada sección, el orden, si se ve, su diseño, su fondo y su título.
- Detalles opcionales: cuadrícula de plano, cotas, azulejo, cinta de obra, cinta de carrocero, papel kraft y barra fija de llamar en el móvil.
- La vista previa puede usar datos de ejemplo o los de cualquier negocio que ya tenga web.
- Las plantillas se guardan en Firestore (`ajustes/plantillas`) y aparecen en el generador en "Mis plantillas".
- Cada web guarda su propia copia del diseño: si luego cambias la plantilla, las webs hechas no cambian hasta que pulses "Aplicar cambios" en el generador.
- El motor está en `motor.js`.

### Puesta en marcha de la publicación (una vez)

1. Repositorio `webs`: hazlo público y activa GitHub Pages (rama `main`, carpeta raíz).
2. Crea un token en GitHub > Settings > Developer settings > Personal access tokens > Fine-grained tokens, con acceso solo al repositorio `webs` y permiso **Contents: Read and write**.
3. En el generador, pulsa **Configurar GitHub** y pégalo. Se guarda solo en ese navegador.
