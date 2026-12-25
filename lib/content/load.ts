import { access, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parseContent } from './parse';
import { findPhone } from './private';
import type { Content, Problem } from './types';

const fail = (problems: Problem[]) => {
  const lines = problems.map((p) => [p.file, p.field, p.message].filter(Boolean).join(': '));
  return new Error(
    `The content has ${problems.length} problem${problems.length > 1 ? 's' : ''}:\n${lines.join('\n')}`,
  );
};

async function pdfText(path: string) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const pdf = await getDocument({ data: new Uint8Array(await readFile(path)), verbosity: 0 }).promise;
  const pages = await Promise.all(
    Array.from({ length: pdf.numPages }, async (_, i) => {
      const { items } = await (await pdf.getPage(i + 1)).getTextContent();
      return items.map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : '')).join('');
    }),
  );
  return pages.join('\n');
}

/** Reads and checks everything in `content/`. Throws one error that lists every problem. */
export async function loadContent(
  dir = process.env.CONTENT_DIR ?? 'content',
  publicDir = 'public',
): Promise<Content> {
  const names = (await readdir(dir, { recursive: true })).filter((n) => n.endsWith('.yaml'));
  const files = await Promise.all(
    names.map(async (n) => [n.replaceAll('\\', '/'), await readFile(join(dir, n), 'utf8')]),
  );
  const result = parseContent(Object.fromEntries(files), process.env.ANALYTICS_ID);
  if (!result.ok) throw fail(result.problems);

  const { content } = result,
    { resume } = content.site;
  const assets = [
    ...content.technologies.map((t) => ['technologies.yaml', t.id, t.icon] as const),
    ...content.work.map((w) => [`work/${w.slug}.yaml`, 'logo', w.logo] as const),
    ...[content.projects.featured, ...content.projects.others].map(
      (p) => [`projects/${p.slug}.yaml`, 'image', p.image] as const,
    ),
    ...(resume ? [['site.yaml', 'resume', resume] as const] : []),
  ];
  const checks = await Promise.all(
    assets.map(async ([file, field, path]): Promise<Problem | null> =>
      access(join(publicDir, path)).then(
        () => null,
        () => ({ file, field, message: `public${path} does not exist` }),
      ),
    ),
  );
  const problems = checks.filter((p) => p !== null);
  if (
    resume &&
    !problems.some((p) => p.field === 'resume') &&
    findPhone(await pdfText(join(publicDir, resume)))
  ) {
    problems.push({
      file: 'site.yaml',
      field: 'resume',
      message: 'the PDF contains something that looks like a phone number',
    });
  }
  if (problems.length) throw fail(problems);
  return content;
}
