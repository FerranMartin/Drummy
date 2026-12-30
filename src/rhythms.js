// Los ritmos creados con el editor. Son del perfil abierto y se guardan con él.
import { TRIPLETS, stepsOf } from './core/pattern.js';
import { profile, saveProfile } from './profiles.js';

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

export const ownLessons = () => profile.rhythms.map(toLesson);

// Las dos devuelven si se ha podido guardar en el navegador
export function saveRhythm(rhythm) {
  const { rhythms } = profile;
  const previous = rhythms.find(({ id }) => id === rhythm.id);
  const saved = store(
    previous ? rhythms.map((old) => (old === previous ? rhythm : old)) : [...rhythms, rhythm],
  );
  // El récord era de otro patrón. Si solo cambian el nombre o el tempo, se conserva.
  const samePattern = previous && JSON.stringify(previous.bars) === JSON.stringify(rhythm.bars);
  if (saved) forgetProgress(rhythm.id, { keepBest: samePattern });
  return saved;
}

export function deleteRhythm(id) {
  const saved = store(profile.rhythms.filter((rhythm) => rhythm.id !== id));
  if (saved) forgetProgress(id);
  return saved;
}

function store(rhythms) {
  const before = profile.rhythms;
  profile.rhythms = rhythms;
  if (saveProfile()) return true;
  profile.rhythms = before;
  return false;
}

function forgetProgress(id, { keepBest = false } = {}) {
  delete profile.tempos[id];
  if (!keepBest) delete profile.best[id];
  saveProfile();
}
