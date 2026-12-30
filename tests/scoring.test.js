import { expect, test } from 'vitest';
import { accuracyOf, averageErrorMs, isNewBest, median, weakestPiece } from '../src/core/scoring.js';

// counts = [de más, perfecto, bien, justo, fallo]
test('precisión', () => {
  expect(accuracyOf([0, 0, 0, 0, 0])).toBeNull();
  expect(accuracyOf([0, 10, 0, 0, 0])).toBe(100);
  expect(accuracyOf([0, 0, 10, 0, 0])).toBe(75);
  expect(accuracyOf([0, 5, 0, 0, 5])).toBe(50);
  expect(accuracyOf([10, 10, 0, 0, 0])).toBe(67); // aporrear no sale gratis
});

test('récord: más precisión, o la misma a más tempo', () => {
  expect(isNewBest(undefined, 10, 60)).toBe(true);
  expect(isNewBest([90, 80], 91, 60)).toBe(true);
  expect(isNewBest([90, 80], 90, 85)).toBe(true);
  expect(isNewBest([90, 80], 90, 80)).toBe(false);
  expect(isNewBest([90, 80], 80, 120)).toBe(false);
});

test('desvío medio con signo', () => {
  expect(averageErrorMs([0.05, 0.05, 0.05])).toBeNull();
  expect(averageErrorMs([-0.02, -0.02, -0.04, -0.04])).toBe(-30);
});

test('pieza más floja', () => {
  const clean = { hits: 10, misses: 0 };
  expect(weakestPiece([clean, clean])).toBeNull();
  expect(weakestPiece([clean, { hits: 5, misses: 5 }])).toBe(1);
});

test('la mediana ignora un golpe disparatado y no altera la lista', () => {
  const values = [0.03, 0.9, 0.02, 0.04, 0.03];
  expect(median(values)).toBe(0.03);
  expect(values[1]).toBe(0.9);
});
