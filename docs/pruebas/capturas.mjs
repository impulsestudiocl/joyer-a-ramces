// Capturas de diseño. Las fotos remotas (joyeriaramces.cl, bloqueado aquí) se sustituyen por recortes sobre blanco.
import { chromium } from '/tmp/tools/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
const BASE = 'http://127.0.0.1:8765/';
const out = '/tmp/test/shots/';
const ph = fs.readdirSync('/tmp/test/ph').map(f => fs.readFileSync('/tmp/test/ph/' + f));
const [w, h, page, full, scrollTo, actions] = [+process.argv[2], +process.argv[3], process.argv[4], process.argv[5] === 'full', +(process.argv[6] || 0), process.argv[7] || ''];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 800, isMobile: w < 800 });
let n = 0;
await ctx.route(/joyeriaramces\.cl|google\./, r => r.request().resourceType() === 'image' ? r.fulfill({ body: ph[(n++) % ph.length], contentType: 'image/jpeg' }) : r.abort());
const pg = await ctx.newPage(); const errs = [];
pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()) });
pg.on('pageerror', e => errs.push('pageerror: ' + e.message));
await pg.goto(BASE + page, { waitUntil: 'networkidle' });
await pg.waitForTimeout(2500);
if (full) {
  // recorrer para disparar apariciones
  const H = await pg.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += Math.round(h * .6)) { await pg.evaluate(y => scrollTo(0, y), y); await pg.waitForTimeout(250) }
  await pg.evaluate(() => scrollTo(0, 0)); await pg.waitForTimeout(1200);
}
if (scrollTo) { await pg.evaluate(y => window.scrollTo(0, y), scrollTo); await pg.waitForTimeout(1800) }
for (const a of actions.split(';').filter(Boolean)) {
  const [k, v] = a.split('=');
  if (k === 'click') await pg.click(v);
  if (k === 'hover') await pg.hover(v);
  if (k === 'wait') await pg.waitForTimeout(+v);
  if (k === 'el') { await pg.locator(v).first().scrollIntoViewIfNeeded(); await pg.waitForTimeout(1500) }
}
await pg.waitForTimeout(600);
const name = (process.env.NAME || page.replace(/\W+/g, '_') || 'home') + '_' + w + (full ? '_full' : '') + (scrollTo ? '_' + scrollTo : '');
await pg.screenshot({ path: out + name + '.png', fullPage: full });
console.log(out + name + '.png', errs.length ? errs : 'sin errores');
await browser.close();
