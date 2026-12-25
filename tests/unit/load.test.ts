import { cp, mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { loadContent } from '@/lib/content/load';

let root: string;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'portfolio-'));
  await cp('content', join(root, 'content'), { recursive: true });
  await cp('public', join(root, 'public'), { recursive: true });
});
afterEach(() => rm(root, { recursive: true }));

const load = () => loadContent(join(root, 'content'), join(root, 'public'));
const change = async (file: string, from: string, to: string) => {
  const path = join(root, 'content', file),
    text = await readFile(path, 'utf8');
  expect(text).toContain(from);
  await writeFile(path, text.replace(from, to));
};
// The smallest PDF that shows one line of text.
const pdf = (line: string) => {
  const stream = `BT /F1 12 Tf 20 100 Td (${line}) Tj ET`;
  const objects = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 400 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
    `<</Length ${stream.length}>>stream\n${stream}\nendstream`,
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
  ];
  let out = '%PDF-1.4\n';
  const offsets = objects.map((o, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj${o}endobj\n`;
    return at;
  });
  const start = out.length;
  out += `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  return `${out}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`;
};
const addResume = async (line: string) => {
  await mkdir(join(root, 'public/files'), { recursive: true });
  await writeFile(join(root, 'public/files/resume.pdf'), pdf(line));
  await change('site.yaml', 'colors:', 'resume: /files/resume.pdf\ncolors:');
};

test('the real content loads in the approved order', async () => {
  const { work, projects } = await load();
  expect(work.map((w) => w.slug)).toEqual(['geico', 'fidelity', 'lendingtree']);
  expect(projects.featured.slug).toBe('hangrybirds');
  expect(projects.others.map((p) => p.slug)).toEqual(['holly-valley', 'spaceslime']);
});

test('databases are in order', async () => {
  const [geico, , lendingtree] = (await load()).work;
  expect(geico!.stack.database.map((t) => t.name)).toEqual(['PostgreSQL', 'Redis']);
  expect(lendingtree!.stack.database.map((t) => t.name)).toEqual(['MySQL']);
});

test('the featured project has the expected links', async () => {
  expect(JSON.stringify((await load()).projects.featured)).not.toContain('github.com');
});

test('a missing picture is named', async () => {
  await rm(join(root, 'public/images/logo-geico.png'));
  await expect(load()).rejects.toThrow('work/geico.yaml: logo: public/images/logo-geico.png does not exist');
});

test('a missing icon is named', async () => {
  await rm(join(root, 'public/icons/java.svg'));
  await expect(load()).rejects.toThrow('technologies.yaml: java: public/icons/java.svg does not exist');
});

test('every problem is in one message', async () => {
  await change('work/geico.yaml', 'role:', 'rolle:');
  await change('projects/spaceslime.yaml', 'name:', 'nmae:');
  await expect(load()).rejects.toThrow(/work\/geico\.yaml: rolle:[^]*projects\/spaceslime\.yaml: nmae:/);
});

test('a missing resume is named', async () => {
  await change('site.yaml', 'colors:', 'resume: /files/resume.pdf\ncolors:');
  await expect(load()).rejects.toThrow('site.yaml: resume: public/files/resume.pdf does not exist');
});

test('a resume with a phone number is refused', async () => {
  await addResume('Call 555-010-0199');
  await expect(load()).rejects.toThrow(
    'site.yaml: resume: the PDF contains something that looks like a phone number',
  );
});

test('a resume without one is accepted', async () => {
  await addResume('Senior engineer, 2020 to 2024');
  expect((await load()).site.resume).toBe('/files/resume.pdf');
});
