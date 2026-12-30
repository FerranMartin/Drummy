import { expect, test } from 'vitest';
import { nearestStep } from '../src/core/record.js';

const steps = [0, 1, 2, 3].map((step) => ({ step, time: 10 + step * 0.2, duration: 0.2 }));

test('cada golpe va a la casilla más cercana, pronto o tarde', () => {
  expect(nearestStep(steps, 10.21).step).toBe(1);
  expect(nearestStep(steps, 10.19).step).toBe(1);
  expect(nearestStep(steps, 10.29).step).toBe(1);
  expect(nearestStep(steps, 10.31).step).toBe(2);
});

test('un pelín antes del 1 cuenta como el 1; en plena entrada, no', () => {
  expect(nearestStep(steps, 9.95).step).toBe(0);
  expect(nearestStep(steps, 9.5)).toBeNull();
  expect(nearestStep([], 10)).toBeNull();
});
