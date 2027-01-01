import Link from 'next/link';
import { STOPS, type Home, type Labels, type Work } from '@/lib/content/types';
import { TechList } from './TechList';

type Props = { work: Work[]; stops: Home['stops']; labels: Labels };

export function WorkList({ work, stops, labels }: Props) {
  return (
    <section className="wrap work" id="work">
      <h2>{labels.workHeading}</h2>
      {work.length > 1 && (
        <nav className="links" aria-label={labels.workHeading}>
          {work.map((w) => (
            <Link className="link" key={w.slug} href={`#job-${w.slug}`}>
              {w.name}
            </Link>
          ))}
        </nav>
      )}
      {work.map((w) => (
        <Job key={w.slug} work={w} stops={stops} labels={labels} />
      ))}
    </section>
  );
}

function Job({ work: w, stops, labels }: { work: Work } & Omit<Props, 'work'>) {
  return (
    <article className="job" id={`job-${w.slug}`}>
      <div className="who">
        <img src={w.logo} alt="" loading="lazy" width={64} height={64} />
        <div>
          <h3>{w.name}</h3>
          <p>{w.role}</p>
          <p className="quiet">{w.dates}</p>
        </div>
      </div>
      <div className="cols">
        <div>
          <p className="sum">{w.summary}</p>
          {w.page && (
            <Link className="link" href={`/work/${w.slug}`}>
              {labels.workLink.replace('{name}', w.name)}
            </Link>
          )}
        </div>
        {w.points.length > 0 && (
          <ul>
            {w.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
      </div>
      {STOPS.some((id) => w.stack[id].length) && (
        <ol className="route" aria-label={labels.stackAt.replace('{name}', w.name)}>
          {STOPS.map((id) => {
            const used = w.stack[id].length > 0;
            return (
              <li key={id} className={used ? 'on' : undefined} aria-hidden={!used || undefined}>
                <b>{stops[id].name}</b>
                <TechList tech={w.stack[id]} />
              </li>
            );
          })}
        </ol>
      )}
      {w.tools.length > 0 && (
        <div className="ship">
          <b>{labels.builtWith}</b>
          <TechList tech={w.tools} />
        </div>
      )}
    </article>
  );
}
