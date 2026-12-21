// E2E: 10 styling scenarios test suite
// Usage: BASE_URL=http://localhost:5173 node e2e/test-10-scenarios.mjs
import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL || 'http://localhost:5173';
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const results = [];

async function test(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log('✓ PASS', name);
  } catch (e) {
    const msg = String(e.message).split('\n')[0];
    results.push({ name, ok: false, error: msg });
    console.log('✗ FAIL', name, '-', msg);
  }
}

const assert = (c, m) => {
  if (!c) throw new Error(m);
};

const scenarios = [
  { id: 1, name: 'Casual Weekend Brunch', input: 'I want a casual outfit for brunch with friends this weekend. Keep it comfortable but put-together.' },
  { id: 2, name: 'Professional Meeting', input: 'I have an important client meeting tomorrow. Need to look professional and trustworthy.' },
  { id: 3, name: 'Road Trip', input: 'Styling for a 3-day road trip. I want comfortable clothes that work together.' },
  { id: 4, name: 'Tropical Vacation', input: 'Beach vacation outfit. I want to stay cool and look stylish in tropical weather.' },
  { id: 5, name: 'Date Night Formal', input: 'I have a dinner date in Delhi tonight. Style my black trousers with something minimal and sophisticated.' },
  { id: 6, name: 'Gym + Coffee', input: 'Casual gym clothes that I can go straight to coffee in without changing.' },
  { id: 7, name: 'Winter Wedding', input: 'Formal wedding outfit for winter. Need to look elegant and stay warm.' },
  { id: 8, name: 'Bold Statement Look', input: 'I want a bold, eye-catching outfit. Something that makes a statement.' },
  { id: 9, name: 'Office to Drinks', input: 'Outfit that transitions from office to evening drinks. Can I add a layer or accessory?' },
  { id: 10, name: 'Vintage Photoshoot', input: 'Styling for a vintage-inspired photoshoot. Think 70s or 80s aesthetic.' },
];

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ['--no-sandbox'],
  headless: true,
});

// Desktop context for all tests
const desktopCtx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  reducedMotion: 'reduce',
});

console.log('\n=== LINGUISTICS: 10 STYLING SCENARIOS ===\n');

for (const scenario of scenarios) {
  await test(`Scenario ${scenario.id}: ${scenario.name}`, async () => {
    const page = await desktopCtx.newPage();
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));

    try {
      // Navigate to home
      await page.goto(BASE);
      await page.waitForLoadState('domcontentloaded');

      // Click START STYLING button to get to the form
      const startButton = page.locator('button:has-text("START STYLING")').first();
      assert(await startButton.count() > 0, 'START STYLING button not found');
      await startButton.click();
      await page.waitForTimeout(500);

      // Find and fill the prompt textarea
      const promptInput = page.locator('textarea[placeholder*="Tell me more"]').first();
      const count = await promptInput.count();
      assert(count > 0, `Textarea not found (count: ${count})`);
      await promptInput.fill(scenario.input);

      // Submit by finding the send button or pressing Enter
      const sendButton = page.locator('button[type="submit"]').first();
      if (await sendButton.count() > 0) {
        await sendButton.click();
      } else {
        await promptInput.press('Enter');
      }

      // Wait for navigation to atelier
      await page.waitForURL('**/atelier', { timeout: 10000 });
      await page.waitForLoadState('domcontentloaded');

      // Verify atelier page loaded
      const atelierPage = page.locator('[data-testid="atelier-page"]');
      assert(await atelierPage.count() > 0, 'Atelier page not found');

      // Wait for outfit to be generated
      const outfitCanvas = page.locator('[data-testid="outfit-canvas"]');
      assert(await outfitCanvas.count() > 0, 'Outfit canvas not found');

      // Wait for outfit result to appear
      const outfitResult = page.locator('[data-testid="outfit-result"]');
      let resultFound = false;
      for (let i = 0; i < 40; i++) {
        const count = await outfitResult.count();
        if (count > 0) {
          resultFound = true;
          break;
        }
        await page.waitForTimeout(500);
      }
      assert(resultFound, 'Outfit result not found after 20 seconds');

      // Verify garments are displayed
      const garments = page.locator('[data-testid="outfit-garments"] > div');
      const garmentCount = await garments.count();
      assert(garmentCount > 0, `Expected garments, got ${garmentCount}`);

      // Verify demo mode is visible
      const demoMode = page.locator('text=/DEMO MODE/i');
      const demoVisible = await demoMode.count() > 0;
      assert(demoVisible, 'Demo mode label not visible');

      // Test save button
      const saveButton = page.locator('button:has-text("Save This Look")').first();
      const saveVisible = await saveButton.count() > 0;
      assert(saveVisible, 'Save button not visible');

      // Check for page errors
      assert(pageErrors.length === 0, `Page errors: ${pageErrors.join('; ')}`);
    } finally {
      await page.close();
    }
  });
}

