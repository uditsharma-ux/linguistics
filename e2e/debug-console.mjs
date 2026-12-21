import { chromium } from 'playwright-core';

const BASE = 'http://localhost:5173';
const CHROME = '/usr/bin/google-chrome';

const browser = await chromium.launch({ 
  executablePath: CHROME, 
  args: ['--no-sandbox'],
  headless: true,
});

const page = await browser.newPage();

// Log all console messages
page.on('console', msg => {
  if (msg.type() === 'error') {
    console.log(`[ERROR] ${msg.text()}`);
  } else if (msg.type() === 'warn') {
    console.log(`[WARN] ${msg.text()}`);
  }
});

// Log all errors
page.on('pageerror', err => console.log(`[PAGE ERROR] ${err.message}`));

// Log network responses
page.on('response', resp => {
  if (resp.url().includes('/api/styling')) {
    resp.text().then(text => {
      console.log(`[API] ${resp.status()} ${resp.url()}`);
      if (resp.status() !== 200) {
        console.log(`  Response: ${text.substring(0, 200)}`);
      }
    });
  }
});

await page.goto(BASE);
await page.waitForLoadState('domcontentloaded');
console.log('[APP] Home page loaded');

const startButton = page.locator('button:has-text("START STYLING")').first();
await startButton.click();
await page.waitForTimeout(500);

const textarea = page.locator('textarea[placeholder*="Tell me more"]').first();
await textarea.fill('professional meeting tomorrow');
await page.waitForTimeout(500);

const sendButton = page.locator('button[type="submit"]').first();
if (await sendButton.count() > 0) {
  await sendButton.click();
} else {
  await textarea.press('Enter');
}

console.log('[APP] Message sent, waiting 10 seconds for API responses...');
await page.waitForTimeout(10000);

await browser.close();
