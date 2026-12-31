import { describe, expect, test } from 'vitest';
import {
  describeBrowser,
  describeError,
  describeLesson,
  describeResult,
  isPublic,
  parseStack,
} from '../src/analytics/report.js';
import { PIECES } from '../src/core/pieces.js';
import { createRun } from '../src/core/run.js';
import { getPaths } from '../src/library.js';

const HOME = 'https://ejemplo.test/app/';
const CHROME = `TypeError: x is not a function
    at hit (${HOME}assets/index.js:3:120)
    at async ${HOME}assets/index.js:9:4
    at new Kit (${HOME}assets/index.js:1:2)`;
const SAFARI = `hit@${HOME}assets/index.js:3:120\n@${HOME}assets/index.js:9:4\n[native code]`;

const short = (frames) => frames.map((frame) => [frame.function, frame.lineno, frame.colno]);

describe('errores', () => {
  test('lee los pasos de Chrome, Firefox y Safari', () => {
    expect(short(parseStack(CHROME))).toEqual([
      ['hit', 3, 120],
      ['?', 9, 4],
      ['new Kit', 1, 2],
    ]);
    expect(short(parseStack(SAFARI))).toEqual([
      ['hit', 3, 120],
      ['?', 9, 4],
    ]);
    expect(parseStack(undefined)).toEqual([]);
  });

  test('cuenta los de la app y no los de las extensiones', () => {
    const error = Object.assign(new TypeError('x is not a function'), { stack: CHROME });
    const [exception] = describeError(error, HOME).$exception_list;
    expect(exception).toMatchObject({ type: 'TypeError', value: 'x is not a function' });
    expect(exception.stacktrace.frames.at(-1).function).toBe('hit'); // el último, el más reciente

    error.stack = 'Error: a\n    at f (chrome-extension://abc/content.js:1:2)';
    expect(describeError(error, HOME)).toBeNull();
  });

  test('aguanta lo que no es un Error', () => {
    for (const reason of [undefined, null, 'texto', 3]) {
      expect(describeError(reason, HOME).$exception_list[0]).toMatchObject({ value: String(reason) });
    }
  });
});

describe('partidas', () => {
  const [lesson] = getPaths()[0].lessons;

  test('cuenta el resultado de una lección', () => {
    const run = createRun('play', lesson, 60, 4);
    Object.assign(run, { counts: [2, 6, 0, 0, 2], errors: [0.02, 0.02, 0.02, 0.02], attempt: 3 });
    const snare = PIECES.findIndex(({ id }) => id === 'caja');
    run.perPiece[snare] = { hits: 6, misses: 2 };
    expect(describeResult(run)).toEqual({
      intento: 3,
      superada: false,
      primera_vez: false,
      precision: 67,
      desvio_ms: 20,
      fallos: 2,
      de_mas: 2,
      pieza_mas_fallada: 'caja',
    });
  });

  test('de la lección salen sus datos, y de los ritmos propios nada', () => {
    expect(describeLesson(lesson, 'wait', 55)).toEqual({
      leccion: lesson.id,
      camino: 'desde-cero',
      modo: 'paso a paso',
      bpm: 55,
      bpm_leccion: lesson.bpm,
    });
    expect(isPublic(lesson)).toBe(true);
    expect(isPublic({ kind: 'own' })).toBe(false);
    expect(isPublic({ kind: 'song' })).toBe(false);
  });
});

test('del navegador solo salen el nombre y la versión', () => {
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko)';
  expect(describeBrowser(`${mac} Chrome/140.0.0.0 Safari/537.36`)).toEqual({
    $browser: 'Chrome',
    $browser_version: 140,
    $os: 'Mac OS X',
  });
  expect(describeBrowser(`${mac} Chrome/140.0.0.0 Safari/537.36 Edg/139.0`).$browser).toBe('Microsoft Edge');
  expect(describeBrowser('raro')).toEqual({ $browser: 'Otro', $browser_version: null, $os: 'Otro' });
});
