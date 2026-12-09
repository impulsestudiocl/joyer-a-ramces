/* Portada V9 «Medianoche y nácar» (sobre la base V6): hero con luz por joya, colecciones, joya protagonista guiada por scroll,
   Estudio Ramce’s (3D bajo demanda), carruseles y relato. Nada bloquea el desplazamiento nativo. */
import { $, $$, catalog, cardHTML, rail, reveal, reduceMotion, url, toast, toggleFullscreen } from './nucleo.js';
import { scenes, onScrub, seg } from './escena.js';

export async function start() {
  hero(); scenes(); protagonista(); estudio(); mapFacade();
  const data = await catalog().catch(err => { console.error(err); return null });
  if (!data) { $$('[data-rail-fill]').forEach(t => t.innerHTML = '<p class="muted">No pudimos cargar el catálogo. Revisa tu conexión e inténtalo nuevamente.</p>'); return }
  // contadores automáticos
  const counts = {};
  data.list.forEach(p => { counts[p.categoria] = (counts[p.categoria] || 0) + 1; if (p.metal) counts['metal:' + p.metal] = (counts['metal:' + p.metal] || 0) + 1 });
  counts.total = data.list.length;
  counts['3d'] = data.list.filter(p => p.modelo3d?.activo).length;
  $$('[data-count]').forEach(el => { const n = counts[el.dataset.count] ?? 0; el.textContent = el.dataset.suffix ? `${n} ${n === 1 ? el.dataset.one || el.dataset.suffix : el.dataset.suffix}` : n });
  // carruseles y rejilla (se vuelven a pintar para reflejar favoritos guardados)
  const sets = {
    destacados: data.list.filter(p => p.destacado),
    oro: data.list.filter(p => p.metal === 'oro' && ['Anillos', 'Aros'].includes(p.categoria)).slice(0, 12),
    plata: data.list.filter(p => p.metal === 'plata' && p.categoria === 'Colgantes').slice(0, 9)
  };
  $$('[data-rail-fill]').forEach(track => {
    track.innerHTML = (sets[track.dataset.railFill] || []).map((p, i) => cardHTML(p, i, { compare: false })).join('');
    rail(track.closest('.rail'));
  });
  $$('[data-grid-fill]').forEach(g => g.innerHTML = (sets[g.dataset.gridFill] || []).map((p, i) => cardHTML(p, i, { compare: false })).join(''));
  reveal();
  countUp();
}

/* ---------- 1. Hero cinematográfico ---------- */
function hero() {
  const h = $('.h9'); if (!h) return;
  const scenesEl = $$('.h9-scene', h), caps = $$('.hc-cap', h), dots = $$('.hero-dot', h), pause = $('.hero-pause', h), counter = $('.hero-count b', h);
  requestAnimationFrame(() => h.classList.add('in'));
  const DUR = 7000; let i = 0, timer, paused = reduceMotion.matches;
  h.style.setProperty('--dur', DUR + 'ms');
  const show = n => {
    i = (n + scenesEl.length) % scenesEl.length;
    scenesEl.forEach((s, k) => { s.classList.toggle('active', k === i); s.setAttribute('aria-hidden', k !== i) });
    caps.forEach((c, k) => { c.classList.toggle('active', k === i); c.tabIndex = k === i ? 0 : -1; c.setAttribute('aria-hidden', k !== i) });
    h.style.setProperty('--glow', scenesEl[i].dataset.glow);
    dots.forEach((d, k) => { d.setAttribute('aria-current', k === i); const bar = d.querySelector('i'); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '' });
    if (counter) counter.textContent = String(i + 1).padStart(2, '0');
    schedule();
  };
  const schedule = () => { clearTimeout(timer); if (!paused && scenesEl.length > 1) timer = setTimeout(() => show(i + 1), DUR) };
  dots.forEach((d, k) => d.addEventListener('click', () => show(k)));
  const setPaused = v => { paused = v; h.classList.toggle('paused', v); pause.setAttribute('aria-pressed', v); pause.setAttribute('aria-label', v ? 'Reanudar escenas' : 'Pausar escenas'); pause.innerHTML = v ? '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>'; schedule() };
  pause?.addEventListener('click', () => setPaused(!paused));
  setPaused(paused);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else schedule() });
  const stage = $('.h9-stage', h);
  stage.addEventListener('pointerenter', () => clearTimeout(timer)); stage.addEventListener('pointerleave', schedule);
  // deslizar para cambiar de joya en pantallas táctiles
  let x0 = null;
  stage.addEventListener('touchstart', e => { x0 = e.touches[0].clientX }, { passive: true });
  stage.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1)) });
  if (!reduceMotion.matches) {
    // profundidad con el cursor: la joya, su luz y el logotipo se mueven a distinta velocidad
    if (matchMedia('(pointer:fine)').matches) {
      let raf;
      h.addEventListener('pointermove', e => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => { const r = h.getBoundingClientRect(); h.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3)); h.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(3)) });
      });
      h.addEventListener('pointerleave', () => { h.style.setProperty('--mx', 0); h.style.setProperty('--my', 0) });
    }
    // salida al bajar: la joya se acerca y el texto se desvanece (solo transform/opacity)
    let tick = false;
    const out = () => { tick = false; const k = Math.min(1, Math.max(0, scrollY / (h.offsetHeight * .9))); h.style.setProperty('--out', k.toFixed(3)) };
    addEventListener('scroll', () => { if (!tick && scrollY < innerHeight * 1.4) { tick = true; requestAnimationFrame(out) } }, { passive: true });
  }
  show(0);
}

