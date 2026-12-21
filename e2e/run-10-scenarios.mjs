import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL || 'http://localhost:5173';
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const results = [];

async function test(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`✓ ${name}`);
  } catch (e) {
    results.push({ name, ok: false, error: String(e.message).split('\n')[0] });
    console.log(`✗ ${name} - ${String(e.message).split('\n')[0]}`);
  }
}

const scenarios = [
  { name: 'Casual Weekend Brunch', input: 'casual outfit for brunch with friends weekend' },
  { name: 'Professional Meeting', input: 'important client meeting professional trustworthy' },
  { name: 'Road Trip', input: '3-day road trip comfortable clothes work together' },
  { name: 'Tropical Vacation', input: 'beach vacation cool stylish tropical weather' },
  { name: 'Date Night Formal', input: 'dinner date minimal sophisticated' },
  { name: 'Gym + Coffee', input: 'gym clothes coffee without changing' },
  { name: 'Winter Wedding', input: 'formal wedding winter elegant warm' },
  { name: 'Bold Statement', input: 'bold eye-catching statement' },
  { name: 'Office to Drinks', input: 'office evening drinks transition' },
  { name: 'Vintage Photoshoot', input: 'vintage photoshoot 70s 80s aesthetic' },
];

const browser = await chromium.launch({ 
  executablePath: CHROME, 
  args: ['--no-sandbox'],
  headless: true,
});

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });

console.log('\n=== LINGUISTICS: 10 STYLING SCENARIOS ===\n');

for (const scenario of scenarios) {
  await test(scenario.name, async () => {
    const page = await ctx.newPage();
    try {
      await page.goto(BASE);
      await page.waitForLoadState('domcontentloaded');
      
      const startButton = page.locator('button:has-text("START STYLING")').first();
      if (await startButton.count() === 0) throw new Error('START button not found');
      await startButton.click();
      await page.waitForTimeout(500);
      
      const textarea = page.locator('textarea[placeholder*="Tell me more"]').first();
      if (await textarea.count() === 0) throw new Error('Textarea not found');
      await textarea.fill(scenario.input);
      
      const sendButton = page.locator('button[type="submit"]').first();
      if (await sendButton.count() > 0) {
        await sendButton.click();
      } else {
        await textarea.press('Enter');
      }
      
      await page.waitForURL('**/atelier', { timeout: 10000 });
      
      // Wait for outfit to generate
      let found = false;
      for (let i = 0; i < 40; i++) {
        const outfit = page.locator('[data-testid="outfit-result"]');
        if (await outfit.count() > 0) {
          found = true;
          break;
        }
        await page.waitForTimeout(500);
      }
      
      if (!found) throw new Error('Outfit not generated after 20s');
      
      const demoLabel = page.locator('text=/DEMO MODE/i');
      if (await demoLabel.count() === 0) throw new Error('Demo label missing');
    } finally {
      await page.close();
    }
  });
}

await browser.close();

const passed = results.filter(r => r.ok).length;
const failed = results.filter(r => !r.ok).length;

console.log(`\n=== RESULTS: ${passed}/${results.length} PASSED ===\n`);

if (failed > 0) {
  console.log('FAILURES:');
  results.filter(r => !r.ok).forEach(r => console.log(`  • ${r.name}: ${r.error}`));
  process.exit(1);
}

console.log('✓ All 10 scenarios passed!');
process.exit(0);
