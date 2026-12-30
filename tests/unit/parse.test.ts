import { expect, test } from 'vitest';
import { parseContent } from '@/lib/content/parse';
import { edit, files } from './fixture';

const problems = (all: Record<string, string>) => {
  const result = parseContent(all);
  return result.ok ? [] : result.problems;
};

test('valid files become ordered content with technologies looked up', () => {
  const result = parseContent(files());
  if (!result.ok) throw new Error(JSON.stringify(result.problems));
  const { work, projects } = result.content;
  expect(work.map((w) => w.slug)).toEqual(['zeta', 'acme']);
  expect(work[1]!.stack.api).toEqual([
    { id: 'rest', name: 'REST', icon: '/icons/rest.svg' },
    { id: 'java', name: 'Java', icon: '/icons/java.svg' },
  ]);
  expect(work[1]!.stack.queue).toEqual([]);
  expect(projects.featured.slug).toBe('bird');
  expect(projects.others.map((p) => p.slug)).toEqual(['store']);
});

test('an unknown field is reported by file and name', () => {
  expect(problems(edit('work/acme.yaml', 'role:', 'ordr: 1\nrole:'))).toEqual([
    expect.objectContaining({ file: 'work/acme.yaml', field: 'ordr' }),
  ]);
});

test('a missing field says it is missing', () => {
  expect(problems(edit('work/acme.yaml', 'summary: Things\n', ''))).toEqual([
    { file: 'work/acme.yaml', field: 'summary', message: 'is missing' },
  ]);
});

test('a listed company or project without a file is named', () => {
  expect(problems(edit('home.yaml', 'acme]', 'nowhere]'))[0]!.message).toContain('work/nowhere.yaml');
  expect(problems(edit('home.yaml', '[store]', '[nothing]'))[0]!.message).toContain('projects/nothing.yaml');
});

test('an unknown technology is named with its place', () => {
  const [problem] = problems(edit('work/acme.yaml', '[rest, java]', '[rest, jvaa]'));
  expect(problem).toMatchObject({ file: 'work/acme.yaml', field: 'stack.api' });
  expect(problem!.message).toContain('jvaa');
});

test('all six stops are required', () => {
  expect(problems(edit('home.yaml', '  queue: { name: Queue, line: Three }\n', ''))).toEqual([
    { file: 'home.yaml', field: 'stops.queue', message: 'is missing' },
  ]);
});

test.each([
  ['a company twice', '[zeta, acme]', '[zeta, zeta]', 'work'],
  ['a project twice', '[store]', '[bird]', 'projects.others'],
  ['a section twice', 'skills, education', 'skills, skills', 'sections'],
])('listing %s is a problem', (_, from, to, field) => {
  expect(problems(edit('home.yaml', from, to))).toEqual([
    expect.objectContaining({ file: 'home.yaml', field }),
  ]);
});

test.each(['http://x.com', 'mailto:someone@x.com', 'javascript:alert(1)', 'example.com'])(
  'the link %s is refused',
  (href) => {
    expect(problems(edit('projects/store.yaml', 'https://example.com', href))).toEqual([
      expect.objectContaining({ file: 'projects/store.yaml', field: 'links.0.href' }),
    ]);
  },
);

test('colors must be six-digit hex', () => {
  expect(problems(edit('site.yaml', '#ffd02e', 'yellow'))).toEqual([
    expect.objectContaining({ file: 'site.yaml', field: 'colors.event' }),
  ]);
});

test('broken files are all reported together', () => {
  const all = files();
  all['skills.yaml'] = '';
  all['site.yaml'] = 'title: "unclosed';
  all['contact.yaml'] = '# only a comment';
  expect(new Set(problems(all).map((p) => p.file))).toEqual(
    new Set(['skills.yaml', 'site.yaml', 'contact.yaml']),
  );
});

test('a missing required file is reported', () => {
  const all = files();
  delete all['education.yaml'];
  expect(problems(all)).toEqual([expect.objectContaining({ file: 'education.yaml' })]);
});

