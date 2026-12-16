/* ORIÓN JOYERÍA — núcleo compartido: datos, almacenamiento, WhatsApp, tarjetas, encabezado, búsqueda y lista de interés. */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const ROOT = document.documentElement.dataset.root || '';
export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
export const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const url = p => ROOT + p;
import { esc, icon, cardImage, metalLabel, prepare, cardHTML as cardTpl } from './plantillas.js';
export { esc, icon, cardImage, metalLabel };

/* ---------- Configuración comercial (data/sitio.json) ---------- */
let sitePromise;
export function site() {
  sitePromise ||= fetch(url('data/sitio.json')).then(r => r.json()).catch(() => ({ whatsapp: '56927793657' }));
  return sitePromise;
}

/* ---------- Catálogo ---------- */
let catalogPromise;
export function catalog() {
  catalogPromise ||= fetch(url('data/catalogo.json'), { cache: 'no-cache' }).then(r => {
    if (!r.ok) throw new Error('Catálogo HTTP ' + r.status);
    return r.json();
  }).then(data => {
    const base = data.meta.imagenesBase;
    const list = data.productos.filter(p => p.visible !== false);
    for (const p of list) prepare(p, base, ROOT, data.meta.imagenesExt || 'jpg');
    data.list = list;
    data.byId = new Map(list.map(p => [p.id, p]));
    return data;
  });
  return catalogPromise;
}
/* ---------- Almacenamiento local (favoritos, vistos, comparador) ---------- */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('ramces:' + k)) ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem('ramces:' + k, JSON.stringify(v)) } catch {} }
};
const listeners = new Set();
export const onListChange = f => listeners.add(f);
const emit = () => listeners.forEach(f => f());
export const favorites = () => store.get('favoritos', []);
export const isFav = id => favorites().includes(id);
export function toggleFav(id) {
  const f = favorites(); const i = f.indexOf(id);
  if (i >= 0) f.splice(i, 1); else f.unshift(id);
  store.set('favoritos', f.slice(0, 60)); emit(); return i < 0;
}
export const recent = () => store.get('vistos', []);
export function addRecent(id) { const r = recent().filter(x => x !== id); r.unshift(id); store.set('vistos', r.slice(0, 12)) }
export const compareList = () => store.get('comparar', []);
export function toggleCompare(id) {
  let c = compareList();
  if (c.includes(id)) c = c.filter(x => x !== id);
  else { if (c.length >= 3) { toast('Puedes comparar hasta tres joyas'); return false } c.push(id) }
  store.set('comparar', c); emit(); return true;
}
export function clearCompare() { store.set('comparar', []); emit() }

/* ---------- WhatsApp ---------- */
export const absUrl = rel => new URL(rel, location.href).href;
export async function waLink(text) {
  const s = await site();
  return `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(text)}`;
}
export function productLine(p) {
  return `• ${p.nombre} (código ${p.codigo})\n  ${absUrl(p._url)}`;
}
export function waProductText(p, intent = 'consulta') {
  const head = {
    consulta: 'Hola, quisiera consultar por esta joya:',
    precio: 'Hola, quisiera saber el precio de esta joya:',
    disponibilidad: 'Hola, ¿esta joya está disponible para retiro en tienda?',
    envio: 'Hola, quisiera consultar por envío de esta joya:'
  }[intent] || 'Hola, quisiera consultar por esta joya:';
  return `${head}\n${productLine(p)}\nFicha oficial: ${p.fuente.url}`;
}
/* abre WhatsApp en pestaña nueva de forma fiable (sin bloquear popups) */
export async function openWa(text) {
  const href = await waLink(text);
  // sin 'noopener' en las opciones: con él, window.open devuelve null aunque abra y se navegaría también esta pestaña
  const w = window.open(href, '_blank');
  if (w) { try { w.opener = null } catch {} } else location.href = href;
}

/* ---------- Toast ---------- */
let toastTimer;
export function toast(msg) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.append(t) }
  t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------- Diálogos con animación de cierre ---------- */
