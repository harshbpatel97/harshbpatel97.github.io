import { expect, test } from 'vitest';
import { decide } from '@/lib/analytics';

const visit = { host: 'me.example', siteHost: 'me.example', timeZone: 'America/New_York' };

test.each(['America/New_York', 'Asia/Kolkata', 'Australia/Sydney', 'Africa/Lagos', 'Pacific/Auckland'])(
  'a visitor in %s is counted without asking',
  (timeZone) => expect(decide({ ...visit, timeZone })).toBe('on'),
);

test.each([
  'Europe/Paris',
  'Europe/London',
  'Europe/Zurich',
  'Atlantic/Canary',
  'Atlantic/Madeira',
  'Atlantic/Azores',
  'Atlantic/Reykjavik',
  'Arctic/Longyearbyen',
  'Asia/Nicosia',
  'America/Martinique',
  'Indian/Reunion',
])('a visitor in %s is asked first', (timeZone) => expect(decide({ ...visit, timeZone })).toBe('ask'));

test.each([undefined, '', 'UTC', 'Etc/UTC', 'GMT', 'CET'])(
  'a visitor is asked when the time zone (%s) does not say where they are',
  (timeZone) => expect(decide({ ...visit, timeZone })).toBe('ask'),
);

test.each(['America/New_York', 'Europe/Paris', undefined])('a saved choice wins in %s', (timeZone) => {
  expect(decide({ ...visit, timeZone, choice: 'allow' })).toBe('on');
  expect(decide({ ...visit, timeZone, choice: 'stop' })).toBe('off');
});

test('nothing is counted at any other address, whatever the choice', () => {
  for (const host of ['localhost:4180', 'copy.example'])
    for (const choice of ['allow', 'stop', undefined] as const)
      expect(decide({ ...visit, host, choice })).toBe('off');
});
