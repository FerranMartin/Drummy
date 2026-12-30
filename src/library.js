// Todos los ejercicios: los de la app y los ritmos creados con el editor,
// que se guardan en el navegador.
import { EXERCISES } from './data/exercises.js';
import { TRIPLETS, isValidRhythm, patternOf } from './core/rhythm.js';

const STORAGE_KEY = 'drummy.rhythms.v1';

// Lo que identifica a un ejercicio en lo guardado. Los ritmos propios usan un id
// para poder cambiarles el nombre sin perder el progreso.
export const keyOf = (exercise) => exercise.id ?? exercise.name;
export const isCustom = (exercise) => Boolean(exercise.id);

export function parseRhythms(json) {
  try {
    const list = JSON.parse(json || '[]');
    return Array.isArray(list) ? list.filter(isValidRhythm) : [];
  } catch {
    return [];
  }
}

function readStorage() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // almacenamiento bloqueado
  }
}

let rhythms = parseRhythms(readStorage()); // [{ id, name, bpm, bars }]

function toExercise(rhythm) {
  const { steps, bars } = patternOf(rhythm);
  const length = bars.length === 1 ? 'Un compás' : `${bars.length} compases`;
  return {
    ...rhythm,
    group: 'Mis ritmos',
    tip: `${length} en ${steps === TRIPLETS ? 'tresillos' : 'semicorcheas'}, creado por ti.`,
    count:
      steps === TRIPLETS
        ? 'Cuenta: 1 y a, 2 y a, 3 y a, 4 y a.'
        : 'Cuenta: 1 e y a, 2 e y a, 3 e y a, 4 e y a.',
  };
}

export const allExercises = () => [...rhythms.map(toExercise), ...EXERCISES];
export const findExercise = (key) => allExercises().find((exercise) => keyOf(exercise) === key);

// El siguiente de la lista, sin saltar de los ritmos propios a los de la app
export function exerciseAfter(key) {
  const list = allExercises();
  const index = list.findIndex((exercise) => keyOf(exercise) === key);
  const next = list[index + 1];
  return next && isCustom(next) === isCustom(list[index]) ? next : null;
}

// Devuelven si se ha podido guardar en el navegador
export function saveRhythm(rhythm) {
  const exists = rhythms.some(({ id }) => id === rhythm.id);
  return store(exists ? rhythms.map((old) => (old.id === rhythm.id ? rhythm : old)) : [...rhythms, rhythm]);
}

export const deleteRhythm = (id) => store(rhythms.filter((rhythm) => rhythm.id !== id));

function store(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    return false;
  }
  rhythms = list;
  return true;
}