export function openDialog({ title, html, wide = false, drawer = false, onClose, label }) {
  const d = document.createElement('dialog');
  d.className = drawer ? 'drawer' : 'modal' + (wide ? ' wide' : '');
  d.setAttribute('aria-label', label || title);
  d.innerHTML = `<div class="modal-head"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="Cerrar">${icon('close')}</button></div><div class="modal-body">${html}</div>`;
  document.body.append(d);
  const close = () => {
    if (d.classList.contains('closing')) return;
    if (reduceMotion.matches) return finish();
    d.classList.add('closing');
    d.addEventListener('animationend', finish, { once: true });
    setTimeout(finish, 450);
  };
  let done = false;
  function finish() { if (done) return; done = true; d.close(); d.remove(); document.documentElement.style.overflow = ''; onClose?.() }
  d.addEventListener('cancel', e => { e.preventDefault(); close() });
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) close() });
  d.showModal();
  document.documentElement.style.overflow = 'hidden';
  d.closeAnimated = close;
  return d;
}

/* ---------- Tarjeta de producto ---------- */
export const cardHTML = (p, i = 0, o = {}) => cardTpl(p, i, { fav: isFav(p.id), cmp: compareList().includes(p.id), ...o });

/* delegación global para favoritos, WhatsApp y comparador en tarjetas */
export function bindCardActions(root = document) {
  root.addEventListener('click', async e => {
    const fav = e.target.closest('[data-fav]');
    if (fav) {
      e.preventDefault();
      const added = toggleFav(fav.dataset.fav);
      $$(`[data-fav="${CSS.escape(fav.dataset.fav)}"]`).forEach(b => { b.setAttribute('aria-pressed', added); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop') });
      toast(added ? 'Guardada en tu lista de interés' : 'Quitada de tu lista');
      return;
    }
    const wa = e.target.closest('[data-wa]');
    if (wa) {
      e.preventDefault();
      const data = await catalog(); const p = data.byId.get(wa.dataset.wa);
      if (p) openWa(waProductText(p));
      return;
    }
    const q = e.target.closest('[data-quick]');
    if (q) { e.preventDefault(); openQuick(q.dataset.quick); return }
    const cmp = e.target.closest('[data-compare]');
    if (cmp) {
      e.preventDefault();
      if (toggleCompare(cmp.dataset.compare)) $$(`[data-compare="${CSS.escape(cmp.dataset.compare)}"]`).forEach(b => b.setAttribute('aria-pressed', compareList().includes(cmp.dataset.compare)));
    }
  });
}

/* ---------- Aparición progresiva ---------- */
let io;
export function reveal(root = document) {
  const els = $$('.reveal:not(.in), .words:not(.in), [data-reveal]:not(.in)', root);
  if (!('IntersectionObserver' in window) || reduceMotion.matches) { els.forEach(e => e.classList.add('in')); return }
  io ||= new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target) } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  els.forEach(e => io.observe(e));
}
export function splitWords(el) {
  if (!el || el.dataset.split) return; el.dataset.split = 1;
  let i = 0;
  const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) {
      const f = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { f.append(' '); return }
        const w = document.createElement('span'); w.className = 'w';
        const s = document.createElement('span'); s.textContent = part; s.style.setProperty('--i', i++);
        w.append(s); f.append(w);
      });
      c.replaceWith(f);
    } else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
  });
  walk(el); el.classList.add('words');
}

/* ---------- Carruseles horizontales ---------- */
export function rail(root) {
  const track = $('.rail-track', root), prev = $('[data-rail-prev]', root), next = $('[data-rail-next]', root), bar = $('.rail-progress i', root);
  if (!track) return;
  const update = () => {
    const max = track.scrollWidth - track.clientWidth;
    if (prev) prev.disabled = track.scrollLeft <= 4;
    if (next) next.disabled = track.scrollLeft >= max - 4;
    if (bar) { const vis = track.clientWidth / track.scrollWidth; bar.style.width = (vis * 100) + '%'; bar.style.transform = `translateX(${max > 0 ? (track.scrollLeft / max) * (1 / vis - 1) * 100 : 0}%)` }
  };
  const step = dir => track.scrollBy({ left: dir * track.clientWidth * .85, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  prev?.addEventListener('click', () => step(-1)); next?.addEventListener('click', () => step(1));
  track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  new ResizeObserver(update).observe(track); update();
  // arrastre con ratón en escritorio
  let down = false, x0 = 0, s0 = 0, moved = false;
  track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; x0 = e.clientX; s0 = track.scrollLeft });
  addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - x0; if (Math.abs(dx) > 6) { moved = true; track.style.scrollSnapType = 'none'; track.scrollLeft = s0 - dx } });
  addEventListener('pointerup', () => { if (!down) return; down = false; track.style.scrollSnapType = '' });
  track.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false } }, true);
  track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { step(1); e.preventDefault() } if (e.key === 'ArrowLeft') { step(-1); e.preventDefault() } });
}

