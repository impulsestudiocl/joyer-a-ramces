#!/usr/bin/env node
/* Generador de páginas estáticas de Orión Joyería V4.
   Uso (desde la carpeta del sitio):  node herramientas/generar-sitio.mjs
   Lee data/catalogo.json y herramientas/sitio.config.json; escribe index.html, catalogo/, joyas/<id>/, guias/,
   404.html, data/sitio.json, sitemap.xml y robots.txt. Sin dependencias externas. */
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, icon, prepare, cardHTML, productHTML, cardImage, metalLabel, OCASIONES, ocasiones } from '../assets/js/plantillas.js';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(readFileSync(join(SITE, 'herramientas/sitio.config.json'), 'utf8'));
const data = JSON.parse(readFileSync(join(SITE, 'data/catalogo.json'), 'utf8'));
const BASE = (cfg.urlBase || '').trim().replace(/\/?$/, cfg.urlBase ? '/' : '');
const IMG = data.meta.imagenesBase;
const all = data.productos.filter(p => p.visible !== false);
const bySlug = new Map(all.map(p => [p.fuente.slug, p]));
const FECHA = data.meta.generado;
const fechaTexto = new Date(FECHA + 'T12:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
const wa = t => `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(t)}`;
const count = f => all.filter(f).length;
const CATS = data.meta.categorias;
const write = (rel, html) => { const f = join(SITE, rel); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };
const EXT = data.meta.imagenesExt || 'jpg';
const prep = root => all.map(p => prepare(structuredClone(p), IMG, root, EXT));

/* ---------- Iconos (sprite SVG en línea) ---------- */
const ICONS = {
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  heart: '<path d="M12 20.5S3 15 3 9.2A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 9 2.2C21 15 12 20.5 12 20.5z"/>',
  chat: '<path d="M4.5 20l1.3-3.9A8 8 0 1 1 8.6 19z"/><path d="M9 10.2c.3 1.7 2.2 3.6 3.9 4l1.3-1.1 1.8.8"/>',
  compare: '<path d="M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7"/>',
  cube: '<path d="M12 2.5l8.5 4.8v9.4L12 21.5l-8.5-4.8V7.3z"/><path d="M3.5 7.3L12 12l8.5-4.7M12 12v9.5"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1"/><path d="M3 16l5-4.5 4 3.5 3-2.5 6 5"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3v4.5M15.5 3v4.5"/>',
  store: '<path d="M3.5 9.5L5.5 4h13l2 5.5M4.5 9.5V20h15V9.5M3.5 9.5h17M9.5 20v-5.5h5V20"/>',
  share: '<path d="M12 3.5v11M7.5 8L12 3.5 16.5 8M5 13v7h14v-7"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  'arrow-l': '<path d="M15 5l-7 7 7 7"/>',
  'arrow-r': '<path d="M9 5l7 7-7 7"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  phone: '<path d="M6 3.5h3.2l1.6 4.3-2.2 1.4a11 11 0 0 0 6.2 6.2l1.4-2.2 4.3 1.6V18a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4 5.7 2 2 0 0 1 6 3.5z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5L12 13l8.5-6.5"/>',
  gift: '<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5V20h14v-7.5M12 8.5V20M12 8.5S10.6 4 8.2 4a2.2 2.2 0 0 0 0 4.5M12 8.5S13.4 4 15.8 4a2.2 2.2 0 0 1 0 4.5"/>',
  ring: '<circle cx="12" cy="14.5" r="6"/><path d="M9.5 6L12 3l2.5 3L12 8.5z"/>',
  truck: '<path d="M2.5 6.5h11v9.5h-11zM13.5 10h4l3 3.2v2.8h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/>'
};
const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(ICONS).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('')}</defs></svg>`;

/* ---------- Imágenes representativas por categoría ---------- */
const CAT_IMG = { Anillos: 'anillo-38', Aros: 'aros-24', Colgantes: 'colgante-62', Pulseras: 'pulsera-7' };
function catThumb(cat, root) {
  const slug = CAT_IMG[cat];
  if (slug) return { src: `${root}assets/img/oficial-recortado/${slug}-480.webp`, cut: true };
  const p = all.find(q => q.categoria === cat && q.destacado && q.imagenes.length) || all.find(q => q.categoria === cat && q.imagenes.length);
  if (!p) return { src: `${root}favicon.svg`, cut: true };
  const im = p.imagenes[0];
  return { src: `${/^https?:/.test(IMG) ? IMG : root + IMG}${im.r}-400x${im.h[0]}.${EXT}`, cut: false };
}
const CAT_DESC = { Anillos: 'Solitarios, cintillos y argollas', Aros: 'Argollas, perlas y aros pequeños', Colgantes: 'Santos, medallas y símbolos', Pulseras: 'Oro y plata', Cadenas: 'Cadenas y cadenas con colgante', Conjuntos: 'Colgante y aros a juego', Piochas: 'Piochas de oro', Relojes: 'Relojería publicada en la tienda' };

/* ---------- Partes comunes ---------- */
function head({ title, desc, root, path, image, jsonld = [], extra = '' }) {
  const canonical = BASE ? BASE + path : '';
  const ogImg = image ? (image.startsWith('http') ? image : (BASE ? BASE + image : '')) : '';
  return `<!DOCTYPE html>
