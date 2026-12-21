import { chromium } from 'playwright-core';

const BASE = 'http://localhost:5173';
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const browser = await chromium.launch({ 
  executablePath: CHROME, 
  args: ['--no-sandbox'],
  headless: true,
});

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();

await page.goto(BASE);
await page.waitForLoadState('domcontentloaded');
await page.waitForTimeout(2000);

// Log all textareas
const textareas = page.locator('textarea');
console.log('Textareas found:', await textareas.count());

// Log all inputs
const inputs = page.locator('input');
console.log('Inputs found:', await inputs.count());

// Log all buttons with text
const buttons = page.locator('button');
console.log('Buttons found:', await buttons.count());

// Get button texts
const buttonCount = await buttons.count();
for (let i = 0; i < Math.min(5, buttonCount); i++) {
  const text = await buttons.nth(i).innerText();
  console.log(`Button ${i}: ${text}`);
}

// Log page body text (first 1000 chars)
const bodyText = await page.locator('body').innerText();
console.log('\n=== Body text ===\n', bodyText.substring(0, 1000));

await browser.close();
