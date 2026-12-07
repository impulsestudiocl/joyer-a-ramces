#!/usr/bin/env node
/* Descarga el catálogo público de joyeriaramces.cl (WooCommerce Store API, sin credenciales)
   y prepara la actualización de data/catalogo.json.

   Uso (desde la carpeta del sitio, en un equipo con acceso a internet):
     node herramientas/actualizar-catalogo.mjs            → descarga, compara y muestra el informe
     python3 herramientas/construir-catalogo.py herramientas/datos/oficial-AAAA-MM-DD.txt . AAAA-MM-DD
     node herramientas/generar-sitio.mjs                  → regenera las páginas

   No modifica data/catalogo.json por sí mismo: primero revisa el informe (herramientas/datos/informe-AAAA-MM-DD.md).
   Requiere Node 18 o superior (usa fetch). Respeta la API: una petición por página, con pausa entre ellas. */
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const API = process.env.RAMCES_API || 'https://joyeriaramces.cl/wp-json/wc/store/v1/products'; // RAMCES_API solo para pruebas locales
const HOY = new Date().toISOString().slice(0, 10);
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function fetchAll() {
  const out = [];
  for (let page = 1; page < 50; page++) {
    const res = await fetch(`${API}?per_page=100&page=${page}`, { headers: { Accept: 'application/json', 'User-Agent': 'ramces-catalogo-sync/1.0' } });
    if (res.status === 400 && page > 1) break; // página fuera de rango
    if (!res.ok) throw new Error(`La API respondió ${res.status} en la página ${page}. Si persiste, revisa que la tienda siga publicando su catálogo.`);
    const items = await res.json();
    out.push(...items);
    const totalPages = +res.headers.get('x-wp-totalpages') || 0;
    process.stdout.write(`Página ${page}${totalPages ? '/' + totalPages : ''}: ${items.length} fichas\n`);
    if (items.length < 100 || (totalPages && page >= totalPages)) break;
    await sleep(1200);
  }
  return out;
}

const decode = s => String(s || '').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
function descText(html) {
  // separa párrafos y saltos de línea con " | ", igual que el formato del export original
  const t = decode(String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|div|h\d)>/gi, '\n').replace(/<[^>]+>/g, ''));
  return t.split(/\n+/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ').replace(/§/g, ' ');
}
function imgCode(img) {
  // https://…/uploads/2023/11/1000548377-scaled.jpg  →  2311/1000548377:711:1422
  const m = String(img.src || '').match(/\/uploads\/(\d{2})(\d{2})\/(\d{2})\/([^/]+?)(?:-scaled)?\.(?:jpe?g|png|webp)$/i);
  if (!m) return null;
  const [, , yy, mm, stem] = m;
  const h = w => { const r = new RegExp(`-${w}x(\\d+)\\.`); const x = String(img.srcset || '').match(r); return x ? +x[1] : null };
  const h400 = h(400), h800 = h(800);
  if (!h400 || !h800) return { code: null, warn: `sin miniaturas 400/800 en srcset: ${img.src}` };
  return { code: `${yy}${mm}/${stem}:${h400}:${h800}` };
}

const raw = await fetchAll();
const warns = [];
const lines = raw.map(p => {
  const imgs = (p.images || []).map(imgCode).filter(Boolean);
  imgs.filter(i => i.warn).forEach(i => warns.push(`${p.slug}: ${i.warn}`));
  const cats = (p.categories || []).map(c => c.id).join(',');
  return [p.id, p.slug, decode(p.name).replace(/§/g, ' '), cats, descText(p.description || p.short_description), imgs.filter(i => i.code).map(i => i.code).join(' ')].join('§');
});
mkdirSync(join(SITE, 'herramientas/datos'), { recursive: true });
const rawFile = join(SITE, `herramientas/datos/oficial-${HOY}.txt`);
writeFileSync(rawFile, `# Export de la Store API pública de WooCommerce (${API}), ${HOY}.\n# Campos: id § slug § nombre § ids categoría § descripción § imágenes (AAMM/archivo:alto400:alto800)\n${lines.join('\n')}\n`);

// Informe de diferencias contra el catálogo actual
const prev = existsSync(join(SITE, 'data/catalogo.json')) ? JSON.parse(readFileSync(join(SITE, 'data/catalogo.json'), 'utf8')) : { productos: [] };
const prevById = new Map(prev.productos.map(p => [p.fuente.wpId, p]));
const nowIds = new Set(raw.map(p => p.id));
const nuevos = raw.filter(p => !prevById.has(p.id));
const retirados = prev.productos.filter(p => !nowIds.has(p.fuente.wpId));
const cambiados = raw.filter(p => prevById.has(p.id) && descText(p.description || p.short_description).replace(/\s+/g, ' ') !== (prevById.get(p.id).fuente.descripcionOriginal || '').replace(/\s+/g, ' ').replace(/\s*\|\s*/g, ' | ').trim());
const conPrecio = raw.filter(p => +(p.prices?.price || 0) > 0);
const knownCats = new Set([71, 73, 78, 79, 83, 76, 85, 84, 77, 82, 74, 81, 75, 80, 70, 68, 69]);
const catsNuevas = [...new Set(raw.flatMap(p => (p.categories || []).filter(c => !knownCats.has(c.id)).map(c => `${c.id} (${decode(c.name)})`)))];
const md = `# Informe de actualización del catálogo · ${HOY}

- Fichas en la tienda: **${raw.length}** (catálogo actual: ${prev.productos.length} publicadas)
- Nuevas: **${nuevos.length}**${nuevos.length ? '\n' + nuevos.map(p => `  - ${p.id} · ${decode(p.name)} · ${p.permalink}`).join('\n') : ''}
- Ya no aparecen en la tienda: **${retirados.length}**${retirados.length ? '\n' + retirados.map(p => `  - ${p.fuente.wpId} · ${p.nombre}`).join('\n') : ''}
- Con descripción modificada: **${cambiados.length}**${cambiados.length ? '\n' + cambiados.map(p => `  - ${p.id} · ${decode(p.name)}`).join('\n') : ''}
- Con precio publicado: **${conPrecio.length}**${conPrecio.length ? ' (revisar: construir-catalogo.py hoy no importa precios; ver docs/ACTUALIZAR-CATALOGO.md)' : ''}
- Categorías no reconocidas: ${catsNuevas.length ? catsNuevas.join(', ') + ' → agrégalas al diccionario CAT de construir-catalogo.py' : 'ninguna'}
- Avisos de imágenes: ${warns.length ? '\n' + warns.map(w => '  - ' + w).join('\n') : 'ninguno'}

Siguiente paso, si todo se ve bien:

\`\`\`
python3 herramientas/construir-catalogo.py herramientas/datos/oficial-${HOY}.txt . ${HOY}
node herramientas/generar-sitio.mjs
\`\`\`
`;
writeFileSync(join(SITE, `herramientas/datos/informe-${HOY}.md`), md);
console.log('\n' + md);
console.log(`Export guardado en ${rawFile}`);
