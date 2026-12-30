import { expect, test } from 'vitest';
import { KICK, pieceIndex, piecesIn } from '../src/core/pieces.js';
import { laneX, layout, pieceAt, updateLayout } from '../src/render/layout.js';

const row = 'x...x...x...x...';
const [CHARLES, CAJA, RIDE] = ['charles', 'caja', 'ride'].map(pieceIndex);
const BASIC = piecesIn([{ bombo: row, caja: row }, { charles: row }]);

test('solo hay carriles para las piezas de la lección, en el orden de la batería', () => {
  expect(BASIC).toEqual([CHARLES, CAJA, KICK]);
  expect(piecesIn([{ caja: row, ride: '................' }])).toEqual([CAJA]); // una fila sin golpes no cuenta
  updateLayout(1000, 700, BASIC);
  expect(layout.lanes).toEqual([CHARLES, CAJA]);
  expect(laneX(CHARLES)).toBeLessThan(500);
  expect(laneX(CAJA)).toBeGreaterThan(500);
  expect(laneX(RIDE)).toBe(500); // sin carril: el aviso sale en el centro
});

test('con menos carriles, la pista es más estrecha y las notas miden lo mismo', () => {
  updateLayout(1000, 700, [0, 1, 2, 3, 4, 5, 6, KICK]);
  const all = { ...layout };
  updateLayout(1000, 700, BASIC);
  expect(layout.halfTrack).toBeLessThan(all.halfTrack);
  expect(layout.padRadius).toBe(all.padRadius);
});

test('la pista cabe y las dianas no se pisan, sea cual sea la lección', () => {
  for (const [width, height] of [
    [360, 520],
    [740, 560],
    [1400, 380],
  ]) {
    for (let count = 1; count <= 7; count++) {
      updateLayout(width, height, [...Array(count).keys()]);
      expect(layout.halfTrack).toBeLessThan(width / 2);
      expect(layout.padRadius).toBeLessThan(layout.halfTrack / count);
    }
  }
});

test('al tocar la pantalla suena la pieza que hay debajo', () => {
  updateLayout(1000, 700, BASIC);
  expect(pieceAt(laneX(CHARLES), layout.hitY)).toBe(CHARLES);
  expect(pieceAt(laneX(CAJA), layout.hitY)).toBe(CAJA);
  expect(pieceAt(500, 690)).toBe(KICK);
  expect(pieceAt(500, 100)).toBe(null);

  updateLayout(1000, 700, [CAJA]); // sin bombo, abajo también es la caja
  expect(pieceAt(500, 690)).toBe(CAJA);
  updateLayout(1000, 700, [KICK]);
  expect(pieceAt(500, layout.hitY)).toBe(KICK);
});
