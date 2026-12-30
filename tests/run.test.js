import { describe, expect, test } from 'vitest';
import { pieceIndex } from '../src/data/pieces.js';
import { buildNotes, groupChords } from '../src/core/notes.js';
import { advanceSteps, collectMisses, createRun, hitInTime, hitStep, isOver } from '../src/core/run.js';
import { EXTRA, FAIR, GOOD, MISS, PERFECT } from '../src/core/scoring.js';

const CAJA = pieceIndex('caja');
const BOMBO = pieceIndex('bombo');
const RIDE = pieceIndex('ride');
const pulse = { bars: [{ caja: 'x...x...x...x...' }] };
const together = { bars: [{ caja: 'x.......x.......', bombo: 'x...............' }] };

describe('notas', () => {
  test('a 60 bpm cada tiempo dura un segundo', () => {
    expect(buildNotes(pulse, 60, 1).map((n) => n.time)).toEqual([0, 1, 2, 3]);
  });

  test('los tresillos reparten el tiempo en tres', () => {
    const times = buildNotes({ bars: [{ caja: 'xxx.........' }] }, 60, 1).map((n) => n.time);
    expect(times[1]).toBeCloseTo(1 / 3);
    expect(times[2]).toBeCloseTo(2 / 3);
  });

  test('los compases se repiten hasta completar la duración', () => {
    expect(buildNotes(pulse, 60, 3)).toHaveLength(12);
  });

  test('con notas muy seguidas los márgenes no se solapan', () => {
    const notes = buildNotes({ bars: [{ caja: 'xxxxxxxxxxxxxxxx' }] }, 180, 1);
    for (let i = 1; i < notes.length; i++) {
      expect(notes[i - 1].time + notes[i - 1].window).toBeLessThan(notes[i].time - notes[i].window);
    }
  });

  test('las notas simultáneas van juntas', () => {
    expect(groupChords(buildNotes(together, 60, 1)).map((c) => c.notes.length)).toEqual([2, 1]);
  });
});

describe('con ritmo', () => {
  const start = () => createRun('play', pulse, 60, 1);

  test.each([
    [0.02, PERFECT],
    [-0.06, GOOD],
    [0.1, FAIR],
  ])('un desvío de %f s puntúa %i', (error, expected) => {
    const outcome = hitInTime(start(), CAJA, 1 + error);
    expect(outcome.result).toBe(expected);
    expect(outcome.error).toBeCloseTo(error);
  });

  test('una nota no se puede acertar dos veces', () => {
    const run = start();
    hitInTime(run, CAJA, 1);
    expect(hitInTime(run, CAJA, 1.01).result).toBe(EXTRA);
  });

  test('la pieza equivocada es un golpe de más y corta la racha', () => {
    const run = start();
    hitInTime(run, CAJA, 0);
    expect(run.combo).toBe(1);
    expect(hitInTime(run, RIDE, 1).result).toBe(EXTRA);
    expect(run.combo).toBe(0);
  });

  test('durante la entrada se puede calentar', () => {
    const run = start();
    expect(hitInTime(run, CAJA, -2)).toBeNull();
    expect(run.counts[EXTRA]).toBe(0);
  });

  test('las notas sin tocar se fallan una sola vez', () => {
    const run = start();
    expect(collectMisses(run, 1.05)).toHaveLength(1); // la segunda aún está a tiempo
    expect(collectMisses(run, 1.2)).toHaveLength(1);
    expect(collectMisses(run, 1.2)).toHaveLength(0);
    expect(run.counts[MISS]).toBe(2);
  });
});

describe('paso a paso', () => {
  test('espera a que se toquen todas las piezas del acorde', () => {
    const run = createRun('wait', together, 60, 1);
    advanceSteps(run, 100);
    expect(run.time).toBe(0);
    expect(hitStep(run, BOMBO).result).toBe(PERFECT);
    advanceSteps(run, 1);
    expect(run.time).toBe(0);
    hitStep(run, CAJA);
    advanceSteps(run, 100);
    expect(run.time).toBe(2);
    expect(isOver(run)).toBe(false);
    hitStep(run, CAJA);
    advanceSteps(run, 1);
    expect(isOver(run)).toBe(true);
  });

  test('una pieza que no toca es un error y no avanza', () => {
    const run = createRun('wait', together, 60, 1);
    advanceSteps(run, 100);
    expect(hitStep(run, RIDE).result).toBe(EXTRA);
    expect(run.chordIndex).toBe(0);
  });
});