/* ---------- 4. Joya protagonista: aparece, se acerca, cambia la luz y muestra la ficha ---------- */
function protagonista() {
  const s = $('#protagonista'); if (!s) return;
  const sprite = $('.protag-sprite', s), marks = $$('[data-at]', s);
  let viewer = null, last = 0, light = '';
  if (matchMedia('(max-width:640px)').matches) { protagCompact(s, sprite, marks); return }
  const paint = p => {
    last = p;
    const turns = p * 16 * 1.25, k = ((Math.floor(turns) % 16) + 16) % 16;
    sprite.style.backgroundPosition = `${(k % 4) * 100 / 3}% ${Math.floor(k / 4) * 100 / 3}%`;
    s.style.setProperty('--a', seg(p, 0, .16).toFixed(3));
    s.style.setProperty('--z', (seg(p, .16, .46) - seg(p, .7, .95) * .6).toFixed(3));
    s.style.setProperty('--l', (seg(p, .46, .62) - seg(p, .86, 1) * .4).toFixed(3));
    s.style.setProperty('--c', seg(p, .7, .95).toFixed(3));
    marks.forEach(m => m.classList.toggle('on', p >= +m.dataset.at));
    document.body.classList.toggle('in-protag', p > .02 && p < .995);
    if (viewer) {
      viewer.setView(p * Math.PI * 2.2, .5 + seg(p, .16, .46) * .25 - seg(p, .7, .95) * .15, .92 + seg(p, .16, .46) * .38 - seg(p, .7, .95) * .3);
      const l = p > .46 && p < .9 ? 'fria' : 'calida'; if (l !== light) { light = l; viewer.setLighting(l) }
    }
  };
  onScrub(s, paint);
  // geometría real del modelo 3D: solo en escritorio, con WebGL y sin ahorro de datos; se carga al acercarse
  if (reduceMotion.matches || navigator.connection?.saveData || !matchMedia('(min-width:900px) and (pointer:fine)').matches || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return; io.disconnect();
    try {
      const m = await import('./visor3d.js'); if (!m.webglAvailable()) return;
      const box = $('.protag-3d', s);
      const v = await m.mountViewer(box, { src: url(s.dataset.glb), lite: true, name: s.dataset.name, controlled: true, lighting: 'calida' });
      if (!v) return;
      v.canvas.tabIndex = -1; v.canvas.removeAttribute('role'); v.canvas.removeAttribute('aria-label');
      viewer = v; light = ''; paint(last);
      requestAnimationFrame(() => s.classList.add('has-3d'));
    } catch (err) { console.warn('Protagonista: se mantiene la secuencia de imágenes', err) }
  }, { rootMargin: '120% 0px' });
  io.observe(s);
}

/* Móvil: la joya protagonista en una sola pantalla (sin el tramo largo guiado por scroll).
   La secuencia 360° gira sola mientras se ve y se puede arrastrar. */
