import { chromium } from 'playwright-core';

const BASE = 'http://localhost:5173';
const CHROME = '/usr/bin/google-chrome';

const browser = await chromium.launch({ 
  executablePath: CHROME, 
  args: ['--no-sandbox'],
  headless: true,
});

const page = await browser.newPage();

await page.goto(BASE);
await page.waitForLoadState('domcontentloaded');
console.log('✓ Home page loaded');

const startButton = page.locator('button:has-text("START STYLING")').first();
await startButton.click();
await page.waitForTimeout(500);
console.log('✓ Clicked START');

const textarea = page.locator('textarea[placeholder*="Tell me more"]').first();
await textarea.fill('professional meeting');
await page.waitForTimeout(500);
console.log('✓ Filled textarea');

const sendButton = page.locator('button[type="submit"]').first();
if (await sendButton.count() > 0) {
  await sendButton.click();
} else {
  await textarea.press('Enter');
}
console.log('✓ Sent message');

await page.waitForURL('**/atelier', { timeout: 10000 });
console.log('✓ Navigated to atelier');

await page.waitForTimeout(2000);

// Check for outfit result
const outfitResult = page.locator('[data-testid="outfit-result"]');
const count = await outfitResult.count();
console.log(`✓ Outfit results found: ${count}`);

if (count === 0) {
  // Check what's actually on the canvas
  const canvas = page.locator('[data-testid="outfit-canvas"]');
  if (await canvas.count() > 0) {
    const text = await canvas.locator(':visible').innerText();
    console.log('Canvas content (first 500 chars):\n', text.substring(0, 500));
  }
  
  // Check for errors
  const errors = page.locator('[class*="error"]');
  for (let i = 0; i < await errors.count(); i++) {
    const text = await errors.nth(i).innerText();
    if (text.length > 0) console.log('Error:', text);
  }
}

await browser.close();
