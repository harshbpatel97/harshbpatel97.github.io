import { z } from 'zod';

const text = z.string().trim().min(1, 'is empty');
const link = z.strictObject({
  label: text,
  href: z.url({ protocol: /^https$/, error: 'must be a full https:// address' }),
});
const color = z.string().regex(/^#[0-9a-f]{6}$/i, 'must be a six-digit color such as "#ffd02e"');
const image = z.string().regex(/^\/images\/[\w.-]+$/, 'must look like /images/name.jpg');
const slug = z.string().regex(/^[a-z0-9-]+$/, 'must use lowercase letters, numbers and dashes');
const techs = z.array(z.string());
const unique = <T extends z.ZodType<string>>(item: T) =>
  z.array(item).refine((list) => new Set(list).size === list.length, 'lists the same name twice');
const words = <K extends string>(...keys: K[]) =>
  z.strictObject(Object.fromEntries(keys.map((k) => [k, text])) as Record<K, typeof text>);

const page = z.strictObject({
  tagline: text,
  facts: z.array(z.strictObject({ label: text, value: text })),
  sections: z.array(
    z.strictObject({
      heading: text,
      text: text.optional(),
      tech: techs.default([]),
      features: z.array(z.strictObject({ name: text, text })).default([]),
      flow: z
        .strictObject({ steps: z.array(z.strictObject({ name: text, tech: techs })).min(1), note: text })
        .optional(),
    }),
  ),
});

const stop = z.strictObject({ name: text, line: text });

export const schemas = {
  site: z.strictObject({
    title: text,
    description: text,
    url: z
      .url({ protocol: /^https$/, error: 'must be a full https:// address' })
      .refine((url) => !url.endsWith('/'), 'must not end with /'),
    resume: z
      .string()
      .regex(/^\/files\/[\w.-]+\.pdf$/, 'must look like /files/resume.pdf')
      .optional(),
    analytics: z
      .strictObject({
        id: z.string().regex(/^G-[A-Z0-9]{6,12}$/, 'must look like G-ABC123DEF4'),
        ask: words('name', 'text', 'accept', 'decline'),
        privacy: z.strictObject({
          link: text,
          title: text,
          intro: text,
          points: z.array(z.strictObject({ name: text, text })).min(1),
          on: text,
          stop: text,
          off: text,
          allow: text,
        }),
      })
      .optional(),
    colors: z.strictObject({ event: color, link: z.strictObject({ light: color, dark: color }) }),
    labels: words(
      'skip',
      'nav',
      'menu',
      'close',
      'light',
      'dark',
      'lightName',
      'darkName',
      'resume',
      'resumeButton',
      'navWork',
      'navProjects',
      'navContact',
      'workHeading',
      'projectsHeading',
      'skillsHeading',
      'educationHeading',
      'workLink',
      'projectLink',
      'allWork',
      'allProjects',
      'builtWith',
      'stops',
      'stackAt',
      'previous',
      'next',
      'nextProject',
      'moreProjects',
      'morePages',
      'handled',
      'waiting',
      'working',
    ),
    notFound: words('title', 'text', 'button'),
  }),
  home: z.strictObject({
    headline: text,
    intro: text,
    note: text,
    button: text,
    buttonFull: text,
    hint: text,
    stops: z.strictObject({
      screen: stop,
      api: stop,
      queue: stop,
      service: stop,
      database: stop,
      monitoring: stop,
    }),
    sections: unique(z.enum(['work', 'projects', 'skills', 'education', 'contact'])),
    work: unique(slug),
    projects: z.strictObject({ featured: slug, others: unique(slug) }),
  }),
  technologies: z.record(z.string(), z.strictObject({ name: text, icon: slug })),
  skills: z.array(z.strictObject({ name: text, tech: techs })),
  education: z.array(z.strictObject({ school: text, degree: text })),
  contact: z.strictObject({ heading: text, button: link, links: z.array(link) }),
  work: z.strictObject({
    name: text,
    logo: image,
    role: text,
    dates: text,
    summary: text,
    points: z.array(text).default([]),
    stack: z
      .strictObject({
        screen: techs.default([]),
        api: techs.default([]),
        queue: techs.default([]),
        service: techs.default([]),
        database: techs.default([]),
        monitoring: techs.default([]),
      })
      .prefault({}),
    tools: techs.default([]),
    page: page.optional(),
  }),
  project: z.strictObject({
    name: text,
    tagline: text.optional(),
    text,
    image,
    tech: techs.default([]),
    video: z
      .strictObject({
        youtubeId: z.string().regex(/^[\w-]{11}$/, 'must be the 11-character YouTube ID'),
        title: text,
        label: text,
      })
      .optional(),
    links: z.array(link).default([]),
    credit: text.optional(),
    page: page.optional(),
  }),
};