/* ---------- Encabezado: transparencia, mega menú, menú móvil ---------- */
function header() {
  const body = document.body;
  // encabezado inteligente: se oculta al bajar y reaparece al subir
  let lastY = scrollY, ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY;
    body.classList.toggle('scrolled', y > 40);
    // transformación progresiva sobre la portada (0 → 1 en los primeros 240 px) y tono de la sección bajo el encabezado
    document.documentElement.style.setProperty('--hdr', Math.min(1, y / 240).toFixed(3));
    toneUnderHeader();
    if (y < 260 || y < lastY - 6 || body.classList.contains('menu-open') || $('.header')?.contains(document.activeElement)) body.classList.remove('header-hidden');
    else if (y > lastY + 6) body.classList.add('header-hidden');
    if (Math.abs(y - lastY) > 6) lastY = y;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll) } }, { passive: true }); onScroll();
  $('.header')?.addEventListener('focusin', () => body.classList.remove('header-hidden'));
  // vista previa del mega menú: al pasar por una categoría cambia la imagen grande
  const prev = $('#megaPreview');
  if (prev) $$('.mega-cat').forEach(a => {
    const set = () => {
      if (prev.dataset.cur === a.dataset.label) return; prev.dataset.cur = a.dataset.label;
      prev.classList.add('swap'); prev.href = a.href;
      setTimeout(() => { const im = $('img', prev); im.src = a.dataset.preview; im.classList.toggle('photo', a.dataset.cut !== '1'); $('b', prev).textContent = a.dataset.label; $('em', prev).textContent = a.dataset.desc; prev.classList.remove('swap') }, 160);
    };
    a.addEventListener('pointerenter', set); a.addEventListener('focus', set);
  });

  const mega = $('#mega'), toggle = $('#megaToggle');
  if (mega && toggle) {
    let t, openedAt = 0;
    const open = () => { clearTimeout(t); if (!mega.classList.contains('open')) openedAt = Date.now(); mega.classList.add('open'); toggle.setAttribute('aria-expanded', 'true'); body.classList.add('menu-open') };
    const close = () => { mega.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); body.classList.remove('menu-open') };
    toggle.addEventListener('click', () => { if (!mega.classList.contains('open')) open(); else if (Date.now() - openedAt > 600) close() });
    const hdr = $('.header');
    toggle.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') open() });
    hdr.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') t = setTimeout(close, 180) });
    hdr.addEventListener('pointerenter', () => clearTimeout(t));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && mega.classList.contains('open')) { close(); toggle.focus() } });
    document.addEventListener('click', e => { if (!e.target.closest('.header')) close() });
    mega.addEventListener('click', e => { if (e.target.closest('a')) close() });
  }
  const panel = $('#mobilePanel'), scrim = $('#scrim'), mb = $('#menuBtn');
  if (panel && mb) {
    const openM = () => { panel.classList.add('open'); scrim.classList.add('show'); mb.setAttribute('aria-expanded', 'true'); panel.inert = false; document.documentElement.style.overflow = 'hidden'; $('button,a', panel)?.focus() };
    const closeM = () => { panel.classList.remove('open'); scrim.classList.remove('show'); mb.setAttribute('aria-expanded', 'false'); panel.inert = true; document.documentElement.style.overflow = '' };
    panel.inert = true;
    mb.addEventListener('click', openM); scrim.addEventListener('click', closeM);
    $$('[data-close-menu]', panel).forEach(b => b.addEventListener('click', closeM));
    panel.addEventListener('click', e => { if (e.target.closest('a,[data-open-search],[data-open-gift],[data-open-list]')) closeM() });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && panel.classList.contains('open')) { closeM(); mb.focus() } });
  }
  // ocultar botón flotante cuando el pie de página está visible
  const foot = $('.footer');
  if (foot && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => body.classList.toggle('hide-float', e.isIntersecting)).observe(foot);
}

