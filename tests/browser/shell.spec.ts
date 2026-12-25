import { expect, test } from '@playwright/test';

const theme = 'html[data-theme]';

test('dark is the default, and the choice of theme survives a reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator(theme)).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Light mode' }).click();
  await expect(page.locator(theme)).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator(theme)).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('button', { name: 'Dark mode' })).toBeVisible();
});

test('the theme still switches when the browser blocks storage', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Light mode' }).click();
  await expect(page.locator(theme)).toHaveAttribute('data-theme', 'light');
  expect(errors).toEqual([]);
});

test('the phone menu opens, closes on Escape, and closes after a choice', async ({ page, viewport }) => {
  test.skip(viewport!.width > 760, 'The menu button is only on phones');
  await page.goto('/');
  const link = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Work' });
  await expect(link).toBeHidden();
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(link).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(link).toBeHidden();
  await page.getByRole('button', { name: 'Menu' }).click();
  await link.click();
  await expect(link).toBeHidden();
  await expect(page.locator('#work')).toBeInViewport();
});

test('an unknown address shows the not-found page', async ({ page }) => {
  const response = await page.goto('/nope');
  expect(response!.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This one never reached the queue.');
  await page.getByRole('link', { name: 'Go home' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('You press the button.');
});

test('no resume link appears until there is a resume', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: /resume/i, includeHidden: true })).toHaveCount(0);
});

test('the first Tab offers a way past the header', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
});