function protagCompact(s, sprite, marks) {
  s.classList.add('static', 'compact');
  [['--a', 1], ['--z', 0], ['--l', 0], ['--c', 0], ['--p', 1]].forEach(([k, v]) => s.style.setProperty(k, v));
  marks.forEach(m => m.classList.add('on'));
  let f = 0, x0 = null, f0 = 0, timer = null;
  const paint = () => { const k = ((Math.round(f) % 16) + 16) % 16; sprite.style.backgroundPosition = `${(k % 4) * 100 / 3}% ${Math.floor(k / 4) * 100 / 3}%` };
  sprite.style.touchAction = 'pan-y';
  sprite.addEventListener('pointerdown', e => { x0 = e.clientX; f0 = f; clearInterval(timer); timer = null });
  sprite.addEventListener('pointermove', e => { if (x0 == null) return; f = f0 + (e.clientX - x0) / 16; paint() });
  const up = () => { x0 = null };
  sprite.addEventListener('pointerup', up); sprite.addEventListener('pointercancel', up);
  paint();
  if (reduceMotion.matches || !('IntersectionObserver' in window)) return;
  let has3d = false;
  new IntersectionObserver(([e]) => {
    clearInterval(timer); timer = null;
    if (e.isIntersecting && x0 == null && !has3d) timer = setInterval(() => { f += 1; paint() }, 170);
  }, { threshold: .3 }).observe(s);
  // V9.1: en celular la secuencia de 16 imágenes se veía a saltos. Si el equipo lo permite, la reemplaza
  // el modelo 3D liviano girando solo (60 cuadros por segundo; no captura el dedo, así el scroll sigue normal).
  if (navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory < 3)) return;
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return; io.disconnect();
    try {
      const m = await import('./visor3d.js'); if (!m.webglAvailable()) return;
      const v = await m.mountViewer($('.protag-3d', s), { src: url(s.dataset.glb), lite: true, name: s.dataset.name, controlled: true, lighting: 'calida' });
      if (!v) return;
      v.canvas.tabIndex = -1; v.canvas.removeAttribute('role'); v.canvas.removeAttribute('aria-label');
      // giro por tiempo (no por cuadro): misma velocidad en cualquier teléfono, una vuelta cada ~8 s
      let on = true, raf = 0, t0 = performance.now();
      const spin = t => { v.setView((t - t0) / 1000 * .8, .42, 1); raf = on ? requestAnimationFrame(spin) : 0 };
      new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) raf = requestAnimationFrame(spin) }).observe(s);
      has3d = true; clearInterval(timer); timer = null;
      requestAnimationFrame(() => s.classList.add('has-3d'));
    } catch (err) { console.warn('Protagonista móvil: se mantiene la secuencia de imágenes', err) }
  }, { rootMargin: '60% 0px' });
  io.observe(s);
}

