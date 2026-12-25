// Proves that content can change without touching code. Each case builds the site from an edited copy of content/.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';

const run = promisify(execFile),
  root = '.content-builds';
const touched = await readFile('tsconfig.json', 'utf8');

async function build(name, change) {
  const content = `${root}/${name}-content`,
    out = `${root}/${name}`;
  await cp('content', content, { recursive: true });
  const edit = async (file, from, to) => {
    const text = await readFile(`${content}/${file}`, 'utf8');
    assert.ok(
      from instanceof RegExp ? from.test(text) : text.includes(from),
      `${file} should contain ${from}`,
    );
    await writeFile(`${content}/${file}`, text.replace(from, to));
  };
  await change(edit, (file, text) => writeFile(`${content}/${file}`, text));
  const env = { ...process.env, CONTENT_DIR: content, NEXT_DIST_DIR: out, NEXT_TELEMETRY_DISABLED: '1' };
  try {
    await run('npx', ['next', 'build'], { env, maxBuffer: 1e8 });
  } catch (error) {
    return { error: error.stdout + error.stderr };
  }
  // Drop scripts, which repeat the page's data.
  const html = (await readFile(`${out}/index.html`, 'utf8')).replace(/<script[^]*?<\/script>/g, '');
  return {
    html,
    pages: (await readdir(out, { recursive: true })).filter((f) => /^(work|projects)[\\/].*\.html$/.test(f)),
  };
}

try {
  await rm(root, { recursive: true, force: true });

  const edited = await build('edited', async (edit, write) => {
    await edit('home.yaml', 'You press the button. I build what happens next.', 'A new headline');
    await edit('home.yaml', 'skills, ', '');
    await edit('home.yaml', '[geico, fidelity, lendingtree]', '[fidelity, geico, bare]');
    await edit('home.yaml', '[holly-valley, spaceslime]', '[brand-new]');
    await edit('technologies.yaml', /$/, 'rust: { name: Rust, icon: rest }\n');
    await edit('work/geico.yaml', 'tools: [', 'tools: [rust, ');
    await write(
      'projects/brand-new.yaml',
      'name: Brand New\ntext: Just added.\nimage: /images/spaceslime.jpg\n',
    );
    await write(
      'work/bare.yaml',
      'name: Bare\nlogo: /images/logo-geico.png\nrole: Engineer\ndates: 2018\nsummary: Nothing listed.\n',
    );
  });
  assert.equal(edited.error, undefined);
  assert.match(edited.html, /<h1[^>]*>A new headline<\/h1>/);
  assert.doesNotMatch(edited.html, /Testing and monitoring/, 'skills are hidden');
  assert.ok(
    edited.html.indexOf('at Fidelity</a>') < edited.html.indexOf('at GEICO</a>'),
    'companies follow the new order',
  );
  const card = (name) =>
    edited.html.match(new RegExp(`<article[^>]*>(?:(?!</article>)[^])*<h3>${name}</h3>[^]*?</article>`))[0];
  assert.match(card('Brand New'), /Just added\./);
  assert.doesNotMatch(card('Brand New'), /<button|<ul|<a /, 'no video, technologies or links to show');
  assert.doesNotMatch(card('Bare'), /<ol|<ul|Built and shipped with/, 'no empty rows');
  assert.match(
    card('GEICO'),
    /<img[^>]*src="\/icons\/rest\.svg"[^>]*>Rust</,
    'a new technology shows with its icon',
  );
  console.log('ok  text, order, new technology, hidden sections, new and nearly empty entries');

  const noPages = await build('no-pages', async (edit) => {
    for (const file of ['work/geico.yaml', 'work/fidelity.yaml', 'projects/hangrybirds.yaml'])
      await edit(file, /\npage:[^]*/, '\n');
    await edit('home.yaml', 'projects, skills', 'skills');
  });
  assert.equal(noPages.error, undefined);
  assert.deepEqual(noPages.pages, []);
  assert.doesNotMatch(
    noPages.html,
    /Read about my work|#projects|href="\/(work|projects)\//,
    'nothing links to a hidden page or section',
  );
  console.log('ok  no detail pages');

  const broken = await build('broken', (edit) => edit('work/geico.yaml', 'summary:', 'sumary:'));
  assert.match(broken.error ?? '', /work\/geico\.yaml: sumary: is not a known field/);
  console.log('ok  a misspelled field stops the build and is named');
} finally {
  await writeFile('tsconfig.json', touched);
  await rm(root, { recursive: true, force: true });
}
