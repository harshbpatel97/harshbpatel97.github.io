'use client';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { STOPS, type Home, type Labels, type Work } from '@/lib/content/types';
import type { Scene } from '@/lib/scene';
import { createSim, MAX } from '@/lib/sim';
import { getTheme, onTheme } from '@/lib/theme';
import { TechList } from './TechList';

type Props = { home: Home; work: Work[]; labels: Labels; eventColor: string };

export function Hero({ home, work, labels, eventColor }: Props) {
  const [sim] = useState(createSim);
  const [shown, setShown] = useState(0);
  const [status, setStatus] = useState(home.hint);
  const [full, setFull] = useState(false);
  const [drawing, setDrawing] = useState<'loading' | 'ready' | 'plain'>('loading');
  const pinned = useRef(false); // True once a visitor picks a stop, until the next press
  const scene = useRef<Scene | null>(null);
  const hero = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tags = useRef<(HTMLSpanElement | null)[]>([]);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const press = () => {
    if (!sim.press()) return;
    pinned.current = false;
    scene.current?.press();
  };
  const pin = (stop: number) => {
    pinned.current = true;
    setShown(stop);
  };
  const onArrow = (e: KeyboardEvent, i: number) => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!move) return;
    const to = (i + move + STOPS.length) % STOPS.length;
    pin(to);
    tabs.current[to]?.focus();
  };

  // Runs the events. It does not depend on the drawing, so the button works without 3D.
  useEffect(() => {
    let frame = 0,
      last = 0,
      drawn = 0,
      visible = true;
    const tick = (now: number) => {
      const elapsed = Math.min((now - last) / 1000, 0.5);
      last = now;
      if (visible) {
        // Small steps, so events keep real time even when few frames are drawn.
        for (let left = elapsed; left > 0; left -= 0.05) sim.step(Math.min(left, 0.05));
        const [first] = sim.events,
          waiting = sim.events.filter((e) => e.phase === 'wait').length;
        const extra = waiting ? `, ${waiting} ${labels.waiting}` : first ? `, ${labels.working}` : '';
        setStatus(!first && !sim.done ? home.hint : `${sim.done} ${labels.handled}${extra}`);
        setFull(sim.events.length >= MAX);
        if (first && !pinned.current)
          setShown(first.phase === 'move' && first.t > 0.45 ? first.at + 1 : first.at);
        if (scene.current?.ready(now)) {
          scene.current.draw(sim, Math.min((now - drawn) / 1000, 0.05), now / 1000);
          drawn = now;
          tags.current.forEach((tag, i) => {
            const [x, y] = scene.current!.place(i);
            if (tag) tag.style.transform = `translate(${x}px,${y}px) translate(-50%,0)`;
          });
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry!.isIntersecting;
    });
    watch.observe(hero.current!);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, [sim, home.hint, labels]);

  // Loads the drawing after the page, and drops it if the graphics fail.
  useEffect(() => {
    const el = canvas.current!,
      still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stopped = false,
      cleanUp = () => {};
    const stop = () => {
      stopped = true;
      scene.current = null;
      cleanUp();
      cleanUp = () => {};
    };
    const fail = () => {
      stop();
      setDrawing('plain');
    };
    const start = () =>
      import('@/lib/scene')
        .then(({ createScene }) => {
          if (stopped) return;
          const view = createScene(el, { still, eventColor });
          const point = (e: PointerEvent) => {
            if (!still) view.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
          };
          const resized = new ResizeObserver(view.resize);
          const offTheme = onTheme(() => view.setTheme(getTheme()));
          view.setTheme(getTheme());
          resized.observe(el);
          addEventListener('pointermove', point);
          el.addEventListener('webglcontextlost', fail);
          cleanUp = () => {
            resized.disconnect();
            offTheme();
            removeEventListener('pointermove', point);
            el.removeEventListener('webglcontextlost', fail);
            view.dispose();
          };
          scene.current = view;
          setDrawing('ready');
        })
        .catch(() => {
          if (!stopped) fail();
        });
    // Safari has no requestIdleCallback.
    const later = window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 200));
    const whenLoaded = () => later(start);
    if (document.readyState === 'complete') whenLoaded();
    else addEventListener('load', whenLoaded, { once: true });
    return () => {
      removeEventListener('load', whenLoaded);
      stop();
    };
  }, [eventColor]);

  return (
    <section className="hero" ref={hero}>
      <div className="pitch wrap">
        <div>
          <h1>{home.headline}</h1>
          <p>{home.intro}</p>
          <div className="actions">
            <button ref={button} className="btn" data-event="button_press" onClick={press} aria-disabled={full}>
              {full ? home.buttonFull : home.button}
            </button>
            <p className="status" role="status">
              {status}
            </p>
          </div>
        </div>
      </div>
      <div className={`stage ${drawing}`}>
        <canvas
          ref={canvas}
          aria-hidden="true"
          onClick={(e) => {
            if (scene.current?.hitsButton(e)) button.current?.click();
          }}
          onPointerMove={(e) => {
            e.currentTarget.style.cursor = scene.current?.hitsButton(e) ? 'pointer' : '';
          }}
        />
        <div className="tags" aria-hidden="true">
          {STOPS.map((id, i) => (
            <span
              key={id}
              className={i === shown ? 'tag on' : 'tag'}
              ref={(el) => {
                tags.current[i] = el;
              }}
            >
              {home.stops[id].name}
            </span>
          ))}
        </div>
      </div>
      <div className="strip">
        <div className="wrap">
          <div className="tabs" role="tablist" aria-label={labels.stops}>
            {STOPS.map((id, i) => (
              <button
                key={id}
                role="tab"
                id={`stop-${id}`}
                aria-controls="stop-detail"
                aria-selected={i === shown}
                tabIndex={i === shown ? 0 : -1}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                onClick={() => pin(i)}
                onKeyDown={(e) => onArrow(e, i)}
              >
                {home.stops[id].name}
              </button>
            ))}
          </div>
          {/* Every panel sits in the same grid cell, so the strip keeps one height as the events move. */}
          <div
            className="panels"
            id="stop-detail"
            role="tabpanel"
            tabIndex={0}
            aria-labelledby={`stop-${STOPS[shown]}`}
          >
            {STOPS.map((id, i) => (
              <div key={id} className={i === shown ? 'panel on' : 'panel'}>
                <p className="line">{home.stops[id].line}</p>
                <dl>
                  {work
                    .filter((w) => w.stack[id].length)
                    .map((w) => (
                      <div key={w.slug}>
                        <dt>
                          <img src={w.logo} alt="" width={24} height={24} />
                          {w.name}
                        </dt>
                        <dd>
                          <TechList tech={w.stack[id]} />
                        </dd>
                      </div>
                    ))}
                </dl>
              </div>
            ))}
          </div>
          <p className="note">{home.note}</p>
        </div>
      </div>
    </section>
  );
}
