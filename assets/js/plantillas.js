/* Plantillas puras (sin DOM): se usan en el navegador y en el generador de páginas estáticas (Node). */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const icon = (n, cls = 'i') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

/* Completa campos derivados del producto (URLs de imágenes y de la ficha). root = ruta relativa a la raíz del sitio. */
export function prepare(p, base, root = '', ext = 'jpg') {
  // base remota (https://…) o carpeta local (assets/img/oficial/) si se descargaron las fotos con autorización
  if (!/^https?:/.test(base)) base = root + base;
  p._img = (p.imagenes || []).map(im => ({
    s: `${base}${im.r}-400x${im.h[0]}.${ext}`, m: `${base}${im.r}-800x${im.h[1]}.${ext}`, l: `${base}${im.r}-scaled.${ext}`,
    w: 1440, h: Math.round(1440 * im.h[1] / 800), tipo: 'oficial', etiqueta: 'Fotografía oficial de la tienda'
  }));
  p._local = (p.imagenesLocales || []).map(l => ({ ...l, src: root + l.src, thumb: root + l.src.replace(/\.webp$/, '-480.webp') }));
  p._cut = p._local.find(l => l.tipo === 'recorte');
  p._search = norm([p.nombre, p.categoria, p.subcategoria, p.material, p.marca, p.codigo, ...(p.piedras || []), ...(p.estilos || []), ...(p.descripcion || [])].join(' '));
  p._url = `${root}joyas/${p.id}/`;
  return p;
}
export function cardImage(p) {
  if (p._cut) return { src: p._cut.thumb, srcset: `${p._cut.thumb} 480w, ${p._cut.src} 1000w`, cut: true, label: p._cut.etiqueta };
  const o = p._img[0];
  if (o) return { src: o.s, srcset: `${o.s} 400w, ${o.m} 800w`, cut: false, label: 'Fotografía oficial' };
  const r = p._local[0];
  return r ? { src: r.thumb, srcset: '', cut: true, label: r.etiqueta } : { src: '', srcset: '', cut: false };
}
export const metalLabel = p => p.material ? p.material.split(' · ')[0] : (p.categoria === 'Relojes' ? (p.marca ? 'Relojería · ' + p.marca : 'Relojería') : 'Material a confirmar');

export const metalKey = p => p.metal === 'oro' ? 'oro' : p.metal === 'plata' ? 'plata' : (p.categoria === 'Relojes' ? 'reloj' : 'otro');

export function cardHTML(p, i = 0, { compare = true, fav = false, cmp = false } = {}) {
  const img = cardImage(p);
  const alt = img.cut ? p._img[0] : p._img[1];
  const badges = [p.modelo3d?.activo ? `<span class="tag t3d">${icon('cube')}3D</span>` : '', p.destacado ? '<span class="tag">Selección</span>' : ''].join('');
  return `<article class="card" style="--i:${i % 12}" data-id="${esc(p.id)}" data-metal="${metalKey(p)}">
  <div class="card-visual">
  <a class="card-media" href="${esc(p._url)}" tabindex="-1" aria-hidden="true"><span class="skeleton"></span>${alt ? `<img class="alt" src="${esc(alt.s)}" alt="" loading="lazy" decoding="async" width="400" height="${Math.round(400 * alt.h / alt.w)}" referrerpolicy="no-referrer">` : ''}<img class="main${img.cut ? ' cut' : ''}" src="${esc(img.src)}" ${img.srcset ? `srcset="${esc(img.srcset)}" sizes="(max-width:640px) 48vw, (max-width:1180px) 32vw, 340px"` : ''} alt="${esc(p.nombre)}" loading="lazy" decoding="async" width="400" height="500" referrerpolicy="no-referrer"></a>
  <div class="card-badges">${badges}</div>
  <button class="fav-btn" type="button" data-fav="${esc(p.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Quitar de' : 'Guardar en'} mi lista: ${esc(p.nombre)}">${icon('heart')}</button>
  <div class="card-quick"><button type="button" data-quick="${esc(p.id)}" aria-label="Vista rápida: ${esc(p.nombre)}">${icon('expand')}<span>Vista rápida</span></button><button type="button" class="q-wa" data-wa="${esc(p.id)}" aria-label="Consultar ${esc(p.nombre)} por WhatsApp">${icon('chat')}</button></div>
  </div>
  <div class="card-body">
    <span class="card-meta">${esc(p.categoria)} · ${esc(metalLabel(p))}</span>
    <h3 class="card-title"><a href="${esc(p._url)}">${esc(p.nombre)}</a></h3>
    <span class="card-price">${esc(p.precioTexto || 'Consultar precio')}</span>
    <div class="card-actions"><button class="mini" type="button" data-wa="${esc(p.id)}" aria-label="Consultar ${esc(p.nombre)} por WhatsApp">${icon('chat')}<span>Consultar</span></button>${compare ? `<button class="mini" type="button" data-compare="${esc(p.id)}" aria-pressed="${cmp}" aria-label="Comparar ${esc(p.nombre)}">${icon('compare')}<span>Comparar</span></button>` : ''}</div>
  </div>
</article>`;
}

