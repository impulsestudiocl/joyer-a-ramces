/* Relojería y Joyería Elegant · comportamiento de la página (sin dependencias; el visor 3D se carga bajo demanda). */
const WA = '56948482156';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const waLink = txt => `https://wa.me/${WA}?text=${encodeURIComponent(txt)}`;

/* Vitrina: fotos y precios tal como aparecen en el Instagram de la tienda (precio null = no publicado). */
const PRODUCTOS = [
  { id: 'festina-dorado', marca: 'Festina', nombre: 'Clásico dorado, esfera blanca', precio: null,
    desc: 'Caja y brazalete dorados, índices de bastón, números 12 y 6 y fecha a las 3. Es el reloj que inspiró nuestro modelo 3D.', img: 'festina-dorado', w: 579, h: 724 },
  { id: 'festina-burdeo', marca: 'Festina', nombre: 'Bicolor, esfera burdeo con cristales', precio: null,
    desc: 'Brazalete de acero y tono oro rosa, bisel graduado, fecha y resistencia al agua de 10 bar.', img: 'festina-burdeo', w: 680, h: 850 },
  { id: 'festina-ella', marca: 'Festina', nombre: 'Para ella: cristales o correa beige', precio: '$112.900 y $126.900',
    desc: 'A la izquierda, esfera negra con números romanos y bisel de cristales ($112.900). A la derecha, dorado minimalista con correa beige ($126.900).', img: 'festina-mujer', w: 701, h: 778 },
  { id: 'casio-cuero', marca: 'Casio', nombre: 'Mujer, correa de cuero café', precio: '$52.900',
    desc: 'Caja tono oro rosa, esfera clara con índices finos y correa de cuero café.', img: 'casio-cuero', w: 610, h: 728 },
  { id: 'seiko-acero', marca: 'Seiko', nombre: 'Acero con día y fecha', precio: '$219.900',
    desc: 'Modelos de acero con brazalete, esfera blanca o azul y calendario de día y fecha. Precio de los modelos con etiqueta visible en la foto.', img: 'seiko-vitrina', w: 578, h: 700 },
  { id: 'curren-cuadrado', marca: 'Curren', nombre: 'Cuadrado dorado, correa blanca', precio: null,
    desc: 'De los nuevos Curren en tienda: caja cuadrada dorada, esfera texturada con cristales y correa de silicona blanca.', img: 'curren-blanco', w: 538, h: 672 },
  { id: 'festina-vitrina', marca: 'Festina', nombre: 'Rectangulares y clásicos', precio: null,
    desc: 'Una mirada a la vitrina Festina: rectangulares dorados, clásicos de acero y modelos con brazalete.', img: 'vitrina-festina', w: 578, h: 500 },
];

function vitrina() {
  const marcas = ['Todas', ...new Set(PRODUCTOS.map(p => p.marca))];
  $('#filtros').innerHTML = marcas.map((m, i) => `<button type="button" data-m="${esc(m)}" aria-pressed="${i === 0}">${esc(m)}</button>`).join('');
  $('#grilla').innerHTML = PRODUCTOS.map(p => `
    <article class="prod" data-m="${esc(p.marca)}">
      <button class="prod-foto" type="button" data-id="${p.id}" aria-label="Ver ${esc(p.nombre)} en grande">
        <img src="assets/img/${p.img}.webp" width="${p.w}" height="${p.h}" loading="lazy" alt="${esc(p.marca)}: ${esc(p.nombre)}">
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
    $('#filtros').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    document.querySelectorAll('.prod').forEach(c => c.classList.toggle('oculto', b.dataset.m !== 'Todas' && c.dataset.m !== b.dataset.m));
  });
  const dlg = $('#vista');
  $('#grilla').addEventListener('click', e => {
    const b = e.target.closest('.prod-foto'); if (!b) return;
    const p = PRODUCTOS.find(x => x.id === b.dataset.id);
    $('#vistaImg').src = `assets/img/${p.img}.webp`; $('#vistaImg').alt = `${p.marca}: ${p.nombre}`;
    $('#vistaMarca').textContent = p.marca; $('#vistaNombre').textContent = p.nombre; $('#vistaDesc').textContent = p.desc;
    $('#vistaPrecio').textContent = p.precio || 'Consultar precio';
    $('#vistaWa').href = waLink(`Hola, quiero consultar por el ${p.marca} «${p.nombre}» que vi en su página.`);
    dlg.showModal();
  });
  $('#vistaX').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
}

/* Enlaces de WhatsApp con mensaje listo */
function enlacesWa() {
  document.querySelectorAll('[data-wa]').forEach(a => { a.href = waLink(a.dataset.wa); });
}

/* Telón: una vez por visita */
function telon() {
  const t = $('#telon'); let visto = false;
  try { visto = sessionStorage.getItem('elegant-telon') === '1'; sessionStorage.setItem('elegant-telon', '1'); } catch {}
  if (reduce || visto) { t.classList.add('no'); return; }
  setTimeout(() => { t.classList.add('fuera'); setTimeout(() => t.classList.add('no'), 1100); }, 1500);
}

function cabecera() {
  const cab = $('#cab'), nav = $('#nav'), btn = $('#menuBtn');
  const on = () => cab.classList.toggle('solida', scrollY > 30);
  addEventListener('scroll', on, { passive: true }); on();
  btn.addEventListener('click', () => {
    const abierto = nav.classList.toggle('abierto'); btn.setAttribute('aria-expanded', abierto);
    btn.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
  });
  nav.addEventListener('click', e => { if (e.target.closest('a')) { nav.classList.remove('abierto'); btn.setAttribute('aria-expanded', false); } });
}

function apariciones() {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal').forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 70}ms`; io.observe(el); });
}