/* El encabezado adopta el tono de la sección que tiene debajo (oscuro sobre secciones oscuras) */
let toneEls;
function toneUnderHeader() {
  toneEls ||= $$('[data-tone=dark], .protag, .estudio, .regalos, .footer');
  const y = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 70) / 2;
  const dark = toneEls.some(el => { const r = el.getBoundingClientRect(); return r.top <= y && r.bottom > y });
  document.body.classList.toggle('hdr-dark', dark);
}

/* ---------- Búsqueda instantánea con autocompletado ---------- */
export function searchProducts(list, q, limit = Infinity) {
  const terms = norm(q).split(/\s+/).filter(Boolean).map(t => t.replace(/s$/, ''));
  if (!terms.length) return [];
  const scored = [];
  for (const p of list) {
    let score = 0, ok = true;
    const name = norm(p.nombre);
    for (const t of terms) {
      if (!p._search.includes(t)) { ok = false; break }
      score += name.includes(t) ? 3 : 1;
      if (name.startsWith(t)) score += 2;
    }
    if (ok) scored.push([score + (p.destacado ? .5 : 0), p]);
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map(x => x[1]);
}
export function highlight(text, q) {
  const terms = norm(q).split(/\s+/).filter(t => t.length > 1);
  if (!terms.length) return esc(text);
  const n = norm(text); const marks = new Array(text.length).fill(false);
  terms.forEach(t => { let i = n.indexOf(t); while (i >= 0) { for (let k = i; k < i + t.length; k++) marks[k] = true; i = n.indexOf(t, i + 1) } });
  let out = '', on = false;
  [...text].forEach((ch, i) => { if (marks[i] && !on) { out += '<mark>'; on = true } if (!marks[i] && on) { out += '</mark>'; on = false } out += esc(ch) });
  return out + (on ? '</mark>' : '');
}
export function resultRow(p, q, i) {
  const img = cardImage(p);
  return `<a class="sr-item" role="option" id="sr-${i}" href="${esc(p._url)}" aria-selected="false"><img src="${esc(img.src)}" alt="" loading="lazy" referrerpolicy="no-referrer"><span><b>${highlight(p.nombre, q)}</b><small>${esc(p.categoria)} · ${esc(metalLabel(p))} · ${esc(p.codigo)}</small></span></a>`;
}
function searchLayer() {
  const layer = $('#searchLayer'); if (!layer) return;
  const input = $('#searchInput', layer), results = $('#searchResults', layer);
  let last;
  const open = () => { last = document.activeElement; layer.classList.add('open'); layer.inert = false; document.documentElement.style.overflow = 'hidden'; setTimeout(() => input.focus(), 50); catalog() };
  const close = () => { layer.classList.remove('open'); layer.inert = true; document.documentElement.style.overflow = ''; last?.focus?.() };
  layer.inert = true;
  $$('[data-open-search]').forEach(b => b.addEventListener('click', open));
  layer.addEventListener('click', e => { if (e.target === layer || e.target.closest('[data-close-search]')) close() });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && layer.classList.contains('open')) close();
    if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName) && !document.querySelector('dialog[open]')) { e.preventDefault(); open() }
  });
  let sel = -1;
  const render = async () => {
    const q = input.value.trim(); const data = await catalog();
    sel = -1;
    if (!q) { results.innerHTML = defaultSearch(data); return }
    const found = searchProducts(data.list, q);
    if (!found.length) {
      const alt = suggestionsFor(data, q);
      results.innerHTML = `<p class="search-hint">No encontramos joyas que coincidan con «${esc(q)}». ${alt.length ? 'Quizás te interese:' : 'Prueba con otra palabra, por ejemplo «anillo plata» o «colgante cruz».'}</p>${alt.map((p, i) => resultRow(p, '', i)).join('')}`;
      return;
    }
    results.innerHTML = found.slice(0, 7).map((p, i) => resultRow(p, q, i)).join('') + `<a class="sr-more link" href="${url('catalogo/?q=' + encodeURIComponent(q))}">Ver los ${found.length} resultados en el catálogo →</a>`;
  };
  let t; input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(render, 90) });
  input.addEventListener('keydown', e => {
    const items = $$('.sr-item', results);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); sel = Math.max(-1, Math.min(items.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1)));
      items.forEach((it, i) => it.setAttribute('aria-selected', i === sel));
      if (items[sel]) { input.setAttribute('aria-activedescendant', items[sel].id); items[sel].scrollIntoView({ block: 'nearest' }) }
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (items[sel]) location.href = items[sel].href;
      else if (input.value.trim()) location.href = url('catalogo/?q=' + encodeURIComponent(input.value.trim()));
    }
  });
  layer.addEventListener('focusin', () => { if (!results.innerHTML) render() });
  layer.addEventListener('transitionend', () => { if (layer.classList.contains('open') && !results.innerHTML) render() });
}
function defaultSearch(data) {
  const chips = ['Anillo oro', 'Aros perla', 'Colgante cruz', 'Plata 925', 'Circón', 'Pulsera', 'Grabado', 'Reloj'];
  const rec = recent().map(id => data.byId.get(id)).filter(Boolean).slice(0, 4);
  return `<p class="search-hint">Búsquedas sugeridas</p><div class="search-chips">${chips.map(c => `<a class="chip" href="${url('catalogo/?q=' + encodeURIComponent(c))}">${esc(c)}</a>`).join('')}</div>` +
    (rec.length ? `<p class="search-hint">Vistas recientemente</p>${rec.map((p, i) => resultRow(p, '', i)).join('')}` : '');
}
export function suggestionsFor(data, q) {
  // alternativas relevantes: coincidencia parcial por palabra (sin forzar todas)
  const terms = norm(q).split(/\s+/).filter(t => t.length > 2);
  const scored = data.list.map(p => [terms.reduce((s, t) => s + (p._search.includes(t.slice(0, Math.max(3, t.length - 2))) ? 1 : 0), 0), p]).filter(x => x[0] > 0);
  scored.sort((a, b) => b[0] - a[0] || (b[1].destacado - a[1].destacado));
  return scored.slice(0, 4).map(x => x[1]);
}

