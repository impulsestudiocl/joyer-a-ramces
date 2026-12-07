# Cómo actualizar el catálogo

El catálogo del sitio (`data/catalogo.json`) se construye a partir del **catálogo público** de joyeriaramces.cl (la Store API de WooCommerce, que cualquier navegador puede leer sin claves). No se usan contraseñas ni claves privadas, y nada sensible queda en el sitio.

## Requisitos (gratuitos)

- **Node.js 18 o superior**: https://nodejs.org
- **Python 3**: https://www.python.org (en macOS y Linux suele venir instalado)
- Conexión a internet desde tu computador

## Pasos

Abre una terminal **en la carpeta del sitio** y ejecuta:

```bash
# 1) Descargar el catálogo oficial y ver qué cambió (no modifica el sitio)
node herramientas/actualizar-catalogo.mjs
```

El script hace lo siguiente:
- Pide las fichas página por página, con pausas entre peticiones.
- Guarda `herramientas/datos/oficial-AAAA-MM-DD.txt`.
- Crea el informe `herramientas/datos/informe-AAAA-MM-DD.md`, que muestra:
  - fichas nuevas;
  - fichas que ya no están en la tienda;
  - fichas con la descripción cambiada;
  - fichas con precio publicado;
  - categorías desconocidas;
  - problemas con las fotos.

Revisa el informe. Si todo está bien:

```bash
# 2) Construir el catálogo (reemplaza la fecha por la del archivo descargado)
python3 herramientas/construir-catalogo.py herramientas/datos/oficial-AAAA-MM-DD.txt . AAAA-MM-DD

# 3) Regenerar las páginas
node herramientas/generar-sitio.mjs
```

Para terminar, prueba el sitio en local (`python3 -m http.server 8000`) y publícalo (ver PUBLICAR-GITHUB-PAGES.md).

## Qué se conserva al actualizar

`construir-catalogo.py` vuelve a aplicar automáticamente:
- Las **imágenes locales**: recortes, retoques y renders (diccionario `LOCAL`).
- Los **modelos 3D** (diccionario `MODELS`).
- Las **joyas destacadas** (lista `FEATURED`).
- Las **correcciones de escritura** de los nombres (`FIX`, `LOWER`, `PROPER`).
- La **detección de duplicados** y la exclusión de la ficha de prueba.

Todo se identifica por el *slug* oficial de la ficha (por ejemplo `anillo-7`). Si una joya con modelo 3D desaparece de la tienda, el script avisa y no publica el modelo.

## Cambios manuales frecuentes

| Quiero… | Dónde |
|---|---|
| Destacar otra joya | Agrega su slug oficial a `FEATURED` en `herramientas/construir-catalogo.py` |
| Asociar un nuevo modelo 3D | Copia `nombre.glb` y `nombre-lite.glb` a `assets/3d/` y agrega la entrada en `MODELS` |
| Agregar un recorte o retoque | Copia el `.webp` (y su versión `-480.webp`) a `assets/img/...` y agrégalo en `LOCAL` con su tipo (`recorte`, `retoque` o `render`) |
| Cambiar teléfono, horario o dirección | `herramientas/sitio.config.json` y luego `node herramientas/generar-sitio.mjs` |
| Cambiar las imágenes de la portada | `heroRecortes` en `herramientas/sitio.config.json` (deben tener recorte en `assets/img/oficial-recortado/`) |
| Corregir un nombre mal escrito | Agrega la regla en `FIX` de `construir-catalogo.py` (la descripción oficial no se toca) |

## Precios

Hoy la tienda no publica precios y todas las joyas muestran «Consultar precio». Si algún día los publica:
1. El informe lo indicará.
2. Habría que leer `prices.price` en `actualizar-catalogo.mjs` y en `construir-catalogo.py`.
3. El sitio ya está preparado:
   - Muestra el precio cuando `precio` es un número.
   - Activa el orden por precio.

## Fotografías

Las fotos se cargan desde joyeriaramces.cl. Si los dueños autorizan alojarlas en el propio sitio:

```bash
npm install sharp
node herramientas/descargar-imagenes.mjs     # guarda copia original y versiones WebP 400/800/1440
node herramientas/generar-sitio.mjs
```

Después de cada actualización del catálogo vuelve a ejecutar `descargar-imagenes.mjs`. Solo procesa lo nuevo, pero hace falta porque `construir-catalogo.py` deja otra vez la dirección remota. Los originales se guardan en `herramientas/originales/`, una carpeta excluida de git.

## Herramientas de preparación (opcionales)

En `herramientas/fuentes/` están los scripts que convirtieron los modelos 3D (`optimizar-3d.mjs`) y prepararon las imágenes (`preparar-recursos.mjs`), además del código fuente del visor (`visor3d.src.js`). Para recompilar el visor:

```bash
npm install three esbuild
npx esbuild herramientas/fuentes/visor3d.src.js --bundle --format=esm --minify --outfile=assets/js/visor3d.js
```
