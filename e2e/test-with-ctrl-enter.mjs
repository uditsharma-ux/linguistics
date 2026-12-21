import { chromium } from 'playwright-core';

const BASE = 'http://localhost:5173';
const CHROME = '/usr/bin/google-chrome';

const browser = await chromium.launch({ 
  executablePath: CHROME, 
  args: ['--no-sandbox'],
  headless: true,
});

const scenarios = [
  'casual outfit brunch weekend',
  'professional meeting tomorrow',
  'road trip 3 days',
  'beach vacation tropical',
  'dinner date evening',
  'gym clothes coffee',
  'formal wedding winter',
  'bold statement outfit',
  'office drinks transition',
  'vintage photoshoot 70s',
];

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });

console.log('\n=== TESTING ALL 10 SCENARIOS ===\n');

let passed = 0;
let failed = 0;

for (let i = 0; i < scenarios.length; i++) {
  const page = await ctx.newPage();
  const scenario = scenarios[i];
  
  try {
    page.on('response', resp => {
      if (resp.status() >= 400 && resp.url().includes('/api/styling')) {
        console.log(`  API error: ${resp.status()}`);
      }
    });
    
    await page.goto(BASE);
    await page.waitForLoadState('domcontentloaded');
    
    const startButton = page.locator('button:has-text("START STYLING")').first();
    await startButton.click();
    await page.waitForTimeout(500);
    
    const textarea = page.locator('textarea[placeholder*="Tell me more"]').first();
    await textarea.fill(scenario);
    
    // Use Ctrl+Enter to send
    await textarea.press('Control+Enter');
    
    // Wait for navigation and outfit
    await page.waitForURL('**/atelier', { timeout: 10000 });
    
    let outfitFound = false;
    for (let j = 0; j < 30; j++) {
      const outfit = page.locator('[data-testid="outfit-result"]');
      if (await outfit.count() > 0) {
        outfitFound = true;
        break;
      }
      await page.waitForTimeout(500);
    }
    
    if (outfitFound) {
      console.log(`✓ Scenario ${i + 1}: ${scenario.substring(0, 40)}`);
      passed++;
    } else {
      console.log(`✗ Scenario ${i + 1}: ${scenario.substring(0, 40)} - no outfit`);
      failed++;
    }
  } catch (e) {
    console.log(`✗ Scenario ${i + 1}: ${scenario.substring(0, 40)} - ${e.message.split('\n')[0]}`);
    failed++;
  }
  
  await page.close();
}

await browser.close();

console.log(`\n=== RESULTS: ${passed}/${scenarios.length} PASSED ===`);
process.exit(failed > 0 ? 1 : 0);
