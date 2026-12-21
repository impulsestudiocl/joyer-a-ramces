/* Relojería Elegant · carro de compras y pago con Webpay Plus.
   El carro vive en localStorage. Al pagar, el servidor de cobro (servidor/servidor.mjs) valida los precios
   contra assets/catalogo.json, crea la transacción en Transbank y devuelve la URL y el token de Webpay. */
const WA = '56948482156';
const CLAVE = 'elegant-carro';
const MAX = 5;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const clp = n => '$' + Math.round(n).toLocaleString('es-CL');
export const waLink = txt => `https://wa.me/${WA}?text=${encodeURIComponent(txt)}`;

let catalogo = null;
export async function cargarCatalogo() {
  if (!catalogo) catalogo = fetch('assets/catalogo.json').then(r => r.json());
  return catalogo;
}

function leer() {
  try { return (JSON.parse(localStorage.getItem(CLAVE)) || []).filter(x => x && x.id && x.cant > 0); } catch { return []; }
}
function guardar(lineas) {
  try { localStorage.setItem(CLAVE, JSON.stringify(lineas)); } catch { /* modo privado */ }
  document.dispatchEvent(new CustomEvent('carro'));
}
export const lineas = () => leer();
export const cantidad = () => leer().reduce((s, x) => s + x.cant, 0);
export function vaciar() { guardar([]); }
export function agregar(id, n = 1) {
  const l = leer(), x = l.find(y => y.id === id);
  if (x) x.cant = Math.min(MAX, x.cant + n); else l.push({ id, cant: Math.min(MAX, n) });
  guardar(l);
}
function fijar(id, cant) {
  guardar(cant > 0 ? leer().map(x => x.id === id ? { ...x, cant: Math.min(MAX, cant) } : x) : leer().filter(x => x.id !== id));
}

/* ---------- interfaz: botón de la cabecera + panel lateral ---------- */
const HTML = `
<dialog class="carro" id="carro" aria-labelledby="carroTit">
  <div class="carro-cab">
    <h2 id="carroTit">Tu carro</h2>
    <button class="carro-x" type="button" id="carroX" aria-label="Cerrar el carro">×</button>
  </div>
  <div class="carro-cuerpo" id="carroCuerpo"></div>
</dialog>
<p class="sr-only" aria-live="polite" id="carroAviso"></p>
<div class="toast" id="toast" role="status" hidden></div>`;

let dlg, cuerpo, paso = 'lista';

export function montarCarro() {
  document.body.insertAdjacentHTML('beforeend', HTML);
  dlg = $('#carro'); cuerpo = $('#carroCuerpo');
  $('#carroX').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { paso = 'lista'; });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-carro-abrir]'); if (b) { e.preventDefault(); abrir(); }
  });
  cuerpo.addEventListener('click', alClic);
  cuerpo.addEventListener('submit', pagar);
  document.addEventListener('carro', () => { contador(); if (dlg.open) pintar(); });
  contador();
}

export function abrir() { paso = 'lista'; pintar(); dlg.showModal(); }

function contador() {
  const n = cantidad();
  document.querySelectorAll('[data-carro-n]').forEach(el => { el.textContent = n; el.hidden = n === 0; });
  document.querySelectorAll('[data-carro-abrir]').forEach(b => b.setAttribute('aria-label', n ? `Abrir el carro, ${n} ${n === 1 ? 'reloj' : 'relojes'}` : 'Abrir el carro, vacío'));
}

let toastT;
export function avisar(txt) {
  $('#carroAviso').textContent = txt;
  const t = $('#toast'); t.textContent = txt; t.hidden = false; t.classList.remove('sale');
  clearTimeout(toastT); toastT = setTimeout(() => { t.classList.add('sale'); setTimeout(() => { t.hidden = true; }, 300); }, 2600);
}

async function detalle() {
  const cat = await cargarCatalogo();
  const l = leer().map(x => ({ ...x, p: cat.find(p => p.id === x.id) })).filter(x => x.p && x.p.precio);
  return { l, total: l.reduce((s, x) => s + x.p.precio * x.cant, 0) };
}

