/* Ficha de producto: galería con zoom, visor 3D bajo demanda, WhatsApp contextual, reserva y relacionados */
import { toggleFullscreen } from './nucleo.js';
import { $, $$, catalog, cardHTML, esc, icon, rail, reveal, url, addRecent, recent, isFav, toggleFav, openWa, waProductText, productLine, openDialog, toast, reduceMotion, absUrl, onListChange } from './nucleo.js';
import { productHTML, galleryItems } from './plantillas.js';

export async function start() {
  const root = $('#productRoot');
  const data = await catalog().catch(() => null);
  const id = document.body.dataset.product || new URLSearchParams(location.search).get('id');
  const p = data?.byId.get(id);
  if (!p) {
    if (!root.children.length) root.innerHTML = `<div class="empty" style="padding:80px 0"><h1>No encontramos esta joya</h1><p>Puede que ya no esté publicada o que el enlace esté incompleto.</p><a class="btn" href="${url('catalogo/')}">Ver el catálogo</a></div>`;
    return;
  }
  if (!root.querySelector('.product')) {
    root.innerHTML = productHTML(p, { root: document.documentElement.dataset.root || '', fechaTexto: data.meta.generado });
    document.title = `${p.nombre} | Ramce’s Joyería`;
  }
  addRecent(p.id);
  gallery(p);
  actions(p);
  related(p, data);
  reveal();
}

