'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import {
  choose,
  EVENTS,
  getCounting,
  onCounting,
  openPage,
  record,
  start,
  stop,
  type EventName,
  type Tag,
} from '@/lib/analytics';
import type { Site } from '@/lib/content/types';

type Words = NonNullable<Site['analytics']>;
const LOOKED = 1000; // Milliseconds in view before a section counts, so scrolling past does not
const isEvent = (name?: string): name is EventName => EVENTS.some((e) => e === name);
const useCounting = (tag: Tag) =>
  useSyncExternalStore(
    onCounting,
    () => getCounting(tag),
    () => 'off',
  );

/** Counts visits, and asks first in Europe. Links and buttons say what they are with `data-event`. */
export function Analytics({ tag, ask }: { tag: Tag; ask: Words['ask'] }) {
  const counting = useCounting(tag);
  const path = usePathname();
  const previous = useRef<string>(undefined);

  useEffect(() => {
    if (counting !== 'on') return stop(tag);
    start(tag);
  }, [counting, tag]);

  useEffect(() => {
    if (counting !== 'on') return;
    const from = previous.current;
    previous.current = location.href.replace(/#.*/, '');
    // The title is blank for a moment while a new page replaces the old one.
    let frame = 0;
    const open = () => {
      if (document.title) openPage(from);
      else frame = requestAnimationFrame(open);
    };
    open();

    const seen = new Set<string>(),
      timers = new Map<Element, number>();
    const once = (event: EventName, item = '') => {
      if (seen.has(event + item)) return;
      seen.add(event + item);
      record(event, item);
    };
    const click = (e: MouseEvent) => {
      const { event, item } =
        (e.target as Element).closest<HTMLElement>('[data-event]')?.dataset ?? ({} as DOMStringMap);
      if (!isEvent(event)) return;
      if (event === 'button_press') once(event);
      else record(event, item);
    };
    const watch = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          clearTimeout(timers.get(target));
          if (isIntersecting)
            timers.set(
              target,
              window.setTimeout(() => once('section_view', target.id), LOOKED),
            );
        }
      },
      { rootMargin: '0px 0px -25% 0px' },
    );
    document.querySelectorAll('section[id], footer[id]').forEach((s) => watch.observe(s));
    // Capture, because a video button is gone by the time its click reaches the document.
    document.addEventListener('click', click, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('click', click, true);
      watch.disconnect();
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, [counting, path]);

  if (counting !== 'ask') return null;
  return (
    <section className="ask" aria-label={ask.name}>
      <p>{ask.text}</p>
      <div>
        <button onClick={() => choose('allow')}>{ask.accept}</button>
        <button onClick={() => choose('stop')}>{ask.decline}</button>
      </div>
    </section>
  );
}

/** Says whether this browser is counted, and changes it. */
export function CountingControl({ tag, words }: { tag: Tag; words: Words['privacy'] }) {
  const on = useCounting(tag) === 'on';
  return (
    <div className="actions">
      <button className="btn" onClick={() => choose(on ? 'stop' : 'allow')}>
        {on ? words.stop : words.allow}
      </button>
      <p role="status">{on ? words.on : words.off}</p>
    </div>
  );
}
