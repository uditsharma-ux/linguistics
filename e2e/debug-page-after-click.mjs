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

console.log('=== BEFORE CLICK ===');
let textareas = page.locator('textarea');
console.log('Textareas:', await textareas.count());

// Try clicking the first text input we see
const inputs = page.locator('input[type="text"]');
const inputCount = await inputs.count();
console.log('Text inputs:', inputCount);

if (inputCount > 0) {
  console.log('Found text input, trying to interact with it...');
  await inputs.first().click();
  await page.waitForTimeout(500);
}

console.log('\n=== AFTER CLICKING INPUT ===');
textareas = page.locator('textarea');
console.log('Textareas:', await textareas.count());

const allInputs = page.locator('input, textarea, [contenteditable]');
console.log('All inputs/textareas/contenteditable:', await allInputs.count());

// Try clicking START STYLING button
const startButton = page.locator('button:has-text("START STYLING")');
console.log('Start Styling button found:', await startButton.count());

if (await startButton.count() > 0) {
  console.log('Clicking START STYLING...');
  await startButton.click();
  await page.waitForTimeout(500);
  await page.waitForLoadState('domcontentloaded');
  
  console.log('\n=== AFTER CLICKING START STYLING ===');
  textareas = page.locator('textarea');
  console.log('Textareas:', await textareas.count());
  
  if (await textareas.count() > 0) {
    const text = await textareas.first().getAttribute('placeholder');
    console.log('Textarea placeholder:', text);
  }
}

// Log all editable elements
const editables = page.locator('[contenteditable], textarea, input[type="text"]');
console.log('\nAll editable elements:', await editables.count());

await browser.close();