function gallery(p) {
  const items = galleryItems(p);
  const stage = $('#stage'), img = $('#stageImg'), label = $('#imgLabel'), lens = $('.zoom-lens', stage);
  let idx = 0;
  const show = k => {
    idx = k; const it = items[k]; if (!it) return;
    if (stage.classList.contains('mode-3d')) set3d(false);
    img.style.opacity = 0;
    const next = new Image(); next.referrerPolicy = 'no-referrer'; next.src = it.src;
    const swap = () => { if (idx !== k || stage.classList.contains('mode-3d')) return; img.src = it.src; img.className = it.cut ? '' : 'cover'; img.alt = `${p.nombre} — ${it.label}`; label.textContent = it.label; requestAnimationFrame(() => img.style.opacity = 1) };
    next.decode ? next.decode().then(swap, swap) : (next.onload = swap);
    $$('.thumbs [data-g]').forEach((b, i) => b.setAttribute('aria-current', i === k));
  };
  $('.thumbs')?.addEventListener('click', e => {
    const b = e.target.closest('[data-g]'); if (b) show(+b.dataset.g);
    if (e.target.closest('[data-g3d]')) set3d(true);
  });
  // deslizar en móvil para cambiar imagen
  let x0 = null;
  stage.addEventListener('touchstart', e => { if (!stage.classList.contains('mode-3d')) x0 = e.touches[0].clientX }, { passive: true });
  stage.addEventListener('touchend', e => { if (x0 == null || stage.classList.contains('mode-3d')) { x0 = null; return } const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) show((idx + (dx < 0 ? 1 : -1) + items.length) % items.length) });
  // zoom con lupa (escritorio)
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    img.addEventListener('click', () => { stage.classList.toggle('zooming'); lens.style.backgroundImage = `url("${items[idx]?.big}")` });
    stage.addEventListener('pointermove', e => {
      if (!stage.classList.contains('zooming')) return;
      const r = stage.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100;
      lens.style.backgroundSize = '220%'; lens.style.backgroundPosition = `${x}% ${y}%`;
    });
    stage.addEventListener('pointerleave', () => stage.classList.remove('zooming'));
  } else img.addEventListener('click', () => lightbox(items, idx, p));
  // en 3D el mismo botón pasa a pantalla completa (antes había dos iconos iguales)
  $('#expandBtn')?.addEventListener('click', e => stage.classList.contains('mode-3d') ? toggleFullscreen(stage, e.currentTarget) : lightbox(items, idx, p));

  /* ---- 3D bajo demanda ---- */
  if (!p.modelo3d?.activo) return;
  const loader = $('#loader3d'), ctr = $('#controls3d'), bPhoto = $('#photoMode'), b3d = $('#mode3d'), tgl = $('#v3Toggle'), expand = $('#expandBtn');
  // un solo botón «Ajustes» agrupa reencuadre, giro, Ultra HD y luz (en escritorio el panel se ve siempre)
  const panel = on => { ctr.classList.toggle('open', on); tgl.setAttribute('aria-expanded', on) };
  tgl.addEventListener('click', () => panel(!ctr.classList.contains('open')));
  document.addEventListener('pointerdown', e => { if (ctr.classList.contains('open') && !ctr.contains(e.target)) panel(false) });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ctr.classList.contains('open')) { panel(false); tgl.focus() } });
  let viewer = null, loading = null, holder = null;
  async function set3d(on) {
    bPhoto.setAttribute('aria-pressed', !on); b3d.setAttribute('aria-pressed', on);
    if (!on) {
      stage.classList.remove('mode-3d'); ctr.hidden = true; panel(false); loader.classList.remove('show'); expand.setAttribute('aria-label', 'Ampliar imagen');
      viewer?.dispose(); viewer = null; holder?.remove(); holder = null; loading = null;
      return;
    }
    stage.classList.remove('zooming');
    stage.classList.add('mode-3d'); label.textContent = 'Vista 3D aproximada'; loader.classList.add('show'); $('#loaderText').textContent = 'Preparando estudio 3D…';
    holder = document.createElement('div'); holder.className = 'viewer3d'; stage.append(holder);
    const lite = innerWidth < 820 || (navigator.deviceMemory && navigator.deviceMemory <= 4);
    loading = import('./visor3d.js').then(m => m.mountViewer(holder, {
      src: url(lite ? p.modelo3d.glbLigero : p.modelo3d.glb), hdSrc: url(p.modelo3d.glb), lite,
      name: p.nombre, reduceMotion: reduceMotion.matches,
      onProgress: f => { $('#loaderText').textContent = `Cargando modelo ${Math.round(f * 100)}%` }
    })).then(v => {
      if (!v) return;
      if (!stage.classList.contains('mode-3d')) { v.dispose(); return }
      viewer = v; loader.classList.remove('show'); holder.classList.add('ready'); ctr.hidden = false;
      $('[data-v3=hd]', ctr).hidden = !lite; $('[data-v3=hd]', ctr).setAttribute('aria-pressed', !lite);
      label.textContent = 'Vista 3D aproximada · arrastra para girar'; expand.setAttribute('aria-label', 'Pantalla completa');
      holder.addEventListener('pointerdown', () => { label.textContent = 'Vista 3D aproximada' }, { once: true });
    }).catch(err => {
      console.warn(err); loader.classList.remove('show'); holder?.remove(); holder = null;
      if (p.modelo3d.sprite360) { sprite(stage, url(p.modelo3d.sprite360), p.nombre); label.textContent = 'Vista 360° aproximada · arrastra para girar'; }
      else { stage.classList.remove('mode-3d'); bPhoto.setAttribute('aria-pressed', true); b3d.setAttribute('aria-pressed', false); toast('Tu dispositivo no permite mostrar el modelo 3D. Te mostramos las fotografías.') }
    });
  }
  b3d.addEventListener('click', () => set3d(true));
  bPhoto.addEventListener('click', () => { $('.sprite360', stage)?.remove(); set3d(false); show(idx) });
  ctr.addEventListener('click', e => {
    const l = e.target.closest('[data-light]'); if (!l || !viewer) return;
    viewer.setLighting(l.dataset.light); stage.dataset.light = l.dataset.light;
    $$('[data-light]', ctr).forEach(x => x.setAttribute('aria-pressed', x === l));
  });
  ctr.addEventListener('click', async e => {
    const b = e.target.closest('[data-v3]'); if (!b || !viewer) return;
    const a = b.dataset.v3;
    if (a === 'reset') viewer.reset();
    if (a === 'rotate') { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); viewer.autoRotate(on) }
    if (a === 'hd' && b.getAttribute('aria-pressed') !== 'true' && !b.disabled) { b.disabled = true; loader.classList.add('show'); try { await viewer.loadHD(f => $('#loaderText').textContent = `Ultra HD ${Math.round(f * 100)}%`); if (viewer.hd) { b.setAttribute('aria-pressed', 'true'); b.hidden = true; } } catch (err) { console.warn(err); toast('No se pudo cargar Ultra HD. Se mantiene la vista ligera.'); } finally { b.disabled = false; loader.classList.remove('show'); } }
  });
  if (location.hash === '#3d') set3d(true);
}

