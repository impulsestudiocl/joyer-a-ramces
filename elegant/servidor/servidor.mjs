// Relojería Elegant · servidor del sitio y cobro con Webpay Plus (Transbank, API REST v1.2).
// Sin dependencias: Node 18 o superior.  Uso:  node servidor/servidor.mjs
//
// Variables de entorno:
//   PORT               puerto (por defecto 8080)
//   PUBLIC_URL         dirección pública del sitio, p. ej. https://www.relojeriaelegant.cl (para la URL de retorno)
//   TBK_ENV            "integracion" (por defecto) o "produccion"
//   TBK_COMMERCE_CODE  código de comercio Webpay Plus (en integración se usa el de pruebas de Transbank)
//   TBK_API_KEY        llave secreta (en integración se usa la pública de pruebas de Transbank)
//
// Flujo: el carro hace POST /api/webpay/crear → se validan precios contra assets/catalogo.json → Transbank
// devuelve token + url → el navegador envía token_ws a esa url → el cliente paga → Transbank vuelve a
// /api/webpay/retorno (GET o POST) → se confirma (commit) la transacción → redirección a pago.html con el resultado.
import http from 'node:http';
import { readFile, writeFile, stat } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PEDIDOS = path.join(RAIZ, 'servidor', 'pedidos.json');
const PORT = +process.env.PORT || 8080;
const PRODUCCION = process.env.TBK_ENV === 'produccion';
const TBK = {
  base: PRODUCCION ? 'https://webpay3g.transbank.cl' : 'https://webpay3gint.transbank.cl',
  // Credenciales públicas de integración publicadas por Transbank (solo sirven en su ambiente de pruebas)
  codigo: process.env.TBK_COMMERCE_CODE || (PRODUCCION ? '' : '597055555532'),
  llave: process.env.TBK_API_KEY || (PRODUCCION ? '' : '579B532A7440BB0C9079DED94D31EA1615BACEB56610332264630D42D0A36B1C'),
};
if (PRODUCCION && (!TBK.codigo || !TBK.llave)) { console.error('Faltan TBK_COMMERCE_CODE y TBK_API_KEY para producción.'); process.exit(1); }
const API = `${TBK.base}/rswebpaytransaction/api/webpay/v1.2/transactions`;
const MAX_POR_ITEM = 5;

const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.txt': 'text/plain; charset=utf-8' };
const PRIVADO = /^\/(servidor|fuentes)(\/|$)/;

/* ---------------- pedidos (archivo JSON; en un servidor grande conviene una base de datos) ---------------- */
let cola = Promise.resolve();
const leerPedidos = async () => { try { return JSON.parse(await readFile(PEDIDOS, 'utf8')); } catch { return {}; } };
const guardarPedido = (orden, cambios) => (cola = cola.then(async () => {
  const todos = await leerPedidos(); todos[orden] = { ...todos[orden], ...cambios, actualizado: new Date().toISOString() };
  await writeFile(PEDIDOS, JSON.stringify(todos, null, 2)); return todos[orden];
}));