/* Galería: fotos oficiales primero, luego recortes, retoques y renders (cada una etiquetada) */
export function galleryItems(p) {
  const items = [];
  const recorte = p._local.filter(l => l.tipo === 'recorte');
  recorte.forEach(l => items.push({ src: l.src, thumb: l.thumb, big: l.src, label: l.etiqueta, cut: true, kind: 'recorte' }));
  p._img.forEach((im, k) => items.push({ src: im.m, thumb: im.s, big: im.l, label: im.etiqueta + (p._img.length > 1 ? ` · ${k + 1}/${p._img.length}` : ''), cut: false, kind: 'oficial', w: 800, h: Math.round(800 * im.h / im.w) }));
  p._local.filter(l => l.tipo !== 'recorte').forEach(l => items.push({ src: l.src, thumb: l.thumb, big: l.src, label: l.etiqueta, cut: true, kind: l.tipo }));
  return items;
}

export function specsRows(p) {
  const rows = [
    ['Material', p.material], ['Piedras y detalles', (p.piedras || []).map(cap).join(', ')], ['Peso', p.medidas?.peso], ['Largo', p.medidas?.largo],
    ['Talla publicada', p.medidas?.talla], ['Marca', p.marca], ['Tipo', p.subcategoria || p.categoria], ['Código', p.codigo]
  ].filter(r => r[1]);
  return rows.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('');
}

export function productHTML(p, { root = '', related = [], fechaTexto = '' } = {}) {
  const g = galleryItems(p);
  const first = g[0] || { src: '', label: '' };
  const has3d = p.modelo3d?.activo;
  const thumbs = g.map((it, k) => `<button type="button" data-g="${k}" aria-current="${k === 0}" aria-label="Ver imagen ${k + 1}: ${esc(it.label)}"><img src="${esc(it.thumb)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" style="${it.cut ? 'object-fit:contain;padding:6px' : ''}"></button>`).join('') + (has3d ? `<button type="button" class="t3d" data-g3d aria-label="Ver modelo 3D">3D</button>` : '');
  const desc = (p.descripcion || []).map(s => `<li>${esc(s)}</li>`).join('');
  const notes = (p.notas || []).map(n => `<li>${esc(n)}</li>`).join('');
  const isRing = p.categoria === 'Anillos';
  return `<nav class="crumbs" aria-label="Ruta de navegación"><ol><li><a href="${root}">Inicio</a></li><li><a href="${root}catalogo/">Catálogo</a></li><li><a href="${root}catalogo/?cat=${encodeURIComponent(p.categoria)}">${esc(p.categoria)}</a></li><li aria-current="page">${esc(p.nombre)}</li></ol></nav>
<div class="product" data-id="${esc(p.id)}" data-metal="${metalKey(p)}">
  <div class="gallery">
    <div class="thumbs" aria-label="Imágenes de la joya">${thumbs}</div>
    <div class="stage" id="stage">
      <img id="stageImg" class="${first.cut ? '' : 'cover'}" src="${esc(first.src)}" alt="${esc(p.nombre)} — ${esc(first.label)}" width="800" height="1000" fetchpriority="high" decoding="async" referrerpolicy="no-referrer">
      <div class="zoom-lens" aria-hidden="true"></div>
      <span class="img-label tag" id="imgLabel">${esc(first.label)}</span>
      <div class="stage-tools"><button type="button" id="expandBtn" aria-label="Ampliar imagen">${icon('expand')}</button></div>
      ${has3d ? `<div class="view-switch" role="group" aria-label="Tipo de vista"><button type="button" id="photoMode" aria-pressed="true">${icon('image')}Fotos</button><button type="button" id="mode3d" aria-pressed="false">${icon('cube')}Ver en 3D</button></div>
      <div class="controls3d" id="controls3d" hidden><button type="button" class="v3-toggle" id="v3Toggle" aria-expanded="false" aria-controls="v3Panel" aria-label="Ajustes del visor 3D">${icon('sliders')}<span>Ajustes</span></button><div class="v3-panel" id="v3Panel" role="group" aria-label="Ajustes del visor 3D"><button type="button" data-v3="reset">Reencuadrar</button><button type="button" data-v3="rotate" aria-pressed="true">Giro automático</button><button type="button" data-v3="hd" aria-pressed="false">Ultra HD</button><span class="light-switch" role="group" aria-label="Iluminación del estudio"><button type="button" data-light="calida" aria-pressed="false">Cálida</button><button type="button" data-light="neutra" aria-pressed="true">Neutra</button><button type="button" data-light="fria" aria-pressed="false">Fría</button></span></div></div>
      <div class="loader3d" id="loader3d"><span class="ring"></span><small id="loaderText">Preparando estudio 3D…</small></div>` : ''}
    </div>
  </div>
  <div class="info">
    <span class="card-meta">${esc(p.categoria)} · ${esc(metalLabel(p))}</span>
    <h1>${esc(p.nombre)}</h1>
    <div class="code"><span>Código ${esc(p.codigo)}</span>${has3d ? `<span>${icon('cube')} Vista 3D aproximada</span>` : ''}</div>
    <div class="price-box"><b>${esc(p.precioTexto || 'Consultar precio')}</b><small>${typeof p.precio === 'number' ? 'Precio publicado en la tienda oficial.' : 'La tienda no publica precios en línea: te los confirmamos por WhatsApp.'}</small></div>
    <div class="cta-stack">
      <button class="btn wa block" type="button" data-wa-intent="consulta">${icon('chat')} Consultar por WhatsApp</button>
      <div class="cta-row">
        <button class="btn outline" type="button" data-reserve>${icon('calendar')} Solicitar reserva</button>
        <button class="btn outline" type="button" data-wa-intent="disponibilidad">${icon('store')} ¿Está disponible?</button>
      </div>
      <div class="cta-row">
        <button class="btn outline sm" type="button" data-fav="${esc(p.id)}" aria-pressed="false">${icon('heart')} <span>Guardar en mi lista</span></button>
        <button class="btn outline sm" type="button" data-share>${icon('share')} Compartir</button>
      </div>
    </div>
    <table class="specs"><caption class="visually-hidden">Características publicadas</caption><tbody>${specsRows(p)}</tbody></table>
    <div class="acc">
      <details open><summary>Descripción de la ficha oficial</summary><div class="acc-body"><ul>${desc}</ul></div></details>
      <details><summary>Retiro en tienda y envíos</summary><div class="acc-body"><p>Productos disponibles para <b>retiro en el local</b> (Ahumada 341, Pasaje Matte, local 344, Santiago). Para envíos dentro de la Región Metropolitana y a regiones, la joyería coordina por WhatsApp.</p><button class="link" type="button" data-wa-intent="envio">Consultar envío de esta joya →</button></div></details>
      ${isRing ? `<details><summary>Talla del anillo</summary><div class="acc-body"><p>${p.medidas?.talla ? `La ficha publica la talla <b>${esc(p.medidas.talla)}</b>. ` : ''}Si necesitas otra medida, consúltalo directamente con la joyería.</p><a class="link" href="${root}guias/#tallas">Medir mi talla con la guía interactiva →</a></div></details>` : ''}
      <details><summary>Cuidados</summary><div class="acc-body"><p>Guarda cada pieza por separado, evita perfumes y cloro, y límpiala con un paño suave. Para limpiezas profundas o reparaciones, consulta en tienda.</p><a class="link" href="${root}guias/#cuidados">Ver guía de cuidados →</a></div></details>
      <details><summary>Origen de la información</summary><div class="acc-body"><p>Datos e imágenes obtenidos de la <a href="${esc(p.fuente.url)}" target="_blank" rel="noopener">ficha oficial en joyeriaramces.cl ↗</a>${fechaTexto ? ` (revisión del ${esc(fechaTexto)})` : ''}. Precio, disponibilidad y detalles se confirman con la joyería.</p>${notes ? `<ul>${notes}</ul>` : ''}${has3d ? `<p class="notice">${esc(p.modelo3d.aviso)}</p>` : ''}</div></details>
    </div>
    <p class="verify">${icon('check')}<span>Las fotografías marcadas como «oficial» provienen de la tienda. Las imágenes retocadas o renders se identifican en cada vista.</span></p>
  </div>
</div>`;
}