/* Vista 360° con hoja de 16 fotogramas (alternativa sin WebGL) */
function sprite(stage, src, name) {
  const el = document.createElement('div'); el.className = 'sprite360'; el.role = 'img'; el.setAttribute('aria-label', `Secuencia de rotación de ${name}`); el.tabIndex = 0;
  el.style.backgroundImage = `url("${src}")`; stage.append(el);
  let f = 0, x0 = null, f0 = 0;
  const paint = () => { const k = ((Math.round(f) % 16) + 16) % 16; el.style.backgroundPosition = `${(k % 4) * 100 / 3}% ${Math.floor(k / 4) * 100 / 3}%` };
  el.addEventListener('pointerdown', e => { x0 = e.clientX; f0 = f; el.setPointerCapture(e.pointerId) });
  el.addEventListener('pointermove', e => { if (x0 == null) return; f = f0 + (e.clientX - x0) / 18; paint() });
  el.addEventListener('pointerup', () => x0 = null);
  el.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { f++; paint() } if (e.key === 'ArrowLeft') { f--; paint() } });
  paint();
}

function lightbox(items, start, p) {
  let i = start;
  const d = document.createElement('dialog'); d.className = 'lightbox'; d.setAttribute('aria-label', `Imágenes de ${p.nombre}`);
  const render = () => { d.querySelector('img').src = items[i].big; d.querySelector('img').alt = `${p.nombre} — ${items[i].label}`; d.querySelector('.lb-cap').textContent = `${items[i].label} (${i + 1}/${items.length})` };
  d.innerHTML = `<header><span class="lb-cap small"></span><button class="icon-btn" data-x aria-label="Cerrar">${icon('close')}</button></header><div class="lb-img"><img alt="" referrerpolicy="no-referrer"></div><footer><button class="btn outline light sm" data-p>← Anterior</button><button class="btn outline light sm" data-n>Siguiente →</button></footer>`;
  document.body.append(d); d.showModal(); render();
  const go = s => { i = (i + s + items.length) % items.length; render() };
  d.addEventListener('click', e => { if (e.target.closest('[data-x]')) d.close(); if (e.target.closest('[data-p]')) go(-1); if (e.target.closest('[data-n]')) go(1) });
  d.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) });
  d.addEventListener('close', () => d.remove());
}

function actions(p) {
  const favBtn = $(`.info [data-fav]`);
  const syncFav = () => { const on = isFav(p.id); favBtn?.setAttribute('aria-pressed', on); if (favBtn) favBtn.querySelector('span').textContent = on ? 'En mi lista' : 'Guardar en mi lista' };
  syncFav(); onListChange(syncFav);
  // el botón usa la delegación global de favoritos; solo sincronizamos el texto
  $$('[data-wa-intent]').forEach(b => b.addEventListener('click', () => openWa(waProductText(p, b.dataset.waIntent))));
  $('[data-share]')?.addEventListener('click', async () => {
    const link = absUrl(p._url);
    if (navigator.share) { try { await navigator.share({ title: p.nombre, text: `${p.nombre} · Ramce’s Joyería`, url: link }) } catch {} }
    else { try { await navigator.clipboard.writeText(link); toast('Enlace copiado') } catch { toast('Copia el enlace desde la barra de direcciones') } }
  });
  $('[data-reserve]')?.addEventListener('click', () => reserve(p));
}

