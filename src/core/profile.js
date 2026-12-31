// Los perfiles: el progreso y los ritmos de cada persona. Aquí están los datos y cómo
// se combinan; dónde se guardan y cuál está abierto se decide en profiles.js.
import { isLanguage } from '../i18n/index.js';
import { MAX_BPM, MIN_BPM } from './lesson.js';
import { MAX_NAME, isValidRhythm } from './rhythm.js';
import { isNewBest } from './scoring.js';

// El que se crea solo se guarda siempre con este nombre, y se enseña traducido
export const DEFAULT_NAME = 'Mi perfil';
export const MAX_PROFILE_NAME = 24;
export const COLORS = ['#ff6b3d', '#5fd0e0', '#ffe07a', '#b79bff', '#8fd694', '#ff9ec2'];
export const BAR_COUNTS = [4, 8, 16, 32];

const VALID_ID = /^p-[a-z0-9]+$/;
const newId = () => `p-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
export const cleanProfileName = (name) => name.trim().slice(0, MAX_PROFILE_NAME).trim();

export const createProfile = (name = DEFAULT_NAME, color = COLORS[0], language = null) => ({
  id: newId(),
  name,
  color,
  language, // 'es', 'ca'... o null: el del navegador
  lesson: null, // id de la última lección abierta
  passed: {}, // lecciones superadas: { id: true }
  best: {}, // mejor resultado por lección: { id: [precisión, bpm] }
  attempts: {}, // veces que se ha terminado cada lección: { id: veces }
  tempos: {}, // tempo elegido por lección: { id: bpm }
  barCount: 8, // duración en compases, fuera de los caminos
  mode: 'play', // fuera de los caminos: 'play' = con ritmo, 'wait' = paso a paso
  metronome: true,
  songRhythms: {}, // qué ritmo se toca en cada canción: { idCanción: idLección } (ver rhythmKey)
  songBars: 0, // compases que se tocan de una canción; 0 = entera
  rhythms: [], // los creados en el editor: [{ id, name, bpm, bars }]
});

// Dónde se guarda en songRhythms el ritmo de una parte: la estrofa, con el id de la canción a secas
export const rhythmKey = (songId, part) => (part === 'verse' ? songId : `${songId}/${part}`);

/* ---------- Leer lo guardado ---------- */

const isBpm = (value) => value >= MIN_BPM && value <= MAX_BPM;
const isBest = (value) =>
  Array.isArray(value) && value.length === 2 && value[0] >= 0 && value[0] <= 100 && isBpm(value[1]);
const keepValid = (record, isValid) =>
  Object.fromEntries(Object.entries(record ?? {}).filter(([, value]) => isValid(value)));

// Se queda solo con lo que está bien: los datos pueden venir rotos, de otra versión
// o de un archivo que alguien ha cambiado a mano.
export function restoreProfile(data) {
  const profile = createProfile();
  if (VALID_ID.test(data.id)) profile.id = data.id;
  if (typeof data.name === 'string') profile.name = cleanProfileName(data.name) || DEFAULT_NAME;
  if (COLORS.includes(data.color)) profile.color = data.color;
  if (isLanguage(data.language)) profile.language = data.language;
  if (typeof data.lesson === 'string') profile.lesson = data.lesson;
  profile.passed = keepValid(data.passed, (value) => value === true);
  profile.best = keepValid(data.best, isBest);
  profile.attempts = keepValid(data.attempts, (value) => Number.isInteger(value) && value > 0);
  profile.tempos = keepValid(data.tempos, isBpm);
  if (BAR_COUNTS.includes(data.barCount)) profile.barCount = data.barCount;
  profile.songRhythms = keepValid(data.songRhythms, (value) => typeof value === 'string');
  if (data.songBars === 0 || BAR_COUNTS.includes(data.songBars)) profile.songBars = data.songBars;
  if (['play', 'wait'].includes(data.mode)) profile.mode = data.mode;
  if (typeof data.metronome === 'boolean') profile.metronome = data.metronome;
  if (Array.isArray(data.rhythms)) {
    profile.rhythms = data.rhythms
      .filter(isValidRhythm)
      .map(({ id, name, bpm, bars }) => ({ id, name: name.slice(0, MAX_NAME), bpm, bars }));
  }
  return profile;
}

// El que se crea solo la primera vez, si nadie lo ha usado
export const isUntouched = ({ name, passed, best, tempos, rhythms }) =>
  name === DEFAULT_NAME && [passed, best, tempos, rhythms].every((data) => !Object.keys(data).length);

/* ---------- Combinar ---------- */

// Une dos copias del mismo perfil sin perder nada: lo superado en cualquiera de las dos,
// el mejor récord y todos los ritmos. En lo demás manda `local`.
// `nameCopy` da nombre a la segunda versión de un ritmo.
export function mergeProfiles(local, incoming, nameCopy) {
  const { rhythms, newIds } = mergeRhythms(local.rhythms, incoming.rhythms, nameCopy);
  const renamed = (record) =>
    Object.fromEntries(Object.entries(record).map(([id, value]) => [newIds[id] ?? id, value]));

  const best = { ...local.best };
  for (const [id, [accuracy, bpm]] of Object.entries(renamed(incoming.best))) {
    if (isNewBest(best[id], accuracy, bpm)) best[id] = [accuracy, bpm];
  }
  const attempts = { ...incoming.attempts };
  for (const [id, times] of Object.entries(local.attempts)) attempts[id] = Math.max(times, attempts[id] ?? 0);
  return {
    ...local,
    attempts,
    language: local.language ?? incoming.language,
    passed: { ...local.passed, ...incoming.passed },
    tempos: { ...renamed(incoming.tempos), ...local.tempos },
    best,
    songRhythms: { ...incoming.songRhythms, ...local.songRhythms },
    rhythms,
  };
}

// Si un ritmo se ha cambiado en los dos sitios, se conservan las dos versiones.
// newIds dice qué ritmos entrantes han cambiado de id: { antes: ahora }
function mergeRhythms(local, incoming, nameCopy) {
  const rhythms = [...local];
  const newIds = {};
  const barsOf = (rhythm) => JSON.stringify(rhythm.bars);
  for (const rhythm of incoming) {
    const same = rhythms.find(({ id }) => id === rhythm.id);
    if (!same) {
      rhythms.push(rhythm);
    } else if (barsOf(same) !== barsOf(rhythm)) {
      // Puede que esa versión ya entrara en una importación anterior
      let copy = rhythms.find((other) => barsOf(other) === barsOf(rhythm));
      if (!copy) {
        let id = `${rhythm.id}-b`;
        while (rhythms.some((other) => other.id === id)) id += 'b';
        copy = { ...rhythm, id, name: nameCopy(rhythm.name.slice(0, MAX_NAME - 12)) };
        rhythms.push(copy);
      }
      newIds[rhythm.id] = copy.id;
    }
  }
  return { rhythms, newIds };
}

/* ---------- Copias de seguridad ---------- */

const BACKUP_FORMAT = 2; // súbelo si una versión antigua de la app no sabría leer la copia

export const toBackup = (profiles, date) => ({
  app: 'drummy',
  format: BACKUP_FORMAT,
  date: date.toISOString(),
  profiles,
});

// Devuelve { profiles } o { error }: 'unknown', 'newer' o 'empty' (los textos, en i18n/, backup.*)
export function readBackup(data) {
  if (data?.app !== 'drummy' || !Array.isArray(data.profiles)) {
    return { error: 'unknown' };
  }
  if (data.format > BACKUP_FORMAT) {
    return { error: 'newer' };
  }
  const profiles = data.profiles.filter((item) => item && typeof item === 'object').map(restoreProfile);
  return profiles.length ? { profiles } : { error: 'empty' };
}