/* ---------- Lista de interés (favoritos) + envío múltiple por WhatsApp ---------- */
function updateFavCount() {
  const n = favorites().length;
  $$('[data-fav-count]').forEach(el => { el.textContent = n; el.hidden = !n });
}
export async function openList() {
  const data = await catalog();
  const items = favorites().map(id => data.byId.get(id)).filter(Boolean);
  const body = items.length ? items.map(p => {
    const img = cardImage(p);
    return `<div class="list-item"><img src="${esc(img.src)}" alt="" referrerpolicy="no-referrer" loading="lazy"><span><b><a href="${esc(p._url)}">${esc(p.nombre)}</a></b><small>${esc(p.codigo)} · ${esc(metalLabel(p))}</small></span><button class="icon-btn" data-remove="${esc(p.id)}" aria-label="Quitar ${esc(p.nombre)}">${icon('close')}</button></div>`
  }).join('') : `<div class="empty">${icon('heart')}<p>Aún no guardas joyas.<br>Toca el corazón en cualquier pieza para crear tu lista y consultarla en un solo mensaje.</p><a class="btn outline sm" href="${url('catalogo/')}">Explorar el catálogo</a></div>`;
  const d = openDialog({ title: `Mi lista de interés (${items.length})`, drawer: true, html: body + (items.length ? `<p class="small muted" style="margin-top:16px">Tu lista se guarda solo en este navegador. Al enviarla, la joyería te confirmará precio y disponibilidad.</p>` : '') });
  if (items.length) {
    const foot = document.createElement('div'); foot.className = 'drawer-foot';
    foot.innerHTML = `<button class="btn wa block" data-send-list>${icon('chat')} Consultar ${items.length > 1 ? 'las ' + items.length + ' joyas' : 'esta joya'} por WhatsApp</button><button class="btn outline block sm" data-compare-list ${items.length < 2 ? 'disabled' : ''}>${icon('compare')} Comparar (hasta 3)</button>`;
    d.append(foot);
  }
  d.addEventListener('click', async e => {
    const rm = e.target.closest('[data-remove]');
    if (rm) { toggleFav(rm.dataset.remove); rm.closest('.list-item').remove(); $$(`[data-fav="${CSS.escape(rm.dataset.remove)}"]`).forEach(b => b.setAttribute('aria-pressed', 'false')); $('.modal-head h2', d).textContent = `Mi lista de interés (${favorites().length})` }
    if (e.target.closest('[data-send-list]')) {
      const list = favorites().map(id => data.byId.get(id)).filter(Boolean);
      openWa(`Hola, me interesan estas joyas de Orión Joyería. ¿Podrían indicarme precio y disponibilidad?\n\n${list.map(productLine).join('\n')}`);
    }
    if (e.target.closest('[data-compare-list]')) { d.closeAnimated(); const ids = favorites().slice(0, 3); openCompare(ids) }
  });
}

