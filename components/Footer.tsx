import type { Contact } from '@/lib/content/types';

type Props = { contact: Contact; resume?: string; resumeLabel: string };

export function Footer({ contact, resume, resumeLabel }: Props) {
  return (
    <footer className="contact" id="contact">
      <div className="wrap">
        <h2>{contact.heading}</h2>
        <div className="actions">
          <a className="btn" href={contact.button.href}>
            {contact.button.label}
          </a>
          {resume && (
            <a className="link" href={resume}>
              {resumeLabel}
            </a>
          )}
          {contact.links.map((l) => (
            <a className="link" key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
