import { chromium } from '/tmp/tools/node_modules/playwright-core/index.mjs';
const BASE = 'http://127.0.0.1:8765/';
const out = '/tmp/test/smoke/'; import fs from 'node:fs'; fs.mkdirSync(out, { recursive: true });
const widths = (process.env.W || '320,375,390,430,768,1024,1440,1920').split(',').map(Number);
const pages = (process.env.P || 'index.html,catalogo/,guias/,joyas/anillo-solitario-con-zafiro-central-ovalado-2832/,joyas/colgante-santo-san-expedito-3703/').split(',');
const ph = fs.readFileSync('/tmp/test/ph/0.jpg');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const report = [];
for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 800 ? 800 : 900 }, deviceScaleFactor: 1, hasTouch: w < 800, isMobile: w < 800 });
  await ctx.route(/joyeriaramces\.cl|google\.com/, r => r.request().resourceType() === 'image' ? r.fulfill({ body: ph, contentType: 'image/jpeg' }) : r.abort());
  for (const p of pages) {
    const pg = await ctx.newPage(); const errs = [];
    pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()) });
    pg.on('pageerror', e => errs.push('pageerror: ' + e.message));
    await pg.goto(BASE + p, { waitUntil: 'networkidle' });
    await pg.waitForTimeout(600);
    const ov = await pg.evaluate(() => { const W = document.documentElement.clientWidth; const bad = []; document.querySelectorAll('body *').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && r.right > W + 1 && getComputedStyle(el).position !== 'fixed' && !el.closest('.rail-track,.cat-strip,.thumbs,.compare-wrap,.mega,.mobile-panel,.search-layer,.hero-stage,.footer-mark,.filters,.compare-tray') && !(()=>{for(let a=el.parentElement;a&&a!==document.body;a=a.parentElement){const o=getComputedStyle(a).overflowX;if(o==='hidden'||o==='clip'||o==='auto'||o==='scroll')return true}return false})()) bad.push(el.tagName + '.' + el.className.toString().slice(0, 40) + ' ' + Math.round(r.right)) }); return { sw: document.documentElement.scrollWidth, W, bad: bad.slice(0, 6) } });
    const name = p.replace(/\W+/g, '_') + '_' + w;
    await pg.screenshot({ path: out + name + '.png', fullPage: false });
    report.push({ w, p, overflow: ov.sw > ov.W ? ov : null, bad: ov.bad, errs });
    await pg.close();
  }
  await ctx.close();
}
await browser.close();
fs.writeFileSync('/tmp/test/report.json', JSON.stringify(report, null, 1));
for (const r of report) if (r.overflow || r.bad.length || r.errs.length) console.log(r.w, r.p, JSON.stringify(r.overflow), r.bad, r.errs.slice(0, 4));
console.log('done', report.length);
