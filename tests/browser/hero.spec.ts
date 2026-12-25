import { expect, test, type Page } from '@playwright/test';
import { loadContent } from '../../lib/content/load';
import { STOPS } from '../../lib/content/types';

const {
  site: { labels },
  home,
  work,
} = await loadContent();
const names = STOPS.map((id) => home.stops[id].name);

test.use({ launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } });
const press = (page: Page) => page.getByRole('button', { name: home.button });
const twoHandled = async (page: Page) => {
  await press(page).click();
  await press(page).click();
  await expect(page.getByText(`2 ${labels.handled}`, { exact: true })).toBeVisible({ timeout: 20_000 });
};

test('two presses are both handled', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(home.hint)).toBeVisible();
  await expect(page.locator('.stage.ready')).toBeAttached();
  await twoHandled(page);
});

test('six quick presses fill the queue, and the button keeps the focus', async ({ page }) => {
  await page.goto('/');
  await press(page).focus();
  for (let i = 0; i < 7; i++) await page.keyboard.press('Enter');
  const full = page.getByRole('button', { name: home.buttonFull });
  await expect(full).toBeDisabled();
  await expect(full).toBeFocused();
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
  await tab(names.at(-1)!).click();
  await expect(page.getByRole('tabpanel')).toContainText(
    work.find((w) => w.stack.monitoring.length)?.stack.monitoring[0]!.name ?? home.stops.monitoring.line,
  );
  await page.keyboard.press('ArrowRight');
  await expect(tab(names[0]!)).toBeFocused();
  await expect(tab(names[0]!)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowLeft');
  await expect(tab(names.at(-1)!)).toBeFocused();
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
  await expect(page.getByText(home.note)).toBeVisible();
  await expect(page.locator('canvas')).toHaveAttribute('aria-hidden', 'true');
});

test('events keep their pace on a slow computer', async ({ page }) => {
  // Four frames a second
  await page.addInitScript(() => {
    window.requestAnimationFrame = (run) => window.setTimeout(() => run(performance.now()), 250);
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await twoHandled(page);
});

test('slow graphics leave most of the time to the page', async ({ page }) => {
  await page.addInitScript(() => {
    const { clear } = WebGL2RenderingContext.prototype;
    Object.assign(window, { drawing: 0 });
    WebGL2RenderingContext.prototype.clear = function (mask) {
      const start = performance.now();
      while (performance.now() - start < 150);
      (window as unknown as { drawing: number }).drawing += 150;
      clear.call(this, mask);
    };
  });
  await page.goto('/');
  await expect(page.locator('.stage.ready')).toBeAttached();
  await page.waitForTimeout(3000);
  const share = await page.evaluate(async () => {
    const w = window as unknown as { drawing: number };
    const before = w.drawing,
      start = performance.now();
    await new Promise((done) => setTimeout(done, 3000));
    return (w.drawing - before) / (performance.now() - start);
  });
  expect(share).toBeGreaterThan(0);
  expect(share).toBeLessThan(0.5);
});
