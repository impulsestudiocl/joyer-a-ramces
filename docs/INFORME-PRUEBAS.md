# Pruebas V6 + Ultra 3D (7 de diciembre de 2026)

- Los siete GLB nuevos tienen cabecera glTF 2.0 válida y longitud declarada igual al tamaño del archivo.
- Flujos funcionales: 32/32 correctos, sin errores de consola.
- Accesibilidad (axe, movimiento reducido): sin infracciones en inicio, catálogo, guías y ficha.
- Ultra HD (Chrome con renderizado por software): en escritorio el estudio carga `anillo-7.glb` Ultra y cambia a `aros-25.glb` Ultra; en 390 px carga `anillo-7-lite.glb` y el botón «Ultra HD» carga la versión completa; la ficha de escritorio carga el modelo Ultra. Los únicos errores de consola fueron las fotos remotas de joyeriaramces.cl, bloqueadas desde el entorno de pruebas.
- No medido: tiempo de descarga real de 30 a 50 MB por modelo ni uso de memoria en equipos reales.

# Informe de pruebas · Ramce’s

## Pruebas de la V6 «Cinematográfica» (7 de diciembre de 2026)

Chrome sin interfaz con Playwright contra un servidor local, con WebGL por software (SwiftShader). Scripts en `docs/pruebas/`.

| Prueba | Resultado |
|---|---|
| Flujos funcionales (`flows.mjs`, actualizado para el asistente de 7 pasos) | 32 de 32 correctos, sin errores de consola |
| Desbordes horizontales (`smoke.mjs`, 320, 375, 390, 430, 768, 1024, 1440 y 1920 px × 5 páginas) | Sin desbordes ni errores en las 40 combinaciones |
| Accesibilidad (`axe.mjs` con movimiento reducido y `axe-con-movimiento.mjs` sin reducirlo, WCAG 2.1 AA) | Sin infracciones en inicio, catálogo, guías y ficha |
| Joya protagonista | Verificada en 4 puntos del recorrido en escritorio (modelo 3D) y en el teléfono (secuencia de imágenes) |
| Estudio Ramce’s | Encendido del 3D, cambio de luz y selector verificados en capturas |
| Vista rápida, mega menú, menú móvil, asistente visual, ficha en 3D | Verificados en capturas |

**Limitaciones:**
- El equipo de pruebas no tiene acceso a joyeriaramces.cl. En las capturas, las fotos oficiales remotas se reemplazaron por recortes locales, por eso algunas tarjetas muestran una joya distinta a su nombre. Los recortes locales, el 3D y el diseño sí son los reales.
- No se probó en Safari ni en iOS reales. `@property` (transición del color de luz), las View Transitions y `:has()` son mejoras progresivas: si un navegador no las soporta, la página sigue funcionando sin ese efecto.
- No se midió el rendimiento en un teléfono de gama media real. La joya protagonista usa imágenes en el teléfono (no 3D) para cuidar el rendimiento.

---

## Pruebas de la V5 «Galería» (7 de diciembre de 2026)

Mismo entorno y scripts que la V4 (`docs/pruebas/`), con Chrome sin interfaz y Playwright contra un servidor local.

| Prueba | Resultado |
|---|---|
| Flujos funcionales (`flows.mjs`) | 32 de 32 correctos, sin errores de consola |
| Desbordes horizontales (`smoke.mjs`, 8 anchos × 5 páginas) | Sin desbordes. Solo se detectaron elementos decorativos dentro de secciones con `overflow: hidden` (órbitas y palabra de fondo), que no generan desplazamiento |
| Accesibilidad (`axe.mjs`, WCAG 2.1 AA) | Sin infracciones en inicio, catálogo, guías y ficha |
| Visor 3D | Probado en la ficha del anillo con zafiro: carga y se ve correctamente |

**Limitación (igual que en la V4):** el equipo de pruebas no tiene acceso a joyeriaramces.cl. En las capturas de `docs/capturas/`, las fotos oficiales remotas se reemplazaron por recortes locales sobre fondo blanco, por eso algunas tarjetas muestran una joya distinta a su nombre. Los recortes locales, el 3D y el diseño sí son los reales. Falta revisar el sitio publicado con las fotos oficiales cargando.

**No probado:** Safari e iOS reales (las transiciones entre páginas y el parallax por desplazamiento son mejoras progresivas que Safari puede no mostrar, sin afectar el uso).

---

Fecha: 6 de diciembre de 2026. Pruebas repetidas el 7 de diciembre tras el rediseño «Marfil boutique»: 40 combinaciones de ancho sin desbordes ni errores, 32 de 32 flujos correctos, axe sin infracciones.

