// axe-core scan (WCAG 2.0/2.1/2.2 A/AA/AAA tags) across routes, viewports, and states.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const axeSrc = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const BASE = process.env.BASE_URL ?? 'http://localhost:4173';
const o = (id, t) => ({ id, category: 'Evening', title: t, description: 'd', rationale: 'r', createdAt: '2026-12-01T10:00:00.000Z',
  garments: [{ id: id + 'g', type: 'Base Layer', name: 'Silk Shell', specifications: 'Ivory · M', why: 'Drape.' }] });
const SEED = { state: { activeTab: 'stylist', outfitResults: [o('o1', 'Grounded Elegance'), o('o2', 'Quiet Dusk')],
  conversationMessages: [{ id: 'm1', role: 'user', content: 'Dinner date', timestamp: '2026-12-03T09:00:00.000Z' }, { id: 'm2', role: 'assistant', content: 'Tonal palette.', contextBox: 'Evening', timestamp: '2026-12-03T09:00:05.000Z' }] }, version: 0 };
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const scans = [];
async function scan(label, vp, path, act) {
  const c = await browser.newContext({ viewport: vp, reducedMotion: 'reduce' });
  await c.addInitScript((s) => localStorage.setItem('atelier-store', JSON.stringify(s)), SEED);
  const p = await c.newPage(); await p.goto(BASE + path); await p.waitForLoadState('networkidle'); await p.waitForTimeout(1500);
  if (act) await act(p);
  await p.evaluate(axeSrc);
  const r = await p.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'wcag2aaa', 'best-practice'] } }));
  const lvl = (v) => v.tags.includes('wcag2aaa') ? 'AAA' : v.tags.some((t) => /wcag2(1)?a$|wcag2a$/.test(t) || t === 'wcag2a' || t === 'wcag21a') ? 'A' : v.tags.some((t) => /aa$/.test(t)) ? 'AA' : 'best-practice';
  scans.push({ label, violations: r.violations.map((v) => ({ id: v.id, level: lvl(v), impact: v.impact, help: v.help, nodes: v.nodes.length, sample: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) })), passes: r.passes.length, incomplete: r.incomplete.length });
  await c.close();
}
const D = { width: 1440, height: 900 }, M = { width: 375, height: 812 };
await scan('home desktop', D, '/');
await scan('home mobile', M, '/');
await scan('atelier desktop (looks)', D, '/atelier');
await scan('atelier desktop (wardrobe)', D, '/atelier', (p) => p.getByRole('button', { name: 'Wardrobe', exact: true }).click().then(() => p.waitForTimeout(400)));
await scan('atelier mobile (stylist)', M, '/atelier');
await scan('atelier mobile (canvas)', M, '/atelier', (p) => p.getByRole('tab', { name: 'Look Canvas' }).click().then(() => p.waitForTimeout(400)));
await scan('delete modal', D, '/atelier', async (p) => { await p.getByRole('button', { name: 'Wardrobe', exact: true }).click(); await p.getByRole('button', { name: 'Delete this look' }).first().click(); await p.waitForTimeout(400); });
await scan('404', D, '/nope');
await browser.close();
writeFileSync(new URL('../docs/axe-results.json', import.meta.url), JSON.stringify(scans, null, 2));
for (const s of scans) { console.log(`\n## ${s.label}: ${s.violations.length} rule violations`); for (const v of s.violations) console.log(`  [${v.level}/${v.impact}] ${v.id} x${v.nodes} — ${v.help} :: ${v.sample.join(' , ')}`); }