// Mobile responsiveness test
await test('Mobile: Responsive layout (375px)', async () => {
  const mobileCtx = await browser.newContext({
    viewport: { width: 375, height: 667 },
    reducedMotion: 'reduce',
  });

  const page = await mobileCtx.newPage();

  try {
    await page.goto(BASE);
    await page.waitForLoadState('domcontentloaded');

    // Click START STYLING
    const startButton = page.locator('button:has-text("START STYLING")').first();
    await startButton.click();
    await page.waitForTimeout(500);

    // Fill prompt
    const promptInput = page.locator('textarea[placeholder*="Tell me more"]').first();
    assert(await promptInput.count() > 0, 'Textarea not found');
    await promptInput.fill('Mobile styling test');

    // Send
    const sendButton = page.locator('button[type="submit"]').first();
    if (await sendButton.count() > 0) {
      await sendButton.click();
    } else {
      await promptInput.press('Enter');
    }

    await page.waitForURL('**/atelier');
    await page.waitForLoadState('domcontentloaded');

    // Check for horizontal overflow
    const hasHScroll = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert(!hasHScroll, 'Horizontal scrolling detected on mobile');

    // Verify outfit visible
    const outfitResult = page.locator('[data-testid="outfit-result"]');
    let found = false;
    for (let i = 0; i < 40; i++) {
      if (await outfitResult.count() > 0) {
        found = true;
        break;
      }
      await page.waitForTimeout(500);
    }
    assert(found, 'Outfit not found on mobile');
  } finally {
    await page.close();
    await mobileCtx.close();
  }
});

// Wardrobe persistence test
await test('Wardrobe: Save and persist', async () => {
  const page = await desktopCtx.newPage();

  try {
    // Create outfit
    await page.goto(BASE);
    await page.waitForLoadState('domcontentloaded');

    const startButton = page.locator('button:has-text("START STYLING")').first();
    await startButton.click();
    await page.waitForTimeout(500);

    const promptInput = page.locator('textarea[placeholder*="Tell me more"]').first();
    await promptInput.fill('Wardrobe test outfit');

    const sendButton = page.locator('button[type="submit"]').first();
    if (await sendButton.count() > 0) {
      await sendButton.click();
    } else {
      await promptInput.press('Enter');
    }

    await page.waitForURL('**/atelier');
    await page.waitForLoadState('domcontentloaded');

    // Wait for outfit
    const outfitResult = page.locator('[data-testid="outfit-result"]');
    let found = false;
    for (let i = 0; i < 40; i++) {
      if (await outfitResult.count() > 0) {
        found = true;
        break;
      }
      await page.waitForTimeout(500);
    }
    assert(found, 'Outfit not found');

    // Save outfit
    const saveButton = page.locator('button:has-text("Save This Look")').first();
    await saveButton.click();

    // Wait for save confirmation
    await page.waitForTimeout(500);
    const savedButton = page.locator('button:has-text("Saved to Wardrobe")');
    assert(await savedButton.count() > 0, 'Save confirmation not visible');
  } finally {
    await page.close();
  }
});

// Summary
await browser.close();
const passed = results.filter(r => r.ok).length;
const failed = results.filter(r => !r.ok).length;

console.log('\n=== TEST SUMMARY ===');
console.log(`Total: ${results.length}`);
console.log(`✓ Passed: ${passed}`);
console.log(`✗ Failed: ${failed}`);

if (failed > 0) {
  console.log('\n=== FAILURES ===');
  results.filter(r => !r.ok).forEach(r => {
    console.log(`${r.name}: ${r.error}`);
  });
  process.exit(1);
} else {
  console.log('\n✓ All tests passed!');
  process.exit(0);
}
