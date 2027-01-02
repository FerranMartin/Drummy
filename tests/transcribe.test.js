import { describe, expect, test } from 'vitest';
import { steadyPulse } from '../src/core/pulse.js';
import { GROUPS, findHits, listen, toBars, typicalBars } from '../src/core/transcribe.js';

const none = { kick: [], snare: [], toms: [], hihat: [], cymbals: [] };
const pulse = { ...steadyPulse(120), start: 1 }; // medio segundo por tiempo
const at = (...beats) => beats.map((beat) => 1000 + beat * 500); // en ms
const range = (length, step = 1) => Array.from({ length }, (_, i) => i * step);
const barsOf = (hits, count = 1) => toBars({ ...none, ...hits }, pulse, count);

describe('los golpes', () => {
  // Actividad con un pico en cada momento que se pida: { grupo: [momentos] }
  const activityOf = (peaks, length = 1000) => {
    const activity = new Float32Array(length * GROUPS.length);
    for (const [group, moments] of Object.entries(peaks))
      for (const i of moments)
        [0.3, 0.9, 0.4].forEach(
          (value, j) => (activity[(i - 1 + j) * GROUPS.length + Number(group)] = value),
        );
    return activity;
  };

  test('son los picos de cada grupo, en milisegundos', () => {
    const hits = findHits(
      activityOf({ 0: range(10, 50).map((i) => i + 20), 1: range(10, 50).map((i) => i + 45) }),
    );
    expect(hits.kick.slice(0, 2)).toEqual([200, 700]);
    expect(hits.snare[0]).toBe(450);
    expect(hits.hihat).toEqual([]);
  });

  test('con cuatro ruidos sueltos, no hay batería', () => {
    expect(findHits(activityOf({ 1: [100, 300, 500, 700] }))).toBeNull();
  });
});

test('la canción se escucha por trozos sin perder ni repetir nada', async () => {
  // Un modelo de mentira que contesta con el valor de la primera muestra de cada momento
  const model = async (samples) => {
    const out = new Float32Array(Math.ceil(samples.length / 441) * GROUPS.length);
    return out.map((_, i) => samples[Math.floor(i / GROUPS.length) * 441]);
  };
  const samples = Float32Array.from({ length: 441 * 7000 + 100 }, (_, i) => Math.floor(i / 441));
  const progress = [];
  const activity = await listen([samples, samples], model, (value) => progress.push(value));
  expect(activity).toHaveLength(7001 * GROUPS.length);
  expect(range(7001).every((i) => activity[i * GROUPS.length + 2] === i)).toBe(true);
  expect(progress.at(-1)).toBe(1);
});

describe('los compases', () => {
  test('cada golpe va a su casilla, aunque no sea exacto', () => {
    const [bar] = barsOf({ kick: at(0, 2.04), snare: at(0.97, 3.05), hihat: at(...range(8, 0.5)) });
    expect(bar).toEqual({ bombo: 'x.......x.......', caja: '....x.......x...', charles: 'x.x.x.x.x.x.x.x.' });
  });

  test('si el pulso va un poco adelantado, no se descoloca nada', () => {
    const late = range(16, 0.25).map((beat) => beat + 0.07);
    expect(barsOf({ hihat: at(...late) })[0].charles).toBe('x'.repeat(16));
  });

  test('un shuffle se escribe en tresillos', () => {
    const swing = range(4).flatMap((beat) => [beat, beat + 2 / 3]);
    expect(barsOf({ hihat: at(...swing) })[0].charles).toBe('x.xx.xx.xx.x');
  });

  test('un plato que lleva el ritmo es el ride, y uno suelto el crash', () => {
    const bars = barsOf({ cymbals: at(0, ...range(16, 0.5).map((beat) => beat + 8)) }, 4);
    expect(bars[0]).toEqual({ crash: 'x...............' });
    expect(bars[3]).toEqual({ ride: 'x.x.x.x.x.x.x.x.' });
  });

  test('un adorno baja por los toms, y un ritmo de toms va en el base', () => {
    expect(barsOf({ toms: at(3, 3.25, 3.5) })[0]).toEqual({
      tom1: '............x...',
      tom2: '.............x..',
      base: '..............x.',
    });
    expect(barsOf({ toms: at(...range(16)) }, 4).every((bar) => bar.base === 'x...x...x...x...')).toBe(true);
  });

  test('nunca hacen falta tres manos', () => {
    const [bar] = barsOf({ kick: at(0), snare: at(0), hihat: at(0), cymbals: at(0) });
    expect(Object.keys(bar).sort()).toEqual(['bombo', 'caja', 'crash']);
  });
});

describe('el ritmo básico', () => {
  const [a, b] = [{ bombo: 'x.......' }, { bombo: 'x...x...' }];
  const fill = { bombo: 'x...x...', tom1: '....xxxx' };

  test('deja fuera adornos y compases sin batería', () => {
    expect(typicalBars([{}, a, a, fill, a])).toEqual([a]);
  });

  test('puede ser de dos compases que se contestan', () => {
    expect(typicalBars([a, b, a, b, a, b, a, fill])).toEqual([a, b]);
  });

  test('sin batería, está vacío', () => expect(typicalBars([{}, {}])).toEqual([{}]));
});
