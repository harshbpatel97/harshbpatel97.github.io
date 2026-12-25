import { expect, test } from 'vitest';
import { createSim, MAX } from '@/lib/sim';

test('six events fit, and a seventh press is refused', () => {
  const sim = createSim();
  expect(Array.from({ length: MAX }, () => sim.press())).toEqual(Array(MAX).fill(true));
  expect(sim.press()).toBe(false);
  expect(MAX).toBe(6);
});

test('the service handles one event at a time, in the order they were pressed', () => {
  const sim = createSim(),
    served: number[] = [];
  for (let i = 0; i < MAX; i++) sim.press();
  let longestQueue = 0;
  for (let i = 0; i < 60 * 40; i++) {
    sim.step(1 / 60);
    const serving = sim.events.filter((e) => e.at === 3 && e.phase === 'work');
    expect(serving.length).toBeLessThanOrEqual(1);
    if (serving[0] && served.at(-1) !== serving[0].id) served.push(serving[0].id);
    longestQueue = Math.max(longestQueue, sim.events.filter((e) => e.phase === 'wait').length);
  }
  expect(served).toEqual([1, 2, 3, 4, 5, 6]);
  expect(longestQueue).toBeGreaterThan(2);
  expect(sim.done).toBe(6);
  expect(sim.events).toEqual([]);
});

test('there is room again once events finish', () => {
  const sim = createSim();
  for (let i = 0; i < MAX; i++) sim.press();
  for (let i = 0; i < 60 * 40; i++) sim.step(1 / 60);
  expect(sim.press()).toBe(true);
});