/* ---------------- Transbank ---------------- */
async function tbk(metodo, url, cuerpo) {
  const r = await fetch(url, {
    method: metodo,
    headers: { 'Tbk-Api-Key-Id': TBK.codigo, 'Tbk-Api-Key-Secret': TBK.llave, 'Content-Type': 'application/json' },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const txt = await r.text(); let j; try { j = JSON.parse(txt); } catch { j = { texto: txt }; }
  if (!r.ok) throw Object.assign(new Error(j.error_message || `Transbank respondió ${r.status}`), { tbk: j, status: r.status });
  return j;
}

/* ---------------- utilidades HTTP ---------------- */
const enviar = (res, status, cuerpo, tipo = 'application/json; charset=utf-8') => {
  res.writeHead(status, { 'Content-Type': tipo, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo));
};
const redirigir = (res, url) => { res.writeHead(303, { Location: url, 'Cache-Control': 'no-store' }); res.end(); };
const leerCuerpo = req => new Promise((ok, mal) => {
  let d = ''; req.on('data', c => { d += c; if (d.length > 2e4) { mal(new Error('Cuerpo muy grande')); req.destroy(); } });
  req.on('end', () => ok(d)); req.on('error', mal);
});
const urlPublica = req => (process.env.PUBLIC_URL || `http://${req.headers.host}`).replace(/\/$/, '');
const texto = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

/* ---------------- API ---------------- */
async function crear(req, res) {
  let datos; try { datos = JSON.parse(await leerCuerpo(req)); } catch { return enviar(res, 400, { error: 'Solicitud inválida.' }); }
  const catalogo = JSON.parse(await readFile(path.join(RAIZ, 'assets', 'catalogo.json'), 'utf8'));
  const items = [];
  for (const it of Array.isArray(datos.items) ? datos.items.slice(0, 30) : []) {
    const p = catalogo.find(x => x.id === it?.id), cant = Math.floor(+it?.cant);
    if (!p || !p.precio || !(cant >= 1 && cant <= MAX_POR_ITEM)) continue;   // sin precio publicado = no se vende en línea
    items.push({ id: p.id, marca: p.marca, nombre: p.nombre, precio: p.precio, cant });
  }
  if (!items.length) return enviar(res, 400, { error: 'Tu carro no tiene relojes disponibles para compra en línea.' });
  const c = datos.cliente || {};
  const cliente = { nombre: texto(c.nombre, 80), correo: texto(c.correo, 120), telefono: texto(c.telefono, 20), entrega: c.entrega === 'despacho' ? 'despacho' : 'retiro' };
  if (!cliente.nombre || !/^\S+@\S+\.\S+$/.test(cliente.correo) || cliente.telefono.replace(/\D/g, '').length < 8) return enviar(res, 400, { error: 'Revisa tu nombre, correo y teléfono.' });
  const total = items.reduce((s, x) => s + x.precio * x.cant, 0);
  const orden = ('EL' + Date.now().toString(36) + randomBytes(3).toString('hex')).toUpperCase().slice(0, 26);
  const sesion = randomBytes(12).toString('hex');
  try {
    const t = await tbk('POST', API, { buy_order: orden, session_id: sesion, amount: total, return_url: `${urlPublica(req)}/api/webpay/retorno` });
    await guardarPedido(orden, { orden, sesion, items, total, cliente, estado: 'creado', token: t.token, creado: new Date().toISOString() });
    console.log(`[webpay] orden ${orden} creada por ${total}`);
    enviar(res, 200, { url: t.url, token: t.token, orden });
  } catch (e) {
    console.error('[webpay] error al crear', e.status, e.tbk || e.message);
    enviar(res, 502, { error: 'No pudimos conectar con Webpay. Inténtalo en unos minutos o envíanos el pedido por WhatsApp.' });
  }
}

async function retorno(req, res, url) {
  const p = req.method === 'POST' ? new URLSearchParams(await leerCuerpo(req)) : url.searchParams;
  const token = p.get('token_ws'), tbkToken = p.get('TBK_TOKEN'), ordenTbk = p.get('TBK_ORDEN_COMPRA');
  const destino = q => redirigir(res, `${urlPublica(req)}/pago.html?${new URLSearchParams(q)}`);
  if (!token) {
    // sin token_ws: el cliente anuló en el formulario de pago (TBK_TOKEN) o se agotó el tiempo (solo TBK_ORDEN_COMPRA)
    const estado = tbkToken ? 'anulado' : 'tiempo';
    if (ordenTbk) await guardarPedido(ordenTbk, { estado });
    return destino({ estado, orden: ordenTbk || '' });
  }
  const pedidos = await leerPedidos();
  const pedido = Object.values(pedidos).find(x => x.token === token);
  if (pedido?.estado === 'pagado' || pedido?.estado === 'rechazado') return destino(resumen(pedido));   // recarga del retorno
  try {
    const r = await tbk('PUT', `${API}/${encodeURIComponent(token)}`);
    const ok = r.response_code === 0 && r.status === 'AUTHORIZED' && pedido && r.amount === pedido.total && r.buy_order === pedido.orden;
    const guardado = await guardarPedido(r.buy_order, { estado: ok ? 'pagado' : 'rechazado', webpay: r });
    console.log(`[webpay] orden ${r.buy_order}: ${ok ? 'PAGADA' : 'rechazada'} (code ${r.response_code}, ${r.status})`);
    destino(resumen(guardado));
  } catch (e) {
    console.error('[webpay] error al confirmar', e.status, e.tbk || e.message);
    destino({ estado: 'error', orden: pedido?.orden || '' });
  }
}

function resumen(p) {
  const w = p.webpay || {};
  const q = { estado: p.estado === 'pagado' ? 'aprobado' : 'rechazado', orden: p.orden };
  if (p.estado === 'pagado') Object.assign(q, {
    monto: w.amount, auth: w.authorization_code || '', fecha: w.transaction_date || '', tipo: w.payment_type_code || '',
    cuotas: w.installments_number || 0, tarjeta: w.card_detail?.card_number || '',
    detalle: p.items.map(x => `${x.cant} × ${x.marca} ${x.nombre}`).join('; ').slice(0, 300),
  });
  return q;
}

/* ---------------- archivos del sitio ---------------- */
async function estatico(req, res, url) {
  let ruta = decodeURIComponent(url.pathname);
  if (PRIVADO.test(ruta)) return enviar(res, 404, 'No encontrado', 'text/plain; charset=utf-8');
  if (ruta.endsWith('/')) ruta += 'index.html';
  const archivo = path.join(RAIZ, path.normalize(ruta));
  if (!archivo.startsWith(RAIZ + path.sep)) return enviar(res, 403, 'Prohibido', 'text/plain; charset=utf-8');
  try {
    if (!(await stat(archivo)).isFile()) throw 0;
    const tipo = TIPOS[path.extname(archivo).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': tipo, 'Cache-Control': /\.(webp|woff2|glb)$/.test(archivo) ? 'public, max-age=604800' : 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : await readFile(archivo));
  } catch { enviar(res, 404, 'No encontrado', 'text/plain; charset=utf-8'); }
}

const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/api/webpay/crear' && req.method === 'POST') return await crear(req, res);
    if (url.pathname === '/api/webpay/retorno' && (req.method === 'GET' || req.method === 'POST')) return await retorno(req, res, url);
    if (url.pathname.startsWith('/api/')) return enviar(res, 404, { error: 'No encontrado' });
    if (req.method === 'GET' || req.method === 'HEAD') return await estatico(req, res, url);
    enviar(res, 405, { error: 'Método no permitido' });
  } catch (e) { console.error(e); if (!res.headersSent) enviar(res, 500, { error: 'Error interno' }); }
});
servidor.listen(PORT, () => console.log(`Elegant en http://localhost:${PORT} · Webpay ${PRODUCCION ? 'PRODUCCIÓN' : 'integración (pruebas)'}`));
