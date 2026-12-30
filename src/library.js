// El catálogo: todo lo que se puede tocar, venga de donde venga.
import pathContent from './content/paths/index.js';
import singleContent from './content/singles.js';
import { preparePath, prepareSingle } from './core/lesson.js';
import { ownLessons } from './rhythms.js';

export const paths = pathContent.map(preparePath);
export const singles = singleContent.map(prepareSingle);

export const pathOf = (lesson) => paths.find(({ id }) => id === lesson.path);

export const findLesson = (id) =>
  [...paths.flatMap((path) => path.lessons), ...singles, ...ownLessons()].find((lesson) => lesson.id === id);

// La siguiente de su lista (su camino, las sueltas o tus ritmos), o null
export function lessonAfter(lesson) {
  const list = { path: () => pathOf(lesson).lessons, single: () => singles, own: ownLessons }[lesson.kind]();
  return list[list.findIndex(({ id }) => id === lesson.id) + 1] ?? null;
}

export const pathAfter = (path) => paths[paths.indexOf(path) + 1] ?? null;
