/* Relojería y Joyería Elegant · comportamiento de la página (sin dependencias; el visor 3D se carga bajo demanda). */
import { escenas, onScrub, tramo, reduce } from './escena.js';
import { montarCarro } from './carro.js';

const WA = '56948482156';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const waLink = txt => `https://wa.me/${WA}?text=${encodeURIComponent(txt)}`;
const fino = matchMedia('(hover:hover) and (pointer:fine)').matches;
const celular = matchMedia('(max-width:640px)').matches;
const lerp = (a, b, k) => a + (b - a) * k;

/* ---------- datos ---------- */
/* Relojes modelados en Blender (assets/3d). Todos traen las agujas como nodos aparte en pose 10:09:35. */
const MODELOS = [
  { id: 'festina-clasico', nombre: 'Festina clásico dorado', desc: 'Caja y brazalete dorados, esfera blanca con números 12 y 6, índices de bastón y fecha a las 3.' },
  { id: 'festina-burdeo', nombre: 'Festina bicolor burdeo', desc: 'Acero y tono oro rosa, bisel graduado con punto luminoso y esfera burdeo con cristales.' },
  { id: 'seiko-azul', nombre: 'Seiko acero, esfera azul', desc: 'Acero pulido y satinado, bisel estriado, día y fecha, agujas luminosas y segundero rojo.' },
  { id: 'casio-mujer', nombre: 'Casio mujer, cuero café', desc: 'Caja delgada tono oro rosa, esfera champán con índices finos y correa de cuero café.' },
  { id: 'curren-cuadrado', nombre: 'Curren cuadrado, correa blanca', desc: 'Caja cuadrada dorada, esfera crema con cristales y correa de silicona blanca con relieve.' },
  { id: 'festina-azul', nombre: 'Festina acero, esfera azul', desc: 'Caja delgada de acero, esfera azul rayos de sol, índices de bastón, fecha a las 4:30 y brazalete de eslabones.' },
  { id: 'gshock-rojo', nombre: 'Casio G-Shock rojo', desc: 'Resina roja antigolpes, pulsadores con guarda, dos pantallas digitales y agujas luminosas con segundero rojo.' },
  { id: 'casio-a158', nombre: 'Casio digital de acero', desc: 'El clásico digital: caja rectangular delgada, pantalla con alarma y cronómetro, y brazalete de eslabones.' },
];
/* Vitrina: fotos y precios tal como aparecen en el Instagram de la tienda (precio null = no publicado). */
const PRODUCTOS = [
  { id: 'festina-dorado', marca: 'Festina', nombre: 'Clásico dorado, esfera blanca', precio: null, modelo: 'festina-clasico',
    desc: 'Caja y brazalete dorados, índices de bastón, números 12 y 6 y fecha a las 3. Es el reloj que inspiró nuestro modelo 3D de la portada.', img: 'festina-dorado', w: 579, h: 724 },
  { id: 'festina-burdeo', marca: 'Festina', nombre: 'Bicolor, esfera burdeo con cristales', precio: null, modelo: 'festina-burdeo',
    desc: 'Brazalete de acero y tono oro rosa, bisel graduado, fecha y resistencia al agua de 10 bar.', img: 'festina-burdeo', w: 680, h: 850 },
  { id: 'festina-ella', marca: 'Festina', nombre: 'Para ella: cristales o correa beige', precio: '$112.900 y $126.900',
    desc: 'A la izquierda, esfera negra con números romanos y bisel de cristales ($112.900). A la derecha, dorado minimalista con correa beige ($126.900).', img: 'festina-mujer', w: 701, h: 778 },
  { id: 'casio-cuero', marca: 'Casio', nombre: 'Mujer, correa de cuero café', precio: '$52.900', modelo: 'casio-mujer',
    desc: 'Caja tono oro rosa, esfera clara con índices finos y correa de cuero café.', img: 'casio-cuero', w: 610, h: 728 },
  { id: 'seiko-acero', marca: 'Seiko', nombre: 'Acero con día y fecha', precio: '$219.900', modelo: 'seiko-azul',
    desc: 'Modelos de acero con brazalete, esfera blanca o azul y calendario de día y fecha. Precio de los modelos con etiqueta visible en la foto.', img: 'seiko-vitrina', w: 578, h: 700 },
  { id: 'curren-cuadrado', marca: 'Curren', nombre: 'Cuadrado dorado, correa blanca', precio: null, modelo: 'curren-cuadrado',
    desc: 'De los nuevos Curren en tienda: caja cuadrada dorada, esfera texturada con cristales y correa de silicona blanca.', img: 'curren-blanco', w: 538, h: 672 },
  { id: 'festina-vitrina', marca: 'Festina', nombre: 'Rectangulares y clásicos', precio: null,
    desc: 'Una mirada a la vitrina Festina: rectangulares dorados, clásicos de acero y modelos con brazalete.', img: 'vitrina-festina', w: 578, h: 500 },
];
const glb = id => `assets/3d/${id}.glb`;

