# Informe final · Renovación del catálogo 3D de Ramce's (8 de diciembre de 2026)

Rama: `modelos-3d-reconstruidos` (sin commits ni publicación). El detalle de cada pieza está en `REGISTRO-3D.md`.

## Resultado por pieza

| Pieza | Estado | GLB completo (antes → ahora) | GLB ligero (antes → ahora) | Peso modelado / ficha |
|---|---|---|---|---|
| anillo-7 · Solitario con zafiro ovalado | verificado | 38,4 MB / 1,34 M → 1,56 MB / 175 k | 0,38 MB / 67 k → 0,52 MB / 45 k | ≈ 6,2 g / 4,5 g (**+38 %**) |
| anillo-6 · Solitario con amatista | verificado | 24,2 MB / 1,01 M → 0,31 MB / 52 k | 0,23 MB / 50 k → 0,17 MB / 18 k | 1,39 g / 1,38 g |
| anillo-8 · Juvenil corazón doble | verificado | 30,1 MB / 1,25 M → 0,31 MB / 36 k | 0,25 MB / 60 k → 0,16 MB / 13 k | 1,19 g / 1,25 g (−5 %) |
| anillo-32 · Corona con amatista y circón | verificado | 27,1 MB / 1,10 M → 0,96 MB / 90 k | 0,36 MB / 59 k → 0,52 MB / 43 k | 2,60 g / 2,6 g (calibrado) |
| aros-25 · Aros Mapuche | verificado | 30,5 MB / 1,27 M → 0,09 MB / 14 k | 0,15 MB / 35 k → 0,08 MB / 11 k | 1,89 g / 1,9 g (par) |
| colgante-63 · Árbol de la Vida | verificado | 29,2 MB / 1,21 M → 0,78 MB / 72 k | 0,26 MB / 60 k → 0,34 MB / 31 k | 1,50 g / 1,5 g (calibrado) |
| anillo-36 · Flor con circones, rodio | exportado, **sin enlazar** | 32,8 MB / 1,33 M → 1,20 MB / 110 k | 0,44 MB / 64 k → 0,74 MB / 62 k | 3,60 g / 3,6 g (calibrado) |

Triángulos en miles (k) o millones (M). Los GLB llevan compresión Meshopt, escala en metros, el centro en el origen y el eje Y hacia arriba. No incluyen cámaras, luces ni estuche. El metal lleva el rol `metal` para el visor y las gemas usan materiales KHR (transmisión, IOR y volumen).

- En anillo-7, anillo-32, colgante-63 y anillo-36 el GLB ligero pesa algo más en bytes que el anterior, aunque tiene menos triángulos. La geometría nueva tiene más detalle fino (granulado, pavé, calado), y eso comprime peor.
- «Calibrado» quiere decir que una medida que no se ve en las fotos se ajustó para cuadrar el peso de la ficha:
  - colgante-63: espesor de la placa;
  - anillo-32: sección de la caña;
  - anillo-36: ancho de la caña.

## Discrepancias de peso

- **anillo-7 (+38 %):** el volumen que exigen las fotos da ≈ 5,7 g de oro + 0,5 g de piedra frente a 4,5 g de la ficha. La forma visible coincide con las fotos, así que la diferencia probablemente está en un vaciado interior más profundo que no se ve. No se adelgazó lo visible para forzar el peso.
- **anillo-8 (−5 %):** dentro del margen de las medidas estimadas.
- **Resto:** a menos de 1 % del peso de la ficha.

## Partes estimadas (resumen)

Ninguna ficha trae planos ni vistas cenitales. Estas partes no se ven en las fotos o no se pueden medir en ellas, y se reconstruyeron de forma coherente:

- **anillo-7:** interior vaciado de los hombros, espesor del bisel y dimensiones de la piedra (≈ 10,5 × 8,4 mm, por proporción).
- **anillo-6:** diámetro de la piedra (≈ 6,5 mm), altura de la cesta y unión de la caña con la galería.
- **anillo-8:** tamaño y curvatura de los corazones, espesores y unión de la caña con la placa.
- **aros-25:** espesor de la placa, diámetro de alambre y bolitas, y cierre de la argolla.
- **colgante-63:** espesor y abombado, dorso, forma del asa por detrás, y escala tomada del largo de 3 cm de la ficha.
- **anillo-32:**
  - sección de la caña;
  - espesor de los marcos;
  - cara interior de la corona;
  - diámetro de las piedras (Ø 1,5 mm) y paso de la trama;
  - arcos festoneados;
  - densidad del granulado.
- **anillo-36:**
  - disposición exacta de los pétalos y del capullo, deducida de tomas oblicuas;
  - número (55) y tamaño (Ø 0,85 mm) de los circones;
  - canastillo y dorso;
  - ancho de la caña.

Las tallas se tomaron de la ficha, con contorno = N° + 40 mm. Los materiales son los que declara cada ficha: oro 18k, plata 925, baño de rodio, zafiro, amatista y circón. No se atribuyó ninguna otra composición ni pureza.

## Cambios en el sitio

- `assets/3d/`: los 14 GLB (completo y ligero de las 7 piezas).
- Imágenes regeneradas desde los nuevos maestros:
  - `assets/img/render3d/` (póster 720×900 y 384×480) de anillo-6, 7, 8 y 32;
  - `assets/img/360/` (giro de 16 cuadros) de los mismos cuatro anillos.
  - aros-25 y colgante-63 siguen con su foto oficial como póster, como antes.
- `assets/js/visor3d.js` y su fuente `herramientas/fuentes/visor3d.src.js`: el encuadre usa la esfera envolvente según el aspecto del lienzo. Antes recortaba anillos altos.
- `.gitignore`: deja fuera del repositorio público los maestros `.blend` (80 MB), los respaldos (208 MB), los renders (43 MB), las fotos de referencia y los `.blend1`.
- No se tocaron precios, nombres, descripciones, `data/catalogo.json` ni `index.html`.

## Pendiente de decisión

- **anillo-36:** la ficha no usa 3D (`modelo3d: null`, decisión registrada en `docs/CAMBIOS.md`, V7). El modelo nuevo queda listo en `assets/3d/anillo-36*.glb`, con renders en `renders/anillo-36/`. Para mostrarlo habría que enlazarlo en el catálogo y generar su póster y su giro.
- **Publicación:** los cambios no tienen commit. Publicar en GitHub dispara el despliegue automático.

## Dónde está cada cosa

- `modelos-maestros/<clave>.blend`: escena de la joya con estudio, cámaras, luces y estuche Ramce's, más la escena `Referencias` con las fotos oficiales empaquetadas.
- `renders/<clave>/`: plano principal macro, póster en estuche y cuadros del giro 360.
- `herramientas/<clave>/`: scripts de reconstrucción de las piezas trazadas por código (colgante-63, anillo-32 y anillo-36) y `herramientas/glb_roles.py`.
- `respaldos-3d/2026-12-08/`: todo lo sustituido, con `SHA256SUMS.txt`.
