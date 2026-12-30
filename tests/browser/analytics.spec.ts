import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { loadContent } from '../../lib/content/load';
import { allProjects, details } from '../../lib/content/paths';

const content = await loadContent();
const { site, home, contact } = content;
const { analytics } = site;
const live = new URL(site.url).origin;

test.skip(!analytics, 'ANALYTICS_ID is not set, so visits are not counted');
const { ask, privacy } = analytics ?? ({ ask: {}, privacy: {} } as NonNullable<typeof analytics>);

// A page may still be loading pictures when its test ends. Those requests no longer matter.
test.afterEach(({ page }) => page.unrouteAll({ behavior: 'ignoreErrors' }));

// Only the domain counts. The site's own googlecloud.svg icon is not a request to Google.
const GOOGLE = /^https:\/\/[^/]*(google|doubleclick)/;

type Sent = { name: string; item?: string; page_location?: string; page_title?: string };

/** Serves the local build at the live address and answers for Google, so nothing real is sent. */
async function visit(page: Page, path = '/') {
  const toGoogle: string[] = [];
  await page.route(`${live}/**`, async (route) => {
    const { pathname, search } = new URL(route.request().url());
    await route.fulfill({ response: await route.fetch({ url: `http://localhost:4180${pathname}${search}` }) });
  });
  await page.route(GOOGLE, (route) => {
    toGoogle.push(route.request().url());
    return route.fulfill({ contentType: 'text/javascript', body: '' });
  });
  await page.goto(live + path);
  return toGoogle;
}
const commands = (page: Page) =>
  page.evaluate(() =>
    ((window as unknown as { dataLayer?: ArrayLike<unknown>[] }).dataLayer ?? []).map((c) => [...Array.from(c)]),
  );
const sent = async (page: Page, name?: string) =>
  (await commands(page))
    .filter(([kind, event]) => kind === 'event' && (!name || event === name))
    .map(([, event, more]) => ({ name: event, ...(more as object) }) as Sent);
const bar = (page: Page) => page.getByRole('region', { name: ask.name });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** Keeps the page open so the event can be read after a link is clicked. */
const stay = (page: Page) =>
  page.evaluate(() => addEventListener('click', (e) => e.preventDefault()));

