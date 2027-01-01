// A small valid set of content files. Each test breaks one thing.
const labels = [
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
  'email',
  'navWork',
  'navProjects',
  'navSkills',
  'navEducation',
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
];

export const files = (): Record<string, string> => ({
  'site.yaml': `
title: Test
description: A test site
url: https://example.com
colors: { event: "#ffd02e", link: { light: "#2450c4", dark: "#8fadff" } }
labels: { ${labels.map((l) => `${l}: ${l}`).join(', ')} }
notFound: { title: Lost, text: Gone, button: Home }
`,
  'home.yaml': `
headline: Hello
intro: An intro
note: An example
button: Press me
buttonFull: Full
hint: Try it
stops:
  screen: { name: Screen, line: One }
  api: { name: API, line: Two }
  queue: { name: Queue, line: Three }
  service: { name: Service, line: Four }
  database: { name: Database, line: Five }
  monitoring: { name: Monitoring, line: Six }
sections: [work, projects, skills, education, contact]
work: [zeta, acme]
projects: { featured: bird, others: [store] }
`,
  'technologies.yaml': `
java: { name: Java, icon: java }
rest: { name: REST, icon: rest }
sql: { name: SQL, icon: sql }
`,
  'skills.yaml': '- { name: Languages, tech: [java, sql] }',
  'education.yaml': '- { school: A School, degree: A degree }',
  'contact.yaml': `
heading: Say hello
button: { label: Message me, href: "https://linkedin.com/in/someone" }
links: []
`,
  'work/acme.yaml': `
name: Acme
logo: /images/acme.png
role: Engineer
dates: 2020 to 2024
summary: Things
stack: { api: [rest, java] }
`,
  'work/zeta.yaml': `
name: Zeta
logo: /images/zeta.png
role: Engineer
dates: 2025 to now
summary: More things
page:
  tagline: Longer
  facts: [{ label: Role, value: Engineer }]
  sections: [{ heading: Overview, text: Words, tech: [java] }]
`,
  'projects/bird.yaml': `
name: Bird
text: A bird
image: /images/bird.jpg
tech: [sql]
video: { youtubeId: TgPGg7zzo0U, title: Bird demo, label: Watch }
`,
  'projects/store.yaml': `
name: Store
text: A store
image: /images/store.jpg
links: [{ label: Visit, href: "https://example.com" }]
`,
});

export const edit = (file: string, from: string, to: string) => {
  const all = files();
  if (!all[file]?.includes(from)) throw new Error(`The fixture ${file} has no "${from}"`);
  all[file] = all[file].replace(from, to);
  return all;
};
