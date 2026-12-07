# Ramce’s Joyería · Sitio V4 «Atelier Premium»

Propuesta de sitio web para Joyería Ramce’s (Ahumada 341, Pasaje Matte, local 344, Santiago).
Es un sitio **estático**: funciona en GitHub Pages sin servidor, sin base de datos y sin costos.

## Qué incluye

| Área | Contenido |
|---|---|
| Catálogo | 257 joyas reales de la tienda oficial (de 261 fichas: 3 duplicadas fusionadas y 1 ficha de prueba excluida), en `data/catalogo.json` |
| Páginas | Portada, catálogo con filtros, una página por joya (`joyas/<id>/`), guías y página 404 |
| Funciones | Búsqueda instantánea, filtros, orden, favoritos, vistos recientemente, comparador (hasta 3), enlaces para compartir, consultas y solicitudes de reserva por WhatsApp |
| 3D | 7 modelos aproximados (visor three.js, carga bajo demanda, versión liviana para móviles y respaldo 360° sin WebGL) |
| Extras | Asistente de regalos, medidor de talla de anillo con calibración, guía de materiales y cuidados, preguntas frecuentes |

## Estructura

```
index.html                 portada (generada)
catalogo/ guias/ joyas/    páginas (generadas)
404.html                   página de error y respaldo para enlaces de fichas
assets/css/ramces.css      hoja de estilos única
assets/js/                 módulos JavaScript (sin compilación) + visor3d.js empaquetado
assets/3d/                 modelos GLB (completo y -lite)
assets/img/                recortes, retoques, renders y secuencias 360°
data/catalogo.json         catálogo central (única fuente de datos)
data/sitio.json            datos de contacto que usa el navegador
herramientas/              generador, actualizador del catálogo, descarga de imágenes y fuentes
docs/                      documentación, registro de importación e informe de pruebas
```

## Uso rápido

```bash
# ver el sitio en tu computador (cualquier servidor estático sirve)
python3 -m http.server 8000        # luego abre http://localhost:8000

# regenerar las páginas después de cambiar el catálogo o la configuración
node herramientas/generar-sitio.mjs
```

Abrir `index.html` con doble clic **no funciona** (el navegador bloquea la carga del catálogo desde archivos locales): usa un servidor como el de arriba.

## Documentación

- [docs/CAMBIOS.md](docs/CAMBIOS.md): qué cambió respecto de la versión anterior y por qué.
- [docs/ACTUALIZAR-CATALOGO.md](docs/ACTUALIZAR-CATALOGO.md): cómo traer nuevas joyas desde la tienda oficial.
- [docs/PUBLICAR-GITHUB-PAGES.md](docs/PUBLICAR-GITHUB-PAGES.md): cómo publicar.
- [docs/INFORME-PRUEBAS.md](docs/INFORME-PRUEBAS.md): qué se implementó, qué se probó y qué queda pendiente.
- [docs/registro-importacion.csv](docs/registro-importacion.csv): las 261 fichas oficiales y qué se hizo con cada una.

## Avisos importantes

- La tienda **no publica precios**: todas las joyas muestran «Consultar precio».
- Las fotografías se cargan desde joyeriaramces.cl. Para alojarlas en el propio sitio existe `herramientas/descargar-imagenes.mjs`, que debe usarse **solo con autorización de los dueños**.
- Los modelos 3D son **representaciones aproximadas** y así se indican en el sitio.
- Las reservas son **solicitudes** enviadas por WhatsApp: el sitio no cobra, no confirma ni guarda datos personales.
