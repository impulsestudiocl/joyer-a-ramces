# V7 · reconstrucción del catálogo 3D en Blender (8 de diciembre de 2026)

- **Modelos:** los 7 GLB de `assets/3d/` y sus versiones `-lite` se reconstruyeron en Blender a partir de las fotos oficiales de cada ficha. Antes pesaban de 24 a 38 MB; ahora pesan de 0,09 a 1,6 MB.
- **Peso:** el peso modelado cuadra con el de la ficha, salvo en anillo-7 (≈ 6,2 g frente a 4,5 g, explicado en el informe).
- **Imágenes:** póster y giro 360 de anillo-6, 7, 8 y 32 rehechos con los modelos nuevos.
- **Visor:** encuadre por esfera envolvente en `assets/js/visor3d.js` y en su fuente.
- **anillo-36:** su GLB se reconstruyó, pero la ficha sigue sin 3D (`modelo3d: null`).
- **Documentación:** detalle, partes estimadas y respaldos en `produccion-3d/INFORME-FINAL.md` y `produccion-3d/REGISTRO-3D.md`. Los maestros `.blend`, los renders y los respaldos quedan fuera del repositorio (`.gitignore`).

# V7 · cambio de modelos 3D (8 de diciembre de 2026)

- **Modelos nuevos entregados por Alonso** (se publican tal cual, sin retocar materiales):
  - `assets/3d/anillo-7.glb` ← Anillo_Ramces_Azul_Ultra.glb (Anillo solitario con zafiro central ovalado; también la joya protagonista de la portada).
  - `assets/3d/anillo-6.glb` ← Ramces_anillo_violeta_Ultra_HD.glb (Anillo solitario con amatista).
  - `assets/3d/anillo-32.glb` ← ramces_anillo_corona_lavanda.glb (Anillo corona con amatista y circón).
  - Sus versiones `-lite.glb` (móvil) se rehicieron desde los nuevos modelos (5 % de triángulos, Meshopt, 220-370 KB), y los giros 360 de `assets/img/360/` (anillo-6, 7 y 32) se volvieron a renderizar con el visor del sitio.
- **Sin 3D:** «Anillo forma de flor con incrustaciones de circón, bañado en rodio» (anillo-36). Se borraron `anillo-36.glb` y `anillo-36-lite.glb`, y se quitó de `data/catalogo.json`, `herramientas/construir-catalogo.py`, `herramientas/fuentes/optimizar-3d.mjs` y del estudio de la portada. Quedan 6 joyas con 3D.
- Las imágenes ilustrativas en estuche (`assets/img/render3d/`) no cambiaron.

# V7 · refinamiento de la V6 (8 de diciembre de 2026)

Pedido: «mejorar en un 100 % la página». Se mantuvo el mundo visual de la V6 (obsidiana, ciruela, champán, marfil; Cormorant + Manrope) y se corrigió lo que la frenaba:

- **Titulares limpios:** se quitaron los 16 rótulos pequeños en mayúsculas sobre los titulares («Colecciones», «Asistente de regalos», «Capítulo I»…) y los numerales romanos decorativos. Los titulares hablan solos. Se mantiene «Paso N de 7» en el asistente porque informa.
- **Portada:** el rótulo «Joyería · Pasaje Matte, Santiago» pasa a ser una sublínea útil bajo el titular («Joyería en el Pasaje Matte, centro de Santiago. Más de 36 años en el rubro.»). Se quitó la columna de cifras del costado del hero porque repetía la franja de cifras de «La joyería».
- **Joya protagonista:** al entrar ya se ven la escena oscura, el titular y el anillo; antes había una pantalla color piedra vacía de casi una altura completa.
- **Plata:** la pieza destacada ahora llena sus dos filas; antes quedaba un hueco bajo su nombre.
- **Legibilidad:** ningún texto de interfaz queda bajo 11 px (antes había etiquetas de 9 px).
- **WhatsApp con la voz de la casa:** botones y botón flotante en tinta con aro champán en vez de verde; el icono identifica la acción.
- **Ficha:** los nombres largos ya no ocupan cinco renglones; en móvil la ruta de navegación cabe en una línea.
- **Móvil:** cada tarjeta tiene una sola vía a WhatsApp (antes dos).
- **Detalles del navegador:** barra de desplazamiento, cursor de texto, selección sobre fondos oscuros y cifras tabulares con la paleta.

