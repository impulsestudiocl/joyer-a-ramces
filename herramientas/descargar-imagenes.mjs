#!/usr/bin/env node
/* OPCIONAL. Descarga las fotografías oficiales del catálogo y las guarda optimizadas en WebP dentro del sitio,
   para no depender del servidor de joyeriaramces.cl. Úsalo SOLO con autorización de los dueños de la joyería.

   Requisitos: Node 18+ y la librería sharp (gratuita):   npm install sharp
   Uso (desde la carpeta del sitio):                       node herramientas/descargar-imagenes.mjs
   Luego:                                                  node herramientas/generar-sitio.mjs

   - Conserva el archivo original descargado en herramientas/originales/ (respaldo, no se publica: ver .gitignore).
   - Crea assets/img/oficial/AAAA/MM/<archivo>-400xH.webp, -800xH.webp y -scaled.webp.
   - Omite lo que ya existe, así que puedes repetirlo después de cada actualización del catálogo.
   - Al terminar cambia data/catalogo.json → meta.imagenesBase = "assets/img/oficial/" y meta.imagenesExt = "webp".
     (construir-catalogo.py vuelve a dejar la base remota: vuelve a ejecutar este script después de actualizar.) */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

let sharp;
try { sharp = (await import('sharp')).default } catch { console.error('Falta sharp. Instálalo con:  npm install sharp'); process.exit(1) }
const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const catFile = join(SITE, 'data/catalogo.json');
const data = JSON.parse(readFileSync(catFile, 'utf8'));
const REMOTE = process.env.RAMCES_UPLOADS || 'https://joyeriaramces.cl/wp-content/uploads/'; // variable solo para pruebas locales
const OUT = join(SITE, 'assets/img/oficial');
const ORIG = join(SITE, 'herramientas/originales');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const imgs = [...new Map(data.productos.flatMap(p => p.imagenes || []).map(i => [i.r, i])).values()];
let ok = 0, skip = 0, fail = 0;
for (const [k, im] of imgs.entries()) {
  const targets = [[400, im.h[0], `-400x${im.h[0]}`], [800, im.h[1], `-800x${im.h[1]}`], [1440, null, '-scaled']];
  if (targets.every(t => existsSync(join(OUT, im.r + t[2] + '.webp')))) { skip++; continue }
  const origPath = join(ORIG, im.r + '-scaled.jpg');
  try {
    let buf;
    if (existsSync(origPath)) buf = readFileSync(origPath);
    else {
      const res = await fetch(`${REMOTE}${im.r}-scaled.jpg`);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      buf = Buffer.from(await res.arrayBuffer());
      mkdirSync(dirname(origPath), { recursive: true }); writeFileSync(origPath, buf);
      await sleep(400);
    }
    for (const [w, h, suf] of targets) {
      const f = join(OUT, im.r + suf + '.webp'); mkdirSync(dirname(f), { recursive: true });
      await sharp(buf).rotate().resize(w, h || undefined, { fit: 'cover', position: 'centre' }).webp({ quality: w > 800 ? 80 : 76 }).toFile(f);
    }
    ok++; process.stdout.write(`\r${k + 1}/${imgs.length} imágenes`);
  } catch (e) { fail++; console.warn(`\nNo se pudo procesar ${im.r}: ${e.message}`) }
}
data.meta.imagenesBase = 'assets/img/oficial/';
data.meta.imagenesExt = 'webp';
if (!fail) writeFileSync(catFile, JSON.stringify(data));
console.log(`\nListo: ${ok} nuevas, ${skip} ya existían, ${fail} con error.${fail ? ' No se cambió data/catalogo.json: corrige los errores y vuelve a ejecutar.' : ' data/catalogo.json ahora usa las imágenes locales.'}`);
