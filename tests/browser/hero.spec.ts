import { expect, test, type Page } from '@playwright/test';

test.use({ launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } });
const press = (page: Page) => page.getByRole('button', { name: 'Press me' });
const twoHandled = async (page: Page) => {
  await press(page).click();
  await press(page).click();
  await expect(page.getByText('2 handled', { exact: true })).toBeVisible({ timeout: 20_000 });
};

test('two presses are both handled', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Press it a few times quickly and watch the queue.')).toBeVisible();
  await expect(page.locator('.stage.ready')).toBeAttached();
  await twoHandled(page);
});

test('six quick presses fill the queue', async ({ page }) => {
  await page.goto('/');
  for (let i = 0; i < 6; i++) await press(page).click();
  await expect(page.getByRole('button', { name: 'Queue is full' })).toBeDisabled();
});

test('presses still work when the drawing cannot load', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await expect(page.locator('.stage.plain')).toBeAttached();
  await expect(page.locator('canvas')).toBeHidden();
  await twoHandled(page);
});

test('presses still work after the graphics context is lost', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.stage.ready')).toBeAttached();
  await page.locator('canvas').evaluate((c) => c.dispatchEvent(new Event('webglcontextlost')));
  await expect(page.locator('canvas')).toBeHidden();
  await twoHandled(page);
});

test('events are handled with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await twoHandled(page);
});

test('arrow keys move between the stops and wrap around', async ({ page }) => {
  await page.goto('/');
  const tab = (name: string) => page.getByRole('tab', { name, exact: true });
  await tab('Monitoring').click();
  await expect(page.getByRole('tabpanel')).toContainText('Grafana');
  await page.keyboard.press('ArrowRight');
  await expect(tab('Screen')).toBeFocused();
  await expect(tab('Screen')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowLeft');
  await expect(tab('Monitoring')).toBeFocused();
});

test('the strip keeps one height, so the page never jumps', async ({ page }) => {
  await page.goto('/');
  const heights = new Set<number>();
  for (const tab of await page.getByRole('tab').all()) {
    await tab.click();
    heights.add((await page.locator('.strip').boundingBox())!.height);
  }
  expect(heights.size).toBe(1);
});

test('the example is labelled, and the drawing is hidden from screen readers', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('This is an example system, not one from GEICO or Fidelity.')).toBeVisible();
  await expect(page.locator('canvas')).toHaveAttribute('aria-hidden', 'true');
});
