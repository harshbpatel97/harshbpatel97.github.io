import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { loadContent } from '@/lib/content/load';
import { pdf } from '../pdf.mjs';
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
const withResume = () => edit('site.yaml', 'colors:', 'resume: /files/resume.pdf\ncolors:');

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'portfolio-'));
  for (const f of ['icons/java.svg', 'icons/rest.svg', 'icons/sql.svg']) await put(`public/${f}`);
  for (const f of ['acme.png', 'zeta.png', 'bird.jpg', 'store.jpg']) await put(`public/images/${f}`);
});
afterEach(() => rm(root, { recursive: true }));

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

test('a missing icon is named', async () => {
  await rm(join(root, 'public/icons/java.svg'));
  await expect(load()).rejects.toThrow('technologies.yaml: java: public/icons/java.svg does not exist');
});

test('every problem is in one message', async () => {
  const content = edit('work/acme.yaml', 'role:', 'rolle:');
  content['projects/store.yaml'] = content['projects/store.yaml']!.replace('text:', 'txet:');
  await expect(load(content)).rejects.toThrow(/work\/acme\.yaml: rolle:[^]*projects\/store\.yaml: txet:/);
});

test('a missing resume is named', async () => {
  await expect(load(withResume())).rejects.toThrow(
    'site.yaml: resume: public/files/resume.pdf does not exist',
  );
});

test('a resume with a phone number is refused', async () => {
  await put('public/files/resume.pdf', pdf('Call 555-010-0199'));
  await expect(load(withResume())).rejects.toThrow(
    'site.yaml: resume: the PDF contains something that looks like a phone number',
  );
});

test('a resume without one is accepted', async () => {
  await put('public/files/resume.pdf', pdf('Senior engineer, 2020 to 2024'));
  expect((await load(withResume())).site.resume).toBe('/files/resume.pdf');
});
