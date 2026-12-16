/* ORIÓN JOYERÍA V9 «Medianoche y nácar» — capa de movimiento común a todas las páginas (sin dependencias).
   · Telón de entrada con el logotipo (al cargar la portada y al recargar cualquier página)
   · Hilo dorado de avance de lectura
   · Halo que sigue al cursor, botones «magnéticos» e inclinación 3D de tarjetas (solo ratón)
   · Destellos ✦ en las secciones con [data-sparkle="n"]
   · Polvo dorado en el hero (canvas liviano, se pausa fuera de pantalla)
   Todo usa transform/opacity. Con «reducir movimiento» nada de esto se activa.
   En pantallas táctiles solo quedan el hilo, los destellos y un polvo más escaso. */
import { $, $$, reduceMotion } from './nucleo.js';

const fine = matchMedia('(hover:hover) and (pointer:fine)');
const small = matchMedia('(max-width:760px)');
const lerp = (a, b, k) => a + (b - a) * k;

export function motion() {
  if (reduceMotion.matches) return;
  document.documentElement.classList.add('mv');
  intro(); thread(); sparkles(); dust();
  if (fine.matches) { halo(); magnetic(); tilt() }
}

/* ---------- Telón de entrada ---------- */
function intro() {
  // V9.2: aparece cada vez que se carga o recarga la portada, y en las demás páginas al recargarlas
  // o al entrar directo (no al pasar de una página a otra dentro del sitio).
  const nav = performance.getEntriesByType?.('navigation')[0]?.type || 'navigate';
  const inside = document.referrer && new URL(document.referrer, location.href).origin === location.origin;
  if (document.body.dataset.page !== 'inicio' && nav !== 'reload' && inside) return;
  const el = document.createElement('div'); el.className = 'intro'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<p class="intro-mark">${[...'ORIÓN'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</p><span class="intro-line"></span><small>Joyería · Santiago</small>`;
  document.body.append(el);
  document.documentElement.classList.add('intro-on');
  setTimeout(() => { el.classList.add('out'); document.documentElement.classList.remove('intro-on') }, small.matches ? 1250 : 1650);
  setTimeout(() => el.remove(), 3000);
}

/* ---------- Hilo dorado de lectura ---------- */
function thread() {
  const t = document.createElement('div'); t.className = 'thread'; t.setAttribute('aria-hidden', 'true'); document.body.append(t);
  let tick = false;
  const up = () => { tick = false; const h = document.documentElement.scrollHeight - innerHeight; t.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h).toFixed(4) : 0})` };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(up) } }, { passive: true });
  up();
}

/* ---------- Halo del cursor ---------- */
function halo() {
  const d = document.createElement('div'); d.className = 'halo'; d.setAttribute('aria-hidden', 'true'); document.body.append(d);
  let x = -100, y = -100, tx = x, ty = y, raf = 0, on = false;
  const loop = () => {
    x = lerp(x, tx, .2); y = lerp(y, ty, .2);
    d.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    raf = Math.abs(x - tx) + Math.abs(y - ty) > .3 ? requestAnimationFrame(loop) : 0;
  };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    tx = e.clientX; ty = e.clientY;
    if (!on) { on = true; x = tx; y = ty; d.classList.add('on') }
    const t = e.target.closest?.('a,button,[role=button],label,summary,.card-media,canvas');
    d.classList.toggle('big', !!t && !t.closest('input,textarea,select'));
    d.classList.toggle('drag', !!e.target.closest?.('canvas'));
    if (!raf) raf = requestAnimationFrame(loop);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { on = false; d.classList.remove('on') });
  addEventListener('pointerdown', () => d.classList.add('press'), { passive: true });
  addEventListener('pointerup', () => d.classList.remove('press'), { passive: true });
}

/* ---------- Botones magnéticos ---------- */
function magnetic() {
  const SEL = '.btn,.wa-head,.wa-float,.hero-dot,.rail-btn,.h9-scroll';
  let cur = null;
  addEventListener('pointermove', e => {
    const b = e.target.closest?.(SEL);
    if (cur && cur !== b) { cur.style.translate = ''; cur = null }
    if (!b || b.closest('dialog,.mega,.search-layer,.mobile-panel')) return;
    const r = b.getBoundingClientRect();
    const k = b.classList.contains('hero-dot') ? .18 : .22;
    b.style.translate = `${((e.clientX - r.left - r.width / 2) * k).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * k).toFixed(1)}px`;
    cur = b;
  }, { passive: true });
}