/* Hora de Santiago (la tienda está en Maipú) */
const fmt = new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
function horaSantiago() {
  const now = new Date(), p = Object.fromEntries(fmt.formatToParts(now).map(x => [x.type, x.value]));
  const h = +p.hour % 24, m = +p.minute, s = +p.second + now.getMilliseconds() / 1000;
  return { h, m, s, txt: `${p.hour}:${p.minute}` };
}

/* Esfera decorativa alrededor del reloj: 60 marcas y un segundero que barre con la hora real */
function esfera() {
  const svg = $('#dialMarcas');
  let html = '<circle cx="100" cy="100" r="97"/><circle cx="100" cy="100" r="88"/>';
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * Math.PI * 2, h = i % 5 === 0, r1 = h ? 89 : 92, r2 = 96;
    html += `<line class="${h ? 'h' : ''}" x1="${(100 + r1 * Math.sin(a)).toFixed(2)}" y1="${(100 - r1 * Math.cos(a)).toFixed(2)}" x2="${(100 + r2 * Math.sin(a)).toFixed(2)}" y2="${(100 - r2 * Math.cos(a)).toFixed(2)}"/>`;
  }
  svg.innerHTML = html;
  const seg = document.querySelector('.dial-seg'), txt = $('#horaTxt');
  let ultimo = '';
  const tick = () => {
    const t = horaSantiago();
    seg.style.transform = `rotate(${(reduce ? Math.floor(t.s) : t.s) * 6}deg)`;
    if (t.txt !== ultimo) { txt.textContent = t.txt; ultimo = t.txt; }
    requestAnimationFrame(tick);
  };
  tick();
}

/* Reloj 3D: las agujas se mueven a la hora de Santiago.
   El modelo trae las agujas a las 10:09:35; se rotan alrededor del eje de la esfera (Y) desde esa pose. */
const POSE = { AgujaHora: (10 + 9 / 60 + 35 / 3600) / 12, AgujaMinuto: (9 + 35 / 60) / 60, Segundero: 35 / 60 };
function moverAgujas(model) {
  if (!model.userData.agujas) {
    model.userData.agujas = Object.keys(POSE).map(n => {
      const o = model.getObjectByName(n);
      return o && { o, n, p: o.position.clone(), q: o.quaternion.clone() };
    }).filter(Boolean);
  }
  const t = horaSantiago();
  const s = reduce ? Math.floor(t.s) : t.s;
  const f = { Segundero: s / 60, AgujaMinuto: (t.m + s / 60) / 60, AgujaHora: ((t.h % 12) + t.m / 60 + s / 3600) / 12 };
  for (const a of model.userData.agujas) {
    const d = -(f[a.n] - POSE[a.n]) * Math.PI * 2, c = Math.cos(d), sn = Math.sin(d);
    a.o.position.set(a.p.x * c + a.p.z * sn, a.p.y, -a.p.x * sn + a.p.z * c);
    // q = qY(d) · q0
    const hy = Math.sin(d / 2), hw = Math.cos(d / 2), q = a.q;
    a.o.quaternion.set(hw * q.x + hy * q.z, hw * q.y + hy * q.w, hw * q.z - hy * q.x, hw * q.w - hy * q.y);
  }
}

function visor3d() {
  const holder = $('#visor');
  const cargar = async () => {
    try {
      const { mountViewer, webglAvailable } = await import('./visor3d.js');
      if (!webglAvailable()) return;
      const v = await mountViewer(holder, {
        src: 'assets/3d/reloj.glb', name: 'un reloj dorado', lighting: 'calida', reduceMotion: reduce,
        autoRotateSpeed: .55, view: [.28, .55, .66], onFrame: moverAgujas
      });
      if (v) holder.classList.add('listo');
    } catch (e) { console.warn('Visor 3D no disponible', e); }
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); cargar(); } }, { rootMargin: '200px' });
    io.observe(holder);
  } else cargar();
}

document.documentElement.classList.remove('sin-js');
telon(); cabecera(); vitrina(); enlacesWa(); apariciones(); esfera(); visor3d();
