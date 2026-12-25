'use client';
import { useEffect, useRef } from 'react';

/** Draws the line down a detail page. Without JavaScript, the whole line stays lit. */
export function Story({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const line = ref.current!,
      stops = [...line.querySelectorAll('.stop')];
    const move = () => {
      const mark = innerHeight * 0.6,
        box = line.getBoundingClientRect();
      const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      line.style.setProperty(
        '--reach',
        `${atEnd ? box.height : Math.max(0, Math.min(box.height, mark - box.top))}px`,
      );
      stops.forEach((s) => s.classList.toggle('on', atEnd || s.getBoundingClientRect().top < mark));
    };
    addEventListener('scroll', move, { passive: true });
    addEventListener('resize', move);
    move();
    return () => {
      removeEventListener('scroll', move);
      removeEventListener('resize', move);
    };
  }, []);
  return (
    <div className="story wrap" ref={ref}>
      {children}
    </div>
  );
}
