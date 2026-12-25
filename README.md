# Harsh Patel's portfolio

The source of my portfolio site. The home page is a small working model of an event-driven system: press the button, and watch the event pass through an API, a queue, a service and a database.

Built with Next.js, TypeScript and Three.js. It exports to plain files and runs without a server.

## Run it

You need the Node version in `.nvmrc`.

```sh
npm ci
npm run dev        # http://localhost:3000
```

## Edit it

Everything you read on the site is in `content/`. No code changes are needed.

| To change | Edit |
|---|---|
| Headline, intro, the six stops, what appears and in what order | `content/home.yaml` |
| A company | `content/work/<name>.yaml` |
| A project | `content/projects/<name>.yaml` |
| Skills, education, contact links | `content/skills.yaml`, `education.yaml`, `contact.yaml` |
| Site title, colors, button and menu words | `content/site.yaml` |
| Technology names and icons | `content/technologies.yaml` |

**Reorder or hide something.** `home.yaml` decides. An item that is not listed does not appear.

```yaml
sections: [work, projects, skills, education, contact]
work: [geico, fidelity, lendingtree]
```

**Add a technology.** Put an SVG in `public/icons/`, add one line to `technologies.yaml`, then use its short name in any `tech`, `tools` or `stack` list.

```yaml
rust: { name: Rust, icon: rust }
```

**Add a project.** Put a picture in `public/images/`, create `content/projects/my-project.yaml`, and add `my-project` to `projects.others` in `home.yaml`.

```yaml
name: My Project
text: One or two sentences about it.
image: /images/my-project.jpg
tech: [java, react]
links:
  - { label: View the code, href: "https://github.com/me/my-project" }
```

**Give something its own page.** Add a `page` block. `content/work/geico.yaml` has a full example.

**Add or replace the resume.** Save the PDF as `public/files/resume.pdf`, replacing the one there. The current file is a placeholder. To hide the resume links, put a `#` before `resume:` in `site.yaml`.

Put quotes around text that contains `: ` or ` #`. YAML gives those a meaning of their own.

If a file has a mistake, the build stops and names the file and field. It also stops if the content or the resume contains something that looks like a phone number.

## Check it

```sh
npm run lint
npm run types
npm test                # content checks and the event simulation
npm run build
npm run test:browser    # after a build: the site, in Chrome, at desktop and phone sizes
npm run test:content    # rebuilds the site with edited content
```

## How it fits together

- `lib/content/` reads and checks the files in `content/`. Nothing else reads them.
- `lib/sim.ts` decides where every event is. It knows nothing about drawing.
- `lib/scene.ts` draws the simulation in 3D. The button and count work without it.
- `components/` receives content and displays it.

## Credits

Icon sources and licenses are in `public/icons/LICENSES.txt`. The font is Schibsted Grotesk, under the license in `public/fonts/`. Company and product logos belong to their owners.
