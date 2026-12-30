import { describe, expect, test } from 'vitest';
import { EXERCISES } from '../src/data/exercises.js';
import { paths } from '../src/library.js';
import { PIECES } from '../src/data/pieces.js';

const ids = PIECES.map((piece) => piece.id);

test('los nombres no se repiten: el progreso se guarda por nombre', () => {
  expect(new Set(EXERCISES.map((e) => e.name)).size).toBe(EXERCISES.length);
});

// Caza las erratas al añadir ejercicios
describe.each([...EXERCISES, ...paths.flatMap((path) => path.lessons)])(
  '$name',
  ({ bars, sticking = {}, tip, count, bpm }) => {
    test('usa piezas que existen y patrones bien escritos', () => {
      for (const bar of bars) {
        for (const [id, pattern] of Object.entries(bar)) {
          expect(ids).toContain(id);
          expect(pattern).toMatch(/^[x.]+$/);
          expect([12, 16]).toContain(pattern.length);
        }
      }
    });

    test('las manos coinciden con los golpes', () => {
      for (const [id, hands] of Object.entries(sticking)) {
        expect(hands.replace(/[DI]/g, 'x')).toBe(bars[0][id]);
      }
    });

    test('tiene tempo y explicación', () => {
      expect(bpm).toBeGreaterThanOrEqual(40);
      expect(tip && count).toBeTruthy();
    });
  },
);