test('a file that is not listed is still checked', () => {
  const all = { ...files(), 'projects/draft.yaml': 'name: Draft' };
  expect(problems(all).every((p) => p.file === 'projects/draft.yaml')).toBe(true);
  expect(problems(all).length).toBeGreaterThan(0);
});

test('a phone number anywhere is refused', () => {
  expect(problems(edit('home.yaml', 'An intro', 'Call 555-010-0199'))).toEqual([
    expect.objectContaining({ file: 'home.yaml' }),
  ]);
});

test.each(['2018', '4.0', '3.10', 'yes'])('the unquoted value %s stays exactly as written', (value) => {
  const result = parseContent(edit('work/acme.yaml', '2020 to 2024', value));
  expect(result.ok && result.content.work[1]!.dates).toBe(value);
});

test('a site address with a slash at the end is refused', () => {
  expect(problems(edit('site.yaml', 'https://example.com', 'https://example.com/'))).toEqual([
    expect.objectContaining({ file: 'site.yaml', field: 'url' }),
  ]);
});

const words = edit(
  'site.yaml',
  '\nlabels:',
  `
analytics:
  ask: { name: Visits, text: May I?, accept: Accept, decline: Decline }
  privacy:
    link: Privacy
    title: What I count
    intro: Not much
    points: [{ name: Pages, text: Which ones }]
    on: Counted
    stop: Stop
    off: Not counted
    allow: Allow
labels:`,
);
const counting = (all: Record<string, string>, analyticsId?: string) => {
  const result = parseContent(all, { analyticsId });
  return result.ok ? result.content.site.analytics : result.problems;
};

test('visits are counted only with both an ID and the words', () => {
  expect(counting(words, 'G-ABC123DEF4')).toMatchObject({ id: 'G-ABC123DEF4', ask: { accept: 'Accept' } });
  expect(counting(words)).toBeUndefined();
  expect(counting(words, '')).toBeUndefined(); // GitHub passes an unset variable as empty text
  expect(counting(files(), 'G-ABC123DEF4')).toBeUndefined();
});

test('a malformed Google Analytics ID is named', () => {
  expect(counting(words, 'UA-12345-1')).toEqual([
    { file: 'ANALYTICS_ID', field: '', message: 'must look like G-ABC123DEF4' },
  ]);
});

const resume = (link?: string) => {
  const result = parseContent(files(), { resume: link });
  return result.ok ? result.content.site.resume : result.problems;
};
const drive = 'https://drive.google.com/file/d/FAKE_resume-id/view';

test.each([drive, `${drive}?usp=sharing`])('the resume link %s is accepted', (link) => {
  expect(resume(link)).toBe(link);
});

test('there is no resume without a link', () => {
  expect(resume()).toBeUndefined();
  expect(resume('')).toBeUndefined();
});

test.each([
  'https://drive.google.com/drive/folders/FAKE_folder-id',
  'https://example.com/file/d/FAKE_resume-id/view',
  '/files/resume.pdf',
])('the resume link %s is refused', (link) => {
  expect(resume(link)).toEqual([
    { file: 'RESUME_URL', field: '', message: 'must look like https://drive.google.com/file/d/ABC123/view' },
  ]);
});

test('a resume in site.yaml is refused', () => {
  expect(problems(edit('site.yaml', 'colors:', `resume: ${drive}\ncolors:`))).toEqual([
    { file: 'site.yaml', field: 'resume', message: 'is not a known field' },
  ]);
});

const email = (address?: string) => {
  const result = parseContent(files(), { email: address });
  return result.ok ? result.content.site.email : result.problems;
};

test('the contact email is accepted', () => {
  expect(email('me@example.com')).toBe('me@example.com');
});

test('there is no email without an address', () => {
  expect(email()).toBeUndefined();
  expect(email('')).toBeUndefined();
});

test.each(['me', 'me@example', 'mailto:me@example.com', 'me@example.com?subject=hi'])(
  'the email %s is refused',
  (address) => {
    expect(email(address)).toEqual([
      { file: 'CONTACT_EMAIL', field: '', message: 'must look like name@example.com' },
    ]);
  },
);
