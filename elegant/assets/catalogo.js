/* Relojería Elegant · página de catálogo: filtros, búsqueda, vista ampliada y carro. */
import { escenas, vigilar, reduce } from './escena.js';
import { cargarCatalogo, montarCarro, agregar, avisar, abrir, clp, waLink } from './carro.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sinTildes = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ESTILO = { clasico: 'Clásico', deportivo: 'Deportivo', cronografo: 'Cronógrafo', digital: 'Digital', moda: 'Moda', joya: 'Con cristales' };
const consulta = p => waLink(`Hola, quiero consultar por el ${p.marca} «${p.nombre}» que vi en el catálogo de su página.`);

function cabecera() {
  const nav = $('#nav'), btn = $('#menuBtn'), hilo = $('#hilo');
  const up = () => { const h = document.documentElement.scrollHeight - innerHeight; hilo.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h).toFixed(4) : 0})`; };
  addEventListener('scroll', up, { passive: true }); up();
  btn.addEventListener('click', () => {
    const a = nav.classList.toggle('abierto'); btn.setAttribute('aria-expanded', a); btn.setAttribute('aria-label', a ? 'Cerrar menú' : 'Abrir menú');
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('abierto')) btn.click(); });
  $$('[data-wa]').forEach(a => { a.href = waLink(a.dataset.wa); });
}

function tarjeta(p) {
  const acc = p.precio
    ? `<button class="btn btn-tinta" type="button" data-agregar="${p.id}">Agregar al carro</button>`
    : `<a class="btn btn-borde" href="${consulta(p)}">Consultar precio</a>`;
  return `
    <article class="prod" data-id="${p.id}">
      <button class="prod-foto" type="button" data-ver="${p.id}" aria-label="Ver ${esc(p.marca)} ${esc(p.nombre)} en grande">
        <img src="assets/img/${p.img}.webp" width="${p.w}" height="${p.h}" loading="lazy" alt="${esc(p.marca)}: ${esc(p.nombre)}">
        ${p.modelo ? '<span class="tag3d">En 3D</span>' : ''}
      </button>
      <div class="prod-txt">
        <p class="marca-p">${esc(p.marca)} · ${ESTILO[p.estilo] || ''}</p>
        <h3>${esc(p.nombre)}</h3>
        <p class="precio">${p.precio ? clp(p.precio) : '<span class="sin-precio">Precio a consultar</span>'}</p>
        ${acc}
      </div>
    </article>`;
}

async function iniciar() {
  document.documentElement.classList.remove('sin-js');
  cabecera(); montarCarro(); escenas();
  const todos = await cargarCatalogo();
  const marcas = [...new Set(todos.map(p => p.marca))];
  const cuenta = m => todos.filter(p => p.marca === m).length;
  $('#filtros').innerHTML = [`<button type="button" data-m="" aria-pressed="true">Todas <small>${todos.length}</small></button>`,
    ...marcas.map(m => `<button type="button" data-m="${esc(m)}" aria-pressed="false">${esc(m)} <small>${cuenta(m)}</small></button>`)].join('');

  const params = new URLSearchParams(location.search);
  const est = { m: params.get('marca') || '', q: '', g: '', e: '', o: '', precio: false };
  if (est.m && !marcas.includes(est.m)) est.m = '';
  $$('#filtros button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === est.m));

  const pintar = () => {
    const q = sinTildes(est.q.trim());
    let l = todos.filter(p => (!est.m || p.marca === est.m) && (!est.g || p.genero === est.g) && (!est.e || p.estilo === est.e) && (!est.precio || p.precio)
      && (!q || sinTildes(`${p.marca} ${p.nombre} ${p.desc} ${ESTILO[p.estilo]}`).includes(q)));
    if (est.o === 'precio-asc') l = l.sort((a, b) => (a.precio ?? 1e12) - (b.precio ?? 1e12));
    else if (est.o === 'precio-desc') l = l.sort((a, b) => (b.precio ?? -1) - (a.precio ?? -1));
    else if (est.o === 'nombre') l = l.sort((a, b) => `${a.marca} ${a.nombre}`.localeCompare(`${b.marca} ${b.nombre}`, 'es'));
    $('#grilla').innerHTML = l.map(tarjeta).join('');
    const conPrecio = l.filter(p => p.precio).length;
    $('#conteo').textContent = l.length ? `${l.length} ${l.length === 1 ? 'reloj' : 'relojes'} · ${conPrecio} con compra en línea` : '';
    $('#vacio').hidden = l.length > 0;
    vigilar($('#grilla'));
  };
  pintar();

  $('#filtros').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    est.m = b.dataset.m; $$('#filtros button').forEach(x => x.setAttribute('aria-pressed', x === b));
    const u = new URL(location.href); est.m ? u.searchParams.set('marca', est.m) : u.searchParams.delete('marca'); history.replaceState(null, '', u);
    pintar();
  });
  let t; $('#q').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { est.q = e.target.value; pintar(); }, 140); });
  $('#fGenero').addEventListener('change', e => { est.g = e.target.value; pintar(); });
  $('#fEstilo').addEventListener('change', e => { est.e = e.target.value; pintar(); });
  $('#fOrden').addEventListener('change', e => { est.o = e.target.value; pintar(); });
  $('#fPrecio').addEventListener('change', e => { est.precio = e.target.checked; pintar(); });
  $('#limpiar').addEventListener('click', () => {
    Object.assign(est, { m: '', q: '', g: '', e: '', o: '', precio: false });
    $('#q').value = ''; $('#fGenero').value = ''; $('#fEstilo').value = ''; $('#fOrden').value = ''; $('#fPrecio').checked = false;
    $$('#filtros button').forEach(x => x.setAttribute('aria-pressed', x.dataset.m === '')); history.replaceState(null, '', location.pathname); pintar();
  });

  // agregar al carro y vista ampliada
  const dlg = $('#vista');
  const sumar = id => { const p = todos.find(x => x.id === id); agregar(id); avisar(`Agregaste ${p.marca} ${p.nombre} al carro.`); };
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-agregar]');
    if (a) { sumar(a.dataset.agregar); if (a.closest('#vista')) { dlg.close(); abrir(); } return; }
    const v = e.target.closest('[data-ver]'); if (!v) return;
    const p = todos.find(x => x.id === v.dataset.ver);
    $('#vistaImg').src = `assets/img/${p.img}.webp`; $('#vistaImg').alt = `${p.marca}: ${p.nombre}`;
    $('#vistaMarca').textContent = p.marca; $('#vistaNombre').textContent = p.nombre; $('#vistaDesc').textContent = p.desc;
    $('#vistaPrecio').textContent = p.precio ? clp(p.precio) : 'Precio a consultar';
    $('#vistaAcc').innerHTML = (p.precio ? `<button class="btn btn-oro" type="button" data-agregar="${p.id}">Agregar al carro</button>` : `<a class="btn btn-oro" href="${consulta(p)}">Consultar por WhatsApp</a>`)
      + (p.modelo ? `<a class="btn btn-borde" href="index.html?modelo=${p.modelo}#estudio">Verlo en 3D</a>` : '');
    dlg.showModal();
  });
  $('#vistaX').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  if (reduce) document.documentElement.classList.add('quieto');
  if (location.hash === '#carro') abrir();
}
iniciar();
