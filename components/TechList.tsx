import type { Tech } from '@/lib/content/types';

export function TechList({ tech }: { tech: Tech[] }) {
  if (!tech.length) return null;
  return (
    <ul className="techs">
      {tech.map(({ id, name, icon }) => (
        <li key={id}>
          <img src={icon} alt="" loading="lazy" width={20} height={20} />
          {name}
        </li>
      ))}
    </ul>
  );
}
