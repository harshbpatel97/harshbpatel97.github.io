import { expect, test } from '@playwright/test';
import { loadContent } from '../../lib/content/load';
import { allProjects, details, nextLinks, pagePaths } from '../../lib/content/paths';
import { STOPS } from '../../lib/content/types';

const content = await loadContent();
const {
  site: { labels },
  home,
  work,
  contact,
} = content;
const shows = (section: (typeof home.sections)[number]) => home.sections.includes(section);
const pages = details(content);
const address = (d: (typeof pages)[number]) => `/${d.kind}/${d.item.slug}`;

test('home sections follow the order in home.yaml', async ({ page }) => {
  await page.goto('/');
  const headings = {
    work: labels.workHeading,
    projects: labels.projectsHeading,
    skills: labels.skillsHeading,
    education: labels.educationHeading,
  };
  const expected = home.sections.flatMap((s) => (s === 'contact' ? [] : [headings[s]]));
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    ...expected,
    ...(shows('contact') ? [contact.heading] : []),
  ]);
});

test('each company shows its technologies under the right stop', async ({ page }) => {
  test.skip(!shows('work'));
  await page.goto('/');
  await expect(page.locator('#work h3')).toHaveText(work.map((w) => w.name));
  for (const w of work) {
    const route = page.getByRole('list', { name: labels.stackAt.replace('{name}', w.name), exact: true });
    for (const [i, id] of STOPS.entries()) {
      await expect(route.locator('> li').nth(i).locator('li')).toHaveText(w.stack[id].map((t) => t.name));
    }
  }
});

test('each company has a jump link that lands below the header', async ({ page }) => {
  test.skip(!shows('work') || work.length < 2);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const links = page.getByRole('navigation', { name: labels.workHeading }).getByRole('link');
  await expect(links).toHaveText(work.map((w) => w.name));
  for (const [i, w] of work.entries()) {
    await links.nth(i).click();
    await expect(page).toHaveURL(new RegExp(`#job-${w.slug}$`));
    const heading = page.getByRole('heading', { level: 3, name: w.name, exact: true });
    await expect(heading).toBeInViewport({ ratio: 1 });
    const header = (await page.locator('header.top').boundingBox())!;
    expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(header.y + header.height);
  }
});

test('a name is never larger than the title of its section', async ({ page }) => {
  await page.goto('/');
  const size = (e: Element) => parseFloat(getComputedStyle(e).fontSize);
  for (const s of ['work', 'projects'] as const) {
    if (!shows(s)) continue;
    const title = await page.locator(`#${s} h2`).evaluate(size);
    for (const name of await page.locator(`#${s} h3`).all())
      expect(await name.evaluate(size)).toBeLessThan(title);
  }
});

test('every detail page opens at its title, from the home page and from the page before it', async ({
  page,
}) => {
  test.skip(!pages.length);
  for (const d of pages) {
    await page.goto('/');
    const link = page.locator(`a[href="${address(d)}"]`).first();
    await link.scrollIntoViewIfNeeded();
    await link.click();
    const title = page.getByRole('heading', { level: 1 });
    await expect(title).toHaveText(d.item.name);
    await expect(title).toBeInViewport();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    const next = page.getByRole('navigation', { name: labels.morePages }).getByRole('link');
    const expected = nextLinks(content, d);
    await expect(next).toHaveText(expected.map((n) => n.label + n.name));
    if (!expected[0] || expected[0].href.includes('#')) continue;
    await next.first().click();
    await expect(title).toHaveText(expected[0].name);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  }
});

for (const path of [...pagePaths(content).map((p) => `/${p.join('/')}`), '/nope']) {
  test(`every internal link on ${path} leads somewhere`, async ({ page, request }) => {
    await page.goto(path);
    const links = await page
      .locator('a[href]')
      .evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href));
    const internal = [...new Set(links)]
      .map((l) => new URL(l))
      .filter((l) => l.host === new URL(page.url()).host);
    expect(internal.length).toBeGreaterThan(0);
    for (const url of internal) {
      const response = await request.get(url.pathname);
      if (url.pathname !== '/nope') expect(response.status(), url.href).toBe(200);
      if (url.hash) expect(await response.text(), url.href).toContain(`id="${url.hash.slice(1)}"`);
    }
  });
}

test('a video contacts YouTube only after a click, then takes the focus', async ({ page }) => {
  const project = allProjects(content).find((p) => p.video);
  test.skip(!shows('projects') || !project);
  const calls: string[] = [];
  await page.route(/youtube|ytimg/, (route) => {
    calls.push(route.request().url());
    return route.abort();
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  const video = page.getByRole('button', { name: `${project!.video!.label}: ${project!.name}`, exact: true });
  await video.scrollIntoViewIfNeeded();
  expect(calls).toEqual([]);
  await video.click();
  const player = page.locator('iframe');
  await expect(player).toHaveAttribute(
    'src',
    new RegExp(`^https://www\\.youtube-nocookie\\.com/embed/${project!.video!.youtubeId}\\?`),
  );
  await expect(player).toHaveAttribute('title', project!.video!.title);
  await expect(player).toBeFocused();
});

test('stops light up as the page scrolls', async ({ page }) => {
  const long = pages.find((d) => d.item.page.sections.length > 3);
  test.skip(!long);
  const count = long!.item.page.sections.length;
  await page.goto(address(long!));
  await expect(page.locator('.stop')).toHaveCount(count);
  await expect.poll(() => page.locator('.stop.on').count()).toBeLessThan(count);
  await page.keyboard.press('End');
  await expect(page.locator('.stop.on')).toHaveCount(count);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('all text is there and every stop is lit', async ({ page }) => {
    await page.goto('/');
    if (shows('work')) await expect(page.getByText(work[0]!.summary)).toBeVisible();
    test.skip(!pages.length);
    await page.goto(address(pages[0]!));
    await expect(page.locator('.stop.on')).toHaveCount(pages[0]!.item.page.sections.length);
  });
});
