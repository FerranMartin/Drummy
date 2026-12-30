// El catálogo: todo lo que se puede tocar, venga de donde venga, en el idioma elegido.
import ca from './content/ca/index.js';
import pathContent from './content/paths/index.js';
import singleContent from './content/singles.js';
import {
  contentProblems,
  preparePath,
  prepareSingle,
  translatePath,
  translateSingle,
  translationProblems,
} from './core/lesson.js';
import { language } from './i18n/index.js';
import { ownLessons } from './rhythms.js';

const TRANSLATIONS = { ca };

const build = (paths, singles) => ({ paths: paths.map(preparePath), singles: singles.map(prepareSingle) });
const catalogs = { es: build(pathContent, singleContent) };
for (const [id, texts] of Object.entries(TRANSLATIONS)) {
  catalogs[id] = build(
    pathContent.map((path) => translatePath(path, texts)),
    singleContent.map((single) => translateSingle(single, texts)),
  );
}

export const getPaths = () => catalogs[language()].paths;
export const getSingles = () => catalogs[language()].singles;

export const pathOf = (lesson) => getPaths().find(({ id }) => id === lesson.path);

export const findLesson = (id) =>
  [...getPaths().flatMap((path) => path.lessons), ...getSingles(), ...ownLessons()].find(
    (lesson) => lesson.id === id,
  );

// La siguiente de su lista (su camino, las sueltas o tus ritmos), o null
export function lessonAfter(lesson) {
  const list = { path: () => pathOf(lesson).lessons, single: getSingles, own: ownLessons }[lesson.kind]();
  return list[list.findIndex(({ id }) => id === lesson.id) + 1] ?? null;
}

export const pathAfter = (path) => getPaths()[getPaths().indexOf(path) + 1] ?? null;

// Las erratas de content/ y lo que falta por traducir. Salen en los tests y al desarrollar.
export const libraryProblems = () => [
  ...contentProblems(catalogs.es.paths, catalogs.es.singles),
  ...Object.entries(TRANSLATIONS).flatMap(([id, texts]) =>
    translationProblems(pathContent, singleContent, texts).map((problem) => `[${id}] ${problem}`),
  ),
];
