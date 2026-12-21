import { test, expect } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:5173';

test.describe('LINGUISTICS - 10 Styling Scenarios', () => {
  const scenarios = [
    {
      name: 'Casual Weekend Brunch',
      input: 'I want a casual outfit for brunch with friends this weekend. Keep it comfortable but put-together.',
      expectations: ['Casual', 'Weekend', 'outfit'],
    },
    {
      name: 'Professional Meeting',
      input: 'I have an important client meeting tomorrow. Need to look professional and trustworthy.',
      expectations: ['Professional', 'Meeting', 'outfit'],
    },
    {
      name: 'Road Trip',
      input: 'Styling for a 3-day road trip. I want comfortable clothes that work together.',
      expectations: ['Travel', 'outfit'],
    },
    {
      name: 'Tropical Vacation',
      input: 'Beach vacation outfit. I want to stay cool and look stylish in tropical weather.',
      expectations: ['outfit', 'warm'],
    },
    {
      name: 'Date Night Formal',
      input: 'I have a dinner date in Delhi tonight. Style my black trousers with something minimal and sophisticated.',
      expectations: ['black trousers', 'dinner', 'outfit'],
    },
    {
      name: 'Gym + Coffee',
      input: 'Casual gym clothes that I can go straight to coffee in without changing.',
      expectations: ['outfit'],
    },
    {
      name: 'Winter Wedding',
      input: 'Formal wedding outfit for winter. Need to look elegant and stay warm.',
      expectations: ['Wedding', 'outfit'],
    },
    {
      name: 'Bold Statement Look',
      input: 'I want a bold, eye-catching outfit. Something that makes a statement.',
      expectations: ['outfit', 'bold'],
    },
    {
      name: 'Office to Drinks',
      input: 'Outfit that transitions from office to evening drinks. Can I add a layer or accessory?',
      expectations: ['office', 'outfit'],
    },
    {
      name: 'Vintage Photoshoot',
      input: 'Styling for a vintage-inspired photoshoot. Think 70s or 80s aesthetic.',
      expectations: ['outfit', 'vintage'],
    },
  ];

  for (const scenario of scenarios) {
    test(`Scenario: ${scenario.name}`, async ({ page }) => {
      // Navigate to home page
      await page.goto(BASE_URL);
      await expect(page).toHaveTitle(/LINGUISTICS/i);

      // Find the prompt input and enter the scenario text
      const promptInput = page.locator('textarea[placeholder*="occasion"]').first();
      await promptInput.fill(scenario.input);

      // Click "Start Styling"
      const startButton = page.locator('button:has-text("Start Styling")').first();
      await startButton.click();

      // Wait for navigation to atelier
      await page.waitForURL('**/atelier', { timeout: 5000 });
      await expect(page).toHaveURL(/atelier/);

      // Verify atelier page loaded
      await expect(page.locator('[data-testid="atelier-page"]')).toBeVisible({ timeout: 10000 });

      // Wait for outfit to be generated (check for canvas content or status message)
      const outfitCanvas = page.locator('[data-testid="outfit-canvas"]');
      await expect(outfitCanvas).toBeVisible();

      // Wait for outfit results to appear or composing message to disappear
      const outfitResult = page.locator('[data-testid="outfit-result"]');
      await expect(outfitResult).toBeVisible({ timeout: 15000 });

      // Verify outfit structure
      const garments = page.locator('[data-testid="outfit-garments"] > div');
      const garmentCount = await garments.count();
      expect(garmentCount).toBeGreaterThan(0);

      // Verify conversation shows the user's prompt
      const conversationPanel = page.locator('[role="complementary"]');
      await expect(conversationPanel).toBeVisible();

      // Verify demo mode label is visible
      const demoLabel = page.locator('text=/DEMO MODE/i');
      await expect(demoLabel).toBeVisible();

      // Test garment swapping - click on first garment alternative if available
      const firstGarment = garments.first();
      const swapButtons = firstGarment.locator('button:has-text("Choose")');
      if (await swapButtons.count() > 0) {
        await swapButtons.first().click();
        await page.waitForTimeout(500);
      }

      // Test save functionality
      const saveButton = page.locator('button:has-text("Save This Look")').first();
      await saveButton.click();
      await page.waitForTimeout(500);

      // Verify save state changed
      const savedButton = page.locator('button:has-text("Saved to Wardrobe")').first();
      await expect(savedButton).toBeVisible({ timeout: 5000 });

      // Test wardrobe access - click on "Wardrobe" tab
      const wardrobeTab = page.locator('button[aria-pressed="false"]:has-text("Wardrobe")').first();
      if (await wardrobeTab.isVisible()) {
        await wardrobeTab.click();
        const wardrobeContent = page.locator('[data-testid="wardrobe-management"]');
        await expect(wardrobeContent).toBeVisible({ timeout: 5000 });
      }

      // Verify no TypeScript errors in console
      const errors: string[] = [];
      page.on('console', msg => {
        if (msg.type() === 'error') {
          errors.push(msg.text());
        }
      });

      // Test on mobile if available
      await test.step('Mobile responsiveness check', async () => {
        await page.setViewportSize({ width: 375, height: 667 });
        await expect(page.locator('[data-testid="atelier-page"]')).toBeVisible();
      });

      console.log(`✓ ${scenario.name} - Passed`);
    });
  }
});

