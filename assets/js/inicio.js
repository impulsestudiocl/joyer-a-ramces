/* Portada: escenas del hero, colecciones con contadores, carruseles y estudio 3D */
import { $, $$, catalog, cardHTML, rail, reveal, reduceMotion, esc, url, splitWords } from './nucleo.js';

export async function start() {
  hero(); mapFacade(); story();
  const data = await catalog().catch(err => { console.error(err); return null });
  if (!data) { $$('[data-rail-fill]').forEach(t => t.innerHTML = '<p class="muted">No pudimos cargar el catálogo. Revisa tu conexión e inténtalo nuevamente.</p>'); return }
  // contadores automáticos
  const counts = {};
  data.list.forEach(p => { counts[p.categoria] = (counts[p.categoria] || 0) + 1; if (p.metal) counts['metal:' + p.metal] = (counts['metal:' + p.metal] || 0) + 1 });
  counts.total = data.list.length;
  counts['3d'] = data.list.filter(p => p.modelo3d?.activo).length;
  $$('[data-count]').forEach(el => { const n = counts[el.dataset.count] ?? 0; el.textContent = el.dataset.suffix ? `${n} ${n === 1 ? el.dataset.one || el.dataset.suffix : el.dataset.suffix}` : n });
  // carruseles
  const sets = {
    destacados: data.list.filter(p => p.destacado),
    oro: data.list.filter(p => p.metal === 'oro' && ['Anillos', 'Aros'].includes(p.categoria)).slice(0, 12),
    plata: data.list.filter(p => p.metal === 'plata' && p.categoria === 'Colgantes').slice(0, 12)
  };
  $$('[data-rail-fill]').forEach(track => {
    const list = sets[track.dataset.railFill] || [];
    track.innerHTML = list.map((p, i) => cardHTML(p, i, { compare: false })).join('');
    rail(track.closest('.rail'));
  });
  reveal();
  countUp();
}

function hero() {
  const h = $('.hero'); if (!h) return;
  const scenes = $$('.hero-scene', h), dots = $$('.hero-dot', h), pause = $('.hero-pause', h), words = $$('.hero-word', h), counter = $('.hero-count b', h);
  splitWords($('.hero h1'));
  requestAnimationFrame(() => $$('.hero .words, .hero .reveal').forEach(e => e.classList.add('in')));
  if (scenes.length < 2) return;
  const DUR = 7000; let i = 0, timer, paused = reduceMotion.matches;
  h.style.setProperty('--dur', DUR + 'ms');
  const show = n => {
    i = (n + scenes.length) % scenes.length;
    scenes.forEach((s, k) => { s.classList.toggle('active', k === i); s.setAttribute('aria-hidden', k !== i); s.querySelectorAll('a').forEach(a => a.tabIndex = k === i ? 0 : -1) });
    dots.forEach((d, k) => { d.setAttribute('aria-current', k === i); const bar = d.querySelector('i'); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '' });
    words.forEach((w, k) => w.classList.toggle('active', k === i));
    if (counter) counter.textContent = String(i + 1).padStart(2, '0');
    schedule();
  };
  const schedule = () => { clearTimeout(timer); if (!paused) timer = setTimeout(() => show(i + 1), DUR) };
  dots.forEach((d, k) => d.addEventListener('click', () => show(k)));
  const setPaused = v => { paused = v; h.classList.toggle('paused', v); pause.setAttribute('aria-pressed', v); pause.setAttribute('aria-label', v ? 'Reanudar escenas' : 'Pausar escenas'); pause.innerHTML = v ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6v12M15 6v12"/></svg>'; schedule() };
  pause?.addEventListener('click', () => setPaused(!paused));
  setPaused(paused);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else schedule() });
  // pausa mientras el puntero está sobre la escena (permite leer)
  const stage = $('.hero-stage', h);
  stage.addEventListener('pointerenter', () => clearTimeout(timer)); stage.addEventListener('pointerleave', schedule);
  // parallax sutil
  if (!reduceMotion.matches && matchMedia('(pointer:fine)').matches) {
    let raf;
    h.addEventListener('pointermove', e => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { const r = h.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; stage.style.setProperty('--px', (x * 14).toFixed(1) + 'px'); stage.style.setProperty('--py', (y * 10).toFixed(1) + 'px'); scenes.forEach(s => { const im = s.querySelector('img'); im && im.style.setProperty('--px', (x * 14).toFixed(1) + 'px'); im && im.style.setProperty('--py', (y * 10).toFixed(1) + 'px') }) });
    });
    const copy = $('.hero-copy', h), wordsBox = $('.hero-words', h);
    addEventListener('scroll', () => { if (scrollY < innerHeight) { copy.style.transform = `translateY(${scrollY * .14}px)`; copy.style.opacity = Math.max(0, 1 - scrollY / (innerHeight * .9)); if (wordsBox) wordsBox.style.transform = `translateX(${-scrollY * .25}px)` } }, { passive: true });
  }
  show(0);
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

/* Relato «el oficio»: la imagen fija cambia según el bloque que se está leyendo */
function story() {
  const box = $('.story'); if (!box) return;
  const steps = $$('.story-step', box), figs = $$('.story-fig', box), idx = $('.story-index', box);
  const set = k => {
    steps.forEach((s, j) => s.classList.toggle('active', j === k));
    figs.forEach((f, j) => { f.classList.toggle('active', j === k); f.setAttribute('aria-hidden', j !== k); const a = f.querySelector('a'); if (a) a.tabIndex = j === k ? 0 : -1 });
    if (idx) { idx.querySelector('b').textContent = String(k + 1).padStart(2, '0'); idx.querySelector('i').style.setProperty('--p', (k + 1) / steps.length) }
  };
  set(0);
  if (!('IntersectionObserver' in window)) { steps.forEach(s => s.classList.add('active')); return }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) set(steps.indexOf(e.target)) }), { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach(s => io.observe(s));
}

/* Cifras que cuentan al aparecer (solo las marcadas con data-countup) */
function countUp() {
  const els = $$('[data-countup]'); if (!els.length) return;
  const run = el => {
    const to = parseInt(el.textContent.replace(/\D/g, ''), 10) || +el.dataset.countup, pre = el.dataset.prefix || '';
    if (reduceMotion.matches) { el.textContent = pre + to; return }
    const t0 = performance.now(), dur = 1600;
    const tick = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4); el.textContent = pre + Math.round(to * e); if (k < 1) requestAnimationFrame(tick) };
    requestAnimationFrame(tick);
  };
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); run(e.target) } }), { threshold: .6 });
  els.forEach(el => io.observe(el));
}