/* ---------- hora de Santiago y agujas ---------- */
const fmt = new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
function horaSantiago() {
  const now = new Date(), p = Object.fromEntries(fmt.formatToParts(now).map(x => [x.type, x.value]));
  return { h: +p.hour % 24, m: +p.minute, s: +p.second + now.getMilliseconds() / 1000, txt: `${p.hour}:${p.minute}` };
}
/* Los modelos traen las agujas a las 10:09:35; se giran alrededor del eje de la esfera (Y) desde esa pose
   (la compresión Meshopt mueve el origen de cada aguja, por eso se rota también su posición). */
const POSE = { AgujaHora: (10 + 9 / 60 + 35 / 3600) / 12, AgujaMinuto: (9 + 35 / 60) / 60, Segundero: 35 / 60 };
function moverAgujas(model) {
  if (!model.userData.agujas) {
    model.userData.agujas = Object.keys(POSE).map(n => {
      const o = model.getObjectByName(n);
      return o && { o, n, p: o.position.clone(), q: o.quaternion.clone() };
    }).filter(Boolean);
  }
  const t = horaSantiago(), s = reduce ? Math.floor(t.s) : t.s;
  const f = { Segundero: s / 60, AgujaMinuto: (t.m + s / 60) / 60, AgujaHora: ((t.h % 12) + t.m / 60 + s / 3600) / 12 };
  for (const a of model.userData.agujas) {
    const d = -(f[a.n] - POSE[a.n]) * Math.PI * 2, c = Math.cos(d), sn = Math.sin(d);
    a.o.position.set(a.p.x * c + a.p.z * sn, a.p.y, -a.p.x * sn + a.p.z * c);
    const hy = Math.sin(d / 2), hw = Math.cos(d / 2), q = a.q;   // q = qY(d) · q0
    a.o.quaternion.set(hw * q.x + hy * q.z, hw * q.y + hy * q.w, hw * q.z - hy * q.x, hw * q.w - hy * q.y);
  }
}
let visorMod = null;
const cargarVisor = () => (visorMod ||= import('./visor3d.js'));
const ahorro = () => navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory < 3);

/* ---------- telón (una vez por visita) ---------- */
function telon() {
  const t = $('#telon'); let visto = false;
  try { visto = sessionStorage.getItem('elegant-telon') === '1'; sessionStorage.setItem('elegant-telon', '1'); } catch {}
  if (reduce || visto) { t.classList.add('no'); return 0; }
  document.body.classList.add('telon-on');
  const dur = celular ? 1500 : 1900;
  setTimeout(() => { t.classList.add('fuera'); document.body.classList.remove('telon-on'); setTimeout(() => t.classList.add('no'), 1100); }, dur);
  return dur;
}

/* ---------- titular letra a letra ---------- */
function titular(retraso) {
  const h = $('.titulo-letras'); if (!h) return;
  let k = 0;
  $$('.l1,.l2', h).forEach(linea => {
    linea.innerHTML = linea.textContent.split(/(\s+)/).map(w => /\s/.test(w) ? w :
      `<span style="display:inline-block;white-space:nowrap">${[...w].map(c => `<span class="c" aria-hidden="true" style="--d:${(retraso / 1000 + .1 + k++ * .035).toFixed(3)}">${esc(c)}</span>`).join('')}</span>`).join('');
  });
}

