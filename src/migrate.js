// Convierte lo que guardaban versiones anteriores, para no perder el progreso de nadie.

// Hasta la versión 1 las lecciones sueltas se guardaban por su nombre
const V1_NAMES = {
  'El pulso': 'pulso',
  'Bombo y caja': 'bombo-y-caja',
  'Corcheas en el charles': 'corcheas-charles',
  'Primer ritmo': 'primer-ritmo',
  'Ritmo de rock': 'ritmo-rock',
  'Bombo doble': 'bombo-doble',
  Disco: 'disco',
  Shuffle: 'shuffle',
  'Swing en el ride': 'swing-ride',
  Funk: 'funk',
  'Golpes alternos': 'golpes-alternos',
  Paradiddle: 'paradiddle',
  'Vuelta a los toms': 'vuelta-toms',
  'Ritmo con remate': 'ritmo-con-remate',
};

const newId = (key) => V1_NAMES[key] ?? key;
const renameKeys = (record = {}) =>
  Object.fromEntries(Object.entries(record).map(([key, value]) => [newId(key), value]));

export function migrateV1({ exercise, best, tempos, ...rest }) {
  delete rest.lastFree;
  return { ...rest, lesson: newId(exercise), best: renameKeys(best), tempos: renameKeys(tempos) };
}
