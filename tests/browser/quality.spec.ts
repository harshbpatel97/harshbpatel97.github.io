import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { loadContent } from '../../lib/content/load';
import { pagePaths } from '../../lib/content/paths';
import { findPhone } from '../../lib/content/private';

const content = await loadContent();
const pages = pagePaths(content).map((p) => `/${p.join('/')}`);
const site = content.site.url;

for (const path of [...pages, '/nope']) {
  for (const theme of ['dark', 'light']) {
    test(`${path} in ${theme} is accessible and loads cleanly`, async ({ page, baseURL }) => {
      const problems: string[] = [];
      page.on('pageerror', (e) => problems.push(e.message));
      page.on('response', (r) => {
        if (r.url().startsWith(baseURL!) && r.status() >= 400 && r.url() !== baseURL + '/nope')
          problems.push(`${r.status()} ${r.url()}`);
      });
      page.on('requestfailed', (r) => {
        if (r.url().startsWith(baseURL!) && r.failure()?.errorText !== 'net::ERR_ABORTED')
          problems.push(`failed ${r.url()}`);
      });
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
      await page.goto(path, { waitUntil: 'networkidle' });
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);

      const broken = await page.evaluate(async () => {
        for (const i of document.images) i.loading = 'eager';
        await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
        return [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src);
      });
      expect(broken).toEqual([]);
      expect(problems).toEqual([]);
    });
  }

  test(`${path} never scrolls sideways`, async ({ page, viewport }) => {
    await page.goto(path);
    for (const width of viewport!.width < 760 ? [320, 390] : [768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      const wide = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('main *, header *, footer *')]
          .filter(
            (e) => e.offsetParent && !e.closest('.tags') && e.getBoundingClientRect().right > innerWidth + 1,
          )
          .map((e) => `${e.tagName}.${e.className}`),
      );
      expect(wide, `at ${width}`).toEqual([]);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
        `at ${width}`,
      ).toBeLessThanOrEqual(0);
    }
  });
}

test('every page describes itself for search and link previews', async ({ page, request }) => {
  const titles = new Set<string>();
  for (const path of pages) {
    await page.goto(path);
    const meta = (key: string) =>
      page.locator(`meta[property="${key}"], meta[name="${key}"]`).getAttribute('content');
    titles.add(await page.title());
    expect((await meta('description'))!.length).toBeGreaterThan(20);
    expect(await page.locator('link[rel=canonical]').getAttribute('href')).toBe(
      path === '/' ? site : site + path,
    );
    expect(await meta('og:title')).toBe(await page.title());
    const image = new URL((await meta('og:image'))!);
    expect(image.origin).toBe(site);
    expect((await request.get(image.pathname)).status()).toBe(200);
  }
  expect(titles.size).toBe(pages.length);
});

test('the sitemap lists exactly the pages', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual(
    pages.map((p) => (p === '/' ? site : site + p)),
  );
});

test('no placeholder or private text is published', async ({ request }) => {
  for (const path of pages) {
    const html = await (await request.get(path)).text();
    expect(html).not.toMatch(/lorem|TODO|undefined<|mockup/i);
    // The only email address published is the one in CONTACT_EMAIL. The page data
    // inside scripts escapes its quotes, so a backslash ends an address too.
    const mails = html.match(/mailto:[^"'\s<>\\]*/g) ?? [];
    expect(mails.filter((m) => m !== `mailto:${content.site.email}`)).toEqual([]);
    const text = html.replace(/<script[^]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ');
    expect(findPhone(text)).toBe(false);
  }
});