<html lang="es-CL" data-root="${root}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${canonical ? `<link rel="canonical" href="${esc(canonical)}">\n<meta property="og:url" content="${esc(canonical)}">\n` : ''}<meta property="og:type" content="${path.startsWith('joyas/') ? 'product' : 'website'}">
<meta property="og:site_name" content="${esc(cfg.nombre)}">
<meta property="og:locale" content="es_CL">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${ogImg ? `<meta property="og:image" content="${esc(ogImg)}">\n<meta name="twitter:card" content="summary_large_image">\n` : ''}<meta name="theme-color" content="#0a0c14">
<link rel="icon" href="${root}favicon.svg" type="image/svg+xml">
<link rel="preload" href="${root}assets/fonts/cormorant-garamond-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${root}assets/fonts/manrope-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preconnect" href="https://joyeriaramces.cl" crossorigin>
<link rel="stylesheet" href="${root}assets/css/ramces.css">
${extra}${jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n')}
<script type="module" src="${root}assets/js/app.js"></script>
</head>`;
}

function header(root, current) {
  const cats = CATS.map(c => { const t = catThumb(c, root); return `<a class="mega-cat" href="${root}catalogo/?cat=${encodeURIComponent(c)}" data-preview="${esc(t.src)}" data-cut="${t.cut ? 1 : 0}" data-label="${esc(c)}" data-desc="${esc(CAT_DESC[c] || '')}"><span class="thumb"><img src="${esc(t.src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"${t.cut ? '' : ' class="photo"'}></span><span><b>${esc(c)}</b><small><span data-count="${esc(c)}">${count(p => p.categoria === c)}</span> piezas</small></span></a>` }).join('');
  const f1 = bySlug.get('colgante-63'), f2 = bySlug.get('aros-25');
  const feat = (p, slug, eyebrow) => `<a class="mega-card" href="${root}joyas/${p.id}/"><img src="${root}assets/img/oficial-recortado/${slug}-480.webp" alt="" loading="lazy" decoding="async"><span><small>${eyebrow}</small>${esc(p.nombre)}</span></a>`;
  const nav = (href, label, key) => `<a href="${href}"${current === key ? ' aria-current="page"' : ''}>${label}</a>`;
  return `<a class="skip" href="#main">Saltar al contenido</a>
${sprite}
<aside class="topbar" aria-label="Avisos de la tienda"><div class="shell"><span class="opt">${icon('store')} Retiro en tienda · ${esc(cfg.direccion.calle)}</span><span class="sep opt">·</span><a href="${wa('Hola, quisiera hacer una consulta.')}" target="_blank" rel="noopener" data-wa-text="Hola, quisiera hacer una consulta.">WhatsApp ${esc(cfg.telefonoTexto)}</a></div></aside>
<header class="header">
  <div class="shell header-inner">
    <div class="header-start">
    <button class="icon-btn menu-btn" id="menuBtn" type="button" aria-label="Abrir menú" aria-expanded="false" aria-controls="mobilePanel">${icon('menu')}</button>
    <nav class="nav" aria-label="Principal">
      <button type="button" id="megaToggle" aria-expanded="false" aria-controls="mega">Joyas <svg class="i chev" aria-hidden="true"><use href="#i-chev"/></svg></button>
      ${nav(root + 'catalogo/', 'Catálogo', 'catalogo')}
      ${nav(root + 'guias/', 'Guías', 'guias')}
      <a class="opt" href="${root}#visita">Visítanos</a>
    </nav>
    </div>
    <a class="brand" href="${root}" aria-label="${esc(cfg.nombre)}, ir al inicio"><b class="bn">ORI<span>Ó</span>N</b><small>JOYERÍA</small></a>
    <div class="header-actions">
      <a class="simple-link" href="${root}simple/" title="Versión liviana del sitio, sin animaciones">Versión simple</a>
      <button class="icon-btn" type="button" data-open-search aria-label="Buscar joyas (atajo: /)">${icon('search')}</button>
      <button class="icon-btn" type="button" data-open-list aria-label="Mi lista de interés">${icon('heart')}<span class="badge-count" data-fav-count hidden>0</span></button>
      <a class="wa-head" href="${wa('Hola, quisiera hacer una consulta.')}" data-wa-text="Hola, quisiera hacer una consulta." target="_blank" rel="noopener">${icon('chat')}<span>WhatsApp</span></a>
    </div>
  </div>
  <div class="mega" id="mega">
    <div class="shell mega-inner">
      <div><h2>Categorías</h2><div class="mega-cats">${cats}</div></div>
      <div><h2>Explorar</h2><div class="mega-list">
        <a href="${root}catalogo/?metal=Oro">Joyas de oro 18k</a>
        <a href="${root}catalogo/?metal=Plata">Joyas de plata</a>
        <a href="${root}catalogo/?extra=${encodeURIComponent('Vista 3D disponible')}">Piezas con vista 3D</a>
        <a href="${root}catalogo/?orden=recientes">Publicadas recientemente</a>
        <a href="${root}guias/#tallas">Medir talla de anillo</a>
        <a href="${root}simple/">Versión simple del sitio</a>
        <button type="button" class="link" data-open-gift style="border:0;padding:8px 0;justify-content:flex-start">Asistente de regalos</button>
      </div></div>
      <div><h2>Vista previa</h2><a class="mega-preview" id="megaPreview" href="${root}catalogo/?cat=Colgantes"><span class="mp-img"><img src="${root}assets/img/oficial-recortado/colgante-62-480.webp" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span><span class="mp-txt"><small>Colección</small><b>Colgantes</b><em>${esc(CAT_DESC.Colgantes)}</em></span></a><div class="mega-feature">${f1 ? feat(f1, 'colgante-63', 'Plata 925') : ''}${f2 ? feat(f2, 'aros-25', 'Oro 18k') : ''}</div></div>
    </div>
  </div>
</header>
<div class="scrim" id="scrim"></div>
<aside class="mobile-panel" id="mobilePanel" aria-label="Menú">
  <header><a class="brand" href="${root}" style="font-size:1.4rem"><b class="bn">ORI<span>Ó</span>N</b></a><button class="icon-btn" type="button" data-close-menu aria-label="Cerrar menú">${icon('close')}</button></header>
  <nav aria-label="Menú móvil">
    <a href="${root}catalogo/">Catálogo <small>${all.length} joyas</small></a>
    <a href="${root}guias/">Guías <small>tallas, cuidados</small></a>
    <button type="button" data-open-gift>Regalos <small>asistente</small></button>
    <button type="button" data-open-list>Mi lista <small><span data-fav-count hidden>0</span></small></button>
    <a href="${root}#visita">Visítanos <small>Pasaje Matte</small></a>
    <button type="button" data-open-search>Buscar <small>nombre, piedra o código</small></button>
    <a href="${root}simple/">Versión simple <small>carga rápida, sin animaciones</small></a>
  </nav>
  <div class="m-cats">${CATS.map(c => { const t = catThumb(c, root); return `<a href="${root}catalogo/?cat=${encodeURIComponent(c)}"><img src="${esc(t.src)}" alt="" loading="lazy" referrerpolicy="no-referrer"${t.cut ? '' : ' class="photo"'}>${esc(c)}</a>` }).join('')}</div>
  <div class="m-foot"><a class="btn wa block" href="${wa('Hola, quisiera hacer una consulta.')}" data-wa-text="Hola, quisiera hacer una consulta." target="_blank" rel="noopener">${icon('chat')} Escribir por WhatsApp</a><small class="muted">${esc(cfg.horario.map(h => `${h.dias} ${h.abre}–${h.cierra}`).join(' · '))}</small></div>
</aside>
<div class="search-layer" id="searchLayer" role="dialog" aria-modal="true" aria-label="Buscar joyas">
  <div class="search-box">
    <div class="search-field">${icon('search')}<input id="searchInput" type="search" placeholder="Busca por nombre, material, piedra o código" autocomplete="off" aria-label="Buscar joyas" role="combobox" aria-expanded="true" aria-controls="searchResults" aria-autocomplete="list"><button class="icon-btn" type="button" data-close-search aria-label="Cerrar búsqueda">${icon('close')}</button></div>
    <div class="search-results" id="searchResults" role="listbox" aria-label="Resultados"></div>
  </div>
</div>`;
}

function footer(root) {
  return `<footer class="footer">
  <div class="shell">
    <div class="footer-cta"><p class="footer-cta-t">¿Buscas una pieza en particular? <em>Escríbenos.</em></p><a class="btn light" href="${wa('Hola, quisiera hacer una consulta.')}" data-wa-text="Hola, quisiera hacer una consulta." target="_blank" rel="noopener">${icon('chat')} Hablar por WhatsApp</a></div>
    <div class="footer-grid">
      <div><a class="brand" href="${root}"><b class="bn">ORI<span>Ó</span>N</b><small>JOYERÍA</small></a><p>Joyería en el centro de Santiago. ${esc(cfg.trayectoria)}.</p><p><a href="${esc(cfg.instagram)}" target="_blank" rel="noopener">${icon('instagram')} @joyeriaramces</a></p></div>
      <div><h2>Joyas</h2><ul>${CATS.map(c => `<li><a href="${root}catalogo/?cat=${encodeURIComponent(c)}">${esc(c)}</a></li>`).join('')}</ul></div>
      <div><h2>Ayuda</h2><ul><li><a href="${root}guias/#tallas">Guía de tallas</a></li><li><a href="${root}guias/#materiales">Materiales</a></li><li><a href="${root}guias/#cuidados">Cuidados</a></li><li><a href="${root}guias/#envios">Retiro y envíos</a></li><li><a href="${root}guias/#preguntas">Preguntas frecuentes</a></li></ul></div>
      <div><h2>Tienda</h2><ul><li>${esc(cfg.direccion.calle)}, ${esc(cfg.direccion.comuna)}</li>${cfg.horario.map(h => `<li>${esc(h.dias)}: ${h.abre}–${h.cierra}</li>`).join('')}<li><a href="${wa('Hola, quisiera hacer una consulta.')}" data-wa-text="Hola, quisiera hacer una consulta." target="_blank" rel="noopener">WhatsApp ${esc(cfg.telefonoTexto)}</a></li><li><a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a></li></ul></div>
    </div>
    <div class="footer-mark" aria-hidden="true"></div>
    <div class="footer-bottom"><span>© ${new Date(FECHA).getFullYear()} ${esc(cfg.nombre)} · <a href="${root}simple/">Versión simple</a></span><span>Propuesta de sitio · catálogo tomado de <a href="${esc(cfg.sitioOficial)}" target="_blank" rel="noopener">joyeriaramces.cl</a> el ${esc(fechaTexto)}. Precios y disponibilidad se confirman con la tienda.</span></div>
  </div>
</footer>
<aside aria-label="Contacto rápido"><a class="wa-float" href="${wa('Hola, quisiera hacer una consulta.')}" data-wa-text="Hola, quisiera hacer una consulta." target="_blank" rel="noopener" aria-label="Escribir por WhatsApp">${icon('chat')}<span>¿Te ayudamos?</span></a></aside>
<p id="appError" class="toast show" role="alert" hidden>No pudimos cargar una parte del sitio. Recarga la página.</p>`;
}

const page = ({ root, path, title, desc, image, jsonld, bodyAttrs = '', current, main, extra = '' }) =>
  `${head({ title, desc, root, path, image, jsonld, extra })}
<body ${bodyAttrs}>
${header(root, current)}
<main id="main">
${main}
</main>
${footer(root)}
</body>
</html>
`;

const railHTML = (id, title, sub, cards, { dark = false, fill = '', link = '' } = {}) => `<div class="rail" ${id ? `id="${id}"` : ''}>
  <div class="section-head reveal"><div><h2>${title}</h2>${sub ? `<p class="${dark ? '' : 'muted'}">${sub}</p>` : ''}</div><div class="rail-nav">${link}<button class="rail-btn" type="button" data-rail-prev aria-label="Anterior">${icon('arrow-l')}</button><button class="rail-btn" type="button" data-rail-next aria-label="Siguiente">${icon('arrow-r')}</button></div></div>
  <div class="rail-track" tabindex="0" aria-label="${esc(title.replace(/<[^>]+>/g, ''))}"${fill ? ` data-rail-fill="${fill}"` : ''}>${cards}</div>
  <div class="rail-progress"><i></i></div>
</div>`;

/* ---------- Datos estructurados ---------- */
const storeLD = () => ({
  '@context': 'https://schema.org', '@type': 'JewelryStore', name: cfg.nombre,
  ...(BASE ? { url: BASE, '@id': BASE + '#tienda' } : {}),
  telephone: '+' + cfg.whatsapp, email: cfg.email,
  address: { '@type': 'PostalAddress', streetAddress: cfg.direccion.calle, addressLocality: cfg.direccion.comuna, addressRegion: cfg.direccion.region, addressCountry: cfg.direccion.pais },
  openingHoursSpecification: cfg.horario.map(h => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.schema, opens: h.abre, closes: h.cierra })),
  sameAs: [cfg.instagram, cfg.sitioOficial]
});

/* ================= PORTADA (V9 «Medianoche y nácar») ================= */
/* Luz ambiental por joya del hero: el color acompaña a cada pieza (no altera la fotografía) */
const GLOW = { 'aros-24': '#c9a063', 'colgante-63': '#8fa6c9', 'pulsera-7': '#d8b676', 'aros-25': '#c2834a', 'colgante-62': '#a98bc2', 'anillo-38': '#9fb0c8' };
const cutSrc = (slug, root = '') => ({ src: `${root}assets/img/oficial-recortado/${slug}.webp`, set: `${root}assets/img/oficial-recortado/${slug}-480.webp 480w, ${root}assets/img/oficial-recortado/${slug}.webp 1000w` });

function buildHome() {
  const root = '';
  const L = prep(root);
  const byId = new Map(L.map(p => [p.id, p]));
  const P = slug => byId.get(bySlug.get(slug)?.id);
  const total = all.length, n3d = count(p => p.modelo3d?.activo);
  const heroP = cfg.heroRecortes.map(s => bySlug.get(s)).filter(Boolean);

  /* ---- 1. Hero ---- */
  const scenes = heroP.map((p, i) => {
    const slug = p.fuente.slug, c = cutSrc(slug);
    return `<figure class="h9-scene${i === 0 ? ' active' : ''}" data-glow="${GLOW[slug] || '#c9a063'}" aria-hidden="${i !== 0}">
        <div class="h9-jewel"><img src="${c.src}" srcset="${c.set}" sizes="(max-width:640px) 70vw, (max-width:1180px) 46vh, 52vh" alt="${esc(p.nombre)}" width="1000" height="1000" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"><span class="h9-sheen" aria-hidden="true" style="-webkit-mask-image:url(assets/img/oficial-recortado/${slug}-480.webp);mask-image:url(assets/img/oficial-recortado/${slug}-480.webp)"></span></div>
        <div class="h9-reflect" aria-hidden="true"><img src="${cutSrc(slug).src.replace('.webp', '-480.webp')}" alt="" loading="lazy" decoding="async"></div>
      </figure>`;
  }).join('');
  const captions = heroP.map((p, i) => `<a class="hc-cap${i === 0 ? ' active' : ''}" href="joyas/${p.id}/" ${i ? 'tabindex="-1" aria-hidden="true"' : ''}><small>${esc(p.categoria)} · ${esc(metalLabel(p))}</small><span>${esc(p.nombre)}</span></a>`).join('');
  const dots = heroP.map((p, i) => `<button class="hero-dot" type="button" aria-label="Escena ${i + 1}: ${esc(p.nombre)}" aria-current="${i === 0}"><img src="assets/img/oficial-recortado/${p.fuente.slug}-480.webp" alt="" loading="lazy" decoding="async"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.5" pathLength="1"/></svg><i></i></button>`).join('');
  const ribbon = ['Oro 18k', 'Plata 925', 'Pasaje Matte', 'Más de 36 años en el rubro', 'Hechuras especiales', 'Santiago centro', 'Regalos que se recuerdan', 'Joyas con luz propia'].map(t => `<span>${t}</span><i>✦</i>`).join('');
  const mark = [...'ORIÓN'].map((ch, i) => `<span style="--i:${i}">${ch}</span>`).join('');

  /* ---- 2. Colecciones (mosaico asimétrico) ---- */
  const TILE = {
    Colgantes: { a: 'col', tone: 'plum', slug: 'colgante-62' }, Anillos: { a: 'ani', tone: 'champ', slug: 'anillo-38' },
    Aros: { a: 'aro', tone: 'obs', slug: 'aros-24' }, Pulseras: { a: 'pul', tone: 'ivory', slug: 'pulsera-7' },
    Relojes: { a: 'rel', tone: 'mist' }, Cadenas: { a: 'cad', tone: 'sand' }, Conjuntos: { a: 'con', tone: 'blush' }, Piochas: { a: 'pio', tone: 'champ2' }
  };
  const MAIN4 = ['Colgantes', 'Anillos', 'Aros', 'Pulseras'];
  const tiles = MAIN4.filter(c => CATS.includes(c)).map((c, i) => {
    const t = TILE[c]; const n = count(p => p.categoria === c); const s2 = cutSrc(t.slug);
    return `<a class="ac9 ac9-${t.a}" href="catalogo/?cat=${encodeURIComponent(c)}" style="--i:${i}" data-reveal="rise">
      <span class="ac9-bg" aria-hidden="true"></span>
      <span class="ac9-media"><img src="${s2.src.replace('.webp', '-480.webp')}" srcset="${s2.set}" sizes="(max-width:640px) 60vw, 34vw" alt="" loading="lazy" decoding="async"></span>
      <span class="ac9-vert" aria-hidden="true">${esc(c)}</span>
      <span class="ac9-txt"><small data-count="${esc(c)}" data-suffix="piezas" data-one="pieza">${n} ${n === 1 ? 'pieza' : 'piezas'}</small><b>${esc(c)}</b><em>${esc(CAT_DESC[c] || '')}</em><span class="ac9-cta">Explorar ${icon('arrow-r')}</span></span>
    </a>`;
  }).join('');
  const minis = CATS.filter(c => !MAIN4.includes(c)).map((c, i) => {
    const th = catThumb(c, root); const n = count(p => p.categoria === c);
    return `<a class="mcat" href="catalogo/?cat=${encodeURIComponent(c)}" data-reveal="up" style="--d:${i}"><span class="mcat-img"><img${th.cut ? '' : ' class="photo"'} src="${esc(th.src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span><span class="mcat-txt"><b>${esc(c)}</b><small data-count="${esc(c)}" data-suffix="piezas" data-one="pieza">${n} ${n === 1 ? 'pieza' : 'piezas'}</small></span>${icon('arrow-r')}</a>`;
  }).join('');

  /* ---- 3–7. Listas ---- */
  const destacados = L.filter(p => p.destacado);
  const oro = L.filter(p => p.metal === 'oro' && ['Anillos', 'Aros'].includes(p.categoria)).slice(0, 12);
  const plata = L.filter(p => p.metal === 'plata' && p.categoria === 'Colgantes').slice(0, 9);

  /* ---- 4. Joya protagonista (anillo-7, con modelo 3D) ---- */
  const hp = P('anillo-7');
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const specs = hp ? [['Material', metalLabel(hp)], ['Piedra central', hp.piedras?.length ? cap(hp.piedras[0]) + ' ovalado' : ''], ['Peso publicado', hp.medidas?.peso], ['Talla publicada', hp.medidas?.talla], ['Código', hp.codigo]].filter(s => s[1]) : [];
  const protag = hp ? `
<section class="protag" id="protagonista" data-scrub aria-labelledby="t-prot" data-glb="${esc(hp.modelo3d.glbLigero)}" data-name="${esc(hp.nombre)}">
  <div class="protag-sticky">
    <span class="protag-dawn" aria-hidden="true"></span>
    <span class="protag-light" aria-hidden="true"></span>
    <div class="protag-stage">
      <span class="protag-halo" aria-hidden="true"></span>
      <div class="protag-sprite" role="img" aria-label="${esc(hp.nombre)}: rotación generada desde su modelo 3D aproximado" style="background-image:url(${esc(hp.modelo3d.sprite360)})"></div>
      <div class="protag-3d" aria-hidden="true"></div>
      <span class="protag-floor" aria-hidden="true"></span>
    </div>
    <header class="protag-head"><h2 id="t-prot">Solitario con <em>zafiro</em> central</h2><p class="protag-sub">${esc(hp.nombre)}</p></header>
    <ol class="protag-specs">${specs.map(([k, v], i) => `<li data-at="${(.2 + i * .11).toFixed(2)}"><small>${esc(k)}</small><b>${esc(v)}</b></li>`).join('')}</ol>
    <div class="protag-cta" data-at=".78"><a class="btn light" href="joyas/${hp.id}/">Ver la ficha</a><a class="btn outline light" href="joyas/${hp.id}/#3d">${icon('cube')} Girarla en 3D</a><p class="protag-note">Rotación generada a partir de una representación 3D aproximada. Datos según la ficha oficial; precio y disponibilidad se consultan con la tienda.</p></div>
    <div class="protag-progress" aria-hidden="true"><i></i></div>
  </div>
</section>` : '';

  /* ---- 6. Estudio Orión ---- */
  const models = L.filter(p => p.modelo3d?.activo);
  const poster = p => { const l = (p._local || [])[0]; return l ? { src: l.src, kind: l.tipo } : { src: cardImage(p).src, kind: 'oficial' } };
  const KIND = { recorte: 'Fotografía oficial, fondo retirado', render: 'Render ilustrativo', retoque: 'Imagen retocada, ilustrativa', oficial: 'Fotografía oficial' };
  const order = ['anillo-7', 'aros-25', 'colgante-63', 'anillo-6', 'anillo-8', 'anillo-32'];
  models.sort((a, b) => order.indexOf(a.fuente.slug) - order.indexOf(b.fuente.slug));
  const m0 = models[0];
  const modelBtn = (p, i) => { const po = poster(p); return `<li><button type="button" class="model-pick" data-model="${i}" aria-pressed="${i === 0}" data-glb="${esc(p.modelo3d.glbLigero)}" data-hd="${esc(p.modelo3d.glb)}" data-poster="${esc(po.src)}" data-kind="${esc(KIND[po.kind] || '')}" data-href="joyas/${p.id}/" data-name="${esc(p.nombre)}"><img src="${esc(po.src.replace('.webp', '-480.webp'))}" alt="" loading="lazy" decoding="async"><span><b>${esc(p.nombre)}</b><small>${esc(metalLabel(p))}</small></span></button></li>` };
  const estudio = m0 ? `
<section class="estudio" id="estudio" aria-labelledby="t-3d" data-sparkle="6">
  <div class="shell estudio-grid">
    <div class="estudio-stage" id="estudioStage" data-light="neutra">
      <span class="estudio-spot" aria-hidden="true"></span><span class="estudio-floor" aria-hidden="true"></span>
      <img class="estudio-poster" id="estudioPoster" src="${esc(poster(m0).src)}" alt="${esc(m0.nombre)} (${esc(KIND[poster(m0).kind])})" loading="lazy" decoding="async">
      <div class="estudio-canvas" id="estudioCanvas"></div>
      <div class="loader3d" id="estudioLoader"><span class="ring"></span><small>Encendiendo el estudio…</small></div>
      <button class="btn light estudio-start" type="button" data-estudio-start>${icon('cube')} Encender el estudio 3D</button>
      <div class="estudio-tools" id="estudioTools" hidden>
        <div class="seg" role="group" aria-label="Tipo de vista"><button type="button" data-est-view="foto" aria-pressed="false">${icon('image')}<span>Foto</span></button><button type="button" data-est-view="3d" aria-pressed="true">${icon('cube')}<span>3D</span></button></div>
        <div class="seg" role="group" aria-label="Iluminación del estudio"><button type="button" data-est-light="calida" aria-pressed="false">Cálida</button><button type="button" data-est-light="neutra" aria-pressed="true">Neutra</button><button type="button" data-est-light="fria" aria-pressed="false">Fría</button></div>
        <div class="seg"><button type="button" data-est-rotate aria-pressed="true" aria-label="Giro automático">${icon('sparkle')}<span>Giro</span></button><button type="button" data-est-fs aria-label="Pantalla completa">${icon('expand')}</button></div>
      </div>
      <p class="estudio-label" id="estudioLabel">${esc(KIND[poster(m0).kind])}</p>
    </div>
    <div class="estudio-copy">
      <h2 id="t-3d" class="split-title">Gira la joya antes de <em>visitarnos</em></h2>
      <p class="lead"><span data-count="3d">${n3d}</span> piezas tienen un modelo 3D que puedes girar y acercar. Son <strong>representaciones digitales aproximadas</strong>: la pieza real puede variar en medidas, color y acabado.</p>
      <ul class="model-picks" aria-label="Elegir joya del estudio">${models.map(modelBtn).join('')}</ul>
      <a class="link" id="estudioLink" href="joyas/${m0.id}/">Abrir la ficha de esta joya</a>
    </div>
  </div>
</section>` : '';

  /* ---- 8. Regalos: ocasiones ---- */
  const OCC = [['cumpleanos', 'Cumpleaños', 'pulsera-7'], ['aniversario', 'Aniversario', 'aros-24'], ['compromiso', 'Compromiso', 'anillo-38'], ['bautizo', 'Bautizo o comunión', 'colgante-67'], ['graduacion', 'Graduación', 'pulsera-8'], ['agradecer', 'Para agradecer', 'colgante-61']];
  const occ = OCC.map(([k, t, slug], i) => `<button class="occ" type="button" data-open-gift data-gift-ocasion="${k}" data-reveal="up" style="--d:${i}"><span class="occ-img"><img src="assets/img/oficial-recortado/${slug}-480.webp" alt="" loading="lazy" decoding="async"></span><b>${esc(t)}</b><span class="occ-go">${icon('arrow-r')}</span></button>`).join('');

  /* ---- 9. Historia: capítulos ---- */
  const chapters = [
    { slug: 'aros-25', n: 'I', t: 'Oro 18k', d: 'Aleación con 75 % de oro, la ley que indican las piezas de oro del catálogo: anillos, aros, pulseras y piochas para usar todos los días o guardar para siempre.', href: 'catalogo/?metal=Oro', cta: 'Ver joyas de oro', tone: 'warm' },
    { slug: 'colgante-63', n: 'II', t: 'Plata 925', d: 'Plata de ley con 92,5 % de plata, varias veces descrita en las fichas como plata italiana. Santos, medallas, símbolos y piezas con circones.', href: 'catalogo/?metal=Plata', cta: 'Ver joyas de plata', tone: 'cool' },
    { slug: 'pulsera-8', n: 'III', t: 'Hechuras especiales', d: 'En Instagram, la tienda se presenta con hechuras especiales, argollas, letras de oro y piochas. Si buscas algo que no está en el catálogo, cuéntalo por WhatsApp y te dirán qué es posible.', wa: 'Hola, quisiera consultar por una hechura especial.', cta: 'Consultar una hechura', tone: 'wine' }
  ].map(s => ({ ...s, p: bySlug.get(s.slug) })).filter(s => s.p);
  const chapterHTML = chapters.map((s, i) => { const c = cutSrc(s.slug); return `<article class="chapter${i % 2 ? ' flip' : ''}">
      <figure class="chapter-fig tone-${s.tone}" data-reveal="mask"><img src="${c.src.replace('.webp', '-480.webp')}" srcset="${c.set}" sizes="(max-width:980px) 80vw, 40vw" alt="${esc(s.p.nombre)}" loading="lazy" decoding="async" data-speed="${i % 2 ? '-.08' : '.1'}"><figcaption>${esc(s.p.nombre)} · fotografía oficial, fondo retirado</figcaption></figure>
      <div class="chapter-txt" data-reveal="up"><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p>${s.wa ? `<a class="link" href="${wa(s.wa)}" data-wa-text="${esc(s.wa)}" target="_blank" rel="noopener">${esc(s.cta)}</a>` : `<a class="link" href="${s.href}">${esc(s.cta)}</a>`}</div>
    </article>` }).join('');

  const main = `
<section class="h9" data-tone="dark" aria-label="Presentación">
  <div class="h9-sky" aria-hidden="true"><span class="aur a1"></span><span class="aur a2"></span><span class="aur a3"></span><span class="h9-glow"></span><canvas class="h9-dust"></canvas><span class="h9-vig"></span><svg class="h9-orion" viewBox="0 0 100 140" aria-hidden="true"><g class="or-l"><path d="M50 9 22 30M50 9 74 34M22 30 41 74M74 34 60 66M41 74 50 70 60 66M41 74 30 122M60 66 80 116"/></g><g class="or-s"><circle cx="50" cy="9" r=".7"/><circle cx="22" cy="30" r="1.25" class="big"/><circle cx="74" cy="34" r="1"/><circle cx="60" cy="66" r=".85"/><circle cx="50" cy="70" r=".95"/><circle cx="41" cy="74" r=".85"/><circle cx="30" cy="122" r=".85"/><circle cx="80" cy="116" r="1.25" class="big"/></g></svg></div>
  <div class="h9-grid">
    <div class="h9-copy">
      <h1 class="h9-title"><span class="visually-hidden">Orión Joyería: joyas con luz propia, en oro 18k y plata</span><span class="ln" aria-hidden="true">Joyas con</span><span class="ln" aria-hidden="true"><em>luz propia,</em></span><span class="ln" aria-hidden="true">en oro 18k y plata</span></h1>
      <p class="h9-sub">Orión Joyería, en el Pasaje Matte, centro de Santiago. Más de 36 años en el rubro.</p>
      <div class="hero-ctas"><a class="btn gold-fill" href="catalogo/"><span>Explorar el catálogo</span>${icon('arrow-r')}</a><button class="btn outline light" type="button" data-open-gift>${icon('gift')} Buscar un regalo</button></div>
    </div>
    <div class="h9-stage">
      <svg class="h9-orbit" viewBox="0 0 600 600" aria-hidden="true"><defs><linearGradient id="h9g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4e6c2"/><stop offset=".5" stop-color="#c9a66b" stop-opacity=".5"/><stop offset="1" stop-color="#f4e6c2" stop-opacity=".1"/></linearGradient></defs><g class="o1"><ellipse cx="300" cy="300" rx="286" ry="286" pathLength="1"/><circle cx="300" cy="14" r="4"/></g><g class="o2"><ellipse cx="300" cy="300" rx="250" ry="250" pathLength="1"/><circle cx="550" cy="300" r="2.6"/></g></svg>
      <span class="h9-pedestal" aria-hidden="true"></span>
      ${scenes}
    </div>
  </div>
  <div class="h9-bar">
    <div class="hc-caps" aria-live="polite">${captions}</div>
    <div class="hero-controls"><span class="hero-count" aria-hidden="true"><b>01</b> / ${String(heroP.length).padStart(2, '0')}</span><div class="hero-dots">${dots}</div><button class="hero-pause" type="button" aria-pressed="false" aria-label="Pausar escenas"></button></div>
  </div>
  <a class="h9-scroll" href="#colecciones" aria-label="Bajar a las colecciones"><i aria-hidden="true"></i></a>
  <p class="hc-note">Fotografías oficiales · fondo retirado digitalmente</p>
</section>

<div class="ribbon" aria-hidden="true"><div class="ribbon-track">${ribbon}${ribbon}</div></div>

<section class="colecciones" id="colecciones" aria-labelledby="t-cats" data-sparkle="5">
  <div class="shell">
    <header class="sec-head"><div><h2 id="t-cats" class="split-title">Encuentra tu <em>pieza</em></h2></div><p class="muted" data-reveal="up">Ocho colecciones publicadas por la tienda, de los santos en plata a los relojes. <a class="link" href="catalogo/">Ver las <span data-count="total">${total}</span> joyas</a></p></header>
    <div class="accord">${tiles}</div>
    <div class="mcats">${minis}</div>
  </div>
</section>

<section class="seleccion" aria-label="Selección">
  <div class="shell">${railHTML('', 'Selección <em>Orión</em>', 'Piezas elegidas del catálogo oficial.', destacados.map((p, i) => cardHTML(p, i, { compare: false })).join(''), { fill: 'destacados', link: '<a class="link" href="catalogo/?extra=' + encodeURIComponent('Selección Orión') + '">Ver todas</a>' })}</div>
</section>
${protag}
<section class="metal-sec oro" aria-labelledby="t-oro" data-sparkle="6">
  <div class="drift" aria-hidden="true"><span data-drift="-.35">Oro 18k ✦ Oro 18k ✦ Oro 18k ✦ Oro 18k ✦</span></div>
  <div class="shell">
    <div class="metal-intro">
      <span class="metal-word" aria-hidden="true" data-speed="-.12">18k</span>
      <figure class="metal-fig" data-reveal="zoom"><img src="assets/img/oficial-recortado/aros-25.webp" srcset="${cutSrc('aros-25').set}" sizes="(max-width:980px) 70vw, 34vw" alt="Aros Mapuche en oro 18k" loading="lazy" decoding="async" data-speed=".08"><figcaption>Aros Mapuche · fotografía oficial, fondo retirado</figcaption></figure>
      <div class="metal-copy"><h2 id="t-oro" class="split-title">La calidez del <em>oro</em></h2><p class="lead" data-reveal="up">Anillos y aros en oro 18k, según lo publicado en cada ficha oficial. <span data-count="metal:oro">${count(p => p.metal === 'oro')}</span> piezas de oro en el catálogo.</p><a class="btn" href="catalogo/?metal=Oro" data-reveal="up">Ver joyas de oro</a></div>
    </div>
    ${railHTML('', 'Anillos y aros en <em>oro</em>', '', oro.map((p, i) => cardHTML(p, i, { compare: false })).join(''), { fill: 'oro', link: '<a class="link" href="catalogo/?metal=Oro">Ver oro</a>' })}
  </div>
</section>
${estudio}
<section class="metal-sec plata" aria-labelledby="t-plata" data-sparkle="6">
  <div class="drift" aria-hidden="true"><span data-drift=".35">Plata 925 ✦ Plata 925 ✦ Plata 925 ✦ Plata 925 ✦</span></div>
  <div class="shell">
    <div class="metal-intro flip">
      <span class="metal-word" aria-hidden="true" data-speed="-.12">925</span>
      <figure class="metal-fig" data-reveal="zoom"><img src="assets/img/oficial-recortado/colgante-63.webp" srcset="${cutSrc('colgante-63').set}" sizes="(max-width:980px) 70vw, 34vw" alt="Colgante Árbol de la Vida en plata 925" loading="lazy" decoding="async" data-speed=".08"><figcaption>Colgante Árbol de la Vida · fotografía oficial, fondo retirado</figcaption></figure>
      <div class="metal-copy"><h2 id="t-plata" class="split-title">El brillo frío de la <em>plata</em></h2><p class="lead" data-reveal="up">Santos, medallas y símbolos en plata de ley. <span data-count="metal:plata">${count(p => p.metal === 'plata')}</span> piezas de plata en el catálogo.</p><a class="btn" href="catalogo/?cat=Colgantes&amp;metal=Plata" data-reveal="up">Ver colgantes de plata</a></div>
    </div>
    <div class="plata-grid" data-grid-fill="plata">${plata.map((p, i) => cardHTML(p, i, { compare: false })).join('')}</div>
  </div>
</section>

<section class="regalos" aria-labelledby="t-gift" data-sparkle="8">
  <div class="shell">
    <header class="sec-head light"><div><h2 id="t-gift" class="split-title">Un regalo que <em>se recuerda</em></h2></div><div><p data-reveal="up">Elige la ocasión y responde unas preguntas con imágenes. Te sugerimos piezas reales del catálogo y puedes enviarlas por WhatsApp para confirmar precio y disponibilidad.</p><button class="btn light" type="button" data-open-gift data-reveal="up">${icon('gift')} Empezar el asistente</button></div></header>
    <div class="occs">${occ}</div>
    <p class="regalos-note">Imágenes: fotografías oficiales con fondo retirado. Son referencias visuales, no recomendaciones cerradas.</p>
  </div>
</section>

<section class="historia" id="historia" aria-labelledby="t-hist">
  <div class="shell">
    <h2 id="t-hist" class="visually-hidden">Oficio en el centro de Santiago</h2>
    <svg class="seal" viewBox="0 0 200 200" aria-hidden="true"><defs><path id="sealPath" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0"/></defs><g class="seal-rot"><text><textPath href="#sealPath">ORIÓN JOYERÍA ✦ 36 AÑOS ✦ PASAJE MATTE ✦ SANTIAGO ✦ </textPath></text></g><circle cx="100" cy="100" r="54"/><text class="seal-c" x="100" y="114" text-anchor="middle">✦</text></svg>
    <p class="hist-lead" data-scrub-words>Orión es la constelación que se reconoce a simple vista en el cielo de Santiago. Desde el Pasaje Matte, Orión Joyería acompaña regalos, compromisos y recuerdos. Más de 36 años en el rubro, entre oro 18k, plata y hechuras especiales.</p>
    <div class="chapters">${chapterHTML}</div>
    <div class="facts" data-reveal="up"><div><b data-countup="36" data-prefix="+">+36</b><span>años en el rubro, según el sitio oficial</span></div><div><b>18k</b><span>oro, junto a piezas de plata 925</span></div><div><b data-count="total" data-countup="${total}">${total}</b><span>joyas publicadas en el catálogo</span></div><div><b>344</b><span>local en Pasaje Matte, Ahumada 341</span></div></div>
    <p class="source-note">Fuentes: <a href="${esc(cfg.sitioOficial)}" target="_blank" rel="noopener">joyeriaramces.cl</a> y la biografía pública de <a href="${esc(cfg.instagram)}" target="_blank" rel="noopener">@joyeriaramces</a>, revisadas el ${esc(fechaTexto)}. La tienda no publica un año de fundación, por eso no lo indicamos. Las imágenes son fotografías de productos; no usamos fotos del local porque no tenemos fotografías auténticas publicadas.</p>
  </div>
</section>

<section class="visita" id="visita" aria-labelledby="t-visit">
  <div class="shell">
    <div class="visit">
      <div class="visit-card" data-reveal="up">
        <h2 id="t-visit">Pasaje Matte, <em>Santiago centro</em></h2>
        <dl>
          <dt>Dirección</dt><dd>${esc(cfg.direccion.calle)}, ${esc(cfg.direccion.comuna)}</dd>
          ${cfg.horario.map(h => `<dt>${esc(h.dias)}</dt><dd>${h.abre} a ${h.cierra}</dd>`).join('')}
          <dt>WhatsApp</dt><dd>${esc(cfg.telefonoTexto)}</dd>
          <dt>Correo</dt><dd><a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a></dd>
        </dl>
        <div class="btns"><a class="btn light" href="${esc(cfg.mapaEnlace)}" target="_blank" rel="noopener">${icon('pin')} Cómo llegar</a><a class="btn outline light" href="${wa('Hola, quisiera coordinar una visita a la tienda.')}" data-wa-text="Hola, quisiera coordinar una visita a la tienda." target="_blank" rel="noopener">${icon('chat')} Coordinar visita</a></div>
      </div>
      <div class="map-facade" id="mapFacade" data-src="${esc(cfg.mapaEmbed)}" data-reveal="up">
        <div><span class="pin" aria-hidden="true"></span><p><b>${esc(cfg.direccion.calle)}</b></p><button class="btn sm" type="button" data-load-map>Cargar mapa interactivo</button><p class="small muted" style="margin-top:10px">El mapa se carga desde Google Maps solo si lo pides.</p></div>
      </div>
    </div>
    <div class="values-row">
      <div class="value">${icon('store')}<span><b>Retiro en tienda</b><small>Pasaje Matte, local 344</small></span></div>
      <div class="value">${icon('truck')}<span><b>Envíos coordinados</b><small>RM y regiones, por WhatsApp</small></span></div>
      <a class="value" href="guias/#tallas">${icon('ring')}<span><b>Talla de anillo</b><small>Mídela con nuestra guía</small></span></a>
      <button class="value" type="button" data-open-list>${icon('heart')}<span><b>Lista de interés</b><small>Consulta varias en un mensaje</small></span></button>
    </div>
  </div>
</section>`;
  const h0 = cfg.heroRecortes[0];
  write('index.html', page({
    root, path: '', current: 'inicio', bodyAttrs: 'class="has-hero v9" data-page="inicio"', extra: `<link rel="preload" as="image" href="assets/img/oficial-recortado/${h0}.webp" imagesrcset="${cutSrc(h0).set}" imagesizes="(max-width:640px) 70vw, (max-width:1180px) 46vh, 52vh" fetchpriority="high">\n`,
    title: `${cfg.nombre} · Joyas de oro 18k y plata en Santiago centro`,
    desc: `Catálogo de ${total} joyas de oro 18k y plata de Orión Joyería, Pasaje Matte (Ahumada 341, Santiago). Consulta precio y disponibilidad por WhatsApp.`,
    image: 'assets/img/oficial-recortado/aros-24.webp',
    jsonld: [storeLD(), { '@context': 'https://schema.org', '@type': 'WebSite', name: cfg.nombre, ...(BASE ? { url: BASE, potentialAction: { '@type': 'SearchAction', target: BASE + 'catalogo/?q={q}', 'query-input': 'required name=q' } } : {}) }],
    main
  }));
}

