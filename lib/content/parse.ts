import { parse } from 'yaml';
import type { z } from 'zod';
import { findPhone } from './private';
import { schemas } from './schema';
import type { Content, Problem, Project, Tech, Work } from './types';

type Settings = { analyticsId?: string; resume?: string; email?: string };
type Result = { ok: true; content: Content } | { ok: false; problems: Problem[] };
const iconPath = (icon: string) => `/icons/${icon}.svg`;
const TECH_LISTS = new Set(['tech', 'tools', 'screen', 'api', 'queue', 'service', 'database', 'monitoring']);

/**
 * Turns the raw files, keyed by path inside `content/`, into content. Reports every problem at once.
 * Without an analytics ID, visits are not counted. Without a resume link, there are no resume links.
 */
export function parseContent(files: Record<string, string>, settings: Settings = {}): Result {
  const { analyticsId, resume, email } = settings;
  const problems: Problem[] = [];
  const report = (file: string, field: string, message: string) => {
    problems.push({ file, field, message });
  };

  function read<S extends z.ZodType>(file: string, schema: S): z.output<S> | undefined {
    const raw = files[file];
    if (raw === undefined) return void report(file, '', 'is missing');
    if (findPhone(raw)) report(file, '', 'contains something that looks like a phone number');
    let data: unknown;
    try {
      // Reads every value as text, so 4.0 stays "4.0" instead of becoming the number 4.
      data = parse(raw, { schema: 'failsafe' });
    } catch (error) {
      return void report(file, '', `is not valid YAML: ${(error as Error).message.split('\n')[0]}`);
    }
    if (data === null || data === undefined) return void report(file, '', 'is empty');
    const result = schema.safeParse(data);
    if (result.success) return result.data;
    for (const issue of result.error.issues) {
      if (issue.code === 'unrecognized_keys') {
        for (const key of issue.keys) report(file, [...issue.path, key].join('.'), 'is not a known field');
      } else {
        report(
          file,
          issue.path.join('.'),
          issue.message.includes('received undefined') ? 'is missing' : issue.message,
        );
      }
    }
  }

  const site = read('site.yaml', schemas.site);
  const home = read('home.yaml', schemas.home);
  const technologies = read('technologies.yaml', schemas.technologies);

  // Replaces each list of technology names with the technologies themselves.
  function resolve(file: string, value: unknown, path: string[] = []): unknown {
    if (Array.isArray(value)) {
      if (!TECH_LISTS.has(path.at(-1) ?? ''))
        return value.map((v, i) => resolve(file, v, [...path, String(i)]));
      return value.map((id: string): Tech => {
        const tech = technologies && Object.hasOwn(technologies, id) ? technologies[id] : undefined;
        if (technologies && !tech) report(file, path.join('.'), `"${id}" is not in technologies.yaml`);
        return { id, name: tech?.name ?? id, icon: iconPath(tech?.icon ?? id) };
      });
    }
    if (value === null || typeof value !== 'object') return value;
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolve(file, v, [...path, k])]));
  }
  const load = <T>(file: string, schema: z.ZodType) => {
    const data = read(file, schema);
    return data === undefined ? undefined : (resolve(file, data) as T);
  };

  const folder = <T>(name: string, schema: z.ZodType) =>
    new Map(
      Object.keys(files)
        .filter((f) => f.startsWith(`${name}/`))
        .map((file) => {
          const slug = file.slice(name.length + 1).replace(/\.yaml$/, '');
          const item = load<T>(file, schema);
          return [slug, item && { ...item, slug }] as const;
        }),
    );
  const skills = load<Content['skills']>('skills.yaml', schemas.skills);
  const education = load<Content['education']>('education.yaml', schemas.education);
  const contact = load<Content['contact']>('contact.yaml', schemas.contact);
  const work = folder<Work>('work', schemas.work);
  const projects = folder<Project>('projects', schemas.project);

  if (home) {
    const listed = [
      ...home.work.map((s) => ['work', s, 'work'] as const),
      ['projects', home.projects.featured, 'projects.featured'] as const,
      ...home.projects.others.map((s) => ['projects', s, 'projects.others'] as const),
    ];
    for (const [name, slug, field] of listed) {
      if (!(name === 'work' ? work : projects).has(slug))
        report('home.yaml', field, `lists "${slug}", but ${name}/${slug}.yaml does not exist`);
    }
    if (home.projects.others.includes(home.projects.featured))
      report('home.yaml', 'projects.others', 'also lists the featured project');
  }

  if (analyticsId && !/^G-[A-Z0-9]{6,12}$/.test(analyticsId))
    report('ANALYTICS_ID', '', 'must look like G-ABC123DEF4');
  if (resume && !/^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/view(\?usp=\w+)?$/.test(resume))
    report('RESUME_URL', '', 'must look like https://drive.google.com/file/d/ABC123/view');
  if (email && !/^[^\s@"<>?:]+@[^\s@"<>?:]+\.[a-z]{2,}$/i.test(email))
    report('CONTACT_EMAIL', '', 'must look like name@example.com');

  if (problems.length || !site || !home || !technologies || !skills || !education || !contact)
    return { ok: false, problems };
  const { analytics, ...restOfSite } = site;
  const { work: workOrder, projects: projectOrder, ...rest } = home;
  return {
    ok: true,
    content: {
      site: {
        ...restOfSite,
        ...(analytics && analyticsId && { analytics: { id: analyticsId, ...analytics } }),
        ...(resume && { resume }),
        ...(email && { email }),
      },
      home: rest,
      skills,
      education,
      contact,
      technologies: Object.entries(technologies).map(([id, t]) => ({
        id,
        name: t.name,
        icon: iconPath(t.icon),
      })),
      work: workOrder.map((s) => work.get(s)!),
      projects: {
        featured: projects.get(projectOrder.featured)!,
        others: projectOrder.others.map((s) => projects.get(s)!),
      },
    },
  };
}
