const { test, expect } = require('@playwright/test');
const path = require('path');

test.describe('Events App E2E', () => {

    test.beforeEach(async ({ page }) => {
        // Debug console logs
        page.on('console', msg => console.log(`BROWSER LOG: ${msg.text()}`));
        page.on('pageerror', err => console.log(`BROWSER ERROR: ${err}`));

        // Load the app
        await page.goto('/');
    });

    test('has title', async ({ page }) => {
        await expect(page).toHaveTitle(/Events App/);

        // Check for errors
        const errorMsg = await page.locator('#error-container').textContent();
        if (errorMsg) {
            console.log(`PAGE ERROR: ${errorMsg}`);
        }

        // Check if loading is still visible
        const loading = await page.locator('#loading-indicator').isVisible();
        console.log(`IS LOADING: ${loading}`);
    });

    test('loads and displays events', async ({ page }) => {
        // Wait for events to load
        await expect(page.locator('.event-card')).toHaveCount(20, { timeout: 10000 });
    });

    test('search filters events', async ({ page }) => {
        await page.fill('#search-input', 'Tech');
        // Should show events matching "Tech"
        // "Tech Conference 2026", "AI & Future Tech Summit", "Blockchain Expo" -> 3 events
        // Plus maybe others with "Tech" in description/tags
        await expect(page.locator('.event-card')).not.toHaveCount(0);

        // Verify a specific event is visible
        await expect(page.getByText('Tech Conference 2026')).toBeVisible();

        // Verify a non-matching event is hidden
        await expect(page.getByText('Spring Music Festival')).not.toBeVisible();
    });

    test('category filter works', async ({ page }) => {
        await page.selectOption('#category-filter', 'Music');

        // Should show music events
        await expect(page.getByText('Spring Music Festival')).toBeVisible();
        await expect(page.getByText('Jazz Night')).toBeVisible();

        // Should hide non-music events
        await expect(page.getByText('Tech Conference 2026')).not.toBeVisible();
    });

    test('favorites persistence', async ({ page }) => {
        // 1. Click favorite on first event
        const firstCard = page.locator('.event-card').first();
        const favBtn = firstCard.locator('.favorite-btn');
        await favBtn.click();

        // 2. Reload page
        await page.reload();

        // 3. Verify favorite icon is filled (icon text changes from favorite_border to favorite)
        const newFirstCard = page.locator('.event-card').first();
        await expect(newFirstCard.locator('.material-icons').first()).toHaveText('favorite');
    });
});