/* ================= CATÁLOGO ================= */
function buildCatalog() {
  const root = '../';
  const L = prep(root);
  const first = L.filter(p => p.destacado).concat(L.filter(p => !p.destacado)).slice(0, 12);
  const main = `
<section class="page-hero dark" data-tone="dark">
  <div class="shell">
    <nav class="crumbs" aria-label="Ruta de navegación"><ol><li><a href="../">Inicio</a></li><li aria-current="page">Catálogo</li></ol></nav>
    <h1 id="pageTitle">Todas las joyas</h1>
    <p class="lead">${all.length} piezas publicadas por la tienda. Los precios no se publican en línea: consúltalos por WhatsApp.</p>
    <div class="cat-strip" id="catStrip" aria-label="Categorías">${CATS.map(c => `<a class="chip" href="?cat=${encodeURIComponent(c)}">${esc(c)}</a>`).join('')}</div>
  </div>
</section>
<div class="toolbar">
  <div class="shell">
    <div class="search-inline">${icon('search')}<input id="q" type="search" placeholder="Buscar en el catálogo" aria-label="Buscar en el catálogo" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="suggest" aria-autocomplete="list"><div class="suggest" id="suggest" role="listbox" hidden></div></div>
    <label class="visually-hidden" for="orden">Ordenar</label>
    <select class="input" id="orden"><option value="recomendados">Recomendados</option><option value="recientes">Más recientes</option><option value="nombre">Nombre A–Z</option><option value="precio-asc">Precio: menor a mayor</option><option value="precio-desc">Precio: mayor a menor</option><optgroup label="Ocasión">${OCASIONES.map(o => `<option value="occ:${esc(o)}">${esc(o)}</option>`).join('')}</optgroup></select>
    <button class="btn outline sm filter-open" id="openFilters" type="button" aria-expanded="false" aria-controls="filters">Filtros</button>
  </div>
</div>
<div class="shell">
  <div class="results-info"><p id="resultsInfo" aria-live="polite">Mostrando <b>${first.length}</b> de <b>${all.length}</b> joyas</p><div class="active-filters" id="activeFilters"></div></div>
  <div class="catalog-layout">
    <aside class="filters" id="filters" aria-label="Filtros">
      <div class="sheet-head"><b>Filtros</b><button class="icon-btn" type="button" data-close-filters aria-label="Cerrar filtros">${icon('close')}</button></div>
      <div class="facets"></div>
      <button class="btn block sm sheet-apply" type="button" data-close-filters>Ver resultados</button>
    </aside>
    <div>
      <h2 class="visually-hidden">Resultados</h2>
      <div class="grid" id="grid">${first.map((p, i) => cardHTML(p, i)).join('')}</div>
      <div class="load-more" id="loadMore"><div class="load-bar"><i style="width:${(first.length / all.length * 100).toFixed(1)}%"></i></div><button class="btn outline" type="button">Ver más joyas</button></div>
      <noscript><p class="notice">Activa JavaScript para filtrar y ver el catálogo completo. </p></noscript>
    </div>
  </div>
</div>
<section class="section tight" id="recent" hidden aria-label="Vistas recientemente"><div class="shell">${railHTML('', 'Vistas <em>recientemente</em>', '', '')}</div></section>`;
  write('catalogo/index.html', page({
    root, path: 'catalogo/', current: 'catalogo', bodyAttrs: 'data-page="catalogo"',
    title: `Catálogo | ${cfg.nombre} · Santiago`,
    desc: `Anillos, aros, colgantes, cadenas, pulseras, conjuntos, piochas y relojes: ${all.length} joyas de oro 18k y plata publicadas por Orión Joyería.`,
    image: 'assets/img/oficial-recortado/colgante-63.webp', jsonld: [], main
  }));
}

