# Registro de reconstrucción 3D — Ramce's

Inicio: 2026-12-08 · Rama: `modelos-3d-reconstruidos` · Herramienta: Blender 5.3 + MCP for Blender

Respaldo previo a cualquier sustitución: `produccion-3d/respaldos-3d/2026-12-08/` (GLB, vistas 360°, pósteres, `index.html`, `data/catalogo.json`, con `SHA256SUMS.txt`).

Referencias: fotografías oficiales descargadas de `joyeriaramces.cl/wp-content/uploads/` según `data/catalogo.json` → `produccion-3d/referencias/<clave>/`. Sin imágenes de otras joyas.

## Inventario

| Clave | Ficha | Metal | Piedras | Peso / talla (ficha) | Fotos | Estado |
|---|---|---|---|---|---|---|
| anillo-7 | Anillo solitario con zafiro central ovalado (`anillo-solitario-con-zafiro-central-ovalado-2832`) | Oro 18k | zafiro (según ficha) | 4,5 g · N° 15 | 5 | verificado |
| anillo-6 | Anillo solitario con amatista (`anillo-solitario-con-amatista-2826`) | Oro 18k | amatista | 1,38 g · N° 16 | 5 | verificado |
| anillo-8 | Anillo juvenil con corazón doble (`anillo-juvenil-con-corazon-doble-2837`) | Oro 18k | — | 1,25 g · N° 12 | 3 | verificado |
| anillo-32 | Anillo corona con amatista y circón (`anillo-corona-con-amatista-y-circon-3328`) | Plata 925 | amatista, circón | 2,6 g · N° 16 | 4 | verificado |
| aros-25 | Aros Mapuche (`aros-mapuche-3127`) | Oro 18k | — | 1,9 g | 3 | verificado |
| colgante-63 | Colgante Árbol de la Vida (`colgante-arbol-de-la-vida-3679`) | Plata 925 | — | 1,5 g · 3 cm | 3 | verificado |
| anillo-36 | Anillo forma de flor con circones, bañado en rodio (`anillo-forma-de-flor-con-incrustaciones-de-circon-banado-en-3346`) | Plata 925 con baño de rodio | circón | 3,6 g · N° 14 | 3 | exportado · sin enlazar: la ficha no usa 3D (`modelo3d: null`) |

Estados: pendiente → en desarrollo → corregido → exportado → integrado → verificado.

## Bitácora

### anillo-7 · Solitario con zafiro central ovalado — verificado

- **Maestro:** `modelos-maestros/anillo-7.blend` (escena `Anillo_Zafiro` + escena `Referencias` con las 5 fotos oficiales; imágenes y HDRI empaquetados; modificadores editables; colecciones `Estudio` y `Estuche_Ramces`).
- **Geometría:** caña barrida de sección superelipse con ancho/espesor variables, apertura posterior por booleana, hombros vaciados; bisel de pared fina con asiento y labio; cordones torcidos (3 hebras) y nervios a ±34,8° / ±40,0° / ±45,2° / ±50,4°; piedra oval brillante (8 principales, estrellas, medias lunas inferiores, 96 puntos de filetín).
- **Materiales:** oro amarillo pulido y cincelado (rugosidad por oclusión), zafiro con transmisión, IOR 1,77, dispersión Abbe 72 y absorción volumétrica azul.
- **Web:** `assets/3d/anillo-7.glb` 1,5 MB / 175 k triángulos (antes 37 MB) y `anillo-7-lite.glb` 0,5 MB / 45 k; meshopt, KHR transmission/volume/ior; rol `metal` en el oro, la gema conserva su material KHR. Escala en metros, centrado en el origen, Y arriba.
- **Imágenes:** póster `assets/img/render3d/anillo-7.webp` (720×900) y `-480.webp`; giro `assets/img/360/anillo-7.webp` (16 cuadros). Renders Cycles en `renders/anillo-7/`.
- **Visor:** `visor3d.js` encuadraba por la mayor dimensión y recortaba el anillo; ahora encuadra por esfera envolvente según el aspecto del lienzo (`frame()`), con distancia mínima = 1,1 × radio. Cambio replicado en `herramientas/fuentes/visor3d.src.js`.
- **Verificado:** ficha del producto y sección protagonista de la portada a 1440 px, sin errores en consola.
- **Partes estimadas:** el interior de los hombros (vaciado) y el espesor del bisel no se ven en las fotos; diámetro interior 17,5 mm según talla N° 15; dimensiones de la piedra (≈ 10,5 × 8,4 mm) deducidas de la proporción con la caña en las fotos.
- **Discrepancia de peso:** el volumen modelado da ≈ 5,7 g de oro + 0,5 g de piedra frente a 4,5 g de la ficha. El aspecto coincide con las fotos; la diferencia se atribuye a un vaciado interior más profundo en la pieza real que no es visible.

