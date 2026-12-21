import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL || 'http://localhost:5173';
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const browser = await chromium.launch({ 
  executablePath: CHROME, 
  args: ['--no-sandbox'],
  headless: false,
});

const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
});

const page = await ctx.newPage();

// Listen to console messages
page.on('console', msg => console.log(`[${msg.type()}]`, msg.text()));

// Listen to network responses
page.on('response', resp => {
  if (resp.url().includes('/api/styling')) {
    console.log(`[API] ${resp.url()} → ${resp.status()}`);
  }
});

console.log('Navigating to home...');
await page.goto(BASE);
await page.waitForLoadState('domcontentloaded');
await page.waitForTimeout(1000);

console.log('Clicking START STYLING...');
const startButton = page.locator('button:has-text("START STYLING")').first();
await startButton.click();
await page.waitForTimeout(1000);

console.log('Filling textarea...');
const textarea = page.locator('textarea[placeholder*="Tell me more"]').first();
const count = await textarea.count();
console.log(`Found ${count} textareas`);

if (count > 0) {
  await textarea.fill('I need a professional outfit for a meeting');
  
  console.log('Submitting...');
  const sendButton = page.locator('button[type="submit"]').first();
  if (await sendButton.count() > 0) {
    await sendButton.click();
  } else {
    await textarea.press('Enter');
  }
  
  console.log('Waiting for response...');
  await page.waitForTimeout(5000);
  
  // Check outfit results
  const results = page.locator('[data-testid="outfit-result"]');
  const count = await results.count();
  console.log(`Found ${count} outfit results`);
  
  if (count > 0) {
    const title = await results.first().locator('h2').innerText();
    console.log(`✓ Outfit generated: ${title}`);
  } else {
    console.log('✗ No outfit found');
    
    // Check for errors
    const errors = page.locator('[data-testid="error-message"]');
    if (await errors.count() > 0) {
      const errorText = await errors.first().innerText();
      console.log(`Error: ${errorText}`);
    }
  }
}

// Keep browser open for 10 seconds to see what happens
console.log('Waiting 10 seconds...');
await page.waitForTimeout(10000);

await browser.close();