/* ================= FICHAS ================= */
function productLD(p) {
  const imgs = p._img.slice(0, 4).map(i => i.l);
  return {
    '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, sku: p.codigo, category: p.categoria,
    description: (p.descripcion || []).join('. '), image: imgs,
    ...(p.material ? { material: p.material } : {}), ...(p.marca ? { brand: { '@type': 'Brand', name: p.marca } } : {}),
    ...(BASE ? { url: BASE + `joyas/${p.id}/` } : {})
  };
}
function crumbLD(p) {
  if (!BASE) return null;
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Inicio', item: BASE },
    { '@type': 'ListItem', position: 2, name: 'Catálogo', item: BASE + 'catalogo/' },
    { '@type': 'ListItem', position: 3, name: p.nombre, item: BASE + `joyas/${p.id}/` }] };
}
const relatedShell = `<section class="section tight bg-ivory" id="related" aria-label="Joyas relacionadas"><div class="shell">${railHTML('', 'También te puede <em>gustar</em>', '', '')}</div></section>
<section class="section tight" id="recent" hidden aria-label="Vistas recientemente"><div class="shell">${railHTML('', 'Vistas <em>recientemente</em>', '', '')}</div></section>`;

function buildProducts() {
  const root = '../../';
  const L = prep(root);
  const dir = join(SITE, 'joyas');
  // limpiar fichas antiguas (solo subcarpetas generadas)
  if (existsSync(dir)) for (const d of readdirSync(dir, { withFileTypes: true })) if (d.isDirectory()) rmSync(join(dir, d.name), { recursive: true });
  for (const p of L) {
    const desc = `${p.nombre}${p.material ? ' en ' + p.material.toLowerCase() : ''}. ${p.categoria} de Orión Joyería, Pasaje Matte, Santiago. Código ${p.codigo}. Consulta precio y disponibilidad por WhatsApp.`;
    const img = (p._cut ? p._cut.src : p._img[0]?.m || '').replace(/^(\.\.\/)+/, '');
    write(`joyas/${p.id}/index.html`, page({
      root, path: `joyas/${p.id}/`, current: 'catalogo', bodyAttrs: `data-page="joya" data-product="${esc(p.id)}"`,
      title: `${p.nombre} | ${cfg.nombre}`, desc, image: img,
      jsonld: [productLD(p), crumbLD(p)].filter(Boolean),
      main: `<div class="shell" id="productRoot">${productHTML(p, { root, fechaTexto })}</div>\n${relatedShell}`
    }));
  }
  // ficha dinámica (respaldo para enlaces ?id=)
  write('joyas/index.html', page({
    root: '../', path: 'joyas/', current: 'catalogo', bodyAttrs: 'data-page="joya"',
    title: `Joya | ${cfg.nombre}`, desc: 'Ficha de joya de Orión Joyería.', jsonld: [],
    main: `<div class="shell" id="productRoot"><p class="muted" style="padding:80px 0">Cargando la joya…</p></div>\n${relatedShell}`
  }).replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex">'));
}

/* ================= GUÍAS ================= */
function buildGuides() {
  const root = '../';
  const faq = [
    ['¿Por qué no aparecen los precios?', 'La tienda oficial no publica precios en línea. Cada ficha muestra «Consultar precio» y un botón para preguntarlo por WhatsApp con el nombre y código de la joya.'],
    ['¿Puedo reservar una joya desde el sitio?', 'Puedes enviar una solicitud de reserva por WhatsApp. No es una reserva confirmada: la joyería responde con disponibilidad, precio y plazo. El sitio no cobra ni guarda tus datos.'],
    ['¿Hacen envíos?', 'Los productos se retiran en el local. Los envíos dentro de la Región Metropolitana y a regiones se coordinan por WhatsApp.'],
    ['¿Qué significa «Vista 3D aproximada»?', 'Algunas piezas tienen un modelo 3D reconstruido a partir de fotografías para mirarlas desde distintos ángulos. No reemplaza a la pieza real: medidas, color y acabado pueden variar.'],
    ['¿Las fotografías son reales?', 'Las imágenes marcadas como «Fotografía oficial» provienen de la tienda. Algunas tienen el fondo retirado o fueron retocadas digitalmente, y lo indicamos en cada vista.'],
    ['¿Hacen piezas por encargo?', 'El perfil de Instagram de la tienda menciona «hechuras especiales». Consulta por WhatsApp qué es posible para tu idea.'],
    ['¿Qué medios de pago aceptan?', 'Esta información no está publicada en el sitio oficial. Pregúntala directamente a la tienda antes de tu visita.']
  ];
  const main = `
<section class="page-hero">
  <div class="shell">
    <nav class="crumbs" aria-label="Ruta de navegación"><ol><li><a href="../">Inicio</a></li><li aria-current="page">Guías</li></ol></nav>
    <h1>Guías para elegir con calma</h1>
    <p class="lead">Talla de anillo, materiales, cuidados, retiro y envíos, y preguntas frecuentes.</p>
    <nav class="guide-nav" aria-label="Secciones de la guía"><a class="chip" href="#tallas">Talla de anillo</a><a class="chip" href="#materiales">Materiales</a><a class="chip" href="#cuidados">Cuidados</a><a class="chip" href="#envios">Retiro y envíos</a><a class="chip" href="#regalos">Regalos</a><a class="chip" href="#preguntas">Preguntas</a></nav>
  </div>
</section>

<section class="guide" id="tallas" aria-labelledby="g-tallas">
  <div class="shell">
    <div class="section-head"><div><h2 id="g-tallas">Mide tu talla de anillo</h2><p class="muted">Usa un anillo que te quede bien o mide el contorno de tu dedo. Para que las medidas en pantalla sean reales, calibra primero con una tarjeta de tamaño estándar.</p></div></div>
    <div class="ring-tool" id="ringTool">
      <div class="ring-visual"><span class="ring-circle" id="ringCircle"></span><div class="card-calib" id="cardCalib" hidden>Tarjeta 85,6 mm</div></div>
      <div>
        <div class="choice-grid" role="group" aria-label="Método de medición">
          <button class="chip" type="button" data-ring-mode="anillo" aria-pressed="true">Con un anillo</button>
          <button class="chip" type="button" data-ring-mode="contorno" aria-pressed="false">Con el contorno</button>
          <button class="chip" type="button" data-ring-mode="calibrar" aria-pressed="false">Calibrar pantalla</button>
        </div>
        <div data-ring-panel="anillo" style="margin-top:18px">
          <p>Apoya tu anillo sobre la pantalla y ajusta el círculo hasta que coincida con el <b>borde interior</b>.</p>
          <label class="field" for="ringRange"><span>Diámetro interior</span><input id="ringRange" type="range" min="12" max="25" step="0.1" value="17" style="width:100%"></label>
          <div style="display:flex;gap:8px"><button class="btn outline sm" type="button" data-step="-0.1" aria-label="Reducir 0,1 milímetros">−</button><button class="btn outline sm" type="button" data-step="0.1" aria-label="Aumentar 0,1 milímetros">+</button></div>
        </div>
        <div data-ring-panel="contorno" hidden style="margin-top:18px">
          <ol class="steps"><li>Rodea la base del dedo con una tira de papel o un hilo, sin apretar.</li><li>Marca donde se junta y mide el largo con una regla, en milímetros.</li><li>Escribe la medida aquí:</li></ol>
          <div class="field"><label for="circInput">Contorno del dedo (mm)</label><input class="input" id="circInput" inputmode="decimal" placeholder="Ej.: 54"></div>
        </div>
        <div data-ring-panel="calibrar" hidden style="margin-top:18px">
          <p>Apoya una tarjeta bancaria o de transporte (formato estándar de 85,6 mm) sobre el rectángulo y ajusta hasta que tenga el mismo ancho.</p>
          <label class="field" for="calibRange"><span>Ancho de la tarjeta</span><input id="calibRange" type="range" min="2" max="8" step="0.01" style="width:100%"></label>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" type="button" id="calibSave">Guardar calibración</button><button class="btn outline sm" type="button" id="calibReset">Restablecer</button></div>
        </div>
        <div class="readout" aria-live="polite"><div><b id="outDiam">17,0 mm</b><small>diámetro</small></div><div><b id="outCirc">53,4 mm</b><small>contorno</small></div><div><b id="outNum">N° 13</b><small>referencia aprox.</small></div></div>
        <p class="small muted"><span id="calibInfo">Sin calibrar</span>. La numeración es una <b>referencia aproximada</b> (contorno en mm − 40). Cada joyería puede usar una tabla distinta: confirma la talla en tienda.</p>
        <button class="btn wa sm" type="button" id="ringSend">${icon('chat')} Enviar mi medida por WhatsApp</button>
      </div>
    </div>
  </div>
</section>

<section class="guide" id="materiales" aria-labelledby="g-mat">
  <div class="shell">
    <div class="section-head"><div><h2 id="g-mat">Qué significa cada material</h2><p class="muted">Información general sobre los materiales que aparecen en las fichas. Para una pieza concreta, la ficha y la joyería son la referencia.</p></div></div>
    <div class="mat-grid">
      <article class="mat"><span class="sw" style="background:linear-gradient(135deg,#f3d58f,#b8863b)"></span><h3>Oro 18k</h3><p class="muted">Aleación con 75 % de oro (18 de 24 partes). Es la ley indicada en las piezas de oro del catálogo.</p><a class="link" href="../catalogo/?metal=Oro">Ver oro 18k</a></article>
      <article class="mat"><span class="sw" style="background:linear-gradient(135deg,#f4f4f2,#a9abae)"></span><h3>Plata 925</h3><p class="muted">Plata de ley: 92,5 % de plata. Varias fichas la describen como plata italiana 925.</p><a class="link" href="../catalogo/?ley=${encodeURIComponent('Plata 925')}">Ver plata 925</a></article>
      <article class="mat"><span class="sw" style="background:linear-gradient(135deg,#fbfcff,#9aa3ad)"></span><h3>Baño de rodio</h3><p class="muted">Recubrimiento que aporta un brillo blanco intenso a la plata. Con el uso puede desgastarse y renovarse.</p><a class="link" href="../catalogo/?ley=${encodeURIComponent('Baño de rodio')}">Ver piezas con rodio</a></article>
    </div>
  </div>
</section>

<section class="guide" id="cuidados" aria-labelledby="g-cui">
  <div class="shell split">
    <div><h2 id="g-cui">Para que tus joyas duren</h2></div>
    <ol class="steps">
      <li><span><b>Guárdalas por separado</b>, en bolsitas o cajas con divisiones, para evitar rayas.</span></li>
      <li><span><b>Póntelas al final</b>, después de perfumes, cremas y maquillaje.</span></li>
      <li><span><b>Evita el cloro y el agua de mar</b>, sobre todo en plata y piezas con baño.</span></li>
      <li><span><b>Límpialas con un paño suave</b> y seco. Para limpiezas profundas o reparaciones, consulta en tienda.</span></li>
    </ol>
  </div>
</section>

<section class="guide" id="envios" aria-labelledby="g-env">
  <div class="shell split">
    <div><h2 id="g-env">Cómo recibir tu joya</h2></div>
    <div>
      <p><b>Retiro en el local:</b> ${esc(cfg.direccion.calle)}, ${esc(cfg.direccion.comuna)}. ${esc(cfg.horario.map(h => `${h.dias} de ${h.abre} a ${h.cierra}`).join('; '))}.</p>
      <p><b>Envíos:</b> dentro de la Región Metropolitana y a regiones, coordinados por WhatsApp. El costo y el plazo los informa la joyería.</p>
      <a class="btn wa sm" href="${wa('Hola, quisiera consultar por un envío.')}" data-wa-text="Hola, quisiera consultar por un envío." target="_blank" rel="noopener">${icon('chat')} Consultar envío</a>
    </div>
  </div>
</section>

<section class="guide" id="regalos" aria-labelledby="g-reg">
  <div class="shell split">
    <div><h2 id="g-reg">Consejos para acertar</h2></div>
    <div>
      <ol class="steps">
        <li><span><b>Fíjate en lo que ya usa:</b> si prefiere joyas doradas o plateadas, y si son finas o llamativas.</span></li>
        <li><span><b>Si es un anillo y no sabes la talla,</b> mide en secreto un anillo suyo con la guía de arriba.</span></li>
        <li><span><b>Aros y colgantes</b> son opciones seguras cuando no conoces la medida.</span></li>
        <li><span><b>Las piezas religiosas o con símbolos</b> suelen elegirse para bautizos, primeras comuniones o recuerdos especiales.</span></li>
      </ol>
      <button class="btn" type="button" data-open-gift>${icon('gift')} Abrir el asistente de regalos</button>
    </div>
  </div>
</section>

<section class="guide" id="preguntas" aria-labelledby="g-faq">
  <div class="shell">
    <div class="section-head"><div><h2 id="g-faq">Lo que más nos preguntan</h2></div></div>
    <div class="faq">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p class="a">${esc(a)}</p></details>`).join('')}</div>
  </div>
