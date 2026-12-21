/* Relojería Elegant · motor de escenas por desplazamiento (mismo lenguaje que el de Orión, sin dependencias).
   · .reveal, .titulo-mascara, .foto-alta, .prod  → aparecen al entrar en pantalla (clase .visto)
   · [data-drift="-.3"]   desplazamiento horizontal según el scroll (palabras gigantes)
   · [data-speed=".1"]    parallax suave en Y
   · [data-scrub]         sección fija: publica --p (0→1) y llama a onScrub(fn)
   · [data-palabras]      el texto se enciende palabra por palabra al leerlo
   Todo usa transform/opacity en un solo requestAnimationFrame; con «reducir movimiento» queda quieto. */
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const items = { speed: [], drift: [], scrub: [], words: [] };
const visibles = new Set();
let pendiente = false, vh = innerHeight;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const tramo = (p, a, b) => clamp((p - a) / (b - a));

function update() {
  pendiente = false;
  for (const el of items.speed) {
    if (!visibles.has(el)) continue;
    const r = el.getBoundingClientRect();
    el.style.translate = `0 ${((r.top + r.height / 2 - vh / 2) * el._v).toFixed(1)}px`;
  }
  for (const el of items.drift) {
    if (!visibles.has(el)) continue;
    const r = el.getBoundingClientRect();
    el.style.translate = `${((r.top + r.height / 2 - vh / 2) * el._v).toFixed(1)}px 0`;
  }
  for (const s of items.scrub) {
    if (!visibles.has(s.el)) continue;
    const r = s.el.getBoundingClientRect(), total = r.height - vh;
    const p = total > 0 ? clamp(-r.top / total) : 0;
    if (Math.abs(p - s.p) < .0005) continue;
    s.p = p; s.el.style.setProperty('--p', p.toFixed(4)); s.fn?.(p);
  }
  for (const w of items.words) {
    if (!visibles.has(w.el)) continue;
    const r = w.el.getBoundingClientRect();
    const n = Math.round(clamp((vh * .85 - r.top) / (r.height + vh * .35)) * w.spans.length);
    if (n === w.n) continue;
    w.n = n; w.spans.forEach((s, i) => s.classList.toggle('lit', i < n));
  }
}
export const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(update); } };

const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
  es.forEach(e => e.isIntersecting ? visibles.add(e.target) : visibles.delete(e.target)); pedir();
}, { rootMargin: '25% 0px 25% 0px' }) : null;

export function onScrub(el, fn) {
  if (!el) return;
  if (reduce || !io) { el.classList.add('estatica'); el.style.setProperty('--p', 1); fn?.(1); return; }
  items.scrub.push({ el, fn, p: -1 }); io.observe(el); pedir();
}

/* Apariciones: un observador para todo lo que entra una vez */
function apariciones() {
  const sel = '.reveal,.titulo-mascara,.foto-alta,.prod';
  if (reduce || !io) { document.querySelectorAll(sel).forEach(e => e.classList.add('visto')); return; }
  const ver = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visto'); ver.unobserve(e.target);
  }), { rootMargin: '0px 0px -10% 0px' });
  const vigilar = root => root.querySelectorAll(sel).forEach(el => {
    if (el._vigilado) return; el._vigilado = true;
    // escalonado entre hermanos (tarjetas, filas de listas)
    const i = [...el.parentElement.children].filter(x => x.matches(sel)).indexOf(el);
    el.style.transitionDelay = `${Math.min(i, 6) * 80}ms`;
    ver.observe(el);
  });
  vigilar(document);
  return vigilar;
}
export let vigilar = () => {};

export function escenas() {
  document.documentElement.classList.add('escenas');
  vigilar = apariciones() || vigilar;
  if (!reduce && io) {
    document.querySelectorAll('[data-speed]').forEach(el => { el._v = parseFloat(el.dataset.speed) || 0; items.speed.push(el); io.observe(el); });
    document.querySelectorAll('[data-drift]').forEach(el => { el._v = parseFloat(el.dataset.drift) || 0; items.drift.push(el); io.observe(el); });
  }
  document.querySelectorAll('[data-palabras]').forEach(el => {
    const txt = el.textContent.trim(), e = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    el.innerHTML = `<span class="oculto-lector">${e(txt)}</span>` + txt.split(/\s+/).map(w => `<span class="pw" aria-hidden="true">${e(w)}</span>`).join(' ');
    const spans = [...el.querySelectorAll('.pw')];
    if (reduce || !io) { spans.forEach(s => s.classList.add('lit')); return; }
    items.words.push({ el, spans, n: -1 }); io.observe(el);
  });
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', () => { vh = innerHeight; pedir(); }, { passive: true });
  pedir();
}