/* ---------- cabecera, menú, hilo y sección activa ---------- */
function cabecera() {
  const cab = $('#cab'), nav = $('#nav'), btn = $('#menuBtn'), hilo = $('#hilo');
  let y0 = scrollY, tick = false;
  const up = () => {
    tick = false; const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    cab.classList.toggle('solida', y > 30);
    if (y > 400 && y > y0 + 4 && !nav.classList.contains('abierto')) cab.classList.add('oculta');
    else if (y < y0 - 4 || y <= 400) cab.classList.remove('oculta');
    y0 = y; hilo.style.transform = `scaleX(${h > 0 ? Math.min(1, y / h).toFixed(4) : 0})`;
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(up); } }, { passive: true }); up();
  const cerrar = () => { nav.classList.remove('abierto'); btn.setAttribute('aria-expanded', false); btn.setAttribute('aria-label', 'Abrir menú'); };
  btn.addEventListener('click', () => {
    const abierto = nav.classList.toggle('abierto'); btn.setAttribute('aria-expanded', abierto);
    btn.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
  });
  nav.addEventListener('click', e => { if (e.target.closest('a')) cerrar(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) $$('a', nav).forEach(a => a.classList.toggle('activa', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('a', nav).forEach(a => { const s = $(a.getAttribute('href')); if (s) io.observe(s); });
}

function enlacesWa() { $$('[data-wa]').forEach(a => { a.href = waLink(a.dataset.wa); }); }

/* ---------- vitrina ---------- */
let estudioAbrir = null;
function vitrina() {
  const marcas = ['Todas', ...new Set(PRODUCTOS.map(p => p.marca))];
  $('#filtros').innerHTML = marcas.map((m, i) => `<button type="button" data-m="${esc(m)}" aria-pressed="${i === 0}">${esc(m)}</button>`).join('');
  $('#grilla').innerHTML = PRODUCTOS.map(p => `
    <article class="prod" data-m="${esc(p.marca)}">
      <button class="prod-foto" type="button" data-id="${p.id}" aria-label="Ver ${esc(p.nombre)} en grande">
        <img src="assets/img/${p.img}.webp" width="${p.w}" height="${p.h}" loading="lazy" alt="${esc(p.marca)}: ${esc(p.nombre)}">
        ${p.modelo ? '<span class="tag3d">En 3D</span>' : ''}
      </button>
      <div class="prod-txt">
        <p class="marca-p">${esc(p.marca)}</p>
        <h3>${esc(p.nombre)}</h3>
        <p class="precio">${p.precio ? esc(p.precio) : 'Consultar precio'}</p>
        <a class="btn btn-borde" href="${waLink(`Hola, quiero consultar por el ${p.marca} «${p.nombre}» que vi en su página.`)}">Consultar disponibilidad</a>
      </div>
    </article>`).join('');
  $('#filtros').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#filtros button').forEach(x => x.setAttribute('aria-pressed', x === b));
    $$('.prod').forEach(c => c.classList.toggle('oculto', b.dataset.m !== 'Todas' && c.dataset.m !== b.dataset.m));
  });
  const dlg = $('#vista');
  $('#grilla').addEventListener('click', e => {
    const b = e.target.closest('.prod-foto'); if (!b) return;
    const p = PRODUCTOS.find(x => x.id === b.dataset.id);
    if (e.target.closest('.tag3d') && p.modelo && estudioAbrir) { estudioAbrir(p.modelo); $('#estudio').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); return; }
    $('#vistaImg').src = `assets/img/${p.img}.webp`; $('#vistaImg').alt = `${p.marca}: ${p.nombre}`;
    $('#vistaMarca').textContent = p.marca; $('#vistaNombre').textContent = p.nombre; $('#vistaDesc').textContent = p.desc;
    $('#vistaPrecio').textContent = p.precio || 'Consultar precio';
    $('#vistaWa').href = waLink(`Hola, quiero consultar por el ${p.marca} «${p.nombre}» que vi en su página.`);
    dlg.showModal();
  });
  $('#vistaX').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
}

/* ---------- esfera decorativa de la portada ---------- */
function esfera() {
  let html = '<circle cx="100" cy="100" r="97"/><circle cx="100" cy="100" r="88"/>';
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * Math.PI * 2, h = i % 5 === 0, r1 = h ? 89 : 92, r2 = 96;
    html += `<line class="${h ? 'h' : ''}" x1="${(100 + r1 * Math.sin(a)).toFixed(2)}" y1="${(100 - r1 * Math.cos(a)).toFixed(2)}" x2="${(100 + r2 * Math.sin(a)).toFixed(2)}" y2="${(100 - r2 * Math.cos(a)).toFixed(2)}"/>`;
  }
  $('#dialMarcas').innerHTML = html;
  const seg = $('.dial-seg'), txt = $('#horaTxt'); let ultimo = '', on = true, raf = 0;
  const tick = () => {
    raf = 0; if (!on) return;
    const t = horaSantiago();
    seg.style.transform = `rotate(${(reduce ? Math.floor(t.s) : t.s) * 6}deg)`;
    if (t.txt !== ultimo) { txt.textContent = t.txt; ultimo = t.txt; }
    raf = requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) tick(); }).observe(seg);
  tick();
}

