import type { Contact } from '@/lib/content/types';

type Props = {
  contact: Contact;
  resume?: string;
  resumeLabel: string;
  email?: string;
  emailLabel: string;
};

export function Footer({ contact, resume, resumeLabel, email, emailLabel }: Props) {
  return (
    <footer className="contact" id="contact">
      <div className="wrap">
        <h2>{contact.heading}</h2>
        <div className="actions">
          <a className="btn" href={contact.button.href} data-event="contact_click">
            {contact.button.label}
          </a>
          {resume && (
            <a className="link" href={resume} data-event="resume_open" data-item="footer">
              {resumeLabel}
            </a>
          )}
          {email && (
            <a className="link" href={`mailto:${email}`} data-event="link_open" data-item={emailLabel}>
              {emailLabel}
            </a>
          )}
          {contact.links.map((l) => (
            <a className="link" key={l.href} href={l.href} data-event="link_open" data-item={l.label}>
              {l.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
