import { expect, test } from '@playwright/test';

test('home sections follow the order in home.yaml', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    "Where I've built it",
    'Projects',
    'Skills',
    'Education',
    'Now press this one.',
  ]);
  await expect(page.locator('#work h3')).toHaveText(['GEICO', 'Fidelity', 'LendingTree']);
});

test('each company shows its technologies under the right stop', async ({ page }) => {
  await page.goto('/');
  const at = (company: string, stop: string) =>
    page
      .getByRole('list', { name: `What I used at ${company}, by part of the system` })
      .locator('> li')
      .filter({ has: page.getByText(stop, { exact: true }) })
      .locator('li');
  await expect(at('GEICO', 'Screen')).toHaveText(['React', 'TypeScript', 'AngularJS', 'Node.js', 'Flutter']);
  await expect(at('GEICO', 'Database')).toHaveText(['PostgreSQL', 'Redis']);
  await expect(at('Fidelity', 'Queue')).toHaveText(['SQS', 'SNS', 'EventBridge']);
  await expect(at('LendingTree', 'Database')).toHaveText(['MySQL']);
});

test('only companies with a page link to one', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: /Read about my work at/ })).toHaveText([
    'Read about my work at GEICO',
    'Read about my work at Fidelity',
  ]);
});

test('detail pages lead to each other', async ({ page }) => {
  await page.goto('/work/geico');
  const next = page.getByRole('navigation', { name: 'More pages' }).getByRole('link');
  await expect(next).toHaveText(['NextFidelity']);
  await next.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fidelity');
  await expect(next).toHaveText(['PreviousGEICO', 'ProjectHangryBirds']);
  await next.last().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('HangryBirds');
  await expect(next).toHaveText(['More projectsHolly Valley and SpaceSlime']);
  await next.click();
  await expect(page.locator('#projects')).toBeInViewport();
});

for (const path of ['/', '/work/geico', '/work/fidelity', '/projects/hangrybirds', '/nope']) {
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

test('a video contacts YouTube only after a click', async ({ page }) => {
  const calls: string[] = [];
  await page.route(/youtube|ytimg/, (route) => {
    calls.push(route.request().url());
    return route.abort();
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  const video = page.getByRole('button', { name: 'Watch the demo, 5 min: HangryBirds' });
  await video.scrollIntoViewIfNeeded();
  expect(calls).toEqual([]);
  await video.click();
  await expect(page.locator('iframe')).toHaveAttribute(
    'src',
    /^https:\/\/www\.youtube-nocookie\.com\/embed\/TgPGg7zzo0U\?/,
  );
  await expect(page.locator('iframe')).toHaveAttribute('title', 'HangryBirds demo video');
});

test('stops light up as the page scrolls', async ({ page }) => {
  await page.goto('/work/geico');
  await expect(page.locator('.stop.on').nth(4)).toHaveCount(0);
  await page.keyboard.press('End');
  await expect(page.locator('.stop.on')).toHaveCount(5);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('all text is there and every stop is lit', async ({ page }) => {
    await page.goto('/work/geico');
    await expect(page.locator('.stop.on')).toHaveCount(5);
    await expect(page.getByText('I am the technical lead')).toBeVisible();
    await page.goto('/');
    await expect(page.getByText('Architected Spring Boot microservices')).toBeVisible();
  });
});