</section>`;
  write('guias/index.html', page({
    root, path: 'guias/', current: 'guias', bodyAttrs: 'data-page="guias"',
    title: `Guías: talla de anillo, materiales y cuidados | ${cfg.nombre}`,
    desc: 'Mide tu talla de anillo en pantalla, conoce el oro 18k y la plata 925, cuida tus joyas y revisa cómo funcionan el retiro y los envíos.',
    jsonld: [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
    main
  }));
}

/* ================= 404 ================= */
function build404() {
  // GitHub Pages sirve 404.html en la URL pedida: la raíz se calcula en el navegador.
  const html = `<!DOCTYPE html>
<html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Página no encontrada | ${esc(cfg.nombre)}</title>
<script>(function(){var p=location.pathname,m=p.match(/^(.*\\/)joyas\\/([^\\/]+)\\/?$/);var root=m?m[1]:(p.replace(/[^\\/]*$/,'').replace(/(catalogo|guias|joyas)\\/.*$/,''));
if(m&&m[2]){location.replace(root+'joyas/?id='+encodeURIComponent(decodeURIComponent(m[2])));return}
document.documentElement.dataset.root=root;document.write('<link rel="stylesheet" href="'+root+'assets/css/ramces.css"><link rel="icon" href="'+root+'favicon.svg">');})();</script>
</head><body><main class="shell" style="min-height:70vh;display:grid;place-items:center;text-align:center"><div><h1>Esta página no existe</h1><p class="lead" style="margin-inline:auto">Puede que el enlace esté incompleto o que la joya ya no esté publicada.</p><p><a class="btn" id="home" href="./">Ir al inicio</a> <a class="btn outline" id="cat" href="./catalogo/">Ver el catálogo</a></p></div></main>
<script>var r=document.documentElement.dataset.root||'/';document.getElementById('home').href=r;document.getElementById('cat').href=r+'catalogo/';</script></body></html>`;
  write('404.html', html);
}

/* ================= Versión simple (liviana: sin 3D, sin animaciones, sin telón) ================= */
function buildSimple() {
  const root = '../';
  const L = prep(root);
  const usedIcons = ['chat', 'search', 'pin', 'clock', 'close', 'instagram', 'arrow-r', 'mail'];
  const miniSprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${usedIcons.map(k => `<symbol id="i-${k}" viewBox="0 0 24 24">${ICONS[k]}</symbol>`).join('')}</defs></svg>`;
  const WA0 = 'Hola, quisiera hacer una consulta.';
  const catsUsed = CATS.filter(c => all.some(p => p.categoria === c));
  // orden: destacadas primero, luego el orden del catálogo
  const list = [...L].sort((a, b) => (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0));
  const cards = list.map(p => {
    const img = cardImage(p);
    const msg = `Hola, me interesa: ${p.nombre} (${p.codigo}). ¿Está disponible y cuál es su precio?`;
    const metal = p.metal === 'oro' ? 'oro' : p.metal === 'plata' ? 'plata' : 'otro';
    const extra = (p.descripcion || []).filter(t => !/^(peso|largo|calidad|ancho|alto|medida|talla)\b/i.test(t)).slice(0, 2).join(' · ');
    const medidas = Object.entries(p.medidas || {}).filter(([, v]) => v).map(([k, v]) => `${k[0].toUpperCase() + k.slice(1)}: ${v}`).join(' · ');
    return `<li class="s-card" data-cat="${esc(p.categoria)}" data-metal="${metal}" data-occ="${esc(ocasiones(p).join('|'))}" data-q="${esc(p._search)}">
  <a class="s-img${img.cut ? ' cut' : ''}" href="${esc(p._url)}">${img.src ? `<img src="${esc(img.src)}" alt="${esc(p.nombre)}" loading="lazy" decoding="async" width="400" height="400" referrerpolicy="no-referrer">` : ''}</a>
  <div class="s-body">
    <small>${esc(p.categoria)} · ${esc(metalLabel(p))}</small>
    <h3><a href="${esc(p._url)}">${esc(p.nombre)}</a></h3>
    ${medidas ? `<p class="s-det">${esc(medidas)}</p>` : extra ? `<p class="s-det">${esc(extra)}</p>` : ''}
    <a class="s-wa" href="${wa(msg)}" target="_blank" rel="noopener">${icon('chat')}Consultar precio</a>
  </div>
</li>`;
  }).join('\n');
  const chips = [`<button type="button" class="chip" data-cat="" aria-pressed="true">Todas <span>${all.length}</span></button>`,
    ...catsUsed.map(c => `<button type="button" class="chip" data-cat="${esc(c)}" aria-pressed="false">${esc(c)} <span>${count(p => p.categoria === c)}</span></button>`)].join('');
  const html = `<!DOCTYPE html>
<html lang="es-CL">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Versión simple · Catálogo y contacto | ${esc(cfg.nombre)}</title>
<meta name="description" content="Versión liviana de ${esc(cfg.nombre)}: todo el catálogo de oro 18k y plata 925, dirección, horario y WhatsApp, sin animaciones ni 3D. Ideal para conexiones lentas.">
${BASE ? `<link rel="canonical" href="${esc(BASE)}simple/">\n` : ''}<meta name="theme-color" content="#0a0c14">
<link rel="icon" href="${root}favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${root}assets/css/simple.css">
<script src="${root}assets/js/simple.js" defer></script>
</head>
<body>
${miniSprite}
<a class="skip" href="#joyas">Saltar al catálogo</a>
<header class="s-head">
  <div class="s-shell">
    <a class="s-brand" href="./" aria-label="${esc(cfg.nombre)}, versión simple"><b>ORI<span>Ó</span>N</b><small>JOYERÍA</small></a>
    <nav class="s-nav" aria-label="Secciones"><a href="#joyas">Joyas</a><a href="#visita">Visítanos</a><a class="s-full" href="${root}">Versión completa</a></nav>
  </div>
</header>
<main id="main">
  <section class="s-intro s-shell">
    <h1>Joyas de oro 18k y plata 925 en <em>Santiago centro</em></h1>
    <p>${esc(cfg.trayectoria)}. Pasaje Matte, ${esc(cfg.direccion.calle.replace(/, Pasaje Matte/, ''))}. Esta es la versión simple del sitio: carga rápido y muestra lo esencial.</p>
    <p class="s-btns"><a class="s-btn" href="${wa(WA0)}" target="_blank" rel="noopener">${icon('chat')}Escribir por WhatsApp</a><a class="s-btn ghost" href="#joyas">Ver las ${all.length} joyas</a></p>
  </section>

  <section id="joyas" class="s-cat s-shell" aria-labelledby="t-joyas">
    <h2 id="t-joyas">Catálogo</h2>
    <div class="s-tools">
      <label class="s-search">${icon('search')}<input id="sQ" type="search" placeholder="Buscar por nombre, piedra o código" aria-label="Buscar joyas" autocomplete="off"></label>
      <div class="s-metal" role="group" aria-label="Metal"><button type="button" data-metal="" aria-pressed="true">Todo</button><button type="button" data-metal="oro" aria-pressed="false">Oro</button><button type="button" data-metal="plata" aria-pressed="false">Plata</button></div>
      <label class="s-sel"><span class="vh">Ocasión</span><select id="sOcc"><option value="">Todas las ocasiones</option>${OCASIONES.map(o => `<option value="${esc(o)}">${esc(o)} (${count(p => ocasiones(p).includes(o))})</option>`).join('')}</select></label>
    </div>
    <div class="s-chips" role="group" aria-label="Categorías">${chips}</div>
    <p class="s-count" id="sCount" aria-live="polite">${all.length} joyas</p>
    <ul class="s-grid" id="sGrid">
${cards}
    </ul>
    <p class="s-empty" id="sEmpty" hidden>No encontramos joyas con ese filtro. <a href="${wa(WA0)}" target="_blank" rel="noopener">Pregúntanos por WhatsApp</a>.</p>
    <p class="s-more"><button type="button" class="s-btn ghost" id="sMore" hidden>Ver más joyas</button></p>
    <p class="s-note">Los precios no se publican: se confirman con la tienda junto con la disponibilidad. Algunas imágenes son retoques ilustrativos.</p>
  </section>

  <section id="visita" class="s-visit" aria-labelledby="t-visit">
    <div class="s-shell">
      <h2 id="t-visit">Visítanos</h2>
      <dl>
        <div><dt>${icon('pin')}Dirección</dt><dd>${esc(cfg.direccion.calle)}, ${esc(cfg.direccion.comuna)}</dd></div>
        <div><dt>${icon('clock')}Horario</dt><dd>${cfg.horario.map(h => `${esc(h.dias)}: ${h.abre} a ${h.cierra}`).join('<br>')}</dd></div>
        <div><dt>${icon('chat')}WhatsApp</dt><dd><a href="${wa(WA0)}" target="_blank" rel="noopener">${esc(cfg.telefonoTexto)}</a></dd></div>
        <div><dt>${icon('mail')}Correo</dt><dd><a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a></dd></div>
      </dl>
      <p class="s-btns"><a class="s-btn light" href="${esc(cfg.mapaEnlace)}" target="_blank" rel="noopener">${icon('pin')}Cómo llegar</a><a class="s-btn ghost light" href="${esc(cfg.instagram)}" target="_blank" rel="noopener">${icon('instagram')}@joyeriaramces</a></p>
      <div class="s-map"><iframe src="${esc(cfg.mapaEmbed)}" title="Mapa: ${esc(cfg.direccion.calle)}, ${esc(cfg.direccion.comuna)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>
    </div>
  </section>
</main>
<footer class="s-foot">
  <div class="s-shell">
    <a class="s-btn light" href="${root}">Ir a la versión completa ${icon('arrow-r')}</a>
    <p>© ${new Date(FECHA).getFullYear()} ${esc(cfg.nombre)} · Catálogo tomado de <a href="${esc(cfg.sitioOficial)}" target="_blank" rel="noopener">joyeriaramces.cl</a> el ${esc(fechaTexto)}. Precios y disponibilidad se confirman con la tienda.</p>
  </div>
</footer>
<a class="s-float" href="${wa(WA0)}" target="_blank" rel="noopener" aria-label="Escribir por WhatsApp">${icon('chat')}</a>
</body>
</html>
`;
  write('simple/index.html', html);
}

