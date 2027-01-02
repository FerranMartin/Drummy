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
import { AS_PLAYED, BASIC, toLesson } from './core/song.js';
import { rhythmKey } from './core/profile.js';
import { profile } from './profiles.js';
import { ownLessons } from './rhythms.js';
import { allSongs } from './songs.js';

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

/* ---------- Canciones ---------- */

const DEFAULT_RHYTHM = 'desde-cero/ritmo-4-4';

// Lo que se puede tocar encima de una canción
const fromSong = (song, id) => (song.hits && [AS_PLAYED, BASIC].includes(id) ? { id } : undefined);
const findRhythm = (id) =>
  [...getPaths().flatMap((path) => path.lessons), ...getSingles(), ...ownLessons()].find(
    (lesson) => lesson.id === id,
  );

// Mientras no se elija otro, en todas las partes se toca el de la estrofa. Y de entrada, el de la canción.
const rhythmOf = (song, part) => {
  const find = (id) => fromSong(song, id) ?? findRhythm(id);
  return (
    find(profile.songRhythms[rhythmKey(song.id, part)]) ??
    find(profile.songRhythms[song.id]) ??
    fromSong(song, AS_PLAYED) ??
    findRhythm(DEFAULT_RHYTHM)
  );
};

export const songLessons = () => allSongs().map((song) => toLesson(song, (part) => rhythmOf(song, part)));

/* ---------- Buscar ---------- */

export const findLesson = (id) => findRhythm(id) ?? songLessons().find((lesson) => lesson.id === id);

// La siguiente de su lista (su camino, las sueltas o tus ritmos, tus canciones), o null
export function lessonAfter(lesson) {
  const list = { path: () => pathOf(lesson).lessons, single: getSingles, own: ownLessons, song: songLessons }[
    lesson.kind
  ]();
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
