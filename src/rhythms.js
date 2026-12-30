// Los ritmos creados con el editor. Se guardan en el navegador.
import { TRIPLETS, stepsOf } from './core/pattern.js';
import { isValidRhythm } from './core/rhythm.js';
import { readItem, writeItem } from './storage.js';

const STORAGE_KEY = 'drummy.rhythms.v1';

export function parseRhythms(json) {
  try {
    const list = JSON.parse(json || '[]');
    return Array.isArray(list) ? list.filter(isValidRhythm) : [];
  } catch {
    return [];
  }
}

let rhythms = parseRhythms(readItem(STORAGE_KEY)); // [{ id, name, bpm, bars }]

// Un ritmo propio se toca como una lección más
function toLesson(rhythm) {
  const inTriplets = stepsOf(rhythm.bars) === TRIPLETS;
  const length = rhythm.bars.length === 1 ? 'Un compás' : `${rhythm.bars.length} compases`;
  return {
    ...rhythm,
    kind: 'own',
    tip: `${length} en ${inTriplets ? 'tresillos' : 'semicorcheas'}, creado por ti.`,
    count: inTriplets ? 'Cuenta: 1 y a, 2 y a, 3 y a, 4 y a.' : 'Cuenta: 1 e y a, 2 e y a, 3 e y a, 4 e y a.',
  };
}

export const ownLessons = () => rhythms.map(toLesson);

// Las dos devuelven si se ha podido guardar en el navegador
export function saveRhythm(rhythm) {
  const exists = rhythms.some(({ id }) => id === rhythm.id);
  return store(exists ? rhythms.map((old) => (old.id === rhythm.id ? rhythm : old)) : [...rhythms, rhythm]);
}
export const deleteRhythm = (id) => store(rhythms.filter((rhythm) => rhythm.id !== id));

function store(list) {
  const saved = writeItem(STORAGE_KEY, list);
  if (saved) rhythms = list;
  return saved;
}
