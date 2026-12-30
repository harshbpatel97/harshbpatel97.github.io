import { expect, test } from '@playwright/test';
import { loadContent } from '../../lib/content/load';

const { site, home, contact } = await loadContent();
const { labels } = site;
const theme = 'html[data-theme]';

test('dark is the default, and the choice of theme survives a reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator(theme)).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: labels.lightName }).click();
  await expect(page.locator(theme)).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator(theme)).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('button', { name: labels.darkName })).toBeVisible();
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
  await page.getByRole('button', { name: labels.lightName }).click();
  await expect(page.locator(theme)).toHaveAttribute('data-theme', 'light');
  expect(errors).toEqual([]);
});

test('the phone menu works by keyboard and touch', async ({ page, viewport }) => {
  test.skip(viewport!.width > 760, 'The menu button is only on phones');
  await page.goto('/');
  const link = page.getByRole('navigation', { name: labels.nav }).getByRole('link').first();
  const menu = page.locator('button[aria-controls=nav]');
  await expect(link).toBeHidden();
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(link).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(link).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.click();
  const target = new URL((await link.getAttribute('href'))!, page.url()).hash;
  await link.click();
  await expect(link).toBeHidden();
  await expect(page.locator(target)).toBeInViewport();
});

test('an unknown address shows the not-found page', async ({ page }) => {
  const response = await page.goto('/nope');
  expect(response!.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(site.notFound.title);
  await page.getByRole('link', { name: site.notFound.button }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(home.headline);
});

test('the email link appears only when there is an address', async ({ page }) => {
  await page.goto('/');
  const links = page.locator('footer a[href^="mailto:"]');
  await expect(links).toHaveCount(site.email && home.sections.includes('contact') ? 1 : 0);
  if (site.email) await expect(links).toHaveAttribute('href', `mailto:${site.email}`);
});

test('resume links appear only when there is a resume', async ({ page }) => {
  await page.goto('/');
  const links = page.locator('[data-event="resume_open"]');
  await expect(links).toHaveCount(site.resume ? (home.sections.includes('contact') ? 2 : 1) : 0);
  for (const link of await links.all()) await expect(link).toHaveAttribute('href', site.resume!);
});

test('the way to get in touch is on the page', async ({ page }) => {
  test.skip(!home.sections.includes('contact'));
  await page.goto('/');
  await expect(page.getByRole('link', { name: contact.button.label })).toHaveAttribute(
    'href',
    contact.button.href,
  );
});

test('the first Tab offers a way past the header', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: labels.skip })).toBeFocused();
});