Archivos: `herramientas/generar-sitio.mjs`, `assets/css/ramces.css` (bloque 16 al final), `assets/js/regalos.js` y las páginas regeneradas.

# V6 + Ultra 3D (7 de diciembre de 2026)

Se integró el paquete «Ramces Ultra 3D» entregado por Alonso:

- **Modelos:** los siete GLB de alta definición en `assets/3d/` (anillo-6, anillo-7, anillo-8, anillo-32, anillo-36, aros-25, colgante-63) se reemplazaron por versiones refinadas de 29 a 50 MB cada una (600 mil a 900 mil vértices). Los `-lite.glb` no cambian. Detalle en `docs/informe-geometria-ultra3d.json`.
- **Cuándo se cargan:** en escritorio el estudio 3D y las fichas abren la versión Ultra HD al activar el 3D. En teléfonos y equipos con poca memoria se abre la versión ligera y el botón «Ultra HD» la carga bajo pedido. La joya protagonista de la portada sigue usando la versión ligera.
- **Visor:** gemas con más transmisión y menos dispersión, metal con más reflejo, resolución de hasta 3× en pantallas densas, entorno de mayor resolución en escritorio y acercamiento máximo mayor. Los cambios se aplicaron en `assets/js/visor3d.js` y también en su fuente `herramientas/fuentes/visor3d.src.js` para que una recompilación no los pierda.
- **Interfaz:** botón «Ultra HD» nuevo en el estudio; en la ficha el botón «Alta definición» pasa a llamarse «Ultra HD» y muestra un aviso si la carga falla.
- Los modelos siguen siendo representaciones digitales aproximadas, no escaneos de las joyas.

# V6 «Cinematográfica» · experiencia inmersiva (7 de diciembre de 2026)

Pedido: transformar la V5 en una experiencia cinematográfica e inmersiva, inspirada en joyerías de lujo y en las presentaciones de producto guiadas por desplazamiento, sin copiar ninguna marca. Debía ser elegante, con secciones que alternan claro y oscuro, luz ambiental detrás de las joyas, 3D bajo demanda y diseño pensado primero para el teléfono.

**Qué se conservó:** las 257 joyas y sus fichas generadas, las rutas y el SEO, las fotos oficiales, la búsqueda, los filtros, los favoritos, el comparador, la solicitud de reserva por WhatsApp (nunca reserva confirmada), la guía de tallas, los 7 modelos 3D, los datos de contacto, el logotipo y la compatibilidad con GitHub Pages. No se agregaron dependencias: todo es HTML, CSS y JavaScript propios, más three.js ya incluido en el visor.

## Identidad visual

