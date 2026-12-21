import { chromium } from 'playwright-core';

const BASE = 'http://localhost:5173';
const CHROME = '/usr/bin/google-chrome';

const browser = await chromium.launch({ 
  executablePath: CHROME, 
  args: ['--no-sandbox'],
  headless: true,
});

const page = await browser.newPage();

page.on('response', resp => {
  if (resp.url().includes('/api/styling')) {
    console.log(`[API] ${resp.status()} ${resp.url().split('/').pop()}`);
  }
});

await page.goto(BASE);
await page.waitForLoadState('domcontentloaded');
console.log('[1] Home loaded');

const startButton = page.locator('button:has-text("START STYLING")').first();
await startButton.click();
console.log('[2] Clicked START');
await page.waitForTimeout(1000);

const textarea = page.locator('textarea[placeholder*="Tell me more"]').first();
console.log(`[3] Textarea found: ${await textarea.count()}`);

if (await textarea.count() > 0) {
  await textarea.fill('professional meeting');
  console.log('[4] Filled textarea');
  
  // Find and click the button
  const form = page.locator('form').first();
  const button = form.locator('button[type="submit"]');
  console.log(`[5] Submit button found: ${await button.count()}`);
  
  if (await button.count() > 0) {
    await button.click();
    console.log('[6] Clicked submit button');
  } else {
    console.log('[6] No submit button, trying Enter key');
    await textarea.press('Enter');
  }
  
  console.log('[7] Waiting for API response...');
  await page.waitForTimeout(5000);
  
  const outfit = page.locator('[data-testid="outfit-result"]');
  console.log(`[8] Outfit results: ${await outfit.count()}`);
}

await browser.close();