/* ---------- 6. Estudio Ramce’s: selector de joyas, luz, giro, pantalla completa y foto ↔ 3D ---------- */
function estudio() {
  const st = $('#estudioStage'); if (!st) return;
  const picks = $$('.model-pick'), poster = $('#estudioPoster'), box = $('#estudioCanvas'), loader = $('#estudioLoader'), tools = $('#estudioTools'), startBtn = $('[data-estudio-start]'), label = $('#estudioLabel'), link = $('#estudioLink');
  const lite = innerWidth < 820 || (navigator.deviceMemory && navigator.deviceMemory <= 4);
  let cur = 0, viewer = null, busy = false, ultra = !lite;
  const hd = document.createElement('button'); hd.type = 'button'; hd.dataset.estHd = ''; hd.textContent = 'Ultra HD'; hd.setAttribute('aria-pressed', String(ultra)); const hdGroup = document.createElement('div'); hdGroup.className = 'seg'; hdGroup.append(hd); tools.append(hdGroup);
  const D = () => picks[cur].dataset;
  const setLabel = () => { label.textContent = st.classList.contains('mode-3d') ? 'Vista 3D aproximada · arrastra para girar' : D().kind };
  const progress = f => { $('small', loader).textContent = `Cargando modelo ${Math.round(f * 100)}%` };
  const setView = mode => {
    st.classList.toggle('mode-3d', mode === '3d');
    $$('[data-est-view]', tools).forEach(b => b.setAttribute('aria-pressed', b.dataset.estView === mode));
    setLabel();
  };
  async function on3d() {
    if (viewer) { setView('3d'); return }
    if (busy) return; busy = true;
    startBtn.hidden = true; loader.classList.add('show'); $('small', loader).textContent = 'Encendiendo el estudio…';
    try {
      const m = await import('./visor3d.js');
      viewer = await m.mountViewer(box, { src: url(ultra ? D().hd : D().glb), hdSrc: url(D().hd), lite: !ultra, name: D().name, reduceMotion: reduceMotion.matches, lighting: st.dataset.light, onProgress: progress });
      tools.hidden = false;
      $('[data-est-rotate]', tools).setAttribute('aria-pressed', !reduceMotion.matches);
      requestAnimationFrame(() => { st.classList.add('ready'); setView('3d') });
    } catch (err) {
      console.warn(err); startBtn.hidden = false;
      toast('Tu dispositivo no permite mostrar modelos 3D. Te mostramos las imágenes.');
    } finally { loader.classList.remove('show'); busy = false }
  }
  startBtn.addEventListener('click', on3d);
  picks.forEach((b, i) => b.addEventListener('click', async () => {
    if (i === cur || busy) return;
    cur = i; picks.forEach((x, j) => x.setAttribute('aria-pressed', j === i));
    link.href = D().href;
    st.classList.add('swapping');
    setTimeout(() => { poster.src = D().poster; poster.alt = `${D().name} (${D().kind})`; st.classList.remove('swapping') }, 280);
    setLabel();
    if (viewer) {
      busy = true; loader.classList.add('show');
      try { await viewer.switchModel(url(ultra ? D().hd : D().glb), url(D().hd), progress) } catch (err) { console.warn(err); toast('No pudimos cargar este modelo. Inténtalo de nuevo.') }
      loader.classList.remove('show'); busy = false;
    }
  }));
  tools.addEventListener('click', async e => {
    if (e.target.closest('[data-est-hd]') && viewer && !busy) {
      if (ultra) return; busy = true; loader.classList.add('show');
      try { await viewer.loadHD(progress); ultra = viewer.hd; hd.setAttribute('aria-pressed', String(ultra)); } catch (err) { console.warn(err); toast('No se pudo cargar Ultra HD. Se mantiene la vista ligera.'); } finally { loader.classList.remove('show'); busy = false; }
      return;
    }
    const v = e.target.closest('[data-est-view]'); if (v) { v.dataset.estView === '3d' ? on3d() : setView('foto'); return }
    const l = e.target.closest('[data-est-light]');
    if (l) { st.dataset.light = l.dataset.estLight; viewer?.setLighting(l.dataset.estLight); $$('[data-est-light]', tools).forEach(x => x.setAttribute('aria-pressed', x === l)); return }
    const r = e.target.closest('[data-est-rotate]'); if (r && viewer) { r.setAttribute('aria-pressed', viewer.autoRotate(r.getAttribute('aria-pressed') !== 'true')); return }
    const f = e.target.closest('[data-est-fs]'); if (f) toggleFullscreen(st, f);
  });
}

/* Mapa: se carga desde Google Maps solo cuando la persona lo pide */
function mapFacade() {
  const box = $('#mapFacade'); if (!box) return;
  $('[data-load-map]', box)?.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = box.dataset.src; f.title = 'Mapa de la ubicación de la tienda'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    box.innerHTML = ''; box.append(f);
  });
}

/* Cifras que cuentan al aparecer (solo las marcadas con data-countup) */
function countUp() {
  const els = $$('[data-countup]'); if (!els.length || !('IntersectionObserver' in window)) return;
  const run = el => {
    const to = parseInt(el.textContent.replace(/\D/g, ''), 10) || +el.dataset.countup, pre = el.dataset.prefix || '';
    if (reduceMotion.matches) { el.textContent = pre + to; return }
    const t0 = performance.now(), dur = 1600;
    const tick = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4); el.textContent = pre + Math.round(to * e); if (k < 1) requestAnimationFrame(tick) };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); run(e.target) } }), { threshold: .6 });
  els.forEach(el => io.observe(el));
}
