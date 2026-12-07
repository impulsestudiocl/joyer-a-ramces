# Publicar en GitHub Pages (gratis)

## 1. Subir el sitio

**Opción A, desde la web de GitHub (sin terminal)**

1. Crea un repositorio (por ejemplo `ramces`) en https://github.com/new.
2. Entra a «Add file» → «Upload files».
3. Arrastra **el contenido** de esta carpeta, no la carpeta misma. Deben quedar en la raíz del repositorio `index.html`, `assets/`, `data/`, `joyas/`, etc.
4. Confirma con «Commit changes».

GitHub acepta hasta 100 archivos por subida desde la web. El sitio tiene unos 390 archivos, así que tendrás que subirlo en partes, por ejemplo carpeta por carpeta. La opción B es más cómoda.

**Opción B, con git**

```bash
cd carpeta-del-sitio
git init
git add .
git commit -m "Sitio Ramce's V4"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/ramces.git
git push -u origin main
```

## 2. Activar Pages

En el repositorio entra a **Settings → Pages**. En «Build and deployment» elige:
- **Source:** Deploy from a branch
- **Branch:** `main`
- **Carpeta:** `/ (root)`

Guarda. Después de uno o dos minutos el sitio queda en `https://TU-USUARIO.github.io/ramces/`.

El archivo `.nojekyll` ya está incluido, para que GitHub publique todas las carpetas tal cual.

## 3. Completar la URL pública (SEO)

Las etiquetas canónicas, `og:url`, el `sitemap.xml` y los datos estructurados con URL necesitan la dirección definitiva. Para no inventarla, la V4 se entrega **sin ella**.

1. Edita `herramientas/sitio.config.json` → `"urlBase": "https://TU-USUARIO.github.io/ramces/"`. Debe terminar en `/`.
2. Ejecuta `node herramientas/generar-sitio.mjs`.
3. Sube los cambios. Ahora existen `sitemap.xml` y `robots.txt` con el sitemap.
4. Opcional: registra el sitio en Google Search Console y envía el sitemap.

## 4. Dominio propio (opcional)

Si usas un dominio, por ejemplo `www.ramces.cl`:
1. Escríbelo en Settings → Pages → Custom domain.
2. Configura el DNS según la guía de GitHub.
3. Activa «Enforce HTTPS».
4. Cambia `urlBase` y vuelve a generar.

## 5. Antes de cada publicación

- [ ] `node herramientas/generar-sitio.mjs` sin errores
- [ ] Probar en local con `python3 -m http.server 8000`: portada, catálogo, una ficha, el 3D y WhatsApp
- [ ] Revisar en un teléfono real
- [ ] Trabajar en una rama y abrir un pull request, así el sitio publicado no cambia hasta que se revise

## Notas

- Los enlaces a fichas que no existan, por ejemplo una joya nueva cuya página aún no se generó, pasan por `404.html`. Esa página redirige a la ficha dinámica `joyas/?id=…`.
- El mapa de Google solo se carga si la persona pulsa «Cargar mapa interactivo». Así no se envían datos a Google al abrir la página.