/* ---------- reloj 3D de la portada ---------- */
function portada3d() {
  const holder = $('#visor');
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return; io.disconnect();
    try {
      const { mountViewer, webglAvailable } = await cargarVisor();
      if (!webglAvailable()) return;
      const v = await mountViewer(holder, { src: glb('festina-clasico'), name: 'un Festina clásico dorado', lighting: 'calida', reduceMotion: reduce, autoRotateSpeed: .55, view: [.28, .55, .66], onFrame: moverAgujas });
      if (v) holder.classList.add('listo');
    } catch (err) { console.warn('Visor 3D no disponible', err); }
  }, { rootMargin: '200px' });
  io.observe(holder);
}

/* ---------- reloj protagonista guiado por el scroll ---------- */
function protagonista() {
  const s = $('#protagonista'); if (!s) return;
  const marcas = $$('[data-at]', s), caja = $('.protag-3d', s);
  let visor = null, ultimo = 0, luz = '';
  const montar = async opts => {
    const m = await cargarVisor(); if (!m.webglAvailable()) return null;
    const v = await m.mountViewer(caja, { src: glb('festina-burdeo'), name: 'el Festina bicolor burdeo', controlled: true, lighting: 'calida', onFrame: moverAgujas, view: [.3, .5, .62], ...opts });
    if (!v) return null;
    v.canvas.tabIndex = -1; v.canvas.removeAttribute('role'); v.canvas.removeAttribute('aria-label');
    requestAnimationFrame(() => s.classList.add('con-3d'));
    return v;
  };
  if (celular) {   // como en Orión: en el celular, una sola pantalla con el reloj girando solo
    s.classList.add('estatica'); marcas.forEach(m => m.classList.add('on'));
    if (reduce || ahorro()) return;
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      try {
        const v = await montar({ lite: true }); if (!v) return;
        let on = true, raf = 0; const t0 = performance.now();
        const giro = t => { v.setView((t - t0) / 1000 * .7, .5, 1); raf = on ? requestAnimationFrame(giro) : 0; };
        new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) raf = requestAnimationFrame(giro); }).observe(s);
      } catch (err) { console.warn('Protagonista: queda la imagen', err); }
    }, { rootMargin: '60% 0px' });
    io.observe(s); return;
  }
  const pintar = p => {
    ultimo = p;
    s.style.setProperty('--a', tramo(p, 0, .14).toFixed(3));
    s.style.setProperty('--z', (tramo(p, .14, .45) - tramo(p, .7, .95) * .6).toFixed(3));
    s.style.setProperty('--l', (tramo(p, .4, .6) - tramo(p, .85, 1) * .5).toFixed(3));
    marcas.forEach(m => m.classList.toggle('on', p >= +m.dataset.at));
    if (visor) {
      // gira dos vueltas, se acerca a la esfera, sube a mirarla desde arriba y se aleja para la ficha
      visor.setView(p * Math.PI * 2.4, .45 + tramo(p, .14, .45) * .35 - tramo(p, .7, .95) * .2, .9 + tramo(p, .14, .45) * .3 - tramo(p, .7, .95) * .25);
      const l = p > .42 && p < .85 ? 'neutra' : 'calida'; if (l !== luz) { luz = l; visor.setLighting(l); }
    }
  };
  onScrub(s, pintar);
  if (reduce || ahorro()) return;
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return; io.disconnect();
    try { visor = await montar({}); luz = ''; pintar(ultimo); } catch (err) { console.warn('Protagonista: queda la imagen', err); }
  }, { rootMargin: '120% 0px' });
  io.observe(s);
}

