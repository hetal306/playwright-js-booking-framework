// @ts-check
import { test, expect } from '@playwright/test';

test.describe('Home page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('shows the B&B name', async ({ page }) => {
    await expect(page).toHaveTitle('Restful-booker-platform demo');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome to Shady Meadows B&B');
  });

  // The public site is shared: other users add and delete rooms, so no exact count here.
  test('lists rooms, each with a type, a price per night and a Book now link', async ({ page }) => {
    const roomsSection = page.locator('#rooms');
    await expect(roomsSection.getByRole('heading', { name: 'Our Rooms' })).toBeVisible();

    const roomCards = roomsSection.locator('.room-card');
    await expect(roomCards.first()).toBeVisible();

    for (const card of await roomCards.all()) {
      await expect(card.getByRole('heading', { level: 5 })).not.toBeEmpty();
      await expect(card).toContainText(/£\d+\s*per night/);
      await expect(card.getByRole('link', { name: 'Book now' })).toHaveAttribute('href', /^\/reservation\/\d+\?/);
    }
  });
});
