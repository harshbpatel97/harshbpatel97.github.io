import { expect, test } from 'vitest';
import { details, nextLinks, pagePaths } from '@/lib/content/paths';
import { parseContent } from '@/lib/content/parse';
import { files } from './fixture';

const page = 'page: { tagline: T, facts: [], sections: [] }\n';
const content = (change: (all: Record<string, string>) => void = () => {}) => {
  const all = files();
  all['work/acme.yaml'] += page;
  all['projects/bird.yaml'] += page;
  change(all);
  const result = parseContent(all);
  if (!result.ok) throw new Error(JSON.stringify(result.problems));
  return result.content;
};
const next = (c: ReturnType<typeof content>, slug: string) =>
  nextLinks(
    c,
    details(c).find((d) => d.item.slug === slug)!,
  ).map((l) => `${l.label} ${l.name} ${l.href}`);

test('only items with a page get an address', () => {
  expect(pagePaths(content())).toEqual([[], ['work', 'zeta'], ['work', 'acme'], ['projects', 'bird']]);
});

test('hiding a section hides its pages', () => {
  const c = content((all) => {
    all['home.yaml'] = all['home.yaml']!.replace('[work, projects,', '[work,');
  });
  expect(pagePaths(c)).toEqual([[], ['work', 'zeta'], ['work', 'acme']]);
  expect(next(c, 'acme')).toEqual(['previous Zeta /work/zeta']);
});

test('pages lead from work to work, then to the first project, then to the other projects', () => {
  const c = content();
  expect(next(c, 'zeta')).toEqual(['next Acme /work/acme']);
  expect(next(c, 'acme')).toEqual(['previous Zeta /work/zeta', 'nextProject Bird /projects/bird']);
  expect(next(c, 'bird')).toEqual(['moreProjects Store /#projects']);
});