/* ---------- estudio 3D ---------- */
function estudio() {
  const escena = $('#estudioEscena'), caja = $('#estudio3d'), poster = $('#estudioPoster'), carga = $('#estudioCarga'), iniciar = $('#estudioIniciar'), herr = $('#estudioHerr');
  const nombre = $('#estudioNombre'), desc = $('#estudioDesc'), lista = $('#modelos');
  let actual = MODELOS[0].id, visor = null, montando = null;
  lista.innerHTML = MODELOS.map((m, i) => `<button type="button" role="radio" aria-checked="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-id="${m.id}" aria-label="${esc(m.nombre)}"><img src="assets/img/3d/${m.id}-mini.webp" width="240" height="240" alt="" loading="lazy"></button>`).join('');
  const ficha = id => { const m = MODELOS.find(x => x.id === id); nombre.textContent = m.nombre; desc.textContent = m.desc; poster.src = `assets/img/3d/${id}.webp`; poster.alt = `${m.nombre}, modelo 3D`; };
  ficha(actual);
  function abrir3d() {
    if (visor || montando) return montando;
    iniciar.hidden = true; carga.hidden = false;
    montando = (async () => {
      try {
        const m = await cargarVisor(); if (!m.webglAvailable()) throw new Error('sin WebGL');
        visor = await m.mountViewer(caja, { src: glb(actual), name: MODELOS.find(x => x.id === actual).nombre, lighting: 'calida', reduceMotion: reduce, autoRotateSpeed: .8, view: [.36, .62, .8], onFrame: moverAgujas, lite: celular });
        escena.classList.add('con-3d'); herr.hidden = false;
      } catch (err) { console.warn(err); iniciar.hidden = false; iniciar.textContent = 'El 3D no está disponible en este equipo'; iniciar.disabled = true; }
      carga.hidden = true;
    })();
    return montando;
  }
  async function elegir(id) {
    if (id === actual) return;
    actual = id; ficha(id);
    $$('button', lista).forEach(b => { const on = b.dataset.id === id; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
    if (montando) await montando;
    if (visor) { carga.hidden = false; escena.classList.remove('con-3d'); await visor.switchModel(glb(id)); escena.classList.add('con-3d'); carga.hidden = true; }
  }
  estudioAbrir = async id => { abrir3d(); await elegir(id); };
  iniciar.addEventListener('click', abrir3d);
  lista.addEventListener('click', e => { const b = e.target.closest('button'); if (b) elegir(b.dataset.id); });
  lista.addEventListener('keydown', e => {
    if (!/Arrow(Left|Right|Up|Down)/.test(e.key)) return; e.preventDefault();
    const i = MODELOS.findIndex(m => m.id === actual), d = /Right|Down/.test(e.key) ? 1 : -1, n = MODELOS[(i + d + MODELOS.length) % MODELOS.length].id;
    elegir(n); $(`[data-id="${n}"]`, lista).focus();
  });
  $$('[data-luz]', herr).forEach(b => b.addEventListener('click', () => { visor?.setLighting(b.dataset.luz); $$('[data-luz]', herr).forEach(x => x.setAttribute('aria-pressed', x === b)); }));
  $('#estudioGiro').addEventListener('click', e => { const on = visor?.autoRotate(e.currentTarget.getAttribute('aria-pressed') !== 'true'); e.currentTarget.setAttribute('aria-pressed', !!on); });
  $('#estudioCentro').addEventListener('click', () => visor?.reset());
  $('#estudioPantalla').addEventListener('click', async () => { try { document.fullscreenElement ? await document.exitFullscreen() : await escena.requestFullscreen(); } catch {} });
  // en escritorio, el estudio se abre solo al llegar a la sección
  // ?modelo=id (desde el catálogo): abre ese reloj en el estudio
  const pedido = new URLSearchParams(location.search).get('modelo');
  if (pedido && MODELOS.some(m => m.id === pedido)) { estudioAbrir(pedido); return; }
  if (!celular && !reduce && !ahorro()) {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); abrir3d(); } }, { rootMargin: '30% 0px' });
    io.observe(escena);
  }
}

/* ---------- mapa: se carga al pulsar (Google no carga hasta que se pide) ---------- */
function mapa() {
  $('#mapaBtn').addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.title = 'Mapa: Av. 5 de Abril 33, Maipú'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    f.src = 'https://www.google.com/maps?q=Av.+5+de+Abril+33,+Maip%C3%BA,+Chile&output=embed';
    $('#mapa').replaceChildren(f);
  });
}