### anillo-6 · Solitario con amatista — verificado

- **Maestro:** `modelos-maestros/anillo-6.blend` (escena `Anillo_Amatista` + `Referencias` con las 5 fotos oficiales; recursos empaquetados).
- **Geometría:** caña de sección rectangular redondeada (superelipse) 1,45 × 0,90 mm que crece a 1,55 × 1,15 mm bajo la cabeza; cesta de 4 garras de alambre redondo Ø 0,68 mm en diagonal respecto de la caña, con puntas curvadas sobre la corona y remate esférico; dos galerías circulares (Ø alambre 0,54 mm), la superior asienta el pabellón y la inferior apoya sobre la caña; piedra redonda brillante (tabla 57 %, corona 34,5°, pabellón 40,8°, 8 principales, 16 medias lunas superiores e inferiores, filetín de 128 puntos) generada por intersección de semiespacios.
- **Materiales:** oro amarillo pulido; amatista (según ficha) con transmisión, IOR 1,544 y absorción volumétrica violeta. El visor web usa un tono algo más azul (`web_volumen_color` del material maestro, aplicado solo al exportar) porque three.js tiñe la transmisión más magenta que Cycles.
- **Web:** `anillo-6.glb` 0,3 MB / 51,6 k triángulos (antes 24 MB) y `anillo-6-lite.glb` 0,17 MB / 18,4 k. Póster, miniatura y giro de 16 cuadros regenerados.
- **Peso:** oro modelado 89,5 mm³ ≈ 1,39 g frente a 1,38 g de la ficha.
- **Partes estimadas:** diámetro de la piedra (≈ 6,5 mm, por proporción con la caña en las fotos 3 y 4) y diámetro interior 17,8 mm según talla N° 16; altura de la cesta deducida de la profundidad estándar del pabellón; el punto de unión caña-galería inferior no se ve con claridad.
- **Verificado:** ficha del producto a 1440 px (visor completo, encuadre íntegro, sin errores en consola).

### anillo-8 · Anillo juvenil con corazón doble — verificado

- **Maestro:** `modelos-maestros/anillo-8.blend` (escena `Anillo_Corazones` + `Referencias` con las 3 fotos oficiales).
- **Geometría:** caña continua 1,20 × 0,80 mm (superelipse), diámetro interior 16,55 mm (talla N° 12 según la guía del sitio: contorno = N° + 40 mm); placa de 0,60 mm con dos corazones calados entrelazados (lóbulos circulares, costados rectos, punta aguda, espiga interior en el escote) unidos por booleana exacta, con la almendra central donde se cruzan los trazos; chaflán plano de 0,17 mm en las aristas superiores (talla diamantada) y redondeo leve en las inferiores; placa curvada sobre la caña (≈ ±50°), que se ve a través de los calados como en las fotos.
- **Web:** `anillo-8.glb` 0,31 MB (antes 30 MB) y `anillo-8-lite.glb` 0,16 MB. Se exporta **tendido** (eje del anillo vertical) para que los corazones queden de frente a la cámara inicial del visor, igual que el modelo anterior. Póster, miniatura y giro regenerados.
- **Estudio:** se agregó `Tarjeta_Reflejo_Superior` y la `Caja_Luz_360` visible solo en reflejos para los renders en estuche: las caras planas de oro reflejaban el fondo oscuro y salían negras.
- **Peso:** oro modelado 77,0 mm³ ≈ 1,19 g frente a 1,25 g de la ficha (−5 %).
- **Partes estimadas:** tamaño de los corazones (≈ 9,6 × 9,0 mm) y su curvatura sobre la caña, deducidos de las fotos 1 y 2; espesores de placa y caña; la unión exacta caña-placa en los extremos no se aprecia en las fotos.
- **Verificado:** ficha del producto a 1440 px, sin errores en consola.

### aros-25 · Aros Mapuche — verificado

- **Maestro:** `modelos-maestros/aros-25.blend` (escena `Aros_Mapuche` + `Referencias` con las 3 fotos oficiales). El par comparte tres mallas (`Placa`, `Argolla`, `Bolitas`), así que un ajuste en una se refleja en los dos aros.
- **Geometría:** placa de 11,9 × 11,4 mm y 0,52 mm de espesor, con borde superior recto, contorno inferior redondeado y tres calados en media luna escalonados; argolla ovalada de alambre redondo Ø 0,66 mm (≈ 9,9 × 9,5 mm por fuera) que nace de las esquinas superiores; una bolita de Ø 2,2 mm en cada esquina, en la unión placa-argolla; aristas con bisel suave.
- **Materiales:** oro amarillo pulido (el mismo `Oro_18k_Pulido` de los anillos).
- **Web:** `aros-25.glb` 0,09 MB / 14,1 k triángulos (antes 30 MB) y `aros-25-lite.glb` 0,08 MB / 11,0 k. Se exporta el par de frente, separado y con un leve giro opuesto, centrado en el origen. El póster sigue siendo la foto oficial recortada (la ficha no usa render ni giro 360).
- **Peso:** par modelado ≈ 1,89 g frente a 1,9 g de la ficha (espesor de placa ajustado de 0,42 a 0,52 mm para cuadrar el peso).
- **Partes estimadas:** espesor de placa, diámetro del alambre de la argolla y de las bolitas, y la forma exacta del cierre de la argolla (no se ve en las fotos); medidas generales deducidas por proporción, sin una medida de referencia en la ficha.
- **Verificado:** ficha del producto a 1440 px (visor completo, encuadre íntegro, sin errores en consola).

