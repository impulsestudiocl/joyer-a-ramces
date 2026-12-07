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
