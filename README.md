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

**Add a school's logo.** Put the picture in `public/images/` and add a `logo` line in `education.yaml`. A school without one shows as text.

```yaml
- school: My School
  degree: BS, Computer Science. 2020
  logo: /images/logo-my-school.png
```

**Give something its own page.** Add a `page` block. `content/work/geico.yaml` has a full example.

**Add or replace the resume.** The resume is a PDF in Google Drive. The site only links to it.

1. Upload the PDF to Drive.
2. Choose Share, then "Anyone with the link", then Viewer, and copy the link.
3. Set the repository variable `RESUME_URL` to that link, under Settings, Secrets and variables, Actions, Variables. It looks like `https://drive.google.com/file/d/ABC123/view?usp=sharing`.
4. Open Actions, choose Site, and press Run workflow.

To update it later, right-click the file in Drive, open "Manage versions", and upload a new version. The link stays the same, so there is nothing to publish. A separate upload gets a different link, so repeat steps 2 to 4. To hide the resume links, delete the variable and run the workflow again.

The build does not open the link. After a change, check it in a private window. If the file is deleted or no longer shared, the links break without a warning.

**Add or change the contact email.** The address is not kept in the repository. Set the repository variable `CONTACT_EMAIL` to the address, under Settings, Secrets and variables, Actions, Variables. Then open Actions, choose Site, and press Run workflow. An Email link appears beside the resume in the contact section. To hide it, delete the variable and run the workflow again. The word on the link is `email` under `labels` in `site.yaml`. With counting on, each click on it is sent to Google Analytics as `email_click`. The address itself is never sent.

**Count visits.** Set the repository variable `ANALYTICS_ID` to the Google Analytics ID (`G-...`), under Settings, Secrets and variables, Actions, Variables. Then open Actions, choose Site, and press Run workflow. Without the variable there is no counting, visitor bar or privacy page. The words for them are in the `analytics` block of `site.yaml`. Only the live address is counted. Visitors in European time zones are asked first. To leave out your own visits, press "Stop counting me" on `/privacy` in each browser you use.

In Google Analytics, keep "Enhanced measurement" off for this site. The site sends its own events, and both together count some twice.

To see where visitors come from, use a labeled link in each place:

| Place | Link |
|---|---|
| Resume | `https://harshbpatel97.github.io/?utm_source=resume&utm_medium=pdf` |
| LinkedIn | `https://harshbpatel97.github.io/?utm_source=linkedin&utm_medium=profile` |
| GitHub | `https://harshbpatel97.github.io/?utm_source=github&utm_medium=profile` |
| Applications | `https://harshbpatel97.github.io/?utm_source=application&utm_medium=form` |

Put quotes around text that contains `: ` or ` #`. YAML gives those a meaning of their own.

If a file has a mistake, the build stops and names the file and field. It also stops if the content contains something that looks like a phone number. It can't see the resume, so check each version yourself before you upload it.

## Check it

```sh
npm run lint
npm run types
npm test                # content checks and the event simulation
npm run build
npm run test:browser    # after a build: the site, in Chrome, at desktop and phone sizes
npm run test:content    # rebuilds the site with edited content
```

To build or test with counting on, put the ID in front of the command, for example `ANALYTICS_ID=G-TEST000000 npm run build`. Use the same ID for `test:browser`. The resume links work the same way, with `RESUME_URL=https://drive.google.com/file/d/ABC123/view`, and the email link with `CONTACT_EMAIL=me@example.com`.

## How it fits together

- `lib/content/` reads and checks the files in `content/`. Nothing else reads them.
- `lib/sim.ts` decides where every event is. It knows nothing about drawing.
- `lib/scene.ts` draws the simulation in 3D. The button and count work without it.
- `lib/analytics.ts` decides whether a visit is counted, and is the only file that talks to Google. Links and buttons say what they are with `data-event`. The events are `resume_open`, `contact_click` (LinkedIn), `email_click`, `link_open`, `video_play`, `button_press` and `section_view`.
- `components/` receives content and displays it.

## Credits

Icon sources and licenses are in `public/icons/LICENSES.txt`. The font is Schibsted Grotesk, under the license in `public/fonts/`. Company and product logos belong to their owners.