test.describe('outside Europe', () => {
  test.use({ timezoneId: 'America/New_York' });

  test('visits are counted without a pop-up, and advertising stays off', async ({ page }) => {
    const toGoogle = await visit(page, '/?utm_source=resume&utm_medium=pdf');
    await expect.poll(() => toGoogle.length).toBe(1);
    expect(toGoogle[0]).toContain(analytics!.id);
    await expect(bar(page)).toHaveCount(0);
    expect(await sent(page, 'page_view')).toEqual([
      expect.objectContaining({
        page_location: `${live}/?utm_source=resume&utm_medium=pdf`,
        page_title: site.title,
      }),
    ]);
    const consent = (await commands(page)).filter(([kind]) => kind === 'consent').map((c) => c[2]);
    expect(consent[0]).toMatchObject({ analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied' });
    expect(consent[1]).toMatchObject({ analytics_storage: 'denied', region: expect.arrayContaining(['FR', 'GB', 'CH']) });
  });

  test('each move to another page is one view with its own address and title', async ({ page }) => {
    const [first] = details(content);
    test.skip(!first);
    await visit(page);
    await page.locator(`a[href="/${first!.kind}/${first!.item.slug}"]`).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(first!.item.name);
    await expect.poll(async () => (await sent(page, 'page_view')).length).toBe(2);
    expect((await sent(page, 'page_view'))[1]).toMatchObject({
      page_location: `${live}/${first!.kind}/${first!.item.slug}`,
      page_title: await page.title(),
      page_referrer: `${live}/`,
    });
    expect(await page.title()).not.toBe(site.title);
  });

  test('a jump to a section is not another page view', async ({ page }) => {
    await visit(page);
    await expect.poll(async () => (await sent(page, 'page_view')).length).toBe(1);
    await page.evaluate((id) => document.querySelector<HTMLElement>(`a[href="/#${id}"]`)!.click(), home.sections[0]);
    await expect(page).toHaveURL(new RegExp(`#${home.sections[0]}$`));
    await expect.poll(() => sent(page, 'section_view')).not.toEqual([]);
    expect(await sent(page, 'page_view')).toHaveLength(1);
  });

  test('resume, contact and other links are told apart', async ({ page }) => {
    await visit(page);
    await expect.poll(async () => (await sent(page, 'page_view')).length).toBe(1);
    await stay(page);
    const expected: Partial<Sent>[] = [];
    const click = async (selector: string, name: string, item?: string) => {
      await page.locator(selector).first().evaluate((el: HTMLElement) => el.click());
      expected.push(item ? { name, item } : { name });
    };
    if (site.resume) {
      await click(`header a[href="${site.resume}"]`, 'resume_open', 'header');
      await click(`footer a[href="${site.resume}"]`, 'resume_open', 'footer');
    }
    await click(`footer a[href="${contact.button.href}"]`, 'contact_click');
    if (site.email) await click(`footer a[href="mailto:${site.email}"]`, 'email_click');
    for (const l of contact.links) await click(`footer a[href="${l.href}"]`, 'link_open', l.label);
    for (const p of allProjects(content))
      for (const l of p.links) await click(`.links a[href="${l.href}"]`, 'link_open', `${p.name}: ${l.label}`);
    const clicks = (await sent(page)).filter((e) => !['page_view', 'section_view'].includes(e.name));
    expect(clicks).toEqual(expected.map((e) => expect.objectContaining(e)));
  });

  test('a video and the first press of the button are each recorded once', async ({ page }) => {
    await visit(page);
    await expect(page.locator('.stage.ready')).toBeAttached();
    await button(page, home.button).click();
    await button(page, home.button).click();
    await expect.poll(() => sent(page, 'button_press')).toHaveLength(1);
    const project = allProjects(content).find((p) => p.video);
    test.skip(!project);
    await page.getByRole('button', { name: `${project!.video!.label}: ${project!.name}`, exact: true }).click();
    await expect.poll(() => sent(page, 'video_play')).toEqual([expect.objectContaining({ item: project!.name })]);
  });

  test('pressing the 3D button counts too', async ({ page }) => {
    await visit(page);
    await expect(page.locator('.stage.ready')).toBeAttached();
    const canvas = page.locator('canvas');
    const box = (await canvas.boundingBox())!;
    // The pointer turns into a hand over the 3D button. Its place depends on the screen size.
    let found = false;
    for (let y = 0.2; y < 0.8 && !found; y += 0.03)
      for (let x = 0.05; x < 0.45 && !found; x += 0.03) {
        await page.mouse.move(box.x + box.width * x, box.y + box.height * y);
        found = await canvas.evaluate((c) => c.style.cursor === 'pointer');
      }
    expect(found).toBe(true);
    await page.mouse.down();
    await page.mouse.up();
    await expect.poll(() => sent(page, 'button_press')).toHaveLength(1);
  });

  test('sections count when someone stops at them, not when they fly past', async ({ page }) => {
    test.skip(!home.sections.includes('contact') || home.sections.length < 3);
    await visit(page);
    await expect.poll(async () => (await sent(page, 'page_view')).length).toBe(1);
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await expect.poll(async () => (await sent(page, 'section_view')).map((e) => e.item)).toContain('contact');
    expect((await sent(page, 'section_view')).map((e) => e.item)).not.toContain(home.sections[0]);
  });

  test('a visitor can stop the counting, and allow it again', async ({ page, context }) => {
    const toGoogle = await visit(page, '/privacy');
    await expect.poll(() => toGoogle.length).toBe(1);
    await page.evaluate((id) => {
      document.cookie = '_ga=test; path=/';
      document.cookie = `_ga_${id.slice(2)}=test; path=/`;
      document.cookie = 'other=kept; path=/';
    }, analytics!.id);
    await expect(page.getByText(privacy.on)).toBeVisible();
    await button(page, privacy.stop).click();
    await expect(page.getByText(privacy.off)).toBeVisible();
    await expect(button(page, privacy.allow)).toBeFocused();
    expect((await context.cookies()).map((c) => c.name)).toEqual(['other']);
    expect(await page.evaluate((id) => Reflect.get(window, `ga-disable-${id}`), analytics!.id)).toBe(true);
    const before = (await sent(page)).length;
    await page.reload();
    await expect(page.getByText(privacy.off)).toBeVisible();
    await page.waitForTimeout(1500);
    expect(toGoogle).toHaveLength(1);
    expect(await sent(page)).toEqual([]);
    expect(before).toBeGreaterThan(0);
    await button(page, privacy.allow).click();
    await expect.poll(() => toGoogle.length).toBe(2);
    await expect.poll(async () => (await sent(page, 'page_view')).length).toBe(1);
  });

  test('the page works when Google is blocked', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await visit(page);
    await page.unroute(GOOGLE);
    await page.route(GOOGLE, (route) => route.abort());
    await page.reload({ waitUntil: 'networkidle' });
    await button(page, home.button).click();
    await expect(page.getByText(`1 ${site.labels.handled}`, { exact: true })).toBeVisible({ timeout: 20_000 });
    expect(errors).toEqual([]);
  });
});

test.describe('in Europe', () => {
  test.use({ timezoneId: 'Europe/Paris' });

  test('nothing reaches Google until the visitor accepts', async ({ page }) => {
    const toGoogle = await visit(page);
    await expect(bar(page)).toBeVisible();
    await page.waitForTimeout(1500);
    expect(toGoogle).toEqual([]);
    expect(await commands(page)).toEqual([]);
    await button(page, ask.accept).click();
    await expect(bar(page)).toHaveCount(0);
    await expect.poll(() => toGoogle.length).toBe(1);
    expect(await sent(page, 'page_view')).toHaveLength(1);
    expect(await commands(page)).toContainEqual(['consent', 'update', { analytics_storage: 'granted' }]);
    await page.reload();
    await expect.poll(() => toGoogle.length).toBe(2);
    await expect(bar(page)).toHaveCount(0);
  });

  test('declining is remembered, and the privacy page can reverse it', async ({ page }) => {
    const toGoogle = await visit(page);
    await button(page, ask.decline).click();
    await expect(bar(page)).toHaveCount(0);
    await page.reload();
    await page.waitForTimeout(1500);
    await expect(bar(page)).toHaveCount(0);
    expect(toGoogle).toEqual([]);
    await page.getByRole('link', { name: privacy.link, exact: true }).click();
    await button(page, privacy.allow).click();
    await expect.poll(() => toGoogle.length).toBe(1);
  });

  test('a choice holds until the page closes when storage is blocked', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('blocked');
        },
      });
    });
    const toGoogle = await visit(page);
    await button(page, ask.accept).click();
    await expect(bar(page)).toHaveCount(0);
    await expect.poll(() => toGoogle.length).toBe(1);
  });

  test('the bar works by keyboard, is readable, and leaves the button free', async ({ page, viewport }) => {
    await visit(page);
    await expect(bar(page)).toBeVisible();
    for (const theme of ['dark', 'light']) {
      await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => v.id)).toEqual([]);
    }
    const top = (await bar(page).boundingBox())!.y;
    const press = (await button(page, home.button).boundingBox())!;
    expect(press.y + press.height).toBeLessThan(top);
    const sizes = await Promise.all([ask.accept, ask.decline].map((n) => button(page, n).boundingBox()));
    expect(sizes[0]!.height).toBe(sizes[1]!.height);
    expect(sizes[0]!.width).toBe(sizes[1]!.width);
    await page.setViewportSize({ width: Math.min(viewport!.width, 320), height: 640 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await button(page, ask.decline).focus();
    await page.keyboard.press('Enter');
    await expect(bar(page)).toHaveCount(0);
  });
});

test('nothing is counted at a local address', async ({ page }) => {
  const toGoogle: string[] = [];
  await page.route(GOOGLE, (route) => {
    toGoogle.push(route.request().url());
    return route.abort();
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  expect(toGoogle).toEqual([]);
  expect(await commands(page)).toEqual([]);
  await expect(bar(page)).toHaveCount(0);
});
