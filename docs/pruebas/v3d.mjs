import { chromium } from '/home/user/work/tools/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
const ids = JSON.parse(fs.readFileSync('/home/user/work/site/data/catalogo.json')).productos.filter(p => p.modelo3d).map(p => [p.id, p.fuente.slug]);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const W = +(process.env.W || 1280);
const ctx = await b.newContext({ viewport: { width: W, height: 900 } });
await ctx.route(/joyeriaramces\.cl/, r => r.abort());
for (const [id, slug] of ids) {
  const p = await ctx.newPage(); const errs = [];
  p.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.text().slice(0, 160)) });
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  const t0 = Date.now();
  await p.goto(`http://127.0.0.1:8765/joyas/${id}/#3d`, { waitUntil: 'domcontentloaded' });
  try { await p.waitForSelector('.viewer3d.ready', { timeout: 60000 }) } catch { errs.push('timeout ready') }
  const t = Date.now() - t0;
  await p.waitForTimeout(1500);
  await p.locator('#stage').screenshot({ path: `/home/user/work/test/shots/3d_${slug}.png` });
  const label = await p.textContent('#imgLabel');
  console.log(slug, t + 'ms', label?.slice(0, 40), errs.filter(e => !/joyeriaramces|ERR_FAILED/.test(e)));
  await p.close();
}
await b.close();