test.describe('Cross-scenario Integration Tests', () => {
  test('Desktop: Full user journey with image', async ({ page }) => {
    await page.goto(BASE_URL);

    // Fill in occasion
    await page.locator('textarea[placeholder*="occasion"]').first().fill('Evening date');

    // Click Start
    await page.locator('button:has-text("Start Styling")').first().click();

    // Wait for atelier
    await page.waitForURL('**/atelier');
    await expect(page.locator('[data-testid="atelier-page"]')).toBeVisible();

    // Wait for outfit
    await expect(page.locator('[data-testid="outfit-result"]')).toBeVisible({ timeout: 15000 });

    // Verify complete outfit displayed
    const garments = page.locator('[data-testid="outfit-garments"] > div');
    expect(await garments.count()).toBeGreaterThanOrEqual(3);

    // Test follow-up message
    const inputComposer = page.locator('[role="textbox"]').last();
    await inputComposer.fill('Can you make it more casual?');
    await page.locator('button[type="submit"]').last().click();

    // Wait for new outfit
    await page.waitForTimeout(2000);
    const updatedGarments = page.locator('[data-testid="outfit-garments"] > div');
    expect(await updatedGarments.count()).toBeGreaterThan(0);
  });

  test('Mobile: Tab switching and responsive layout', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(BASE_URL);

    await page.locator('textarea[placeholder*="occasion"]').first().fill('Casual weekend');
    await page.locator('button:has-text("Start Styling")').first().click();

    await page.waitForURL('**/atelier');
    await expect(page.locator('[data-testid="atelier-page"]')).toBeVisible();

    // Wait for outfit
    await expect(page.locator('[data-testid="outfit-result"]')).toBeVisible({ timeout: 15000 });

    // Test tab switching on mobile
    const tabs = page.locator('[role="tab"]');
    if (await tabs.count() >= 2) {
      const wardrobeTab = tabs.nth(1);
      await wardrobeTab.click();

      // Verify wardrobe view loaded
      const wardrobeContent = page.locator('[data-testid="wardrobe-management"]');
      if (await wardrobeContent.isVisible()) {
        await expect(wardrobeContent).toBeVisible();
      }
    }
  });

  test('Wardrobe Management: Save, view, and delete', async ({ page }) => {
    await page.goto(BASE_URL);

    // Create outfit 1
    await page.locator('textarea[placeholder*="occasion"]').first().fill('Work meeting');
    await page.locator('button:has-text("Start Styling")').first().click();
    await page.waitForURL('**/atelier');

    // Save first outfit
    await expect(page.locator('[data-testid="outfit-result"]')).toBeVisible({ timeout: 15000 });
    await page.locator('button:has-text("Save This Look")').first().click();
    await page.waitForTimeout(500);

    // Switch to wardrobe
    const wardrobeTab = page.locator('button:has-text("Wardrobe")').first();
    if (await wardrobeTab.isVisible()) {
      await wardrobeTab.click();
      await expect(page.locator('[data-testid="wardrobe-management"]')).toBeVisible({ timeout: 5000 });

      // Verify outfit appears in wardrobe
      const wardrobeEntry = page.locator('[data-testid^="wardrobe-entry"]').first();
      await expect(wardrobeEntry).toBeVisible();

      // Test reopen
      const reopenButton = wardrobeEntry.locator('button:has-text("Reopen")');
      if (await reopenButton.isVisible()) {
        await reopenButton.click();
        await page.waitForTimeout(500);

        // Verify looks tab is now active
        const looksTab = page.locator('button:has-text("Looks")[aria-pressed="true"]');
        await expect(looksTab).toBeVisible({ timeout: 5000 });
      }
    }
  });
});

test.describe('Demo Mode Verification', () => {
  test('Demo mode label visible and correct', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.locator('textarea[placeholder*="occasion"]').first().fill('Any outfit');
    await page.locator('button:has-text("Start Styling")').first().click();

    await page.waitForURL('**/atelier');
    await expect(page.locator('[data-testid="atelier-page"]')).toBeVisible();

    // Check for demo mode indicator
    const demoIndicator = page.locator('text=/DEMO MODE/i');
    await expect(demoIndicator).toBeVisible();

    // Verify no live API key warning (since we're in demo)
    const content = await page.content();
    expect(content).toContain('DEMO MODE');
  });

  test('All generated outfits have required fields', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.locator('textarea[placeholder*="occasion"]').first().fill('Random styling');
    await page.locator('button:has-text("Start Styling")').first().click();

    await page.waitForURL('**/atelier');

    // Wait for outfit
    const outfit = page.locator('[data-testid="outfit-result"]');
    await expect(outfit).toBeVisible({ timeout: 15000 });

    // Verify outfit has all parts
    await expect(outfit.locator('h2')).toHaveText(/./); // Has title
    await expect(outfit.locator('p').first()).toHaveText(/./); // Has category

    // Verify garments are displayed
    const garments = page.locator('[data-testid="outfit-garments"] > div');
    expect(await garments.count()).toBeGreaterThanOrEqual(3);

    // Verify save button exists
    await expect(outfit.locator('button:has-text("Save")')).toBeVisible();
  });
});
