// Proves that content can change without touching code. Each case builds the site from an edited copy of content/.
// Nothing here depends on what the site says today.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { parse, stringify } from 'yaml';
import { pdf } from './pdf.mjs';

const run = promisify(execFile);
const root = '.content-builds';
const resume = `test-resume-${process.pid}.pdf`;
const tsconfig = await readFile('tsconfig.json', 'utf8'); // Next.js edits this during a build

async function build(name, change, analyticsId = 'G-TEST000000') {
  const content = `${root}/${name}-content`;
  const out = `${root}/${name}`;
  await cp('content', content, { recursive: true });
  const edit = async (file, update) => {
    const data = parse(await readFile(`${content}/${file}`, 'utf8'));
    update(data);
    await writeFile(`${content}/${file}`, stringify(data));
  };
  await change(edit, (file, data) => writeFile(`${content}/${file}`, stringify(data)));
  const env = {
    ...process.env,
    ANALYTICS_ID: analyticsId,
    CONTENT_DIR: content,
    NEXT_DIST_DIR: out,
    NEXT_TELEMETRY_DISABLED: '1',
  };
  try {
    await run('npx', ['next', 'build'], { env, maxBuffer: 1e8 });
  } catch (error) {
    return { error: error.stdout + error.stderr };
  }
  const files = await readdir(out, { recursive: true });
  return {
    // Drop scripts, which repeat the page's data.
    html: (await readFile(`${out}/index.html`, 'utf8')).replace(/<script[^]*?<\/script>/g, ''),
    pages: files.filter((f) => /^(work|projects)[\\/].*\.html$/.test(f)),
  };
}

const home = parse(await readFile('content/home.yaml', 'utf8'));
const image = parse(await readFile(`content/projects/${home.projects.featured}.yaml`, 'utf8')).image;
const page = { tagline: 'T', facts: [], sections: [{ heading: 'H', text: 'Words' }] };
const company = (name, more) => ({ name, logo: image, role: 'Engineer', dates: 2018, summary: 'S', ...more });

try {
  await rm(root, { recursive: true, force: true });
  await mkdir('public/files', { recursive: true });
  await writeFile(`public/files/${resume}`, pdf('Senior engineer, 2020 to 2024'));

  const edited = await build('edited', async (edit, write) => {
    await edit('home.yaml', (h) => {
      h.headline = 'A new headline';
      h.sections = ['projects', 'work', 'contact'];
      h.work = ['second', 'first', 'bare'];
      h.projects = { featured: 'brand-new', others: [] };
    });
    await edit('site.yaml', (s) => {
      s.resume = `/files/${resume}`;
    });
    await edit('technologies.yaml', (t) => {
      t.brandnewtech = { name: 'Brand New Tech', icon: 'rest' };
    });
    await edit('skills.yaml', (s) => s.push({ name: 'Hidden group', tech: [] }));
    await write('work/first.yaml', company('First', { tools: ['brandnewtech'] }));
    await write('work/second.yaml', company('Second', { page }));
    await write('work/bare.yaml', company('Bare'));
    await write('projects/brand-new.yaml', { name: 'Brand New', text: 'Just added.', image });
  });
  assert.equal(edited.error, undefined);
  const { html } = edited;
  const card = (name) =>
    html
      .split('<article')
      .find((part) => part.includes(`<h3>${name}</h3>`))
      .split('</article>')[0];
  assert.match(html, /<h1[^>]*>A new headline<\/h1>/);
  assert.ok(html.indexOf('id="projects"') < html.indexOf('id="work"'), 'sections follow the new order');
  assert.ok(html.indexOf('<h3>Second') < html.indexOf('<h3>First'), 'companies follow the new order');
  assert.doesNotMatch(html, /Hidden group/, 'a section that is not listed is hidden');
  assert.equal(
    html.split(`href="/files/${resume}"`).length - 1,
    2,
    'the resume is linked at the top and bottom',
  );
  assert.match(
    card('First'),
    /src="\/icons\/rest\.svg"[^>]*>Brand New Tech</,
    'a new technology shows with its icon',
  );
  assert.match(card('Brand New'), /Just added\./);
  assert.doesNotMatch(card('Brand New'), /<button|<ul|<a /, 'no video, technologies or links to show');
  assert.doesNotMatch(card('Bare'), /<ol|<ul|class="ship"/, 'no empty rows');
  assert.deepEqual(
    edited.pages.map((p) => p.replaceAll('\\', '/')),
    ['work/second.html'],
  );
  console.log('ok  text, order, hidden sections, a resume, and new technologies, companies and projects');

  assert.match(html, /href="\/privacy"/, 'counting visits comes with a privacy page');

  const removePages = async (edit) => {
    for (const slug of home.work)
      await edit(`work/${slug}.yaml`, (w) => {
        delete w.page;
      });
    await edit('home.yaml', (h) => {
      h.sections = ['work', 'contact'];
    });
  };
  const noPages = await build('no-pages', removePages, '');
  assert.equal(noPages.error, undefined);
  assert.deepEqual(noPages.pages, []);
  assert.doesNotMatch(
    noPages.html,
    /#projects|href="\/(work|projects)\//,
    'nothing links to a hidden page or section',
  );
  assert.doesNotMatch(noPages.html, /\/privacy|Google/, 'no trace of visitor counting without an ID');
  console.log('ok  no detail pages, no visitor counting');

  const broken = await build('broken', (edit) =>
    edit(`work/${home.work[0]}.yaml`, (w) => {
      w.sumary = w.summary;
    }),
  );
  assert.ok(broken.error?.includes(`work/${home.work[0]}.yaml: sumary: is not a known field`));
  console.log('ok  a misspelled field stops the build and is named');
} finally {
  await writeFile('tsconfig.json', tsconfig);
  await rm(root, { recursive: true, force: true });
  await rm(`public/files/${resume}`, { force: true });
}