async function pintar() {
  const { l, total } = await detalle();
  if (!l.length) {
    cuerpo.innerHTML = `<div class="carro-vacio"><p>Tu carro está vacío.</p><a class="btn btn-oro" href="catalogo.html">Ver el catálogo</a></div>`;
    return;
  }
  const filas = l.map(x => `
    <li class="carro-linea">
      <img src="assets/img/${x.p.img}.webp" width="72" height="90" alt="">
      <div><p class="marca-p">${esc(x.p.marca)}</p><b>${esc(x.p.nombre)}</b><span>${clp(x.p.precio)}</span></div>
      <div class="cant" role="group" aria-label="Cantidad de ${esc(x.p.nombre)}">
        <button type="button" data-menos="${x.id}" aria-label="Quitar uno">−</button><output>${x.cant}</output><button type="button" data-mas="${x.id}" aria-label="Agregar uno" ${x.cant >= MAX ? 'disabled' : ''}>+</button>
      </div>
    </li>`).join('');
  const resumen = `<div class="carro-total"><span>Total</span><b>${clp(total)}</b></div>`;
  if (paso === 'lista') {
    cuerpo.innerHTML = `<ul class="carro-lista">${filas}</ul>${resumen}
      <p class="carro-nota">Retiro en tienda (Maipú) o despacho a coordinar por WhatsApp. Precios publicados por la tienda; se confirman al pagar.</p>
      <button class="btn btn-oro carro-sig" type="button" data-paso="datos">Continuar al pago</button>`;
  } else {
    cuerpo.innerHTML = `<ul class="carro-lista compacta">${filas}</ul>${resumen}
      <form class="carro-form" id="carroForm" novalidate>
        <label>Nombre y apellido<input name="nombre" autocomplete="name" required maxlength="80"></label>
        <label>Correo<input name="correo" type="email" autocomplete="email" required maxlength="120"></label>
        <label>Teléfono<input name="telefono" type="tel" autocomplete="tel" inputmode="tel" required maxlength="20" placeholder="+56 9"></label>
        <fieldset><legend>Entrega</legend>
          <label class="radio"><input type="radio" name="entrega" value="retiro" checked> Retiro en tienda, Av. 5 de Abril 33, local 1901</label>
          <label class="radio"><input type="radio" name="entrega" value="despacho"> Despacho (lo coordinamos por WhatsApp)</label>
        </fieldset>
        <p class="carro-error" id="carroError" role="alert" hidden></p>
        <button class="btn btn-oro btn-webpay" type="submit"><span>Pagar ${clp(total)} con</span> <b class="webpay-logo">Webpay</b></button>
        <p class="carro-nota">Serás redirigido a Webpay Plus de Transbank para pagar con débito, crédito o prepago. Elegant no ve ni guarda los datos de tu tarjeta.</p>
        <button class="btn-link" type="button" data-paso="lista">Volver al carro</button>
        <a class="btn-link" id="carroWa" href="#">Prefiero enviar el pedido por WhatsApp</a>
      </form>`;
    $('#carroWa', cuerpo).href = waLink('Hola, quiero comprar:\n' + l.map(x => `• ${x.cant} × ${x.p.marca} ${x.p.nombre} (${clp(x.p.precio)})`).join('\n') + `\nTotal: ${clp(total)}`);
    $('input[name=nombre]', cuerpo).focus();
  }
}

function alClic(e) {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.mas) { const x = leer().find(y => y.id === b.dataset.mas); fijar(b.dataset.mas, (x?.cant || 0) + 1); }
  else if (b.dataset.menos) { const x = leer().find(y => y.id === b.dataset.menos); fijar(b.dataset.menos, (x?.cant || 1) - 1); }
  else if (b.dataset.paso) { paso = b.dataset.paso; pintar(); }
}

async function pagar(e) {
  e.preventDefault();
  const f = e.target, err = $('#carroError'), btn = $('button[type=submit]', f);
  const datos = Object.fromEntries(new FormData(f));
  const malo = !datos.nombre.trim() ? 'nombre' : !/^\S+@\S+\.\S+$/.test(datos.correo) ? 'correo' : datos.telefono.replace(/\D/g, '').length < 8 ? 'telefono' : '';
  if (malo) {
    err.textContent = { nombre: 'Escribe tu nombre.', correo: 'Revisa tu correo.', telefono: 'Revisa tu teléfono.' }[malo];
    err.hidden = false; f.elements[malo].focus(); f.elements[malo].setAttribute('aria-invalid', 'true'); return;
  }
  err.hidden = true; btn.disabled = true; btn.classList.add('cargando');
  try {
    const r = await fetch('api/webpay/crear', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: leer(), cliente: datos }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.url || !j.token) throw Object.assign(new Error(j.error || 'sin-servidor'), { status: r.status });
    // Webpay Plus: se envía el token por POST a la URL que devolvió Transbank
    const form = document.createElement('form');
    form.method = 'POST'; form.action = j.url;
    form.innerHTML = `<input type="hidden" name="token_ws" value="${esc(j.token)}">`;
    document.body.append(form); form.submit();
  } catch (ex) {
    btn.disabled = false; btn.classList.remove('cargando');
    err.textContent = ex.message && ex.message !== 'sin-servidor' && ex.status !== 404
      ? ex.message
      : 'El pago en línea se activa cuando el sitio se publica con su servidor de cobro. Mientras tanto puedes enviarnos el pedido por WhatsApp.';
    err.hidden = false;
  }
}
