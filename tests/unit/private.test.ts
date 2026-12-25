import { expect, test } from 'vitest';
import { findPhone } from '@/lib/content/private';

test.each([
  '(555) 010-0199',
  '555-010-0199',
  '+1 555 010 0199',
  '555.010.0199',
  '5550100199',
  'Call 555 010 0199.',
])('%s looks like a phone number', (text) => expect(findPhone(text)).toBe(true));

test.each(['2020 to 2024', '1280x720', 'TgPGg7zzo0U', '2026-12-24', '#2450c4', 'GPA 3.9, 2023'])(
  '%s does not',
  (text) => expect(findPhone(text)).toBe(false),
);
