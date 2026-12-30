import { describe, expect, test } from 'vitest';
import { change, createHistory, redo, undo } from '../src/core/history.js';
import {
  MAX_BARS,
  changeSteps,
  cleanName,
  compactBars,
  emptyPattern,
  hasHit,
  insertBar,
  isEmpty,
  isValidRhythm,
  patternOf,
  removeBar,
  setHit,
} from '../src/core/rhythm.js';
import { volumeAt } from '../src/core/pattern.js';
import { getPaths, getSingles } from '../src/library.js';

const withBar = (bar, steps = 16) => ({ steps, bars: [bar] });

describe('casillas', () => {
  test('poner y quitar un golpe sin tocar el original', () => {
    const before = emptyPattern();
    const after = setHit(before, 0, 'caja', 4, true);
    expect(after.bars[0].caja).toBe('....x...........');
    expect(isEmpty(before)).toBe(true);
    expect(isEmpty(setHit(after, 0, 'caja', 4, false))).toBe(true);
  });

  test('si nada cambia devuelve lo mismo, y no ensucia el historial', () => {
    const pattern = emptyPattern();
    expect(setHit(pattern, 0, 'caja', 4, false)).toBe(pattern);
    expect(change(createHistory(pattern), pattern).past).toHaveLength(0);
  });
});

describe('compases', () => {
  test('duplicar hace una copia independiente', () => {
    const copied = insertBar(withBar({ caja: 'x...............' }), 0, true);
    const edited = setHit(copied, 1, 'caja', 0, false);
    expect(hasHit(edited.bars[0], 'caja', 0)).toBe(true);
    expect(hasHit(edited.bars[1], 'caja', 0)).toBe(false);
  });

  test('siempre hay entre uno y el máximo', () => {
    let pattern = emptyPattern();
    expect(removeBar(pattern, 0)).toBe(pattern);
    for (let i = 0; i < 20; i++) pattern = insertBar(pattern, 0, false);
    expect(pattern.bars).toHaveLength(MAX_BARS);
  });
});

describe('semicorcheas y tresillos', () => {
  test('los golpes en el tiempo se quedan en su sitio, ida y vuelta', () => {
    const pattern = withBar({ bombo: 'x...x...x...x...' });
    const triplets = changeSteps(pattern, 12);
    expect(triplets.bars[0].bombo).toBe('x..x..x..x..');
    expect(changeSteps(triplets, 16)).toEqual(pattern);
  });

  test('se conserva la mano de cada golpe', () => {
    expect(changeSteps(withBar({ caja: 'D...I...D...I...' }), 12).bars[0].caja).toBe('D..I..D..I..');
  });

  test('ningún golpe salta al tiempo siguiente', () => {
    const { bars } = changeSteps(withBar({ caja: '...............x' }), 12);
    expect(bars[0].caja).toBe('...........x');
  });
});

describe('deshacer', () => {
  test('ida y vuelta; un cambio nuevo borra lo rehecho', () => {
    let history = change(change(createHistory('a'), 'b'), 'c');
    history = undo(history);
    expect(history.present).toBe('b');
    expect(redo(history).present).toBe('c');
    expect(redo(change(history, 'd')).present).toBe('d');
    expect(undo(createHistory('a')).present).toBe('a');
  });

  test('un trazo entero se deshace de una vez', () => {
    let history = change(createHistory('a'), 'b');
    history = change(history, 'c', { merge: true });
    expect(undo(history).present).toBe('a');
  });
});

describe('guardar', () => {
  const good = { id: 'mio-1', name: 'Uno', bpm: 80, bars: [{}, { caja: 'x...........' }] };

  test('las lecciones de la app se pueden copiar', () => {
    const lessons = [...getSingles(), ...getPaths().flatMap((path) => path.lessons)];
    for (const lesson of lessons) expect(isValidRhythm({ ...lesson, id: 'mio-1' })).toBe(true);
    expect(patternOf(good).steps).toBe(12);
  });

  test('reconoce los ritmos rotos', () => {
    const broken = [
      null,
      { ...good, bpm: 'rápido' },
      { ...good, bpm: 100000 },
      { ...good, id: '"><script>' },
      { ...good, bars: [] },
      { ...good, bars: [{}] },
      { ...good, bars: [{ gong: 'x...........' }] },
      { ...good, bars: [{ caja: 'x..' }] },
      { ...good, bars: [{ caja: 'x...........' }, { caja: 'x...............' }] },
    ];
    for (const rhythm of broken) expect(isValidRhythm(rhythm)).toBe(false);
    expect(isValidRhythm(good)).toBe(true);
  });

  test('limpia filas vacías y nombres', () => {
    expect(compactBars([{ caja: '....', bombo: 'x...' }])).toEqual([{ bombo: 'x...' }]);
    expect(cleanName('   ')).toBe('');
    expect(cleanName(' a ')).toBe('a');
  });
});

describe('acentos y charles abierto', () => {
  const bars = [{ caja: '>...x...........', charles: 'x.......o.......' }];

  test('con acentos, los demás golpes de la fila suenan más flojo', () => {
    const [{ caja, charles }] = bars;
    expect(volumeAt(caja, 0)).toBeGreaterThan(volumeAt(caja, 4));
    expect(volumeAt(charles, 0)).toBeGreaterThan(volumeAt(caja, 4)); // solo baja la fila acentuada
  });

  test('se pueden copiar al editor y guardar', () => {
    expect(isValidRhythm({ id: 'mio-1', name: 'Uno', bpm: 80, bars })).toBe(true);
    const edited = setHit(patternOf({ bars }), 0, 'caja', 8, true);
    expect(edited.bars[0].caja).toBe('>...x...x.......');
  });
});
