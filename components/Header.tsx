'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Labels, SectionId } from '@/lib/content/types';
import { getTheme, onTheme, toggleTheme } from '@/lib/theme';

type Props = { labels: Labels; sections: SectionId[]; resume?: string };

// The section a visitor picked, until they scroll. Kept here because each page has its own header.
let pinned: SectionId | undefined;
const pin = (section?: SectionId) => {
  pinned = section;
};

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

  const onHome = usePathname() === '/';
  const [current, setCurrent] = useState<SectionId>();
  useEffect(() => {
    const unpin = () => pin();
    const byVisitor = ['wheel', 'touchmove', 'keydown', 'pointerdown', 'popstate'];
    byVisitor.forEach((e) => addEventListener(e, unpin, { passive: true }));
    return () => byVisitor.forEach((e) => removeEventListener(e, unpin));
  }, []);
  useEffect(() => {
    if (!onHome) return;
    const move = () => {
      const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      const passed = (s: SectionId) =>
        document.getElementById(s)!.getBoundingClientRect().top < innerHeight * 0.4;
      setCurrent(pinned ?? (atEnd ? sections.at(-1) : sections.findLast(passed)));
    };
    addEventListener('scroll', move, { passive: true });
    addEventListener('resize', move);
    addEventListener('popstate', move);
    move();
    return () => {
      removeEventListener('scroll', move);
      removeEventListener('resize', move);
      removeEventListener('popstate', move);
    };
  }, [onHome, sections]);

  const names: Record<SectionId, string> = {
    work: labels.navWork,
    projects: labels.navProjects,
    skills: labels.navSkills,
    education: labels.navEducation,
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
            {sections.map((s) => (
              <Link
                key={s}
                href={`/#${s}`}
                aria-current={onHome && s === current ? 'location' : undefined}
                onNavigate={() => {
                  pin(s);
                  setCurrent(s);
                }}
              >
                {names[s]}
              </Link>
            ))}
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