**Entorno de las pruebas:**
- Google Chrome sin interfaz, controlado con Playwright, contra un servidor local (`python3 -m http.server`).
- Los scripts usados están en `docs/pruebas/`. Usan rutas del equipo de pruebas: ajústalas antes de usarlos.

**Limitación importante:** el equipo de pruebas **no tenía acceso a joyeriaramces.cl**.
- Las fotografías oficiales, que el sitio carga desde ese servidor, se reemplazaron por un recuadro gris en las capturas o se bloquearon.
- El diseño, los recortes locales, el 3D y todas las funciones sí se probaron.
- La carga real de esas fotos y su efecto en la velocidad **no** se midieron.

## 1. Implementado, probado y pendiente

| Funcionalidad | Implementado | Probado | Cómo se probó |
|---|---|---|---|
| Catálogo central con 257 joyas, duplicados y registro | Sí | Sí | Conteos del JSON y del CSV (257 importadas, 3 fusionadas, 1 excluida) |
| Contadores automáticos (total 257, 3D 7, por categoría) | Sí | Sí | Prueba automática |
| Búsqueda instantánea con autocompletado y atajo «/» | Sí | Sí | «zafiro» da 7 resultados; en el catálogo, «cruz» da 15 |
| Alternativas cuando no hay resultados | Sí | Sí | Búsqueda sin coincidencias |
| Filtros (tipo, material, ley, piedras, estilo, marca, 3D) con contadores y estado en la URL | Sí | Sí | `?cat=Aros&metal=Oro` da 25, todas de aros de oro |
| Orden; el orden por precio se oculta sin precios | Sí | Sí | Prueba automática |
| Carga progresiva (24 joyas por tanda) | Sí | Sí | De 24 a 48 tarjetas |
| Favoritos, contador y lista enviada en un solo mensaje de WhatsApp | Sí | Sí | 3 favoritas producen 3 códigos RC en un mensaje |
| Comparador de hasta 3 joyas y tabla | Sí | Sí | El cuarto clic no se agrega |
| Vistos recientemente | Sí | Parcial | Se muestra en la ficha; no hubo prueba dedicada |
| Ficha: galería, miniaturas, deslizar, lupa, ampliación | Sí | Parcial | Probado que carga y que las capturas cuadran. Sin las fotos oficiales no se revisó la lupa con imágenes reales |
| WhatsApp en la ficha con nombre, código y enlace | Sí | Sí | Se revisó el texto del enlace wa.me |
| Solicitud de reserva (sin confirmación ni pago) | Sí | Sí | El formulario lo advierte y abre WhatsApp |
| Compartir (menú del teléfono o copiar enlace) | Sí | No | Requiere interacción del sistema operativo |
| Relacionados | Sí | Sí | 4 o más tarjetas |
| Ficha dinámica `joyas/?id=` y 404 que redirige | Sí | Parcial | Probada `?id=`. La redirección del 404 solo ocurre en GitHub Pages: pendiente de verificar al publicar |
| Visor 3D (7 modelos) | Sí | Sí | Los 7 renderizan en 1,8 a 2,8 s con WebGL por software. Capturas en `docs/capturas/modelos-3d.webp` |
| Botón «Alta definición» en móvil y respaldo 360° sin WebGL | Sí | No | Requiere un dispositivo real o simular la falta de WebGL |
| Asistente de regalos | Sí | Sí | «Aniversario + Anillo + Oro» da 9 sugerencias, todas anillos de oro; el envío por WhatsApp incluye la ocasión |
| Guía de tallas con calibración | Sí | Sí | Un contorno de 54 mm da 17,2 mm de diámetro y la referencia N° 14 |
| Menú móvil, filtros en hoja inferior y mega menú | Sí | Sí | Abren, cierran y aplican filtros |
| Movimiento reducido | Sí | Sí | La portada inicia en pausa |
| Mapa que carga solo a pedido | Sí | No | Google está bloqueado en el equipo de pruebas |
| Actualizador del catálogo | Sí | Con simulación | Una API local imitó la de la tienda (2 fichas, 1 nueva con imagen de otro formato) y se corrió todo el proceso: descargar, construir y generar |
| Descarga de imágenes a WebP | Sí | Con simulación | Servidor local de imágenes: se crean las versiones 400, 800 y 1440 y se cambia la base del catálogo |
| Actualizador contra la API real | Sí | **No** | Desde el equipo de pruebas no se llega a la tienda. Ejecútalo en tu computador |

## 2. Diseño adaptable (8 anchos)