### colgante-63 · Colgante Árbol de la Vida — verificado

- **Maestro:** `modelos-maestros/colgante-63.blend` (escena `Colgante_Arbol` + `Referencias` con las 3 fotos oficiales). Scripts de reconstrucción en `herramientas/colgante-63/`.
- **Geometría:** el calado del árbol se trazó de la propia foto 3: se ajustó una elipse al contorno del disco para quitar la inclinación de la toma (corrección afín a círculo, verificada contra la foto 1), se separó la plata del terciopelo por luminancia y se obtuvo el contorno con interpolación subpíxel (marching squares sobre la máscara suavizada). Cada rama, hoja y raíz tiene relieve abombado según su ancho y dorso plano. Aro exterior perfecto de Ø 22,2 mm y 0,84 mm de ancho (ancho medido por sectores en ambas fotos), argolla fundida en el borde superior (Ø 3,2 / 2,1 mm) y asa plegada en lágrima, de cinta 3,4 → 1,9 mm, que abraza la argolla.
- **Material:** plata pulida (`Plata_925_Pulida`, según ficha).
- **Web:** `colgante-63.glb` 0,78 MB / 72 k triángulos (antes 29 MB / 1,2 M) y `colgante-63-lite.glb` 0,34 MB / 31 k (antes 0,26 MB). Se exporta de pie, con el árbol mirando a la cámara inicial del visor. El póster sigue siendo la foto oficial recortada (la ficha no usa render ni giro 360).
- **Estudio:** se agregó `Bandera_Negra_Reflejo` (panel negro visible solo en reflejos), porque la plata pulida reflejaba el satín blanco y se veía plana; el desenfoque de brillos se bajó de 0,30 a 0,15.
- **Peso:** 1,50 g con plata 925 a 10,36 g/cm³ (disco 132,8 mm³ + asa 12,0 mm³). El espesor se calibró con ese peso: 0,29 mm en los cantos y 0,60 mm en el centro de las ramas anchas.
- **Partes estimadas:** espesor y abombado (no hay vista lateral clara; se dedujeron del peso), dorso plano (no se fotografió), forma exacta del asa por detrás y su cierre, y medida del disco obtenida del largo de 3 cm de la ficha (largo total = 2,70 radios en la foto 1). Los detalles menores de 0,1 mm (vetas en hojas, textura del tronco) no se reproducen.
- **Verificado:** ficha del producto en viewport móvil (375 px): se cargan el GLB completo y el ligero, sin errores en consola.

### anillo-32 · Anillo corona con amatista y circón — verificado

- **Maestro:** `modelos-maestros/anillo-32.blend` (escena `Anillo_Corona` + `Referencias` con las 4 fotos oficiales empaquetadas). Scripts en `herramientas/anillo-32/` (`construye.py` corona y caña, `piedras.py`, `render.py`, `giro360.py`, `exporta_glb.py`).
- **Geometría:** corona calada tendida sobre la parte superior de la caña, con las puntas hacia un costado del dedo, como en las fotos 3 y 4. Trama de 16 triángulos equiláteros de 2,94 mm de lado en tres filas (9 + 6 + 1), curvada sobre un radio de 9,9 mm (paso angular de 17°, medido por escorzo en las fotos). Cada triángulo es un marco abombado de 1,15 mm de alto con granulado (641 granitos en total), asiento central para una piedra y 3 garras hacia los vértices. Bajo la primera fila hay arcos festoneados con granulado y nudos en las uniones. La caña tiene perfil en D de 2,30 × 1,54 mm y un diámetro interior de 17,8 mm (talla N° 16).
- **Piedras:** 6 amatistas (la pirámide central) y 10 circones blancos, según la ficha. Son brillantes redondos de Ø 1,5 mm.
- **Materiales:** plata pulida (`Plata_925_Pulida`); amatista con transmisión, IOR 1,544 y absorción volumétrica violeta; circón blanco con transmisión e IOR 2,0.
- **Web:** `anillo-32.glb` 0,96 MB / 90 k triángulos (antes 27 MB / 1,1 M) y `anillo-32-lite.glb` 0,52 MB / 43 k (antes 0,36 MB / 59 k). Se exporta de pie, con la corona arriba y la cara del anillo hacia la cámara inicial del visor, igual que anillo-6. Tras `glb_roles.py` se añadió `KHR_materials_volume` a las gemas: amatista con `attenuationColor` [0,62, 0,30, 0,95], 0,6 mm y espesor 0,9 mm; circón con espesor 0,9 mm. Ambas se dejaron de una sola cara.
- **Imágenes:**
  - plano principal y póster en estuche en `renders/anillo-32/`;
  - póster web `assets/img/render3d/anillo-32.webp` (720×900) y `-480.webp`;
  - giro `assets/img/360/anillo-32.webp` de 16 cuadros. La cámara del giro va a 34° de elevación y el anillo inclinado 16° hacia ella, para que el cuadro inicial muestre la corona como en la foto 4.
