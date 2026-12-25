import type { Content, Page, Project, Work } from './types';

type Detail =
  { kind: 'work'; item: Work & { page: Page } } | { kind: 'projects'; item: Project & { page: Page } };

export const allProjects = ({ projects }: Content) => [projects.featured, ...projects.others];

/** Every item that has its own page and whose section is shown. */
export function details(content: Content): Detail[] {
  const shown = (section: 'work' | 'projects') => content.home.sections.includes(section);
  return [
    ...(shown('work') ? content.work : []).flatMap((item) =>
      item.page ? [{ kind: 'work' as const, item: { ...item, page: item.page } }] : [],
    ),
    ...(shown('projects') ? allProjects(content) : []).flatMap((item) =>
      item.page ? [{ kind: 'projects' as const, item: { ...item, page: item.page } }] : [],
    ),
  ];
}

export const pagePaths = (content: Content): string[][] => [
  [],
  ...details(content).map((d) => [d.kind, d.item.slug]),
  ...(content.site.analytics ? [['privacy']] : []),
];

export type NextLink = { href: string; label: string; name: string };

/** The links at the end of a detail page. */
export function nextLinks(content: Content, { kind, item }: Detail): NextLink[] {
  const { labels } = content.site;
  if (kind === 'projects') {
    const others = allProjects(content)
      .filter((p) => p.slug !== item.slug)
      .map((p) => p.name);
    return others.length
      ? [{ href: '/#projects', label: labels.moreProjects, name: new Intl.ListFormat('en').format(others) }]
      : [];
  }
  const all = details(content),
    work = all.filter((d) => d.kind === 'work'),
    at = work.findIndex((d) => d.item.slug === item.slug);
  const link = (d: Detail | undefined, label: string) =>
    d ? [{ href: `/${d.kind}/${d.item.slug}`, label, name: d.item.name }] : [];
  return [
    ...link(work[at - 1], labels.previous),
    ...link(work[at + 1], labels.next),
    ...(work[at + 1]
      ? []
      : link(
          all.find((d) => d.kind === 'projects'),
          labels.nextProject,
        )),
  ];
}
