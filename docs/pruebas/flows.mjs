import { chromium } from '/tmp/tools/node_modules/playwright-core/index.mjs';
const B = 'http://127.0.0.1:8765/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const log = []; const ok = (n, c, x = '') => { log.push(`${c ? 'OK ' : 'FALLA'} ${n} ${x}`) };
const errs = [];
async function ctxFor(w, mobile) {
  const c = await b.newContext({ viewport: { width: w, height: 850 }, isMobile: mobile, hasTouch: mobile });
  await c.route(/joyeriaramces\.cl|google\./, r => r.abort());
  await c.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return {} } });
  return c;
}
const watch = p => { p.on('pageerror', e => errs.push(p.url() + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) errs.push(p.url() + ' ' + m.text()) }) };
// --- escritorio
let c = await ctxFor(1366, false); let p = await c.newPage(); watch(p);
await p.goto(B, { waitUntil: 'networkidle' });
ok('contador total portada', (await p.textContent('[data-count=total]')).trim() === '257');
ok('contador 3D portada', (await p.textContent('[data-count="3d"]')).trim() === '7');
ok('carrusel destacados', await p.locator('[data-rail-fill=destacados] .card').count() >= 10);
// búsqueda
await p.keyboard.press('/'); await p.waitForTimeout(300); await p.keyboard.type('zafiro'); await p.waitForTimeout(600);
const n = await p.locator('#searchResults .sr-item').count(); ok('búsqueda instantánea «zafiro»', n > 0, n + ' resultados');
await p.keyboard.press('Escape');
// mega menú
await p.click('#megaToggle'); await p.waitForTimeout(600); ok('mega menú abre', await p.locator('#mega.open').count() === 1); await p.keyboard.press('Escape');
// regalo
await p.click('.hero-ctas [data-open-gift]'); await p.waitForSelector('#giftBody .gift-step');
await p.click('label.choice:has-text("Aniversario")'); await p.waitForTimeout(600);
await p.click('label.choice:has-text("Mi pareja")'); await p.waitForTimeout(600);
await p.click('label.choice:has-text("Anillo")'); await p.click('[data-next]'); await p.waitForTimeout(200);
await p.click('label.choice:has-text("Oro")'); await p.waitForTimeout(600);
await p.click('[data-next]'); await p.waitForTimeout(200);
await p.click('[data-next]'); await p.waitForTimeout(200); await p.click('label.choice:has-text("Prefiero no decir")'); await p.waitForTimeout(700);
const gr = await p.locator('.gift-results .card').count(); ok('asistente de regalos recomienda piezas reales', gr > 0, gr + ' sugerencias');
const allOro = await p.$$eval('.gift-results .card .card-meta', es => es.every(e => /Anillos · Oro/.test(e.textContent))); ok('sugerencias respetan tipo y metal', allOro);
await p.click('[data-send]'); const wa1 = await p.evaluate(() => window.__opened.at(-1) || ''); ok('regalo → WhatsApp', /wa\.me\/56927793657/.test(wa1) && /Aniversario/.test(decodeURIComponent(wa1)));
await p.keyboard.press('Escape'); await p.waitForTimeout(600);
// catálogo y filtros
await p.goto(B + 'catalogo/?cat=Aros&metal=Oro', { waitUntil: 'networkidle' });
const info = await p.textContent('#resultsInfo'); ok('filtros desde URL', /de \d+ joyas/.test(info), info.trim());
const metas = await p.$$eval('#grid .card-meta', es => es.map(e => e.textContent)); ok('filtro Aros+Oro correcto', metas.length && metas.every(m => /^Aros · Oro/.test(m)), metas.length + ' tarjetas');
await p.goto(B + 'catalogo/', { waitUntil: 'networkidle' });
ok('catálogo 24 iniciales', await p.locator('#grid .card').count() === 24);
await p.click('#loadMore button'); await p.waitForTimeout(300); ok('cargar más', await p.locator('#grid .card').count() >= 48);
await p.fill('#q', 'qwxyz'); await p.waitForTimeout(600); ok('sin resultados muestra alternativas', await p.locator('.no-results').count() === 1);
await p.fill('#q', 'cruz'); await p.waitForTimeout(600); ok('búsqueda en catálogo «cruz»', await p.locator('#grid .card').count() > 0, String(await p.locator('#grid .card').count()));
ok('orden por precio oculto sin precios', await p.locator('#orden option[value=precio-asc]').count() === 0);
// favoritos + comparar
await p.fill('#q', ''); await p.waitForTimeout(600);
const favs = p.locator('#grid .fav-btn'); await favs.nth(0).click(); await favs.nth(1).click(); await favs.nth(2).click();
ok('contador favoritos', (await p.textContent('.header [data-fav-count]')).trim() === '3');
const cmp = p.locator('#grid [data-compare]'); await cmp.nth(0).click(); await cmp.nth(1).click(); await cmp.nth(2).click(); await cmp.nth(3).click();
ok('comparador máx 3', (await p.evaluate(() => JSON.parse(localStorage.getItem('ramces:comparar')).length)) === 3);
await p.click('[data-open-compare]'); await p.waitForTimeout(600); ok('tabla comparación', await p.locator('.compare-table').count() === 1); await p.keyboard.press('Escape'); await p.waitForTimeout(600);
await p.click('.header [data-open-list]'); await p.waitForTimeout(600); ok('lista de interés con 3', await p.locator('.list-item').count() === 3);
await p.click('[data-send-list]'); const wa2 = decodeURIComponent(await p.evaluate(() => window.__opened.at(-1) || '')); ok('lista → un solo mensaje con 3 productos', (wa2.match(/RC-\d+/g) || []).length === 3);
await p.keyboard.press('Escape'); await p.waitForTimeout(400);
// ficha
await p.goto(B + 'joyas/anillo-solitario-con-zafiro-central-ovalado-2832/', { waitUntil: 'networkidle' });
await p.click('[data-wa-intent=consulta]'); const wa3 = decodeURIComponent(await p.evaluate(() => window.__opened.at(-1) || '')); ok('WhatsApp ficha con nombre, código y enlace', /Anillo solitario con zafiro/.test(wa3) && /RC-2832/.test(wa3) && /joyas\/anillo-solitario/.test(wa3));
await p.click('[data-reserve]'); await p.waitForTimeout(300); ok('reserva dice que es solicitud', /no una reserva confirmada/i.test(await p.textContent('dialog[open]')));
await p.click('#reserveForm button[type=submit]'); const wa4 = decodeURIComponent(await p.evaluate(() => window.__opened.at(-1) || '')); ok('reserva → WhatsApp', /SOLICITAR LA RESERVA/.test(wa4));
await p.waitForTimeout(600);
ok('relacionados', await p.locator('#related .card').count() >= 4);
ok('JSON-LD Product sin offers', await p.$$eval('script[type="application/ld+json"]', s => s.some(x => { const j = JSON.parse(x.textContent); return j['@type'] === 'Product' && !j.offers })));
// ficha dinámica + 404 fallback
await p.goto(B + 'joyas/?id=aros-mapuche-3127', { waitUntil: 'networkidle' }); ok('ficha dinámica ?id=', /Aros Mapuche/.test(await p.textContent('h1')));
// guías
await p.goto(B + 'guias/', { waitUntil: 'networkidle' });
await p.click('[data-ring-mode=contorno]'); await p.fill('#circInput', '54'); await p.waitForTimeout(200);
ok('guía de tallas: 54 mm → diámetro 17,2 y N° 14', (await p.textContent('#outDiam')).includes('17,2') && (await p.textContent('#outNum')).includes('14'), (await p.textContent('#outDiam')) + ' ' + (await p.textContent('#outNum')));
await c.close();
// --- móvil
c = await ctxFor(375, true); p = await c.newPage(); watch(p);
await p.goto(B + 'catalogo/', { waitUntil: 'networkidle' });
await p.click('#openFilters'); await p.waitForTimeout(700); ok('hoja de filtros móvil abre', await p.locator('#filters.open').count() === 1);
await p.locator('#filters input[value=Anillos]').check(); await p.waitForTimeout(300);
await p.click('.sheet-apply'); await p.waitForTimeout(700); ok('filtro móvil aplica', (await p.$$eval('#grid .card-meta', es => es.every(e => e.textContent.startsWith('Anillos')))));
await p.click('#menuBtn'); await p.waitForTimeout(700); ok('menú móvil abre', await p.locator('#mobilePanel.open').count() === 1);
await p.click('#mobilePanel [data-close-menu]'); await p.waitForTimeout(600); ok('menú móvil cierra', await p.locator('#mobilePanel.open').count() === 0);
await c.close();
// --- movimiento reducido
c = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }); await c.route(/joyeriaramces\.cl/, r => r.abort()); p = await c.newPage(); watch(p);
await p.goto(B, { waitUntil: 'networkidle' }); ok('movimiento reducido: escenas en pausa', (await p.getAttribute('.hero-pause', 'aria-pressed')) === 'true');
await c.close(); await b.close();
console.log(log.join('\n')); console.log('Errores de consola/página:', errs.length ? errs : 'ninguno');