/* ---------- Comparador ---------- */
export async function openCompare(ids = compareList()) {
  const data = await catalog();
  const items = ids.map(id => data.byId.get(id)).filter(Boolean);
  if (!items.length) { toast('Selecciona joyas con «Comparar»'); return }
  const row = (label, f) => `<tr><th scope="row">${label}</th>${items.map(p => `<td>${f(p)}</td>`).join('')}</tr>`;
  const html = `<div class="compare-wrap"><table class="compare-table"><thead><tr><th></th>${items.map(p => { const im = cardImage(p); return `<td><a href="${esc(p._url)}"><img src="${esc(im.src)}" alt="" referrerpolicy="no-referrer" style="${im.cut ? 'object-fit:contain;padding:8%' : ''}"></a><b style="display:block;margin-top:10px;font:500 1.15rem/1.2 var(--serif)">${esc(p.nombre)}</b></td>` }).join('')}</tr></thead><tbody>
  ${row('Código', p => esc(p.codigo))}${row('Categoría', p => esc(p.categoria))}${row('Material', p => esc(p.material || '—'))}
  ${row('Piedras', p => esc(p.piedras.join(', ') || '—'))}${row('Peso', p => esc(p.medidas.peso || '—'))}${row('Largo', p => esc(p.medidas.largo || '—'))}${row('Talla', p => esc(p.medidas.talla || '—'))}
  ${row('Precio', p => esc(p.precioTexto))}${row('Vista 3D', p => p.modelo3d?.activo ? 'Disponible (aproximada)' : '—')}
  ${row('', p => `<button class="btn sm wa" data-wa="${esc(p.id)}">Consultar</button>`)}</tbody></table></div>
  <p class="small muted">Datos según las fichas oficiales de la tienda. «—» indica que la ficha no publica ese dato.</p>
  <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><button class="btn wa sm" data-send-compare>${icon('chat')} Consultar las ${items.length} por WhatsApp</button><button class="btn outline sm" data-clear-compare>Vaciar comparador</button></div>`;
  const d = openDialog({ title: 'Comparar joyas', html, wide: true });
  d.addEventListener('click', e => {
    if (e.target.closest('[data-send-compare]')) openWa(`Hola, estoy comparando estas joyas y quisiera conocer precio y disponibilidad:\n\n${items.map(productLine).join('\n')}`);
    if (e.target.closest('[data-clear-compare]')) { clearCompare(); $$('[data-compare]').forEach(b => b.setAttribute('aria-pressed', 'false')); d.closeAnimated() }
  });
}
async function compareTray() {
  const tray = document.createElement('div'); tray.className = 'compare-tray'; tray.setAttribute('aria-live', 'polite');
  document.body.append(tray);
  const render = async () => {
    const ids = compareList();
    tray.classList.toggle('show', ids.length > 0); document.body.classList.toggle('has-tray', ids.length > 0);
    if (!ids.length) { tray.innerHTML = ''; return }
    const data = await catalog();
    tray.innerHTML = `<span class="small"><b>${ids.length}/3</b> para comparar</span><span class="slots">${ids.map(id => { const p = data.byId.get(id); return p ? `<img src="${esc(cardImage(p).src)}" alt="${esc(p.nombre)}" referrerpolicy="no-referrer">` : '' }).join('')}</span><button class="btn gold sm" data-open-compare>Comparar</button><button class="icon-btn" data-clear-tray aria-label="Vaciar comparador">${icon('close')}</button>`;
  };
  tray.addEventListener('click', e => {
    if (e.target.closest('[data-open-compare]')) openCompare();
    if (e.target.closest('[data-clear-tray]')) { clearCompare(); $$('[data-compare]').forEach(b => b.setAttribute('aria-pressed', 'false')) }
  });
  onListChange(render); render();
}

