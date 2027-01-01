import { expect, test, type Page } from '@playwright/test';
import { loadContent } from '../../lib/content/load';
import { details } from '../../lib/content/paths';

const content = await loadContent();
const { site, home, contact } = content;
const { labels } = site;
const theme = 'html[data-theme]';
const names = {
  work: labels.navWork,
  projects: labels.navProjects,
  skills: labels.navSkills,
  education: labels.navEducation,
  contact: labels.navContact,
};

const marked = (page: Page) => page.locator('#nav [aria-current=location]');
const pick = async (page: Page, name: string) => {
  const menu = page.locator('button[aria-controls=nav]');
  if (await menu.isVisible()) await menu.click();
  await page.locator('#nav').getByRole('link', { name, exact: true }).click();
};
const settle = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(async () => {
        const before = scrollY;
        await new Promise((done) => setTimeout(done, 200));
        return scrollY - before;
      }),
    )
    .toBe(0);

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
  test.skip(viewport!.width > 960, 'The menu button is only on small screens');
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

test('the menu lists every section in order', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#nav a')).toHaveText([
    ...home.sections.map((s) => names[s]),
    ...(site.resume ? [labels.resume] : []),
  ]);
});

test('a picked menu item is marked, with its heading below the header', async ({ page }) => {
  await page.goto('/');
  for (const s of home.sections) {
    await pick(page, names[s]);
    await settle(page);
    await expect(marked(page)).toHaveText(names[s]);
    const heading = page.locator(`#${s} h2`);
    await expect(heading).toBeInViewport({ ratio: 1 });
    const header = (await page.locator('header.top').boundingBox())!;
    expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(header.y + header.height);
  }
});

test('scrolling and going back move the mark', async ({ page }) => {
  test.skip(!home.sections.length);
  await page.goto('/');
  await expect(marked(page)).toHaveCount(0);
  await pick(page, names[home.sections[0]!]);
  await settle(page);
  await page.keyboard.press('End');
  await settle(page);
  await expect(marked(page)).toHaveText(names[home.sections.at(-1)!]);
  await page.keyboard.press('Home');
  await settle(page);
  await expect(marked(page)).toHaveCount(0);
  await pick(page, names[home.sections[0]!]);
  await settle(page);
  await page.goBack();
  await expect(marked(page)).toHaveCount(0);
});

test('a detail page marks nothing, and its menu marks what was picked', async ({ page }) => {
  const [detail] = details(content);
  test.skip(!detail);
  for (const s of home.sections.filter((s) => s !== 'contact')) {
    await page.goto(`/${detail!.kind}/${detail!.item.slug}`);
    await page.keyboard.press('End');
    await settle(page);
    await expect(marked(page)).toHaveCount(0);
    await pick(page, names[s]);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(home.headline);
    await settle(page);
    await expect(marked(page)).toHaveText(names[s]);
  }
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
