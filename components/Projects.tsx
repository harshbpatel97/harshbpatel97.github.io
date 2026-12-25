import Link from 'next/link';
import type { Content, Labels, Project } from '@/lib/content/types';
import { TechList } from './TechList';
import { Video } from './Video';

export function Projects({
  projects: { featured, others },
  labels,
}: {
  projects: Content['projects'];
  labels: Labels;
}) {
  return (
    <section className="projects" id="projects">
      <div className="wrap">
        <h2>{labels.projectsHeading}</h2>
        <article className="project big">
          <Media project={featured} />
          <div>
            <Details project={featured} labels={labels} />
          </div>
        </article>
        {others.length > 0 && (
          <div className="pair">
            {others.map((p) => (
              <article className="project" key={p.slug}>
                <Media project={p} />
                <Details project={p} labels={labels} />
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Media({ project: { name, image, video, links } }: { project: Project }) {
  if (video) return <Video video={video} image={image} name={name} />;
  const [link] = links;
  if (link)
    return (
      <a
        className="media"
        href={link.href}
        aria-label={`${link.label}: ${name}`}
        data-event="link_open"
        data-item={`${name}: ${link.label}`}
      >
        <img src={image} alt="" loading="lazy" />
      </a>
    );
  return (
    <div className="media">
      <img src={image} alt="" loading="lazy" />
    </div>
  );
}

function Details({ project: p, labels }: { project: Project; labels: Labels }) {
  return (
    <>
      <h3>{p.name}</h3>
      {p.tagline && <p className="sum">{p.tagline}</p>}
      <p>{p.text}</p>
      {p.tech.length > 0 && (
        <div className="with-tech">
          <TechList tech={p.tech} />
        </div>
      )}
      {(p.page || p.links.length > 0) && (
        <div className="links">
          {p.page && (
            <Link className="link" href={`/projects/${p.slug}`}>
              {labels.projectLink}
            </Link>
          )}
          {p.links.map((l) => (
            <a
              className="link"
              key={l.href}
              href={l.href}
              data-event="link_open"
              data-item={`${p.name}: ${l.label}`}
            >
              {l.label}
            </a>
          ))}
        </div>
      )}
      {p.credit && <p className="quiet">{p.credit}</p>}
    </>
  );
}