/* ---------- Pantalla completa (con alternativa CSS donde el navegador no la permite, p. ej. iPhone) ---------- */
export function toggleFullscreen(el, btn) {
  const native = !!el.requestFullscreen;
  const on = native ? (document.fullscreenElement === el || el.classList.contains('pseudo-fs')) : el.classList.contains('pseudo-fs');
  const pseudo = v => { el.classList.toggle('pseudo-fs', v); document.documentElement.style.overflow = v ? 'hidden' : '' };
  if (on) { if (document.fullscreenElement === el) document.exitFullscreen?.(); pseudo(false) }
  else if (native) el.requestFullscreen().catch(() => pseudo(true));
  else pseudo(true);
  if (btn) { btn.setAttribute('aria-pressed', !on); if (!btn.querySelector('svg')) btn.textContent = on ? 'Pantalla completa' : 'Salir de pantalla completa' }
  if (!el._fsBound) {
    el._fsBound = true;
    document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement !== el && !el.classList.contains('pseudo-fs') && btn) { btn.setAttribute('aria-pressed', 'false'); if (!btn.querySelector('svg')) btn.textContent = 'Pantalla completa' } });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && el.classList.contains('pseudo-fs')) { pseudo(false); btn?.setAttribute('aria-pressed', 'false') } });
  }
}

