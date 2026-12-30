import { describe, expect, test } from 'vitest';
import { countPassed, isUnlocked, lessonToContinue, passesLesson } from '../src/core/path.js';

const played = (counts, mode = 'play') => ({ mode, counts, notes: Array(20) });
const timed = { mode: 'play', bpm: 60, goal: 75 };
const stepwise = { mode: 'wait', bpm: 60, goal: 75 };

describe('superar una lección', () => {
  // counts = [de más, perfecto, bien, justo, fallo]
  test('hace falta llegar a la precisión y al tempo', () => {
    expect(passesLesson(timed, played([0, 15, 0, 0, 5]), 60)).toBe(true);
    expect(passesLesson(timed, played([0, 14, 0, 0, 6]), 60)).toBe(false);
    expect(passesLesson(timed, played([0, 20, 0, 0, 0]), 50)).toBe(false);
    expect(passesLesson(timed, played([0, 20, 0, 0, 0]), 90)).toBe(true);
  });

  test('practicar paso a paso no supera una lección con ritmo', () => {
    expect(passesLesson(timed, played([0, 20, 0, 0, 0], 'wait'), 60)).toBe(false);
  });

  test('las de paso a paso perdonan algún error', () => {
    expect(passesLesson(stepwise, played([3, 20, 0, 0, 0], 'wait'), 60)).toBe(true);
    expect(passesLesson(stepwise, played([4, 20, 0, 0, 0], 'wait'), 60)).toBe(false);
    expect(passesLesson(stepwise, played([0, 20, 0, 0, 0]), 60)).toBe(true); // y valen con ritmo
  });
});

describe('avanzar', () => {
  const lessons = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  test('cada lección abre la siguiente', () => {
    const open = (passed) => lessons.map((_, i) => isUnlocked(lessons, i, passed));
    expect(open({})).toEqual([true, false, false]);
    expect(open({ a: true })).toEqual([true, true, false]);
    expect(open({ c: true })).toEqual([true, false, true]); // lo superado no se vuelve a cerrar
  });

  test('se continúa por la primera pendiente', () => {
    expect(lessonToContinue(lessons, { a: true }).id).toBe('b');
    expect(lessonToContinue(lessons, { a: true, b: true, c: true }).id).toBe('c');
    expect(countPassed(lessons, { a: true, otra: true })).toBe(1);
  });
});
