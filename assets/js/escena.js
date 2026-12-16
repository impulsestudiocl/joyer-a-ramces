/* ORIÓN JOYERÍA — motor de escenas por desplazamiento (sin dependencias).
   · [data-reveal="up|mask|zoom|blur|fade"]  aparición al entrar en pantalla (lo gestiona reveal() en nucleo.js)
   · [data-drift="-.3"]                       desplazamiento horizontal según el scroll (palabras gigantes)
   · [data-speed="0.1"]                       parallax suave: se desplaza en Y según su posición en la pantalla
   · [data-scrub]                             sección fija: publica --p (0→1) según el avance dentro de ella
   · [data-scrub-words]                       el texto se ilumina palabra por palabra al leerlo
   Todo usa transform/opacity, se calcula en un solo requestAnimationFrame y nunca bloquea el desplazamiento nativo.
   Con «reducir movimiento» no hay parallax y las secciones fijas muestran su estado final. */
import { $$, reduceMotion } from './nucleo.js';

const items = { speed: [], drift: [], scrub: [], words: [] };
const visible = new Set();
let ticking = false, vh = innerHeight;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const seg = (p, a, b) => clamp((p - a) / (b - a));

function update() {
  ticking = false;
  for (const el of items.speed) {
    if (!visible.has(el)) continue;
    const r = el.getBoundingClientRect();
    const off = (r.top + r.height / 2 - vh / 2) * el._speed;
    el.style.translate = `0 ${off.toFixed(1)}px`;
  }
  for (const el of items.drift) {
    if (!visible.has(el)) continue;
    const r = el.getBoundingClientRect();
    el.style.translate = `${((r.top + r.height / 2 - vh / 2) * el._drift).toFixed(1)}px 0`;
  }
  for (const s of items.scrub) {
    if (!visible.has(s.el)) continue;
    const r = s.el.getBoundingClientRect();
    const total = r.height - vh;
    const p = total > 0 ? clamp(-r.top / total) : 0;
    if (Math.abs(p - s.p) < .0005) continue;
    s.p = p; s.el.style.setProperty('--p', p.toFixed(4));
    s.fn?.(p);
  }
  for (const w of items.words) {
    if (!visible.has(w.el)) continue;
    const r = w.el.getBoundingClientRect();
    const p = clamp((vh * .85 - r.top) / (r.height + vh * .35));
    const n = Math.round(p * w.spans.length);
    if (n === w.n) continue;
    w.n = n; w.spans.forEach((s, i) => s.classList.toggle('lit', i < n));
  }
}
const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update) } };

const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
  es.forEach(e => e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)); request();
}, { rootMargin: '25% 0px 25% 0px' }) : null;

/* Registra un callback para una sección fija: fn(p) se llama con el avance 0→1 */
export function onScrub(el, fn) {
  if (!el) return;
  const s = { el, fn, p: -1 };
  if (reduceMotion.matches || !io) { el.classList.add('static'); el.style.setProperty('--p', 1); fn?.(1); return }
  items.scrub.push(s); io.observe(el); request();
}

export function scenes() {
  document.documentElement.classList.add('scenes');
  // parallax
  if (!reduceMotion.matches && io) {
    $$('[data-speed]').forEach(el => { el._speed = parseFloat(el.dataset.speed) || 0; items.speed.push(el); io.observe(el) });
    $$('[data-drift]').forEach(el => { el._drift = parseFloat(el.dataset.drift) || 0; items.drift.push(el); io.observe(el) });
  }
  // texto que se ilumina palabra por palabra
  $$('[data-scrub-words]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    const e = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    el.innerHTML = `<span class="visually-hidden">${e(el.textContent.trim())}</span>` + words.map(w => `<span class="sw" aria-hidden="true">${e(w)}</span>`).join(' ');
    const spans = [...el.querySelectorAll('.sw')];
    if (reduceMotion.matches || !io) { spans.forEach(s => s.classList.add('lit')); return }
    items.words.push({ el, spans, n: -1 }); io.observe(el);
  });
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', () => { vh = innerHeight; request() }, { passive: true });
  reduceMotion.addEventListener?.('change', () => location.reload());
  request();
}
