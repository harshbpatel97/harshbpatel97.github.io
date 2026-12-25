'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Labels, SectionId } from '@/lib/content/types';
import { getTheme, onTheme, toggleTheme } from '@/lib/theme';

type Props = { labels: Labels; sections: SectionId[]; resume?: string };

export function Header({ labels, sections, resume }: Props) {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  const theme = useSyncExternalStore(onTheme, getTheme, () => 'dark');
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (nav.current?.contains(document.activeElement)) menu.current?.focus();
      setOpen(false);
    };
    addEventListener('keydown', close);
    return () => removeEventListener('keydown', close);
  }, []);

  const names: Partial<Record<SectionId, string>> = {
    work: labels.navWork,
    projects: labels.navProjects,
    contact: labels.navContact,
  };
  return (
    <header className={open ? 'top open' : 'top'}>
      <div className="wrap">
        <Link className="name" href="/">
          Harsh Patel
        </Link>
        <div className="tools">
          {/* First in the page, so Tab goes from this button to its links. The styles show it last. */}
          <button
            ref={menu}
            className="menu"
            aria-expanded={open}
            aria-controls="nav"
            onClick={() => setOpen(!open)}
          >
            {open ? labels.close : labels.menu}
          </button>
          <nav ref={nav} className="nav" id="nav" aria-label={labels.nav} onClick={() => setOpen(false)}>
            {sections.map(
              (s) =>
                names[s] && (
                  <Link key={s} href={`/#${s}`}>
                    {names[s]}
                  </Link>
                ),
            )}
            {resume && (
              <a href={resume} data-event="resume_open" data-item="header">
                {labels.resume}
              </a>
            )}
          </nav>
          <button onClick={toggleTheme} aria-label={theme === 'light' ? labels.darkName : labels.lightName}>
            {theme === 'light' ? labels.dark : labels.light}
          </button>
        </div>
      </div>
    </header>
  );
}