function reserve(p) {
  const today = new Date(); const min = today.toISOString().slice(0, 10);
  const d = openDialog({
    title: 'Solicitar reserva', html: `
    <p class="notice gold"><strong>Esto es una solicitud, no una reserva confirmada.</strong> Se enviará por WhatsApp a la joyería, que confirmará disponibilidad, precio y plazo. No se realiza ningún pago ni se guardan tus datos en este sitio.</p>
    <form id="reserveForm" style="margin-top:18px">
      <div class="field"><label for="rName">Tu nombre (opcional)</label><input class="input" id="rName" autocomplete="given-name" maxlength="60"></div>
      <div class="field"><label for="rDate">¿Cuándo te gustaría visitar la tienda?</label><input class="input" type="date" id="rDate" min="${min}"><small class="muted">Horario publicado: lunes a viernes 09:00–18:00 · sábado 09:00–13:00.</small></div>
      <fieldset class="field"><legend>Entrega</legend><div class="choice-grid"><label class="choice"><input type="radio" name="rMode" value="Retiro en tienda" checked><span>Retiro en tienda</span></label><label class="choice"><input type="radio" name="rMode" value="Consultar envío"><span>Consultar envío</span></label></div></fieldset>
      ${p.categoria === 'Anillos' ? `<div class="field"><label for="rSize">Talla que necesitas (opcional)</label><input class="input" id="rSize" maxlength="20" placeholder="${esc(p.medidas?.talla || 'Ej.: N° 16')}"></div>` : ''}
      <div class="field"><label for="rNote">Comentario (opcional)</label><textarea class="input" id="rNote" maxlength="300" placeholder="Ej.: es para un regalo de aniversario"></textarea></div>
      <button class="btn wa block" type="submit">${icon('chat')} Enviar solicitud por WhatsApp</button>
    </form>`
  });
  $('#reserveForm', d).addEventListener('submit', e => {
    e.preventDefault();
    const v = id => $(id, d)?.value.trim();
    const date = v('#rDate'); const dateTxt = date ? new Date(date + 'T12:00').toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' }) : 'a coordinar';
    const lines = [`Hola${v('#rName') ? ', soy ' + v('#rName') : ''}. Quisiera SOLICITAR LA RESERVA de esta joya (entiendo que queda sujeta a su confirmación):`, productLine(p), `Ficha oficial: ${p.fuente.url}`, `Visita preferida: ${dateTxt}`, `Entrega: ${$('input[name=rMode]:checked', d).value}`];
    if (v('#rSize')) lines.push(`Talla: ${v('#rSize')}`);
    if (v('#rNote')) lines.push(`Comentario: ${v('#rNote')}`);
    openWa(lines.join('\n')); d.closeAnimated(); toast('Abrimos WhatsApp con tu solicitud');
  });
}

function related(p, data) {
  const box = $('#related'); if (!box) return;
  const score = q => (q.categoria === p.categoria ? 3 : 0) + (q.metal === p.metal ? 2 : 0) + (q.estilos || []).filter(s => p.estilos.includes(s)).length + (q.piedras || []).filter(s => p.piedras.includes(s)).length + (q._cut ? .3 : 0);
  const list = data.list.filter(q => q.id !== p.id).map(q => [score(q), q]).sort((a, b) => b[0] - a[0]).slice(0, 10).map(x => x[1]);
  box.querySelector('.rail-track').innerHTML = list.map((q, i) => cardHTML(q, i, { compare: false })).join('');
  rail(box);
  const rv = recent().filter(id => id !== p.id).map(id => data.byId.get(id)).filter(Boolean).slice(0, 8);
  const rb = $('#recent');
  if (rb && rv.length) { rb.hidden = false; rb.querySelector('.rail-track').innerHTML = rv.map((q, i) => cardHTML(q, i, { compare: false })).join(''); rail(rb) }
}

/* Pantalla completa del escenario (fotos o 3D). Si el navegador no lo permite, no hace nada. */