/* ---------- Vista rápida: galería, datos publicados y WhatsApp sin salir de la página ---------- */
export async function openQuick(id) {
  const data = await catalog(); const p = data.byId.get(id); if (!p) return;
  const { galleryItems, specsRows } = await import('./plantillas.js');
  const items = galleryItems(p); let i = 0;
  const thumbs = items.map((it, k) => `<button type="button" data-qg="${k}" aria-current="${k === 0}" aria-label="Imagen ${k + 1}: ${esc(it.label)}"><img src="${esc(it.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer"${it.cut ? ' class="cut"' : ''}></button>`).join('');
  const has3d = p.modelo3d?.activo;
  const html = `<div class="quick" data-metal="${esc(p.metal || 'otro')}">
    <div class="quick-gallery">
      <figure class="quick-stage" id="qStage"><img id="qImg" src="${esc(items[0]?.src || '')}" alt="${esc(p.nombre)}" referrerpolicy="no-referrer"${items[0]?.cut ? ' class="cut"' : ''}><figcaption class="tag" id="qLabel">${esc(items[0]?.label || '')}</figcaption>
        ${items.length > 1 ? `<button class="q-nav prev" type="button" data-qstep="-1" aria-label="Imagen anterior">${icon('arrow-l')}</button><button class="q-nav next" type="button" data-qstep="1" aria-label="Imagen siguiente">${icon('arrow-r')}</button>` : ''}
        <button class="q-fs" type="button" data-qfs aria-label="Ver en pantalla completa" aria-pressed="false">${icon('expand')}</button></figure>
      ${items.length > 1 ? `<div class="quick-thumbs">${thumbs}</div>` : ''}
    </div>
    <div class="quick-info">
      <span class="card-meta">${esc(p.categoria)} · ${esc(metalLabel(p))}</span>
      <h3 class="quick-title">${esc(p.nombre)}</h3>
      <p class="quick-price"><b>${esc(p.precioTexto || 'Consultar precio')}</b><small>Precio y disponibilidad se confirman por WhatsApp.</small></p>
      <table class="specs"><caption class="visually-hidden">Características publicadas</caption><tbody>${specsRows(p)}</tbody></table>
      <div class="quick-cta">
        <button class="btn wa block" type="button" data-wa="${esc(p.id)}">${icon('chat')} Consultar por WhatsApp</button>
        <div class="cta-row"><button class="btn outline sm" type="button" data-fav="${esc(p.id)}" aria-pressed="${isFav(p.id)}">${icon('heart')} Mi lista</button><a class="btn outline sm" href="${esc(p._url)}${has3d ? '#3d' : ''}">${has3d ? icon('cube') + ' Ver en 3D' : 'Ficha completa'}</a></div>
        ${has3d ? `<a class="link" href="${esc(p._url)}">Ver ficha completa</a>` : ''}
      </div>
    </div>
  </div>`;
  const d = openDialog({ title: 'Vista rápida', html, wide: true, label: `Vista rápida: ${p.nombre}` });
  d.classList.add('quick-modal');
  const img = $('#qImg', d), lab = $('#qLabel', d);
  const show = k => {
    i = (k + items.length) % items.length; const it = items[i];
    img.classList.add('swap');
    const n = new Image(); n.referrerPolicy = 'no-referrer'; n.src = it.src;
    const done = () => { img.src = it.src; img.classList.toggle('cut', !!it.cut); lab.textContent = it.label; requestAnimationFrame(() => img.classList.remove('swap')) };
    n.decode ? n.decode().then(done, done) : (n.onload = done);
    $$('[data-qg]', d).forEach((b, j) => b.setAttribute('aria-current', j === i));
  };
  d.addEventListener('click', e => {
    const g = e.target.closest('[data-qg]'); if (g) show(+g.dataset.qg);
    const st = e.target.closest('[data-qstep]'); if (st) show(i + +st.dataset.qstep);
    const fs = e.target.closest('[data-qfs]'); if (fs) toggleFullscreen($('#qStage', d), fs);
  });
  d.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(i + 1); if (e.key === 'ArrowLeft') show(i - 1) });
  let x0 = null; const stg = $('#qStage', d);
  stg.addEventListener('touchstart', e => { x0 = e.touches[0].clientX }, { passive: true });
  stg.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1)) });
}

/* ---------- Inicialización común ---------- */
/* ---------- Imágenes: aparecen con suavidad al terminar de cargar ---------- */
function imageFades() {
  const mark = img => img.classList.add('loaded');
  document.addEventListener('load', e => { if (e.target.tagName === 'IMG') mark(e.target) }, true);
  $$('img').forEach(img => { if (img.complete && img.naturalWidth) mark(img) });
}

export function init() {
  document.documentElement.classList.add('js');
  imageFades();
  site();
  header(); searchLayer(); bindCardActions(); compareTray();
  updateFavCount(); onListChange(updateFavCount);
  addEventListener('storage', updateFavCount);
  $$('[data-open-list]').forEach(b => b.addEventListener('click', openList));
  $$('[data-open-gift]').forEach(b => b.addEventListener('click', async () => (await import('./regalos.js')).openGift({ ocasion: b.dataset.giftOcasion || '' })));
  // enlaces de WhatsApp genéricos con texto dinámico
  $$('[data-wa-text]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openWa(a.dataset.waText) }));
  $$('.split-title').forEach(splitWords);
  heroTitle();
  reveal();
  import('./movimiento.js').then(m => m.motion()).catch(err => console.warn('Movimiento', err));
}

/* Titular del hero V9: letra por letra (el texto real queda en .visually-hidden) */
function heroTitle() {
  $$('.h9-title .ln').forEach((ln, l) => {
    let i = 0;
    const walk = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return; if (/^\s+$/.test(w)) { f.append(' '); return }
          const word = document.createElement('span'); word.className = 'wd';
          [...w].forEach(ch => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; s.style.setProperty('--c', l * 9 + i++); word.append(s) });
          f.append(word);
        });
        c.replaceWith(f);
      } else if (c.nodeType === 1) walk(c);
    });
    walk(ln);
  });
}