/* ---------- Inclinación de tarjetas con brillo especular ---------- */
function tilt() {
  let cur = null, raf = 0, ev = null;
  const reset = el => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); el.classList.remove('tilting') };
  addEventListener('pointermove', e => {
    ev = e; if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const v = ev.target.closest?.('.card .card-visual, .occ, .ac9, .mcat');
      if (cur && cur !== v) { reset(cur); cur = null }
      if (!v) return;
      if (v.classList.contains('card-visual') && ev.target.closest('button')) return; // los botones de la tarjeta quedan quietos
      const r = v.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width, py = (ev.clientY - r.top) / r.height;
      const max = v.classList.contains('ac9') ? 3 : 7;
      v.style.setProperty('--rx', ((.5 - py) * max).toFixed(2) + 'deg');
      v.style.setProperty('--ry', ((px - .5) * max).toFixed(2) + 'deg');
      v.style.setProperty('--sx', (px * 100).toFixed(1) + '%');
      v.style.setProperty('--sy', (py * 100).toFixed(1) + '%');
      v.classList.add('tilting'); cur = v;
    });
  }, { passive: true });
}

/* ---------- Destellos ✦ ---------- */
function sparkles() {
  $$('[data-sparkle]').forEach(sec => {
    const n = Math.max(1, Math.round((+sec.dataset.sparkle || 4) * (small.matches ? .5 : 1)));
    const box = document.createElement('div'); box.className = 'sparks'; box.setAttribute('aria-hidden', 'true');
    let seed = sec.id.length + n * 7 + sec.className.length;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    box.innerHTML = Array.from({ length: n }, () => `<i style="--x:${(4 + rnd() * 92).toFixed(1)}%;--y:${(6 + rnd() * 86).toFixed(1)}%;--s:${(.6 + rnd() * .9).toFixed(2)};--t:${(3 + rnd() * 4).toFixed(2)}s;--dl:${(rnd() * -6).toFixed(2)}s"></i>`).join('');
    sec.prepend(box);
  });
}

/* ---------- Polvo dorado del hero ---------- */
function dust() {
  const cv = $('.h9-dust'); if (!cv) return;
  const ctx = cv.getContext('2d'); if (!ctx) return;
  const N = small.matches ? 26 : 70;
  let W = 0, H = 0, dpr = 1, parts = [], run = false, raf = 0;
  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const make = () => ({ x: Math.random() * W, y: Math.random() * H, r: .4 + Math.random() * 1.5, vy: -(.08 + Math.random() * .3), vx: (Math.random() - .5) * .12, a: Math.random() * Math.PI * 2, f: .6 + Math.random() * 1.6 });
  // un solo punto luminoso pre-dibujado que se reutiliza (más barato que un degradado por partícula)
  const dot = document.createElement('canvas'); dot.width = dot.height = 32;
  const dc = dot.getContext('2d'), g = dc.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,240,205,1)'); g.addColorStop(.35, 'rgba(226,193,128,.55)'); g.addColorStop(1, 'rgba(226,193,128,0)');
  dc.fillStyle = g; dc.fillRect(0, 0, 32, 32);
  size(); parts = Array.from({ length: N }, make);
  const frame = t => {
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; if (p.y < -6) { Object.assign(p, make(), { y: H + 6 }) }
      const tw = .35 + .65 * Math.abs(Math.sin(t / 1000 * p.f + p.a));
      ctx.globalAlpha = tw * .85;
      const s = p.r * 8; ctx.drawImage(dot, p.x - s / 2, p.y - s / 2, s, s);
    }
    raf = run ? requestAnimationFrame(frame) : 0;
  };
  const go = v => { run = v && !document.hidden; if (run && !raf) raf = requestAnimationFrame(frame) };
  new IntersectionObserver(([e]) => go(e.isIntersecting)).observe(cv);
  document.addEventListener('visibilitychange', () => go(!document.hidden));
  addEventListener('resize', size, { passive: true });
}