- Paleta: obsidiana (#0e0a0c), ciruela profunda (#3b1d2c, #1c0f16), burdeos (#5a1a2b), champán (#d9c29a), oro (#b8955f), marfil cálido (#f6f0e7) y un gris plata frío para la sección de plata.
- Las secciones alternan tonos al bajar: portada oscura, colecciones en marfil, joya protagonista en obsidiana (con una transición de claro a oscuro ligada al desplazamiento), oro en champán, estudio 3D en ciruela, plata en gris frío, regalos en burdeos, historia en marfil y pie premium oscuro.
- El encabezado detecta el tono de la sección que tiene debajo y cambia entre vidrio claro y vidrio oscuro.

## Portada

1. **Hero cinematográfico** a pantalla completa: joya protagonista grande y centrada, reflejo espejado, destello de luz recortado a la silueta de la joya, haz y halo de luz del color de cada pieza (dorado, plata fría, lila…), logotipo RAMCE’S gigante que entra letra por letra, profundidad con el cursor, salida con acercamiento al bajar, indicador de desplazamiento, cifras, controles y pausa. En el teléfono se puede deslizar entre joyas.
2. **Colecciones en mosaico asimétrico**: las 8 categorías con fondo, composición y ubicación de texto propias. Al pasar el cursor: acercamiento, cambio de luz, el nombre gana protagonismo y aparece «Explorar». Las fotos reales se presentan enmarcadas, sin mezclar su fondo.
3. **Selección Ramce’s**: carrusel con tarjetas nuevas.
4. **La joya protagonista** (nuevo): sección fija de 3,8 pantallas con el anillo solitario con zafiro. La joya aparece, gira, se acerca, la luz pasa de dorada a azul zafiro, aparecen sus datos verificados (oro 18k, zafiro ovalado, 4,5 g, N° 15, RC-2832) y al final se desplaza a la izquierda con los accesos a la ficha y al 3D. En escritorio usa la geometría real del modelo 3D (carga diferida); en el teléfono, una secuencia de 16 imágenes generadas desde el mismo modelo. Con «reducir movimiento» se muestra estática.
5. **Oro 18k**: sección champán con «18k» gigante en parallax, los aros Mapuche y el carrusel de oro.
6. **Estudio Ramce’s** (nuevo): espacio oscuro con foco y piso de luz. Selector de las 7 joyas con 3D, iluminación cálida, neutra o fría, giro automático, pantalla completa y cambio foto ↔ 3D con transición. El 3D se carga solo al pulsar «Encender el estudio 3D». Siempre se indica que es una representación digital aproximada.
7. **Plata 925**: sección gris frío con «925» gigante y una rejilla asimétrica (pieza destacada grande).
8. **Regalos**: banda burdeos con seis ocasiones ilustradas que abren el asistente con la ocasión ya elegida.
9. **Historia**: un párrafo que se ilumina palabra por palabra al leerlo, tres capítulos editoriales (oro 18k, plata 925, hechuras especiales) con imágenes a distinta velocidad, y las cifras animadas. Solo usa fotos de productos: no hay fotos auténticas del local publicadas.
10. **Visítanos** con los servicios (retiro, envíos, talla, lista) y el pie premium.

## Navegación y experiencia

- **Encabezado progresivo**: transparente sobre la portada, se vuelve vidrio de forma gradual en los primeros 240 px y adopta el tono de cada sección.
- **Mega menú con vista previa**: al pasar por una categoría, la imagen grande y la descripción cambian con una transición.
- **Menú móvil a pantalla completa**, oscuro, con revelado circular, enlaces grandes, acceso a búsqueda y categorías con imagen.
- **Vista rápida** (nuevo) en todas las tarjetas: galería con miniaturas, flechas, deslizar, pantalla completa, datos publicados, WhatsApp, favoritos y enlace a la ficha o al 3D, sin salir de la página.
- **Tarjetas**: fondo según el metal (champán para oro, gris frío para plata), destello de luz al pasar el cursor, accesos rápidos flotantes y animación de anillo al guardar en favoritos.
- **Asistente de regalos visual**: 7 pasos con imágenes (ocasión, **destinatario** nuevo, tipo con fotos reales de cada categoría, metal con muestras de color, estilo, piedras y presupuesto), barra de progreso, resumen de respuestas y transiciones hacia adelante y atrás. El presupuesto sigue sin filtrar: solo va en el mensaje de WhatsApp.
- **Catálogo**: franja oscura cinematográfica con el logotipo de fondo y categorías en píldoras; buscador y orden redondeados.
- **Ficha**: escenario teñido según el metal; en 3D, fondo de estudio que cambia con la luz cálida, neutra o fría, y botón de pantalla completa (con alternativa para iPhone, que no permite pantalla completa nativa).

## Motor de animación

- Nuevo módulo `assets/js/escena.js`, sin dependencias: apariciones (`data-reveal`: subir, cortina, acercar, desenfoque), parallax (`data-speed`), secciones fijas con avance de 0 a 1 (`data-scrub`) y texto que se ilumina (`data-scrub-words`).
- Todo usa `transform` y `opacity`, se calcula en un solo `requestAnimationFrame` y solo para lo visible. Nunca se bloquea ni se secuestra el desplazamiento nativo.
- No se usó GSAP: el motor propio cubre lo necesario y evita una dependencia externa.
- Con «reducir movimiento», no hay parallax ni escenas automáticas, y las secciones fijas muestran su estado final.

## Archivos modificados

| Archivo | Cambio |
|---|---|
| `herramientas/generar-sitio.mjs` | Nueva portada, mega menú con vista previa, menú móvil con búsqueda, franja oscura del catálogo |
| `herramientas/sitio.config.json` | El quinto recorte del hero pasa a ser el colgante mariposa (el anillo en estuche no lucía en fondo oscuro) |
| `assets/css/ramces.css` | Nueva identidad, secciones de la portada y capa V6 (encabezado por tonos, menús, tarjetas, vista rápida, asistente, catálogo, ficha) |
| `assets/js/escena.js` | **Nuevo**: motor de escenas por desplazamiento |
| `assets/js/inicio.js` | Hero, joya protagonista, estudio 3D, carruseles y rejilla |
| `assets/js/nucleo.js` | Vista rápida, pantalla completa, encabezado por tonos, vista previa del mega menú, apariciones `data-reveal` |
| `assets/js/regalos.js` | Asistente visual de 7 pasos |
| `assets/js/plantillas.js` | Tarjeta con accesos rápidos y metal; controles de luz y pantalla completa en la ficha |
| `assets/js/joya.js` | Iluminación y pantalla completa del visor de la ficha |
| `herramientas/fuentes/visor3d.src.js` y `assets/js/visor3d.js` | Iluminación de estudio, cambio de modelo sin recargar y modo guiado por desplazamiento |
| `index.html`, `catalogo/`, `guias/`, `joyas/*`, `404.html` | Regenerados con el generador |
| `docs/capturas/*.webp`, `docs/pruebas/*.mjs` | Capturas y pruebas de la V6 |

---

# V5 «Galería» · rediseño visual (7 de diciembre de 2026)

Pedido: cambiar la página de forma radical, con animaciones y transiciones cuidadas, imágenes de calidad y un resultado limpio, sin saturación. Referencias estéticas: Pandora y Swarovski.

**Qué se conservó:** todas las funciones de la V4 (catálogo de 257 joyas, filtros, búsqueda, favoritos, comparador, WhatsApp, reserva por solicitud, asistente de regalos, guía de tallas, visor 3D, fichas generadas, SEO y datos estructurados). El ciruela de la marca, elegido por el cliente en la dirección «Marfil boutique», se mantiene como color profundo (pie de página, estudio 3D, visita), pero ya no domina la página.

## Dirección visual

- Fondo blanco cálido de galería (#fbfaf8), paneles «piedra» (#f3f0ec) detrás de cada joya, texto tinta casi negro y champán solo en detalles.
- Titulares grandes en Cormorant Garamond con cursiva dorada; interfaz en Manrope con mayúsculas espaciadas. Siguen siendo las fuentes locales, sin Google Fonts.
- Botones rectos y sobrios con relleno animado al pasar el cursor. Esquinas mínimas (4 a 8 px) en vez de píldoras y arcos.
- Las fotos oficiales con fondo blanco se funden con el panel piedra (`mix-blend-mode: multiply`), al estilo de un catálogo de estudio. No se altera la joya.

## Portada nueva

1. **Escaparate**: texto a la izquierda y la joya recortada flotando a la derecha, con anillo orbital, sombra que «respira» y la categoría escrita en gigante detrás. Las escenas cambian con desenfoque y contador «01 / 05». Se conservan los controles y la pausa.
2. **Tira de servicios**: retiro, envíos, talla y lista de interés (reemplaza la sección «Servicios»).
3. **Colecciones en orbes**: las 8 categorías en círculos, al estilo de las tiendas de referencia.
4. **Selección Ramce’s**, **oro 18k** y **plata**: carruseles con tarjetas más limpias. Las acciones aparecen al pasar el cursor; en el teléfono siguen visibles.
5. **El oficio** (nuevo): la imagen queda fija mientras se leen tres bloques (oro 18k, plata 925, hechuras especiales) y cambia según el bloque. En el teléfono, cada bloque lleva su imagen.
6. **Estudio 3D** en fondo ciruela oscuro, con la lista de modelos como índice.
7. **Asistente de regalos** a pantalla ancha, con parallax suave de la pulsera.
8. **La joyería**: cifras grandes que cuentan al aparecer (+36, 18k, 257, 344).
9. **Visítanos** y un nuevo cierre en el pie: «¿Buscas una pieza en particular? Escríbenos».

## Animaciones y transiciones

- Encabezado que se oculta al bajar y reaparece al subir. La barra de filtros del catálogo y la galería de la ficha se ajustan solas.
- Transiciones suaves entre páginas con la API View Transitions (Chrome y Edge; los demás navegadores navegan normal).
- Imágenes que aparecen con un fundido al terminar de cargar, sobre un brillo de carga.
- Parallax ligado al desplazamiento con CSS (`animation-timeline`), solo en navegadores compatibles.
- Mega menú con apertura en cortina, menú móvil con enlaces escalonados, subrayados animados y acordeones con signo «+» que gira.
- Todo se desactiva con «reducir movimiento» del sistema.

## Archivos modificados

| Archivo | Cambio |
|---|---|
| `assets/css/ramces.css` | Reescrito por completo: nuevo sistema de diseño, portada, tarjetas, ficha, catálogo, guías, diálogos, responsive y movimiento |
| `herramientas/generar-sitio.mjs` | Nueva estructura de la portada, cierre del pie de página y color del navegador |
| `assets/js/inicio.js` | Palabra de fondo y contador del escaparate, relato «el oficio» y cifras animadas |
| `assets/js/nucleo.js` | Encabezado inteligente y fundido de imágenes al cargar |
| `index.html`, `catalogo/`, `guias/`, `joyas/*/`, `404.html` | Regenerados con `node herramientas/generar-sitio.mjs` |
| `docs/capturas/*.webp` | Capturas nuevas |

## Errores previos corregidos de paso

- En la guía de tallas, la tarjeta de calibración se mostraba siempre, aunque no estuviera en modo «Calibrar».
- Las muestras de color de la sección «Materiales» no se veían.
- En el teléfono, la tira de categorías del catálogo, centrada, escondía las primeras categorías.

---

# Cambios de la V4 respecto del proyecto anterior

Base analizada: `definitivo-main (1).zip` (136 MB, 179 archivos). El ZIP original no se modificó y queda como respaldo completo de la versión anterior.

## 1. Problemas encontrados y cómo se resolvieron

| Problema en la versión anterior | Solución en la V4 |
|---|---|
| El catálogo mezclaba 19 tarjetas escritas a mano en el HTML con `catalog.js`, que tenía 8 productos de demostración con precios y stock inventados | Un único `data/catalogo.json` con las 257 joyas reales de la tienda. Se eliminaron los productos, precios y stock ficticios |
| Panel de administración y reservas de demostración que simulaban funciones inexistentes | Se retiraron. Las reservas ahora son **solicitudes por WhatsApp**, indicadas como no confirmadas. La actualización del catálogo se hace con scripts documentados, sin claves en el navegador |
| Varias hojas de estilo y scripts superpuestos (`base.css`, `style.css`, `luxe.css`, `atelier.css`, `v3.css`, `app.js`, `luxe.js`, `atelier.js`, `v3.js`…) | Una hoja de estilos (`assets/css/ramces.css`) y módulos JS pequeños que se cargan según la página |
| El año «1979» aparecía 9 veces, pero **no figura en el sitio oficial** | Se reemplazó por el dato publicado: «Más de 36 años en el rubro». Se explica en la sección de historia por qué no se indica año de fundación |
| Los nombres de colgante-64 y colgante-65 no correspondían a sus fotos | Los nombres ahora salen de la descripción oficial de cada ficha |
| El contador de piezas 3D estaba escrito a mano | Todos los contadores (total, por categoría, por metal, 3D) se calculan desde el catálogo |
| El filtro por presupuesto daba a entender que las joyas cumplían un precio que la tienda no publica | El presupuesto solo se incluye en el mensaje de WhatsApp. El orden por precio se oculta mientras no haya precios |
| Las fichas duplicadas en la tienda (anillo-32/33 y anillos-24/25/26) aparecían repetidas | Detección automática (misma descripción y fotos). Se publica la ficha más antigua y el resto queda registrado como «fusionado» |
| Geometría 3D pesada: mallas en JavaScript base64 de 5 a 8 MB cada una | Conversión a GLB con compresión Meshopt y cuantización. Versión completa y versión liviana (unos 60 mil triángulos) para móviles |
| Fotos sin distinguir entre originales y digitales | Cada imagen tiene etiqueta: fotografía oficial, oficial recortada, retocada (ilustrativa) o render 3D |
| Imágenes de joyas genéricas que no eran de la tienda (`band`, `bracelet`, `chain`, `heart`, `hoops`, `pendant`, `solitaire`, `trilogy`) | No se usan. Siguen disponibles en el ZIP original |

## 2. Datos verificados que usa el sitio

Fuentes: joyeriaramces.cl (Store API pública de WooCommerce, páginas de contacto y textos del sitio) y la biografía pública de Instagram @joyeriaramces, revisadas el 6 de diciembre de 2026.

- Dirección: Ahumada 341, Pasaje Matte, local 344, Santiago.
- WhatsApp y teléfono: +56 9 2779 3657. Correo: contacto@joyeriaramces.cl.
- Horario: lunes a viernes de 09:00 a 18:00, sábado de 09:00 a 13:00.
- «Más de 36 años en el rubro» (texto del sitio oficial, de 2023).
- Retiro en el local. Envíos a la Región Metropolitana y regiones coordinados por WhatsApp.
- Instagram (solo biografía y nombres de destacadas): hechuras especiales, plata y oro 18k, argollas, letras de oro, piochas.

**No se pudo acceder a:**
- Las publicaciones de Instagram, que requieren iniciar sesión. No se usaron.
- Las páginas «Nosotros» y «Noticias» del sitio oficial, que contienen texto de relleno (Lorem Ipsum). No se usaron como fuente.
- Precios, stock, SKU, medios de pago y costos de envío, que la tienda no publica.

## 3. Catálogo

- 261 fichas oficiales: 257 publicadas, 3 fusionadas por duplicado y 1 excluida («Producto de Prueba»).
- Campos: código `RC-<id WordPress>`, nombre, categoría, metal, material, piedras, estilos, medidas (peso, largo, talla), marca (relojes), descripción oficial por líneas, fotos y origen de la información.
- Los nombres visibles corrigen errores de escritura evidentes («Circon» → «circón», «Pusera» → «Pulsera»…). La descripción original se guarda sin cambios en `fuente.descripcionOriginal`.
- Las inconsistencias se señalan en `notas` y en la ficha. Ejemplos: «8k» probablemente es «18k», «Plata 924» probablemente es «925», y algunos metales se deducen de la descripción porque la ficha no tiene categoría.
- Las 261 decisiones están en `docs/registro-importacion.csv`.

## 4. Diseño

**Actualización 7-dic-2026:** el cliente eligió la dirección **C · Marfil boutique** entre tres propuestas (blanco editorial, ciruela nocturna y marfil boutique).
- Fondo marfil cálido con acentos ciruela (#4b2a3a).
- Portada centrada: la joya dentro de un arco y el título debajo.
- Tarjetas de colección y marcos con forma de arco.
- Secciones de estudio 3D, visita y pie de página en ciruela.
- El tema está al final de `assets/css/ramces.css`, en la sección «TEMA MARFIL BOUTIQUE».

Lo anterior de esta sección (paleta, animaciones y móvil) sigue vigente:


- Se conservan la paleta marfil, champán y ciruela y la tipografía Cormorant Garamond con Manrope. Las fuentes van incluidas en el sitio, sin Google Fonts.
- Portada:
  - Escenas con fotografías oficiales recortadas, parallax suave, títulos que aparecen palabra por palabra y pausa automática.
  - Encabezado transparente que se vuelve sólido al bajar, con mega menú con fotos.
- Animaciones: aparición al desplazarse, carruseles con progreso, favoritos animados y modales con transición.
- Todo se desactiva con «reducir movimiento» del sistema.
- Móvil: menú lateral, filtros en hoja inferior, botón flotante de WhatsApp y textos de 16,5 px como mínimo.

## 5. 3D

- Se conservaron los 7 modelos previos, que ahora pertenecen a sus fichas reales: anillo-6, anillo-7, anillo-8, anillo-32, anillo-36, aros-25 y colgante-63.
- Se mantiene la exclusión anterior: `pentagrama-serpiente.glb` (12,6 MB) no estaba en uso y sigue sin publicarse.
- Visor three.js:
  - Materiales PBR: metal ajustado y gemas con transmisión e índice de refracción.
  - Iluminación de estudio, sombra de contacto y controles táctiles.
  - Transición desde la foto, giro automático que se puede pausar y botón «Alta definición».
  - Libera la memoria al cerrar y deja de dibujar cuando no está visible.
- Si el equipo no tiene WebGL, muestra la secuencia 360° (cuando existe) o vuelve a las fotos.
- Peso total: de 42,3 MB de fuentes 3D (incluido el modelo excluido) a 6,9 MB, que contienen las versiones completa y liviana de los 7 modelos.

## 6. Archivos del proyecto anterior que no se publican

Mallas `real3d/0X.js`, `.obj/.mtl`, HDR, texturas sueltas, CSS/JS antiguos, las imágenes genéricas y `pentagrama-serpiente.glb`. Todos siguen en el ZIP original.
