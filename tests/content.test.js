import { afterEach, describe, expect, test } from 'vitest';
import {
  contentProblems,
  lessonProblems,
  preparePath,
  prepareSingle,
  translationProblems,
} from '../src/core/lesson.js';
import { setLanguage } from '../src/i18n/index.js';
import {
  findLesson,
  getPaths,
  getSingles,
  lessonAfter,
  libraryProblems,
  pathAfter,
  pathOf,
} from '../src/library.js';

afterEach(() => setLanguage('es'));

// Si este test falla, el mensaje dice qué lección tiene la errata y cuál es
test('las lecciones y los caminos de content/ están bien escritos y traducidos', () => {
  expect(libraryProblems()).toEqual([]);
});

const good = {
  id: 'prueba',
  group: 'Pruebas',
  name: 'Prueba',
  bpm: 80,
  bars: [{ caja: '.... x... .... x...' }],
  tip: 'Cómo tocarla.',
  count: 'Cómo contarla.',
};

describe('las erratas se explican', () => {
  test.each([
    [{ bars: [{ caja: 'x...' }] }, 'compás 1, caja: tiene 4 pasos y son 16 o 12'],
    [{ bars: [{ gong: 'x... .... .... ....' }] }, 'gong: esa pieza no existe'],
    [{ bars: [{ caja: 'z... .... .... ....' }] }, 'solo se puede usar x, D, I, >, o y punto'],
    [{ bars: [{ caja: 'x... .... .... ....', bombo: 'x.. ... ... ...' }] }, 'no tiene los mismos pasos'],
    [{ bars: [{ caja: 'o... .... .... ....' }] }, 'solo se abre el charles'],
    [
      { bars: [{ caja: 'x... .... .... ....', crash: 'x... .... .... ....', ride: 'x... .... .... ....' }] },
      'más de dos manos',
    ],
    [{ bars: [{}] }, 'no tiene ningún golpe'],
    [{ id: 'Mi lección' }, 'el id solo puede llevar'],
    [{ bpm: 300 }, '"bpm" tiene que estar'],
    [{ tip: undefined }, 'falta "tip"'],
  ])('%j', (mistake, message) => {
    expect(lessonProblems(prepareSingle({ ...good, ...mistake })).join('\n')).toContain(message);
  });

  test('una lección bien escrita no tiene fallos', () => {
    expect(lessonProblems(prepareSingle(good))).toEqual([]);
  });

  test('ids repetidos y caminos a medias', () => {
    const single = prepareSingle(good);
    const path = preparePath({ id: 'vacio', name: 'Vacío', lessons: [] });
    const problems = contentProblems([path], [single, single]);
    expect(problems).toContain('prueba: el id está repetido');
    expect(problems).toContain('vacio: falta "name" o "description"');
    expect(problems).toContain('vacio: no tiene lecciones');
  });
});

test('una lección de un camino solo escribe lo que cambia', () => {
  const [lesson] = preparePath({ id: 'camino', lessons: [good] }).lessons;
  expect(lesson).toMatchObject({ id: 'camino/prueba', mode: 'play', barCount: 4, goal: 75 });
  expect(lesson.bars[0].caja).toBe('....x.......x...');
});

test.each(['es', 'ca'])('cada lista se recorre en orden y no se sale a otra (%s)', (id) => {
  setLanguage(id);
  const paths = getPaths();
  for (const list of [getSingles(), ...paths.map((path) => path.lessons)]) {
    list.forEach((lesson, i) => expect(lessonAfter(lesson)).toBe(list[i + 1] ?? null));
  }
  expect(pathOf(paths[0].lessons[0])).toBe(paths[0]);
  expect(pathAfter(paths.at(-1))).toBeNull();
  expect(findLesson('no-existe')).toBeUndefined();
});

describe('traducciones', () => {
  test('cambian los textos, no lo que se toca', () => {
    const original = findLesson('desde-cero/caja');
    setLanguage('ca');
    const translated = findLesson('desde-cero/caja');
    expect(translated.name).toBe('La caixa al 2 i al 4');
    expect(translated).toMatchObject({ id: original.id, bars: original.bars, goal: original.goal });
    expect(getSingles()[0].group).toBe('Primers cops');
  });

  test('se avisa de lo que falta y de lo que sobra', () => {
    const paths = [{ id: 'camino', lessons: [good] }];
    const texts = { groups: {}, singles: { prueba: { name: 'Prova', tip: 'Com.' }, vieja: {} }, paths: {} };
    const problems = translationProblems(paths, [good], texts);
    expect(problems).toContain('prueba: falta traducir "count"');
    expect(problems).toContain('vieja: hay traducción, pero no existe');
    expect(problems).toContain('camino: falta traducir "name"');
    expect(problems).toContain('camino/prueba: falta traducir "name"');
    expect(problems).toContain('falta traducir el grupo "Pruebas"');
  });
});
