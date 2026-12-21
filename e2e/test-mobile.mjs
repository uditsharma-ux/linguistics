import { chromium } from 'playwright-core';

const BASE = 'http://localhost:5173';
const CHROME = '/usr/bin/google-chrome';

const browser = await chromium.launch({ 
  executablePath: CHROME, 
  args: ['--no-sandbox'],
  headless: true,
});

const ctx = await browser.newContext({ viewport: { width: 375, height: 667 } });
const page = await ctx.newPage();

console.log('Testing mobile (375px)...');

await page.goto(BASE);
await page.waitForLoadState('domcontentloaded');

const startButton = page.locator('button:has-text("START STYLING")').first();
await startButton.click();
await page.waitForTimeout(500);

const textarea = page.locator('textarea[placeholder*="Tell me more"]').first();
await textarea.fill('mobile outfit test');
await textarea.press('Control+Enter');

await page.waitForURL('**/atelier');

let outfitFound = false;
for (let i = 0; i < 30; i++) {
  if (await page.locator('[data-testid="outfit-result"]').count() > 0) {
    outfitFound = true;
    break;
  }
  await page.waitForTimeout(500);
}

const hasHScroll = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);

console.log(`✓ Outfit on mobile: ${outfitFound}`);
console.log(`✓ No horizontal scroll: ${!hasHScroll}`);

await browser.close();

if (!outfitFound || hasHScroll) {
  process.exit(1);
}
