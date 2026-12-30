import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Fragment, type ReactNode } from 'react';
import { CountingControl } from '@/components/Analytics';
import { DetailPage } from '@/components/DetailPage';
import { Education, Skills } from '@/components/Facts';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { Hero } from '@/components/Hero';
import { Projects } from '@/components/Projects';
import { WorkList } from '@/components/WorkList';
import { details, nextLinks, pagePaths } from '@/lib/content/paths';
import type { Content, SectionId, Site } from '@/lib/content/types';
import { analyticsTag, getContent } from '@/lib/site';

// One route covers every page. A separate route for detail pages breaks the export when there are none.
export const dynamicParams = false;
export const generateStaticParams = async () => pagePaths(await getContent()).map((path) => ({ path }));

type Props = { params: Promise<{ path?: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { path = [] } = await params,
    content = await getContent(),
    { site } = content;
  const detail = details(content).find((d) => d.kind === path[0] && d.item.slug === path[1]);
  const privacy = path[0] === 'privacy' ? site.analytics?.privacy : undefined;
  const name = detail?.item.name ?? privacy?.title;
  const title = name ? `${name}, Harsh Patel` : site.title;
  const description = detail
    ? `${detail.item.page.tagline} ${detail.kind === 'work' ? detail.item.summary : detail.item.text}`
    : (privacy?.intro ?? site.description);
  const url = [site.url, ...path].join('/');
  return {
    metadataBase: new URL(site.url),
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: 'website',
      images: [{ url: '/images/social.png', width: 1200, height: 630, alt: '' }],
    },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function Page({ params }: Props) {
  const { path = [] } = await params,
    content = await getContent();
  const {
    site: { labels, resume, email },
    home,
    contact,
  } = content;
  return (
    <>
      <Header labels={labels} sections={home.sections} resume={resume} />
      <main id="main">
        {path[0] === 'privacy' ? (
          <Privacy site={content.site} />
        ) : path.length ? (
          <Detail content={content} path={path} />
        ) : (
          <Home content={content} />
        )}
      </main>
      {home.sections.includes('contact') && (
        <Footer
          contact={contact}
          resume={resume}
          resumeLabel={labels.resumeButton}
          email={email}
          emailLabel={labels.email}
        />
      )}
    </>
  );
}

function Home({
  content: {
    site: { labels, colors },
    home,
    work,
    projects,
    skills,
    education,
  },
}: {
  content: Content;
}) {
  const sections: Record<Exclude<SectionId, 'contact'>, ReactNode> = {
    work: <WorkList work={work} stops={home.stops} labels={labels} />,
    projects: <Projects projects={projects} labels={labels} />,
    skills: <Skills skills={skills} heading={labels.skillsHeading} />,
    education: <Education education={education} heading={labels.educationHeading} />,
  };
  return (
    <>
      <Hero home={home} work={work} labels={labels} eventColor={colors.event} />
      {home.sections.map((s) => s !== 'contact' && <Fragment key={s}>{sections[s]}</Fragment>)}
    </>
  );
}

function Privacy({ site }: { site: Site }) {
  const tag = analyticsTag(site);
  if (!site.analytics || !tag) notFound();
  const { privacy } = site.analytics;
  return (
    <div className="privacy wrap">
      <h1>{privacy.title}</h1>
      <p className="tagline">{privacy.intro}</p>
      <CountingControl tag={tag} words={privacy} />
      <dl>
        {privacy.points.map((p) => (
          <div key={p.name}>
            <dt>{p.name}</dt>
            <dd>{p.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Detail({ content, path: [kind, slug] }: { content: Content; path: string[] }) {
  const detail = details(content).find((d) => d.kind === kind && d.item.slug === slug);
  if (!detail) notFound();
  const { labels } = content.site,
    { name, page } = detail.item,
    next = nextLinks(content, detail);
  const shared = { name, page, next, nextLabel: labels.morePages };
  if (detail.kind === 'work')
    return (
      <DetailPage {...shared} logo={detail.item.logo} back={{ href: '/#work', label: labels.allWork }} />
    );
  const { video, image } = detail.item;
  return (
    <DetailPage
      {...shared}
      film={video && { video, image }}
      back={{ href: '/#projects', label: labels.allProjects }}
    />
  );
}