- **Peso:** 2,60 g, de los que 2,54 g son plata (corona 56,4 mm³ + caña 188,7 mm³) y 0,06 g son piedras, frente a 2,6 g de la ficha. La sección de la caña se calibró con ese peso.
- **Partes estimadas:**
  - sección y ancho de la caña (las fotos solo muestran el tramo superior; se ajustaron al peso);
  - espesor y abombado de los marcos de la corona;
  - cara interior de la corona y unión exacta corona-caña (no visibles);
  - diámetro de las piedras (por proporción con los marcos);
  - paso de la trama;
  - forma de los arcos festoneados bajo la primera fila;
  - densidad del granulado (aproximada).
- **Verificado:** ficha del producto en viewport móvil (375 px): carga el GLB ligero, las amatistas se ven violeta y no hay errores en consola. El GLB completo se revisó importándolo en Blender.

### anillo-36 · Anillo forma de flor con circones, bañado en rodio — exportado, sin enlazar

- **Situación:** según `docs/CAMBIOS.md` (V7), esta ficha se dejó sin 3D a propósito (`modelo3d: null`), pero sus GLB seguían en `assets/3d/`. Se reconstruyeron para que el archivo existente sea fiel a la pieza. **No se enlazó a la ficha:** activarlo es decisión de la joyería.
- **Maestro:** `modelos-maestros/anillo-36.blend` (escena `Anillo_Flor` + `Referencias` con las 3 fotos oficiales empaquetadas). Scripts en `herramientas/anillo-36/` (`construye.py`, `piedras.py` + `asientos.json`, `render.py`, `exporta_glb.py`).
- **Geometría:**
  - cabeza en flor de 12,9 mm, con contorno de 4 lóbulos;
  - pétalos en espiral alrededor de un capullo triangular en relieve: 4 exteriores (cada uno monta sobre el siguiente) y 3 interiores;
  - rebordes pulidos de 0,32 mm en cada borde de pétalo y labio pulido en el contorno;
  - pavé de 55 circones brillantes de Ø 0,85 mm, en filas que siguen los bordes, con ~1.040 granitos irregulares alrededor;
  - pared lateral pulida de ~1,3 mm;
  - canastillo hueco en cuenco hasta la caña;
  - caña de sección rectangular redondeada, de 1,40 mm de espesor, con ancho de 2,31 mm que crece a 2,91 mm en los hombros, y diámetro interior de 17,2 mm (talla N° 14).
- **Materiales:** plata con baño de rodio (`Plata_Rodinada`, más blanca y con menos rugosidad que la plata pulida); circón blanco con transmisión e IOR 2,0.
- **Web:** `anillo-36.glb` 1,2 MB / 110 k triángulos (antes 32,8 MB / 1,33 M) y `anillo-36-lite.glb` 0,74 MB / 62 k (antes 0,44 MB / 64 k). Se exporta de pie, con la flor arriba, igual que los demás anillos. Al circón se le añadió `KHR_materials_volume` (espesor 0,75 mm). No se generaron póster ni giro porque la ficha no los usa.
- **Peso:** 3,60 g frente a 3,6 g de la ficha: flor 108,0 mm³ + canastillo 52,6 mm³ + caña 181,4 mm³ de plata, y 0,06 g de circones. El ancho de la caña se calibró con ese peso.
- **Partes estimadas:**
  - disposición exacta de los pétalos y del capullo: no hay vista cenital; se dedujo de las fotos oblicuas 1 y 3 y de la frontal 2;
  - número y tamaño de los circones (las fotos no permiten contarlos uno a uno);
  - forma del canastillo y dorso ahuecado de la flor (no visibles);
  - ancho de la caña (calibrado al peso).
- **Revisado:** el GLB ligero se importó en Blender (forma, pavé y roles correctos). No se verificó en el sitio porque ninguna página lo carga.