/* ================= Datos, sitemap, robots ================= */
function buildMeta() {
  write('data/sitio.json', JSON.stringify({ whatsapp: cfg.whatsapp, telefono: cfg.telefonoTexto, email: cfg.email, direccion: cfg.direccion, horario: cfg.horario.map(({ schema, ...h }) => h), instagram: cfg.instagram, sitioOficial: cfg.sitioOficial, generado: FECHA }, null, 2));
  write('.nojekyll', '');
  if (BASE) {
    const urls = ['', 'catalogo/', 'guias/', 'simple/', ...all.map(p => `joyas/${p.id}/`)];
    write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${esc(BASE + u)}</loc><lastmod>${FECHA}</lastmod></url>`).join('\n')}\n</urlset>\n`);
    write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${BASE}sitemap.xml\n`);
  } else {
    write('robots.txt', 'User-agent: *\nAllow: /\n# Completa "urlBase" en herramientas/sitio.config.json y vuelve a generar para publicar el sitemap.\n');
    if (existsSync(join(SITE, 'sitemap.xml'))) rmSync(join(SITE, 'sitemap.xml'));
  }
}

buildHome(); buildCatalog(); buildProducts(); buildGuides(); buildSimple(); build404(); buildMeta();
console.log(`Sitio generado: ${all.length} fichas · urlBase ${BASE || '(sin configurar: sin canonical ni sitemap)'}`);
