import { expect, it } from 'vitest';
import { normalizeStatus } from './ongkirClient.js';

it.each([
  ['DELIVERED', false, 'terkirim'],
  ['ON DELIVERY', false, 'dalam_perjalanan'],
  ['PICKUP', false, 'diproses'],
  ['RETURN TO SENDER', false, 'gagal'],
  ['UNRECOGNIZED', false, 'tidak_dikenal'],
  ['IN TRANSIT', true, 'terkirim'],
])('normalizes %s', (raw, delivered, expected) => {
  expect(normalizeStatus(raw, delivered)).toBe(expected);
});
