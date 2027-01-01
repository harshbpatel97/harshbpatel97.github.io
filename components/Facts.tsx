import type { Content } from '@/lib/content/types';
import { TechList } from './TechList';

export function Skills({ skills, heading }: { skills: Content['skills']; heading: string }) {
  return (
    <section className="wrap skills" id="skills">
      <h2>{heading}</h2>
      <div className="groups">
        {skills.map((g) => (
          <div key={g.name}>
            <h3>{g.name}</h3>
            <TechList tech={g.tech} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function Education({ education, heading }: { education: Content['education']; heading: string }) {
  return (
    <section className="wrap facts" id="education">
      <h2>{heading}</h2>
      {education.map((e) => (
        <div className="who" key={e.school + e.degree}>
          {e.logo && <img src={e.logo} alt="" loading="lazy" width={96} height={96} />}
          <div>
            <p className="sum">{e.school}</p>
            <p>{e.degree}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
