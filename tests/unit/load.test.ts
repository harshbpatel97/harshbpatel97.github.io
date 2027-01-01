import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { loadContent } from '@/lib/content/load';
import { edit, files } from './fixture';

let root: string;
const put = async (path: string, text = '') => {
  await mkdir(dirname(join(root, path)), { recursive: true });
  await writeFile(join(root, path), text);
};
const load = async (content = files()) => {
  for (const [file, text] of Object.entries(content)) await put(`content/${file}`, text);
  return loadContent(join(root, 'content'), join(root, 'public'));
};

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'portfolio-'));
  for (const f of ['icons/java.svg', 'icons/rest.svg', 'icons/sql.svg']) await put(`public/${f}`);
  for (const f of ['acme.png', 'zeta.png', 'bird.jpg', 'store.jpg']) await put(`public/images/${f}`);
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(root, { recursive: true });
});

test('the content of this site is valid', async () => {
  await expect(loadContent('content', 'public')).resolves.toBeDefined();
});

test('files are read from the folders', async () => {
  const { work, projects } = await load();
  expect(work.map((w) => w.name)).toEqual(['Zeta', 'Acme']);
  expect(projects.featured.name).toBe('Bird');
});

test('a missing picture is named', async () => {
  await rm(join(root, 'public/images/acme.png'));
  await expect(load()).rejects.toThrow('work/acme.yaml: logo: public/images/acme.png does not exist');
});

test('a school can have a logo, and a missing one is named', async () => {
  const content = edit('education.yaml', 'degree: A degree', 'degree: A degree, logo: /images/school.png');
  await expect(load(content)).rejects.toThrow('education.yaml: 0.logo: public/images/school.png does not exist');
  await put('public/images/school.png');
  expect((await load(content)).education[0]!.logo).toBe('/images/school.png');
});

test('a school does not need a logo', async () => {
  expect((await load()).education).toEqual([{ school: 'A School', degree: 'A degree' }]);
});

test('a missing icon is named', async () => {
  await rm(join(root, 'public/icons/java.svg'));
  await expect(load()).rejects.toThrow('technologies.yaml: java: public/icons/java.svg does not exist');
});

test('every problem is in one message', async () => {
  const content = edit('work/acme.yaml', 'role:', 'rolle:');
  content['projects/store.yaml'] = content['projects/store.yaml']!.replace('text:', 'txet:');
  await expect(load(content)).rejects.toThrow(/work\/acme\.yaml: rolle:[^]*projects\/store\.yaml: txet:/);
});

test('the resume link comes from RESUME_URL', async () => {
  const link = 'https://drive.google.com/file/d/FAKE_resume-id/view';
  vi.stubEnv('RESUME_URL', link);
  expect((await load()).site.resume).toBe(link);
});
