/* Catálogo: filtros dinámicos, búsqueda con autocompletado, orden, carga progresiva y estado en la URL */
import { OCASIONES, ocasiones } from './plantillas.js';
import { $, $$, catalog, cardHTML, esc, norm, searchProducts, suggestionsFor, resultRow, reveal, url, icon, recent } from './nucleo.js';

const PAGE = 24;
const FACETS = [
  { key: 'cat', label: 'Tipo de joya', get: p => [p.categoria] },
  { key: 'ocasion', label: 'Ocasión', get: ocasiones, order: OCASIONES },
  { key: 'metal', label: 'Material', get: p => [p.metal === 'oro' ? 'Oro' : p.metal === 'plata' ? 'Plata' : (p.categoria === 'Relojes' ? 'Relojería' : null)].filter(Boolean) },
  { key: 'ley', label: 'Ley o quilataje', get: p => { const m = p.material || ''; return [/18k/.test(m) ? 'Oro 18k' : null, /Plata 925/.test(m) ? 'Plata 925' : null, /Plata 980/.test(m) ? 'Plata 980' : null, /rodio/.test(m) ? 'Baño de rodio' : null, /envejecido/.test(m) ? 'Plata envejecida' : null].filter(Boolean) } },
  { key: 'piedra', label: 'Piedras y detalles', get: p => p.piedras || [] },
  { key: 'estilo', label: 'Estilo', get: p => p.estilos || [] },
  { key: 'marca', label: 'Marca de reloj', get: p => p.marca ? [p.marca] : [] },
  { key: 'extra', label: 'Experiencia', get: p => [p.modelo3d?.activo ? 'Vista 3D disponible' : null, p.destacado ? 'Selección Ramce’s' : null].filter(Boolean) }
];
const ORDER = { recomendados: 'Recomendados', recientes: 'Más recientes', nombre: 'Nombre A–Z', 'precio-asc': 'Precio: menor a mayor', 'precio-desc': 'Precio: mayor a menor' };

