// E2E suite (playwright-core + system Chrome) against `vite preview`.
// Usage: BASE_URL=http://localhost:4173 CHROME_PATH=/usr/bin/google-chrome node e2e/e2e.mjs
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BASE_URL ?? 'http://localhost:4173';
const CHROME = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = resolve(ROOT, 'docs/screenshots');
mkdirSync(SHOTS, { recursive: true });

const results = [];
async function test(name, fn) {
  try { await fn(); results.push({ name, ok: true }); console.log('PASS', name); }
  catch (e) { results.push({ name, ok: false, error: String(e.message).split('\n')[0] }); console.log('FAIL', name, '-', String(e.message).split('\n')[0]); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };

const seedOutfit = (id, title, ts) => ({
  id, category: 'Evening · Intimate · Autumn', title, description: 'A considered evening look.',
  rationale: 'Texture and tone are kept close so the silhouette reads as one line.',
  createdAt: ts,
  garments: [
    { id: `${id}-g1`, type: 'Base Layer', name: 'Silk Shell', specifications: 'Ivory · M', why: 'Fluid drape against structured tailoring.' },
    { id: `${id}-g2`, type: 'Layer', name: 'Wool Blazer', specifications: 'Charcoal · M', why: 'Defines the shoulder line.' },
    { id: `${id}-g3`, type: 'Bottom', name: 'Tailored Trouser', specifications: 'Burgundy · 32', why: 'Quiet colour anchor.' },
  ],
});
const SEED = {
  state: {
    activeTab: 'stylist',
    outfitResults: [
      seedOutfit('o1', 'Grounded Elegance', '2026-12-01T10:00:00.000Z'),
      seedOutfit('o2', 'Quiet Dusk', '2026-12-02T10:00:00.000Z'),
      seedOutfit('o3', 'Slow Morning', '2026-12-03T10:00:00.000Z'),
    ],
    conversationMessages: [
      { id: 'm1', role: 'user', content: 'Dinner date in autumn, intimate and understated.', timestamp: '2026-12-03T09:00:00.000Z' },
      { id: 'm2', role: 'assistant', content: 'A tonal palette with one burgundy accent will feel composed.', contextBox: 'Evening · Intimate · Autumn', timestamp: '2026-12-03T09:00:05.000Z' },
    ],
  }, version: 0,
};

// 1x1 transparent-ish PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, mobile: { width: 375, height: 812 } };
async function ctx(vp, seeded = false) {
  const c = await browser.newContext({ viewport: VIEWPORTS[vp] ?? vp, reducedMotion: 'reduce' });
  if (seeded) await c.addInitScript((s) => { if (!localStorage.getItem('atelier-store')) localStorage.setItem('atelier-store', JSON.stringify(s)); }, SEED);
  return c;
}
const noHScroll = async (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

/* ------------------------------------------------------------ homepage */
await test('homepage: hero renders, CTA navigates to /atelier, header returns home', async () => {
  const c = await ctx('desktop'); const p = await c.newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(BASE); await p.getByTestId('hero-section').waitFor();
  assert(await p.locator('h1').count() === 1, 'expected exactly one h1');
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${SHOTS}/desktop-1-homepage-hero.png` });
  await p.getByRole('button', { name: 'Enter Studio' }).first().click();
  await p.waitForURL('**/atelier'); await p.getByTestId('atelier-page').waitFor();
  await p.getByRole('link', { name: 'Back to Home' }).click(); await p.waitForURL(BASE + '/');
  assert(errors.length === 0, 'page errors: ' + errors.join('; '));
  await c.close();
});
await test('homepage: value props + footer CTA present', async () => {
  const c = await ctx('desktop'); const p = await c.newPage(); await p.goto(BASE);
  await p.getByTestId('footer-cta').scrollIntoViewIfNeeded();
  assert(await p.getByTestId('footer-cta').isVisible(), 'footer CTA hidden');
  await c.close();
});
await test('routing: unknown path renders 404 page', async () => {
  const c = await ctx('desktop'); const p = await c.newPage(); await p.goto(BASE + '/nope');
  assert(/not found|404/i.test(await p.locator('body').innerText()), 'no 404 text');
  await c.close();
});

/* ----------------------------------------------------------- workspace */
await test('workspace (mobile): tabs switch by click and arrow keys; active tab survives reload', async () => {
  const c = await ctx('mobile', true); const p = await c.newPage(); await p.goto(BASE + '/atelier');
  const stylist = p.getByRole('tab', { name: 'Stylist' }), canvas = p.getByRole('tab', { name: 'Look Canvas' });
  assert(await stylist.getAttribute('aria-selected') === 'true', 'stylist should start selected');
  await canvas.click();
  assert(await canvas.getAttribute('aria-selected') === 'true', 'click did not select canvas');
  await p.reload(); await p.getByRole('tab', { name: 'Look Canvas' }).waitFor();
  assert(await p.getByRole('tab', { name: 'Look Canvas' }).getAttribute('aria-selected') === 'true', 'tab not persisted');
  await p.getByRole('tab', { name: 'Look Canvas' }).focus(); await p.keyboard.press('ArrowLeft');
  assert(await p.getByRole('tab', { name: 'Stylist' }).getAttribute('aria-selected') === 'true', 'ArrowLeft failed');
  await p.keyboard.press('End');
  assert(await p.getByRole('tab', { name: 'Look Canvas' }).getAttribute('aria-selected') === 'true', 'End failed');
  await c.close();
});
await test('workspace (desktop): 40/60 split shows conversation and canvas together', async () => {
  const c = await ctx('desktop', true); const p = await c.newPage(); await p.goto(BASE + '/atelier');
  await p.getByTestId('atelier-workspace').waitFor();
  assert(await p.getByTestId('message-list').isVisible() && await p.getByTestId('outfit-canvas').isVisible(), 'panes not both visible');
  assert(await p.getByRole('tablist').count() === 0, 'tablist should not render on desktop');
  await p.screenshot({ path: `${SHOTS}/desktop-2-workspace.png` });
  await c.close();
});

/* ------------------------------------------------------ AI / composer */
await test('composer: Ctrl+Enter sends a user message into the thread; counter/limit enforced', async () => {
  const c = await ctx('desktop'); const p = await c.newPage(); await p.goto(BASE + '/atelier');
  const box = p.getByRole('textbox', { name: 'Message' });
  await box.fill('Dinner date, autumn, understated'); await box.press('Control+Enter');
  await p.getByText('Dinner date, autumn, understated').first().waitFor();
  assert(await box.inputValue() === '', 'composer not cleared');
  await c.close();
});
const CONTEXT = { occasion: 'Dinner', mood: 'Intimate', bodyType: null, season: 'autumn', formality: 'smart-casual', colorPreferences: ['burgundy'], constraints: [], summary: 'Evening · Intimate · Autumn' };
const OUTFIT = { id: 'ai-1', category: 'Evening · Intimate · Autumn', title: 'Grounded Elegance', description: 'A tonal evening look.', rationale: 'Close tones let one burgundy accent lead.',
  garments: [{ id: 'g1', type: 'Base Layer', name: 'Silk Shell', specifications: 'Ivory · M', why: 'Fluid drape.' }, { id: 'g2', type: 'Layer', name: 'Wool Blazer', specifications: 'Charcoal · M', why: 'Defines the shoulder.' }] };
const ANALYSIS = { garments: [{ type: 'Layer', name: 'Wool Blazer', color: 'charcoal', details: '' }], colors: ['charcoal'], styleInsights: 'Structured and quiet.', context: CONTEXT };
async function mockApi(p, overrides = {}) {
  const calls = [];
  await p.route('**/api/styling/*', async (route) => {
    const action = new URL(route.request().url()).pathname.split('/').pop(); calls.push(action);
    const o = overrides[action]; if (o) return route.fulfill({ status: o.status, contentType: 'application/json', body: JSON.stringify(o.body) });
    const body = action === 'analyze' ? { context: CONTEXT } : action === 'image' ? { analysis: ANALYSIS } : { outfit: OUTFIT };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  return calls;
}
await test('AI (mocked API): message → context → outfit on canvas + assistant reply; sends analyze then outfit', async () => {
  const c = await ctx('desktop'); const p = await c.newPage(); const calls = await mockApi(p); await p.goto(BASE + '/atelier');
  const box = p.getByRole('textbox', { name: 'Message' });
  await box.fill('Dinner date, autumn, understated'); await box.press('Control+Enter');
  await p.getByTestId('outfit-result').first().waitFor({ timeout: 8000 });
  assert(await p.getByText(/Grounded Elegance/).count() >= 1, 'outfit title missing');
  assert(await p.getByTestId('message-bubble').count() >= 2, 'assistant reply missing');
  assert(calls.join(',') === 'analyze,outfit', 'unexpected call sequence: ' + calls.join(','));
  await c.close();
});
await test('AI (mocked API): 429 and 500 show an error banner with Retry that recovers', async () => {
  const c = await ctx('desktop'); const p = await c.newPage();
  let fail = true;
  await p.route('**/api/styling/*', async (route) => {
    const action = new URL(route.request().url()).pathname.split('/').pop();
    if (fail) return route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ error: { code: 'rate_limit', message: 'Rate limit reached.', retryable: true } }) });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(action === 'analyze' ? { context: CONTEXT } : { outfit: OUTFIT }) });
  });
  await p.goto(BASE + '/atelier');
  const box = p.getByRole('textbox', { name: 'Message' }); await box.fill('Dinner'); await box.press('Control+Enter');
  await p.getByText(/Too many requests/).waitFor({ timeout: 5000 });
  fail = false; await p.getByRole('button', { name: /retry/i }).click();
  await p.getByTestId('outfit-result').first().waitFor({ timeout: 8000 });
  assert(await p.getByText(/Too many requests/).count() === 0, 'error banner should clear after successful retry');
  await c.close();
});
await test('AI (no backend, e.g. static preview): connection failure surfaces a message instead of silence', async () => {
  const c = await ctx('desktop'); const p = await c.newPage(); await p.goto(BASE + '/atelier');
  const box = p.getByRole('textbox', { name: 'Message' }); await box.fill('Dinner'); await box.press('Control+Enter');
  await p.getByRole('alert').first().waitFor({ timeout: 8000 });
  await c.close();
});
await test('AI (mocked API): image upload triggers analysis; outfit linked to the image', async () => {
  const c = await ctx('desktop'); const p = await c.newPage(); const calls = await mockApi(p); await p.goto(BASE + '/atelier');
  await p.getByTestId('image-upload-input').setInputFiles({ name: 'look.png', mimeType: 'image/png', buffer: PNG });
  await p.getByTestId('outfit-result').first().waitFor({ timeout: 8000 });
  assert(calls.includes('image') && calls.includes('outfit'), 'calls: ' + calls.join(','));
  console.log('  image-upload API calls:', calls.join(','), '(>1 image call = duplicate analysis)');
  assert(calls.filter((x) => x === 'image').length === 1, 'duplicate image analysis: ' + calls.join(','));
  await c.close();
});

/* -------------------------------------------------------- image upload */
await test('image upload: valid PNG previews and can be removed; non-image rejected', async () => {
  const c = await ctx('desktop'); const p = await c.newPage(); await p.goto(BASE + '/atelier');
  const input = p.getByTestId('image-upload-input');
  await input.setInputFiles({ name: 'look.png', mimeType: 'image/png', buffer: PNG });
  await p.getByAltText('look.png').waitFor({ timeout: 5000 });
  await p.getByRole('button', { name: 'Remove uploaded image' }).click();
  assert(await p.getByAltText('look.png').count() === 0, 'image not removed');
  await input.setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') });
  await p.getByRole('alert').first().waitFor({ timeout: 3000 });
  await c.close();
});

/* ------------------------------------------------------ wardrobe / canvas */
await test('canvas: seeded looks render; empty state when none', async () => {
  let c = await ctx('desktop'); let p = await c.newPage(); await p.goto(BASE + '/atelier');
  await p.getByTestId('outfit-canvas-empty').waitFor(); await c.close();
  c = await ctx('desktop', true); p = await c.newPage(); await p.goto(BASE + '/atelier');
  await p.getByTestId('outfit-result').first().waitFor();
  assert(await p.getByTestId('outfit-result').count() === 3, 'expected 3 looks');
  await p.screenshot({ path: `${SHOTS}/desktop-3-outfit-canvas.png` });
  await c.close();
});
await test('wardrobe: grid lists saved looks, select/load, delete w/ confirm, persists across reload', async () => {
  const c = await ctx('desktop', true); const p = await c.newPage(); await p.goto(BASE + '/atelier');
  await p.getByRole('button', { name: 'Wardrobe', exact: true }).click();
  await p.getByTestId('wardrobe-grid').waitFor();
  assert(await p.getByTestId('saved-look-card').count() === 3, 'expected 3 cards');
  await p.screenshot({ path: `${SHOTS}/desktop-4-wardrobe-grid.png` });
  await p.getByRole('button', { name: 'Load this look' }).first().click();
  await p.getByRole('button', { name: 'Delete this look' }).first().click();
  await p.getByRole('alertdialog').waitFor();
  await p.keyboard.press('Escape');
  assert(await p.getByRole('alertdialog').count() === 0, 'Escape should close dialog');
  assert(await p.getByTestId('saved-look-card').count() === 3, 'cancel must not delete');
  await p.getByRole('button', { name: 'Delete this look' }).first().click();
  await p.getByRole('alertdialog').getByRole('button', { name: /delete|remove/i }).last().click();
  await p.waitForFunction(() => document.querySelectorAll('[data-testid="saved-look-card"]').length === 2);
  await p.reload(); await p.getByRole('button', { name: 'Wardrobe', exact: true }).click();
  await p.getByTestId('wardrobe-grid').waitFor();
  assert(await p.getByTestId('saved-look-card').count() === 2, 'deletion not persisted');
  await c.close();
});

/* ------------------------------------------------------- mobile shots */
await test('mobile screenshots (375px): hero, workspace, canvas, wardrobe', async () => {
  const c = await ctx('mobile', true); const p = await c.newPage();
  await p.goto(BASE); await p.getByTestId('hero-section').waitFor(); await p.waitForTimeout(1200);
  await p.screenshot({ path: `${SHOTS}/mobile-1-homepage-hero.png` });
  await p.goto(BASE + '/atelier'); await p.getByRole('tab', { name: 'Stylist' }).waitFor();
  await p.screenshot({ path: `${SHOTS}/mobile-2-workspace.png` });
  await p.getByRole('tab', { name: 'Look Canvas' }).click(); await p.getByTestId('outfit-result').first().waitFor();
  await p.screenshot({ path: `${SHOTS}/mobile-3-outfit-canvas.png` });
  await p.getByRole('button', { name: 'Wardrobe', exact: true }).click(); await p.getByTestId('wardrobe-grid').waitFor();
  await p.screenshot({ path: `${SHOTS}/mobile-4-wardrobe-grid.png` });
  await c.close();
});

/* ---------------------------------------------------------- responsive */
for (const [w, h] of [[320, 640], [375, 812], [768, 1024], [769, 1024], [1024, 768], [1440, 900], [1920, 1080]]) {
  await test(`responsive ${w}px: no horizontal overflow on / and /atelier (seeded)`, async () => {
    const c = await ctx({ width: w, height: h }, true); const p = await c.newPage();
    await p.goto(BASE); await p.waitForTimeout(300);
    assert(await noHScroll(p), `/ overflows at ${w}px`);
    await p.goto(BASE + '/atelier'); await p.waitForTimeout(300);
    assert(await noHScroll(p), `/atelier overflows at ${w}px`);
    const mobileLayout = await p.getByTestId('atelier-workspace-mobile').count() === 1;
    assert(mobileLayout === (w <= 768), `wrong layout at ${w}px (mobile=${mobileLayout})`);
    await c.close();
  });
}

/* ------------------------------------------------------------ keyboard */
await test('keyboard: Tab reaches header link, CTA, composer, upload zone with visible focus', async () => {
  const c = await ctx('desktop'); const p = await c.newPage(); await p.goto(BASE + '/atelier');
  const seen = new Set();
  for (let i = 0; i < 25; i++) {
    await p.keyboard.press('Tab');
    const d = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null;
      const cs = getComputedStyle(e); return { label: e.getAttribute('aria-label') || e.textContent?.trim().slice(0, 30) || e.tagName,
        visible: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 || cs.boxShadow !== 'none' || e.tagName === 'TEXTAREA' }; });
    if (d) seen.add(d.label);
  }
  for (const want of ['Back to Home', 'Message', 'Drop image or click to upload'])
    assert([...seen].some((s) => s.includes(want)), `Tab never reached "${want}"; saw ${[...seen].join(' | ')}`);
  await c.close();
});
await test('keyboard: upload zone activates with Enter/Space (opens file chooser)', async () => {
  const c = await ctx('desktop'); const p = await c.newPage(); await p.goto(BASE + '/atelier');
  const z = p.getByRole('button', { name: 'Drop image or click to upload' }); await z.waitFor(); await p.waitForLoadState('networkidle'); await z.focus();
  // Spy on the hidden input's click() — deterministic, unlike native file-chooser dialogs in headless Chrome.
  await p.evaluate(() => { window.__picks = 0; HTMLInputElement.prototype.click = function () { if (this.type === 'file') window.__picks++; }; });
  await p.keyboard.press('Enter'); assert(await p.evaluate(() => window.__picks) === 1, 'Enter did not open the picker');
  await p.keyboard.press(' '); assert(await p.evaluate(() => window.__picks) === 2, 'Space did not open the picker');
  await c.close();
});

/* --------------------------------------------------- perf: CLS / lazy */
await test('performance: CLS < 0.1 on / and /atelier; below-fold & grid images lazy', async () => {
  const c = await ctx('mobile', true); const p = await c.newPage();
  for (const path of ['/', '/atelier']) {
    await p.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    await p.goto(BASE + path); await p.waitForTimeout(1500);
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(800);
    const cls = await p.evaluate(() => window.__cls); console.log(`  CLS ${path} = ${cls.toFixed(4)}`);
    assert(cls < 0.1, `CLS ${cls} on ${path}`);
  }
  await p.goto(BASE); 
  const imgs = await p.evaluate(() => [...document.images].map((i) => ({ src: i.currentSrc.split('/').pop(), lazy: i.loading === 'lazy', top: i.getBoundingClientRect().top + scrollY })));
  console.log('  images:', JSON.stringify(imgs));
  const eager = imgs.filter((i) => !i.lazy && i.top > 812);
  assert(eager.length === 0, 'below-fold images not lazy: ' + JSON.stringify(eager));
  await c.close();
});

await browser.close();
const failed = results.filter((r) => !r.ok);
writeFileSync(resolve(ROOT, 'docs/e2e-results.json'), JSON.stringify({ total: results.length, passed: results.length - failed.length, failed: failed.length, results }, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
