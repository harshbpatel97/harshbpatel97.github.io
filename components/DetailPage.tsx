import Link from 'next/link';
import type { NextLink } from '@/lib/content/paths';
import type { Page, Video as VideoType } from '@/lib/content/types';
import { Story } from './Story';
import { TechList } from './TechList';
import { Video } from './Video';

type Props = {
  name: string;
  page: Page;
  back: { href: string; label: string };
  next: NextLink[];
  nextLabel: string;
  logo?: string;
  film?: { video: VideoType; image: string };
};

export function DetailPage({ name, page, back, next, nextLabel, logo, film }: Props) {
  return (
    <>
      <header className="lead wrap">
        <Link className="link" href={back.href}>
          {back.label}
        </Link>
        <div className="who">
          {logo && <img src={logo} alt="" width={64} height={64} />}
          <h1>{name}</h1>
        </div>
        <p className="tagline">{page.tagline}</p>
        {page.facts.length > 0 && (
          <dl className="meta">
            {page.facts.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </header>
      {film && (
        <div className="wrap film">
          <Video {...film} name={name} />
        </div>
      )}
      <Story>
        {page.sections.map((s) => (
          <Stop key={s.heading} section={s} />
        ))}
      </Story>
      {next.length > 0 && (
        <nav className="next" aria-label={nextLabel}>
          <div className="wrap">
            {next.map((n) => (
              <Link key={n.href} href={n.href}>
                <span>{n.label}</span>
                <b>{n.name}</b>
              </Link>
            ))}
          </div>
        </nav>
      )}
    </>
  );
}

function Stop({ section: { heading, text, tech, features, flow } }: { section: Page['sections'][number] }) {
  return (
    <section className="stop on">
      <h2>{heading}</h2>
      <div>
        {text && <p className="sum">{text}</p>}
        {features.length > 0 && (
          <dl className="does">
            {features.map((f) => (
              <div key={f.name}>
                <dt>{f.name}</dt>
                <dd>{f.text}</dd>
              </div>
            ))}
          </dl>
        )}
        {flow && (
          <>
            <ol className="route three">
              {flow.steps.map((s) => (
                <li className="on" key={s.name}>
                  <b>{s.name}</b>
                  <div className="with-tech">
                    <TechList tech={s.tech} />
                  </div>
                </li>
              ))}
            </ol>
            <p className="after">{flow.note}</p>
          </>
        )}
        {tech.length > 0 && (
          <div className="with-tech">
            <TechList tech={tech} />
          </div>
        )}
      </div>
    </section>
  );
}