- **Anchos:** 320, 375, 390, 430, 768, 1024, 1440 y 1920 px. Por debajo de 800 px se simuló un teléfono con pantalla táctil.
- **Páginas:** portada, catálogo, guías y dos fichas, en total 40 combinaciones.
- **Resultado final:** sin desborde horizontal y **sin errores ni avisos en la consola** en las 40.
- **Errores corregidos durante las pruebas:**
  - El mega menú desbordaba en móvil.
  - Los textos de la portada eran demasiado anchos.
  - El logo se partía en varias líneas.
  - La foto de la portada se salía de su marco.
  - La barra superior quedaba muy alta en móvil.
  - La etiqueta de la foto tapaba el selector 3D.
  - En las páginas internas el menú quedaba fuera de lugar en móvil.
  - Una barra vacía del comparador y un aviso de error oculto podían verse en la parte inferior de la pantalla. Se corrigió el 7 de diciembre.

## 3. Accesibilidad

- **Prueba automática:** axe-core 4 con las reglas WCAG 2.0, 2.1 AA y buenas prácticas, en portada, catálogo, guías y una ficha. **0 infracciones** después de las correcciones:
  - contraste del encabezado y de algunos textos;
  - estructura de títulos;
  - zonas de la página sin región definida;
  - subrayado de enlaces dentro de texto.
- **Diseño pensado para personas mayores:**
  - textos de 16,5 a 17 px;
  - botones de 42 a 56 px;
  - foco visible;
  - etiquetas en los controles;
  - enlace para saltar al contenido;
  - el carrusel de la portada se puede pausar.
- **Pendiente:** revisión manual con lector de pantalla (VoiceOver o TalkBack) y con personas mayores reales. Las pruebas automáticas no reemplazan esa revisión.

## 4. Lighthouse (medido, con condiciones)

Lighthouse 13.7 con el perfil móvil por defecto (red y CPU simuladas) y las imágenes de joyeriaramces.cl **bloqueadas**:

| Página | Rendimiento | Accesibilidad | Buenas prácticas | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Portada | 92 | 100 | 100 | 100 | 3,3 s | 0 | 40 ms |
| Catálogo | 100 | 100 | 100 | 100 | 1,4 s | 0,001 | 0 ms |
| Ficha (anillo zafiro) | 86–100 | 100 | 100 | 100 | 1,2 s | 0 | 0–530 ms |
| Guías | 100 | 100 | 100 | 100 | 1,2 s | 0,003 | 0 ms |

Medición repetida después del rediseño «Marfil boutique» (7-dic-2026). En la ficha, una de tres corridas dio 530 ms de TBT y 86 de rendimiento; las otras dos dieron 100. Es variación del equipo de pruebas, pero conviene confirmarlo con la URL publicada.

**Cómo leer estos números:**
- **No equivalen al sitio publicado.** Con las fotos oficiales, el catálogo y las fichas cargarán más bytes y su LCP probablemente subirá. Hay que medir de nuevo después de publicar, con PageSpeed Insights o con Lighthouse sobre la URL real.
- **Meta no cumplida:** el LCP de la portada (3,3 s simulado) **no cumple** la meta de menos de 2,5 s. Ya se agregaron imagen adaptable y precarga. Próximo paso sugerido: una versión del recorte de portada de 720 px, o reducir el efecto de sombra del recorte.
- **No medido:** INP. Requiere interacción real o datos de usuarios reales.

## 5. SEO

- **Incluido:**
  - título y descripción por página;
  - Open Graph;
  - direcciones fáciles de leer (`/joyas/anillo-solitario-con-zafiro-central-ovalado-2832/`);
  - páginas estáticas que se leen sin JavaScript.
- **Datos estructurados:**
  - JewelryStore con dirección, teléfono y horario, sin coordenadas inventadas;
  - Product sin precio ni stock;
  - FAQPage;
  - BreadcrumbList.
- **Pendiente:** canonical, `og:url` y `sitemap.xml` se generan **cuando se configure la URL pública** (ver PUBLICAR-GITHUB-PAGES.md).

## 6. Pendientes recomendados

1. Publicar y medir de nuevo con las fotos reales.
2. Probar en teléfonos reales: un iPhone con Safari y un Android de gama media. Revisar el 3D, la vista 360° y compartir.
3. Pedir a los dueños: autorización para alojar las fotos, precios (si quieren publicarlos), medios de pago y año de fundación.
4. Revisión manual de accesibilidad con lector de pantalla.
5. Configurar `urlBase` y registrar el sitemap en Google Search Console.