/* ---------- capa de movimiento: polvo dorado, chispas, halo, botones magnéticos, inclinación ---------- */
function polvo() {
  const cv = $('.polvo'), ctx = cv?.getContext('2d'); if (!ctx || reduce) return;
  const N = celular ? 24 : 64; let W = 0, H = 0, run = false, raf = 0, parts = [];
  const tam = () => { const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
  const nueva = () => ({ x: Math.random() * W, y: Math.random() * H, r: .4 + Math.random() * 1.4, vy: -(.08 + Math.random() * .28), vx: (Math.random() - .5) * .12, a: Math.random() * 6.3, f: .6 + Math.random() * 1.6 });
  const punto = document.createElement('canvas'); punto.width = punto.height = 32;
  const pc = punto.getContext('2d'), g = pc.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,240,205,1)'); g.addColorStop(.35, 'rgba(226,193,128,.55)'); g.addColorStop(1, 'rgba(226,193,128,0)');
  pc.fillStyle = g; pc.fillRect(0, 0, 32, 32);
  tam(); parts = Array.from({ length: N }, nueva);
  const cuadro = t => {
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; if (p.y < -6) Object.assign(p, nueva(), { y: H + 6 });
      ctx.globalAlpha = (.35 + .65 * Math.abs(Math.sin(t / 1000 * p.f + p.a))) * .8;
      const s = p.r * 8; ctx.drawImage(punto, p.x - s / 2, p.y - s / 2, s, s);
    }
    raf = run ? requestAnimationFrame(cuadro) : 0;
  };
  const ir = v => { run = v && !document.hidden; if (run && !raf) raf = requestAnimationFrame(cuadro); };
  new IntersectionObserver(([e]) => ir(e.isIntersecting)).observe(cv);
  document.addEventListener('visibilitychange', () => ir(!document.hidden));
  addEventListener('resize', tam, { passive: true });
}
function chispas() {
  if (reduce) return;
  $$('[data-chispas]').forEach((sec, k) => {
    const n = Math.max(1, Math.round(+sec.dataset.chispas * (celular ? .5 : 1)));
    let seed = 17 + k * 31; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const box = document.createElement('div'); box.className = 'chispas'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = Array.from({ length: n }, () => `<i style="--x:${(4 + rnd() * 92).toFixed(1)}%;--y:${(6 + rnd() * 86).toFixed(1)}%;--s:${(.6 + rnd() * .9).toFixed(2)};--t:${(3 + rnd() * 4).toFixed(2)}s;--dl:${(rnd() * -6).toFixed(2)}s"></i>`).join('');
    sec.prepend(box);
  });
}
function cursor() {
  if (!fino || reduce) return;
  const d = document.createElement('div'); d.className = 'halo'; d.setAttribute('aria-hidden', 'true'); document.body.append(d);
  let x = -100, y = -100, tx = x, ty = y, raf = 0, on = false, iman = null, carta = null;
  const loop = () => { x = lerp(x, tx, .2); y = lerp(y, ty, .2); d.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; raf = Math.abs(x - tx) + Math.abs(y - ty) > .3 ? requestAnimationFrame(loop) : 0; };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    tx = e.clientX; ty = e.clientY; if (!on) { on = true; x = tx; y = ty; d.classList.add('on'); }
    const t = e.target.closest?.('a,button');
    d.classList.toggle('grande', !!t); d.classList.toggle('arrastre', !t && !!e.target.closest?.('canvas'));
    if (!raf) raf = requestAnimationFrame(loop);
    // botones magnéticos
    const b = e.target.closest?.('.btn,.wa-flot');
    if (iman && iman !== b) { iman.style.translate = ''; iman = null; }
    if (b && !b.closest('dialog')) { const r = b.getBoundingClientRect(); b.style.translate = `${((e.clientX - r.left - r.width / 2) * .2).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * .2).toFixed(1)}px`; iman = b; }
    // inclinación de las tarjetas de la vitrina
    const c = e.target.closest?.('.prod');
    if (carta && carta !== c) { carta.style.removeProperty('--rx'); carta.style.removeProperty('--ry'); carta.classList.remove('inclinada'); carta = null; }
    if (c && !e.target.closest('.btn')) {
      const r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      c.style.setProperty('--rx', ((.5 - py) * 6).toFixed(2) + 'deg'); c.style.setProperty('--ry', ((px - .5) * 6).toFixed(2) + 'deg'); c.classList.add('inclinada'); carta = c;
    }
  }, { passive: true });
  document.addEventListener('pointerleave', () => { on = false; d.classList.remove('on'); });
}

/* ---------- inicio ---------- */
document.documentElement.classList.remove('sin-js');
const retraso = telon();
titular(retraso);
vitrina(); enlacesWa(); cabecera(); escenas(); montarCarro();
esfera(); mapa(); estudio();
// los modelos 3D se cargan cuando termina el telón, para que la entrada no se trabe en equipos lentos
setTimeout(() => { portada3d(); protagonista(); }, retraso ? retraso + 900 : 0);
chispas(); polvo(); cursor();
