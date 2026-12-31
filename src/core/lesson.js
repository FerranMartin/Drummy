// De lo que se escribe en content/ a una lección lista para tocar, y la
// comprobación de que está bien escrita.
import { PIECES } from './pieces.js';
import { OPEN, SIXTEENTHS, TRIPLETS, isHit, isRow, removeSpaces, stepsOf } from './pattern.js';

export const MIN_BPM = 40;
export const MAX_BPM = 180;

// Lo que vale una lección de un camino si no dice otra cosa
const PATH_DEFAULTS = { mode: 'play', barCount: 4, goal: 75 };

// kind dice de dónde sale una lección: 'path' (de un camino), 'single' (suelta), 'own' (tu ritmo)
// o 'song' (una canción cargada, ver song.js)
export const prepareSingle = (lesson) => ({ ...lesson, kind: 'single', bars: removeSpaces(lesson.bars) });

export const preparePath = (path) => ({
  ...path,
  lessons: path.lessons.map((lesson) => ({
    ...PATH_DEFAULTS,
    ...lesson,
    kind: 'path',
    path: path.id,
    id: `${path.id}/${lesson.id}`, // así dos caminos pueden repetir nombres
    bars: removeSpaces(lesson.bars),
  })),
});

/* ---------- Traducir ---------- */

// `texts` es lo que exporta content/<idioma>/index.js. Si falta algo, se queda el original.
export const translateSingle = (lesson, texts) => ({
  ...lesson,
  ...texts.singles[lesson.id],
  group: texts.groups[lesson.group] ?? lesson.group,
});

export function translatePath(path, texts) {
  const { lessons = {}, ...own } = texts.paths[path.id] ?? {};
  return {
    ...path,
    ...own,
    lessons: path.lessons.map((lesson) => ({ ...lesson, ...lessons[lesson.id] })),
  };
}

/* ---------- Comprobar ---------- */

const PIECE_IDS = PIECES.map(({ id }) => id);
const VALID_ID = /^[a-z0-9-]+(\/[a-z0-9-]+)?$/;

// Devuelve los fallos de una lección ya preparada, en frases que dicen qué corregir
export function lessonProblems(lesson) {
  const problems = [];
  const check = (ok, message) => ok || problems.push(message);

  check(VALID_ID.test(lesson.id), 'el id solo puede llevar minúsculas sin acentos, números y guiones');
  for (const field of ['name', 'tip', 'count']) check(lesson[field], `falta "${field}"`);
  check(
    lesson.bpm >= MIN_BPM && lesson.bpm <= MAX_BPM,
    `"bpm" tiene que estar entre ${MIN_BPM} y ${MAX_BPM}`,
  );

  if (lesson.kind === 'path') {
    check(['play', 'wait'].includes(lesson.mode), '"mode" tiene que ser "play" o "wait"');
    check(lesson.goal > 0 && lesson.goal <= 100, '"goal" es un porcentaje, de 1 a 100');
    check(lesson.barCount >= lesson.bars.length, '"barCount" no llega para tocar todos los compases');
  }

  const steps = stepsOf(lesson.bars);
  let hits = 0;
  lesson.bars.forEach((bar, i) => {
    for (const [piece, row] of Object.entries(bar)) {
      const where = `compás ${i + 1}, ${piece}:`;
      check(PIECE_IDS.includes(piece), `${where} esa pieza no existe. Hay: ${PIECE_IDS.join(', ')}`);
      check(isRow(row), `${where} solo se puede usar x, D, I, >, o y punto`);
      check(piece === 'charles' || !row.includes(OPEN), `${where} solo se abre el charles`);
      check([SIXTEENTHS, TRIPLETS].includes(row.length), `${where} tiene ${row.length} pasos y son 16 o 12`);
      check(row.length === steps, `${where} no tiene los mismos pasos que las demás filas`);
      hits += [...row].filter(isHit).length;
    }
  });
  check(hits > 0, 'no tiene ningún golpe');
  check(handsNeeded(lesson.bars, steps) <= 2, 'hay un momento con más de dos manos a la vez');
  return problems;
}

// Cuántos golpes de mano coinciden como mucho. El bombo no cuenta: va con el pie.
function handsNeeded(bars, steps) {
  let most = 0;
  for (const bar of bars) {
    const hands = Object.entries(bar).filter(([piece]) => piece !== 'bombo');
    for (let step = 0; step < steps; step++) {
      most = Math.max(most, hands.filter(([, row]) => isHit(row[step])).length);
    }
  }
  return most;
}

// Los fallos de todo el contenido: ['desde-cero/pulso: falta "tip"', ...]
export function contentProblems(paths, singles) {
  const lessons = [...paths.flatMap((path) => path.lessons), ...singles];
  const problems = lessons.flatMap((lesson) =>
    lessonProblems(lesson).map((problem) => `${lesson.id}: ${problem}`),
  );

  const ids = [...paths, ...lessons].map(({ id }) => id);
  const repeated = ids.filter((id, i) => ids.indexOf(id) !== i);
  for (const id of repeated) problems.push(`${id}: el id está repetido`);

  for (const path of paths) {
    if (!path.name || !path.description) problems.push(`${path.id}: falta "name" o "description"`);
    if (!path.lessons.length) problems.push(`${path.id}: no tiene lecciones`);
  }
  for (const single of singles) if (!single.group) problems.push(`${single.id}: falta "group"`);
  return problems;
}

// Lo que falta o sobra en una traducción, con el contenido tal como está escrito
export function translationProblems(paths, singles, texts) {
  const problems = [];
  // `originals` es { id: textos }; `fields`, los que hay que traducir
  const compare = (originals, translated, fields, where) => {
    for (const id of Object.keys(originals)) {
      for (const field of fields) {
        if (!translated[id]?.[field]) problems.push(`${where}${id}: falta traducir "${field}"`);
      }
    }
    for (const id of Object.keys(translated)) {
      if (!originals[id]) problems.push(`${where}${id}: hay traducción, pero no existe`);
    }
  };
  const byId = (items) => Object.fromEntries(items.map((item) => [item.id, item]));
  const lessonFields = ['name', 'tip', 'count'];

  compare(byId(singles), texts.singles, lessonFields, '');
  compare(byId(paths), texts.paths, ['name', 'description'], '');
  for (const path of paths) {
    compare(byId(path.lessons), texts.paths[path.id]?.lessons ?? {}, lessonFields, `${path.id}/`);
  }
  for (const group of new Set(singles.map((single) => single.group))) {
    if (!texts.groups[group]) problems.push(`falta traducir el grupo "${group}"`);
  }
  return problems;
}