/* Ocasiones sugeridas (filtro del catálogo y de la versión simple). Se deducen del tipo de joya, estilo y piedras:
   son una guía de Ramce’s para elegir, no una clasificación publicada por la tienda. */
export const OCASIONES = ['Cumpleaños', 'Fiestas', 'Galas y eventos', 'Aniversario y pareja', 'Compromiso', 'Graduación', 'Bautizo y primera comunión', 'Nacimiento y niñez'];
export function ocasiones(p) {
  const st = new Set(p.estilos || []), cat = p.categoria, stones = (p.piedras || []).length > 0;
  const rel = st.has('religioso'), kid = st.has('infantil'), adult = !rel && !kid;
  const o = [];
  if (!rel) o.push('Cumpleaños');
  if (adult && ['Aros', 'Pulseras', 'Anillos', 'Conjuntos', 'Cadenas', 'Relojes'].includes(cat) && (stones || st.has('juvenil') || st.has('símbolos') || st.has('animales') || st.has('romántico') || p.metal === 'oro')) o.push('Fiestas');
  if (adult && !st.has('animales') && !st.has('juvenil') && (stones || cat === 'Piochas' || (p.metal === 'oro' && ['Aros', 'Conjuntos', 'Pulseras'].includes(cat)))) o.push('Galas y eventos');
  if (adult && (st.has('romántico') || (cat === 'Anillos' && stones) || st.has('personalizable'))) o.push('Aniversario y pareja');
  if (adult && cat === 'Anillos' && stones && !st.has('animales') && !st.has('juvenil')) o.push('Compromiso');
  if (adult && (st.has('clásico') || st.has('juvenil') || cat === 'Relojes' || cat === 'Pulseras')) o.push('Graduación');
  if (rel || (kid && cat !== 'Relojes')) o.push('Bautizo y primera comunión');
  if (kid || (st.has('personalizable') && !rel)) o.push('Nacimiento y niñez');
  return o;
}
