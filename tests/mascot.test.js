import { expect, test } from 'vitest';
import { START_MOOD, bounce, nextMood, stickLift } from '../src/core/mascot.js';
import { EXTRA, MISS, PERFECT } from '../src/core/scoring.js';

const after = (mood, ...results) => results.reduce(nextMood, mood);

test('la mascota se alegra al acertar y se entristece al fallar', () => {
  expect(after(START_MOOD, PERFECT)).toBeGreaterThan(START_MOOD);
  expect(after(START_MOOD, MISS)).toBeLessThan(START_MOOD);
  expect(after(START_MOOD, EXTRA)).toBeLessThan(START_MOOD);
  expect(after(START_MOOD, ...Array(8).fill(PERFECT))).toBeGreaterThan(0.95);
  expect(after(START_MOOD, ...Array(10).fill(MISS))).toBeLessThan(0.15);
});

test('se recupera antes de lo que se hunde', () => {
  expect(after(0.5, MISS, PERFECT)).toBeGreaterThan(0.5);
});

test('las baquetas se turnan, también en los clics de entrada', () => {
  for (const beat of [-4, -2, 0, 2, 6]) {
    expect(stickLift(beat, 0)).toBeCloseTo(0);
    expect(stickLift(beat, 1)).toBeCloseTo(1);
    expect(stickLift(beat + 1, 0)).toBeCloseTo(1);
    expect(stickLift(beat + 1, 1)).toBeCloseTo(0);
  }
});

test('bota justo en cada tiempo', () => {
  expect(bounce(3)).toBe(1);
  expect(bounce(-1)).toBe(1);
  expect(bounce(3.9)).toBeLessThan(0.01);
});
