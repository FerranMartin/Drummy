import { describe, expect, test } from 'vitest';
import { mergeTaps, songPulse, steadyPulse } from '../src/core/pulse.js';

// Siempre la misma "mala puntería", de ±25 ms, para que el test no dependa del azar
const wobble = (i) => 0.025 * Math.sin(i * 12.9898);
const tapsFrom = (timeAt, from, to) =>
  Array.from({ length: to - from }, (_, i) => timeAt(from + i) + wobble(from + i));
const worst = (pulse, timeAt, beats) =>
  Math.max(...Array.from({ length: beats }, (_, n) => Math.abs(pulse.start + pulse.timeAt(n) - timeAt(n))));

const at120 = (n) => 3 + n * 0.5;

test('un pulso fijo va y vuelve', () => {
  const pulse = steadyPulse(120);
  expect(pulse.timeAt(4)).toBe(2);
  expect(pulse.beatAt(2)).toBe(4);
});

describe('el pulso de una canción', () => {
  test('promedia las imprecisiones al marcar', () => {
    const pulse = songPulse(tapsFrom(at120, 0, 64));
    expect(60 / pulse.beat).toBeCloseTo(120, 0);
    expect(pulse.timeAt(0)).toBe(0);
    expect(worst(pulse, at120, 64)).toBeLessThan(0.01);
  });

  test('no importa saltarse tiempos ni un golpe doble', () => {
    const taps = tapsFrom(at120, 0, 64).filter((_, i) => i !== 10 && i !== 11);
    taps.splice(30, 0, taps[29] + 0.06);
    expect(worst(songPulse(taps), at120, 64)).toBeLessThan(0.015);
  });

  test('se puede marcar el principio y otro trozo más adelante', () => {
    const taps = [...tapsFrom(at120, 0, 32), ...tapsFrom(at120, 120, 152)];
    expect(worst(songPulse(taps), at120, 200)).toBeLessThan(0.02);
  });

  test('sigue a una canción que se acelera', () => {
    const faster = (n) => 2 + n * 0.5 - n * n * 0.0002; // de 120 a 135 bpm, más o menos
    const pulse = songPulse(tapsFrom(faster, 0, 140));
    expect(worst(pulse, faster, 140)).toBeLessThan(0.03);
    for (const n of [-4, 0.5, 63.2, 170]) expect(pulse.beatAt(pulse.timeAt(n))).toBeCloseTo(n);
  });

  test('se puede mover el 1', () => {
    const pulse = songPulse(tapsFrom(at120, 0, 32), 2);
    expect(pulse.start).toBeCloseTo(4, 1);
    expect(pulse.timeAt(0)).toBe(0);
  });
});

test('una tanda nueva sustituye a lo marcado en su trozo', () => {
  expect(mergeTaps([1, 2, 3, 4, 5, 6], [2.9, 3.9, 4.9])).toEqual([1, 2, 2.9, 3.9, 4.9, 6]);
  expect(mergeTaps([], [1, 2])).toEqual([1, 2]);
});
