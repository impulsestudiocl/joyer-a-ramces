import { chromium } from '/home/user/work/tools/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
const axe = fs.readFileSync('/home/user/work/tools/node_modules/axe-core/axe.min.js', 'utf8');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const c = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
await c.route(/joyeriaramces\.cl|google\./, r => r.abort());
for (const u of ['', 'catalogo/', 'guias/', 'joyas/anillo-solitario-con-zafiro-central-ovalado-2832/']) {
  const p = await c.newPage(); await p.goto('http://127.0.0.1:8765/' + u, { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
  await p.addScriptTag({ content: axe });
  const r = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'] })).violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, ex: v.nodes.slice(0, 12).map(n => n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\n')[1]) })));
  console.log('== ' + (u || 'inicio'), JSON.stringify(r, null, 1));
  await p.close();
}
await b.close();