export async function start() {
  const grid = $('#grid'), info = $('#resultsInfo'), more = $('#loadMore'), filtersEl = $('#filters'), input = $('#q'), sortSel = $('#orden'), active = $('#activeFilters'), suggest = $('#suggest');
  const data = await catalog().catch(e => { grid.innerHTML = `<div class="no-results"><h2>No pudimos cargar el catálogo</h2><p class="muted">Revisa tu conexión y recarga la página. Si abriste el archivo directamente, usa un servidor local (ver documentación).</p></div>`; throw e });
  const hasPrice = data.list.some(p => typeof p.precio === 'number' && p.precio > 0);
  if (!hasPrice) { sortSel.querySelector('[value=precio-asc]')?.remove(); sortSel.querySelector('[value=precio-desc]')?.remove() }

  // estado desde la URL
  const params = new URLSearchParams(location.search);
  const state = { q: params.get('q') || '', orden: params.get('orden') || 'recomendados', shown: PAGE, f: {} };
  FACETS.forEach(F => { const v = params.getAll(F.key); if (v.length) state.f[F.key] = new Set(v.flatMap(x => x.split('|'))) });
  input.value = state.q; sortSel.value = ORDER[state.orden] ? state.orden : 'recomendados';

  const match = (p, skip) => FACETS.every(F => {
    if (F.key === skip) return true;
    const sel = state.f[F.key]; if (!sel?.size) return true;
    const vals = F.get(p); return vals.some(v => sel.has(v));
  });
  const baseList = () => state.q ? searchProducts(data.list, state.q) : data.list;

  function sortList(list) {
    const l = [...list];
    if (state.orden === 'recientes') l.sort((a, b) => b.fuente.wpId - a.fuente.wpId);
    else if (state.orden === 'nombre') l.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    else if (state.orden === 'precio-asc') l.sort((a, b) => (a.precio ?? 1e12) - (b.precio ?? 1e12));
    else if (state.orden === 'precio-desc') l.sort((a, b) => (b.precio ?? -1) - (a.precio ?? -1));
    else if (!state.q) l.sort((a, b) => (b.destacado - a.destacado) || ((b.modelo3d ? 1 : 0) - (a.modelo3d ? 1 : 0)) || ((b._cut ? 1 : 0) - (a._cut ? 1 : 0)) || (b.fuente.wpId - a.fuente.wpId));
    return l;
  }

  function renderFilters() {
    const base = baseList();
    filtersEl.querySelector('.facets').innerHTML = FACETS.map(F => {
      const counts = new Map();
      base.forEach(p => { if (match(p, F.key)) F.get(p).forEach(v => counts.set(v, (counts.get(v) || 0) + 1)) });
      const all = new Map(); data.list.forEach(p => F.get(p).forEach(v => all.set(v, (all.get(v) || 0) + 1)));
      const values = F.order ? F.order.filter(v => all.has(v)) : [...all.keys()].sort((a, b) => (all.get(b) - all.get(a)) || a.localeCompare(b, 'es'));
      if (!values.length) return '';
      const sel = state.f[F.key] || new Set();
      const openAttr = ['cat', 'ocasion', 'metal'].includes(F.key) || sel.size ? ' open' : '';
      return `<details${openAttr}><summary>${F.label}</summary>${values.map(v => { const n = counts.get(v) || 0; return `<label class="check${n ? '' : ' zero'}"><input type="checkbox" data-facet="${F.key}" value="${esc(v)}" ${sel.has(v) ? 'checked' : ''}><span>${esc(v[0].toUpperCase() + v.slice(1))}</span><span class="n">${n}</span></label>` }).join('')}</details>`;
    }).join('');
    // tira de categorías con contadores
    const strip = $('#catStrip');
    if (strip) {
      const cats = new Map(); base.forEach(p => { if (match(p, 'cat')) cats.set(p.categoria, (cats.get(p.categoria) || 0) + 1) });
      const total = base.filter(p => match(p, 'cat')).length; const sel = state.f.cat || new Set();
      strip.innerHTML = `<button class="chip" data-cat="" aria-pressed="${!sel.size}">Todas <span class="n">${total}</span></button>` + data.meta.categorias.map(c => `<button class="chip" data-cat="${esc(c)}" aria-pressed="${sel.has(c) && sel.size === 1}">${esc(c)} <span class="n">${cats.get(c) || 0}</span></button>`).join('');
    }
    const occ = $('#occStrip');
    if (occ) {
      const n = new Map(); base.forEach(p => { if (match(p, 'ocasion')) ocasiones(p).forEach(v => n.set(v, (n.get(v) || 0) + 1)) });
      const sel = state.f.ocasion || new Set();
      occ.innerHTML = `<span class="occ-label">Para</span><button class="chip" data-occ="" aria-pressed="${!sel.size}">Toda ocasión</button>` + OCASIONES.map(o => `<button class="chip" data-occ="${esc(o)}" aria-pressed="${sel.has(o) && sel.size === 1}">${esc(o)} <span class="n">${n.get(o) || 0}</span></button>`).join('');
    }
  }

  function renderActive() {
    const chips = [];
    if (state.q) chips.push(`<button data-clear-q>«${esc(state.q)}» ${icon('close')}</button>`);
    FACETS.forEach(F => (state.f[F.key] || []).forEach(v => chips.push(`<button data-rm="${F.key}" data-v="${esc(v)}">${esc(v)} ${icon('close')}</button>`)));
    active.innerHTML = chips.join('') + (chips.length > 1 ? '<button data-clear-all>Limpiar todo</button>' : '');
  }

  let current = [];
  function render(resetCount = true) {
    if (resetCount) state.shown = PAGE;
    current = sortList(baseList().filter(p => match(p)));
    const page = current.slice(0, state.shown);
    if (!current.length) {
      const alt = state.q ? suggestionsFor(data, state.q) : data.list.filter(p => p.destacado).slice(0, 4);
      grid.innerHTML = `<div class="no-results"><h2>Sin coincidencias exactas</h2><p class="muted">No hay joyas que cumplan todos los criterios seleccionados. ${alt.length ? 'Estas piezas podrían interesarte:' : ''}</p><button class="btn outline sm" data-clear-all>Quitar filtros</button></div>` + alt.map((p, i) => cardHTML(p, i)).join('');
    } else {
      grid.innerHTML = page.map((p, i) => cardHTML(p, i)).join('');
    }
    info.innerHTML = current.length ? `Mostrando <b>${page.length}</b> de <b>${current.length}</b> joyas` : '';
    const left = current.length - page.length;
    more.hidden = left <= 0;
    more.querySelector('.load-bar i').style.width = current.length ? (page.length / current.length * 100) + '%' : '0';
    more.querySelector('button').textContent = `Ver ${Math.min(PAGE, left)} joyas más`;
    renderFilters(); renderActive(); syncUrl(); reveal(grid);
  }
  function appendMore() {
    const from = state.shown; state.shown += PAGE;
    const html = current.slice(from, state.shown).map((p, i) => cardHTML(p, i)).join('');
    grid.insertAdjacentHTML('beforeend', html);
    const left = current.length - Math.min(state.shown, current.length);
    info.innerHTML = `Mostrando <b>${Math.min(state.shown, current.length)}</b> de <b>${current.length}</b> joyas`;
    more.hidden = left <= 0;
    more.querySelector('.load-bar i').style.width = (Math.min(state.shown, current.length) / current.length * 100) + '%';
    more.querySelector('button').textContent = `Ver ${Math.min(PAGE, left)} joyas más`;
  }
  function syncUrl() {
    const p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    FACETS.forEach(F => { const s = state.f[F.key]; if (s?.size) p.set(F.key, [...s].join('|')) });
    if (state.orden !== 'recomendados') p.set('orden', state.orden);
    const qs = p.toString(); history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
    const title = state.f.cat?.size === 1 ? [...state.f.cat][0] : 'Catálogo';
    document.title = `${title} | Ramce’s Joyería · Santiago`;
    $('#pageTitle').textContent = state.f.cat?.size === 1 ? [...state.f.cat][0] : 'Todas las joyas';
  }

  // eventos
  filtersEl.addEventListener('change', e => {
    const cb = e.target.closest('[data-facet]'); if (!cb) return;
    const set = state.f[cb.dataset.facet] ||= new Set();
    cb.checked ? set.add(cb.value) : set.delete(cb.value);
    render();
  });
  $('#occStrip')?.addEventListener('click', e => {
    const b = e.target.closest('[data-occ]'); if (!b) return;
    state.f.ocasion = b.dataset.occ ? new Set([b.dataset.occ]) : new Set(); render();
    b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  });
  $('#catStrip')?.addEventListener('click', e => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    state.f.cat = b.dataset.cat ? new Set([b.dataset.cat]) : new Set(); render();
    b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  });
  document.addEventListener('click', e => {
    if (e.target.closest('[data-clear-all]')) { state.f = {}; state.q = ''; input.value = ''; render() }
    if (e.target.closest('[data-clear-q]')) { state.q = ''; input.value = ''; render() }
    const rm = e.target.closest('[data-rm]'); if (rm) { state.f[rm.dataset.rm]?.delete(rm.dataset.v); render() }
  });
  sortSel.addEventListener('change', () => { state.orden = sortSel.value; render() });
  more.querySelector('button').addEventListener('click', appendMore);
  // carga progresiva automática al acercarse al final
  if ('IntersectionObserver' in window) {
    let auto = 0;
    new IntersectionObserver(([en]) => { if (en.isIntersecting && !more.hidden && auto < 3) { auto++; appendMore() } }, { rootMargin: '600px 0px' }).observe(more);
  }
  // búsqueda en línea con autocompletado
  let t, sel = -1;
  const showSuggest = () => {
    const q = input.value.trim(); sel = -1;
    if (q.length < 2) { suggest.hidden = true; return }
    const found = searchProducts(data.list, q, 6);
    suggest.innerHTML = found.length ? found.map((p, i) => resultRow(p, q, i)).join('') : `<p class="search-hint">Sin coincidencias para «${esc(q)}».</p>`;
    suggest.hidden = false; input.setAttribute('aria-expanded', 'true');
  };
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { state.q = input.value.trim(); render(); showSuggest() }, 160) });
  input.addEventListener('keydown', e => {
    const items = $$('.sr-item', suggest);
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !suggest.hidden) {
      e.preventDefault(); sel = Math.max(-1, Math.min(items.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1)));
      items.forEach((it, i) => it.setAttribute('aria-selected', i === sel)); if (items[sel]) input.setAttribute('aria-activedescendant', items[sel].id);
    }
    if (e.key === 'Enter') { e.preventDefault(); if (items[sel]) location.href = items[sel].href; else { suggest.hidden = true; state.q = input.value.trim(); render() } }
    if (e.key === 'Escape') { suggest.hidden = true; input.setAttribute('aria-expanded', 'false') }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.search-inline')) { suggest.hidden = true; input.setAttribute('aria-expanded', 'false') } });
  // panel de filtros en móvil
  const openF = $('#openFilters'), scrim = $('#scrim');
  const closeFilters = () => { filtersEl.classList.remove('open'); scrim.classList.remove('show'); openF.setAttribute('aria-expanded', 'false'); document.documentElement.style.overflow = '' };
  openF.addEventListener('click', () => { filtersEl.classList.add('open'); scrim.classList.add('show'); openF.setAttribute('aria-expanded', 'true'); document.documentElement.style.overflow = 'hidden'; filtersEl.querySelector('button')?.focus() });
  $$('[data-close-filters]').forEach(b => b.addEventListener('click', closeFilters));
  scrim.addEventListener('click', closeFilters);
  addEventListener('keydown', e => { if (e.key === 'Escape' && filtersEl.classList.contains('open')) closeFilters() });

  render(false);
  // vistos recientemente
  const rv = recent().map(id => data.byId.get(id)).filter(Boolean).slice(0, 8);
  const rvBox = $('#recent');
  if (rv.length && rvBox) { rvBox.hidden = false; rvBox.querySelector('.rail-track').innerHTML = rv.map((p, i) => cardHTML(p, i, { compare: false })).join(''); (await import('./nucleo.js')).rail(rvBox) }
}
