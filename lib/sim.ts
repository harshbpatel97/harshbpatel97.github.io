// Events move through six stops. The queue releases one event at a time.
export const QUEUE = 2;
export const MAX = 6;
const SERVICE = 3,
  LAST = 5;
const MOVE = 0.85; // Seconds between two stops
const WORK = [0.15, 0.45, 0, 1.1, 0.7, 0.6] as const; // Seconds spent at each stop

export type SimEvent = { id: number; at: number; phase: 'work' | 'move' | 'wait' | 'done'; t: number };
export type Sim = { events: SimEvent[]; done: number; press(): boolean; step(dt: number): void };

export function createSim(): Sim {
  let next = 1;
  const serviceBusy = () =>
    sim.events.some(
      (e) => (e.at === QUEUE && e.phase === 'move') || (e.at === SERVICE && e.phase === 'work'),
    );

  const sim: Sim = {
    events: [],
    done: 0,
    press() {
      if (sim.events.length >= MAX) return false;
      sim.events.push({ id: next++, at: 0, phase: 'work', t: 0 });
      return true;
    },
    step(dt) {
      for (const e of sim.events) {
        e.t += dt;
        if (e.phase === 'move' && e.t >= MOVE) {
          e.at += 1;
          e.t = 0;
          e.phase = e.at === QUEUE ? 'wait' : 'work';
        } else if (e.phase === 'work' && e.t >= WORK[e.at]!) {
          e.t = 0;
          e.phase = e.at === LAST ? 'done' : 'move';
        } else if (e.phase === 'wait' && e.t > 0.25 && !serviceBusy()) {
          e.t = 0;
          e.phase = 'move';
        }
      }
      sim.done += sim.events.filter((e) => e.phase === 'done').length;
      sim.events = sim.events.filter((e) => e.phase !== 'done');
    },
  };
  return sim;
}

/** How far a moving event has travelled, from 0 to 1. */
export const progress = (e: SimEvent) => (e.phase === 'move' ? Math.min(e.t / MOVE, 1) : 0);
/** How much of a working event's time has passed, from 0 to 1. */
export const working = (e: SimEvent) => (e.phase === 'work' ? Math.min(e.t / WORK[e.at]!, 1) : 0);
