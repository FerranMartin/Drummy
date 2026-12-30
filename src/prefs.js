// Preferencias y progreso. Se guardan en el navegador (localStorage).
import { PIECES } from './data/pieces.js';
import { findExercise, isLesson, paths } from './library.js';
import { defaultKeys, defaultMidi } from './core/mapping.js';

const STORAGE_KEY = 'drummy.v1';
export const MIN_BPM = 40;
export const MAX_BPM = 180;
export const FALLBACK_EXERCISE = 'Primer ritmo'; // si el elegido ya no existe

// Si cambias la forma de estos datos, convierte lo ya guardado en restorePrefs.
const defaults = () => ({
  exercise: paths[0].lessons[0].id, // clave del ejercicio elegido (ver keyOf en library.js)
  lastFree: FALLBACK_EXERCISE, // último ejercicio suelto, para volver a él desde un camino
  passed: {}, // lecciones superadas: { clave: true }
  tempos: {}, // tempo elegido por ejercicio: { clave: bpm }
  barCount: 8, // duración en compases
  mode: 'play', // en los ejercicios sueltos: 'play' = con ritmo, 'wait' = paso a paso
  metronome: true,
  delayMs: 0, // retardo a compensar
  soundOnKeys: true, // sonar al tocar con el teclado
  soundOnMidi: false, // sonar al tocar con la batería USB
  best: {}, // mejor resultado por ejercicio: { clave: [precisión, bpm] }
  keys: defaultKeys(), // tecla de cada pieza: [[código, texto], ...]
  midi: defaultMidi(), // notas MIDI de cada pieza: [[nota, ...], ...]
});

// Combina lo guardado con los valores por defecto. Aguanta datos rotos o antiguos.
export function restorePrefs(json) {
  const restored = defaults();
  try {
    Object.assign(restored, JSON.parse(json || '{}'));
  } catch {
    return restored;
  }
  if (!findExercise(restored.exercise)) restored.exercise = FALLBACK_EXERCISE;
  if (restored.keys?.length !== PIECES.length) restored.keys = defaultKeys();
  if (restored.midi?.length !== PIECES.length) restored.midi = defaultMidi();
  return restored;
}

function readStorage() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // almacenamiento bloqueado
  }
}

export const prefs = restorePrefs(readStorage());

export function savePrefs() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Sin almacenamiento la app funciona igual, pero no recuerda nada.
  }
}

// Al cambiar o borrar un ritmo propio, su tempo y su récord dejan de valer
export function forgetProgress(key, { keepBest = false } = {}) {
  delete prefs.tempos[key];
  if (!keepBest) delete prefs.best[key];
  savePrefs();
}

export const currentExercise = () => findExercise(prefs.exercise) ?? findExercise(FALLBACK_EXERCISE);
export const currentBpm = () => prefs.tempos[prefs.exercise] || currentExercise().bpm;

// Las lecciones tienen su propia duración. En lo demás la elige el usuario,
// pero un ritmo largo siempre se toca entero.
export function currentBarCount() {
  const { barCount, bars } = currentExercise();
  return barCount ?? Math.max(prefs.barCount, bars.length);
}

// Cada lección trae su modo. Se puede cambiar para practicar, pero no se guarda:
// al volver a la lección, vuelve el suyo.
let practiceMode = null;
export const currentMode = () => {
  const exercise = currentExercise();
  return isLesson(exercise) ? (practiceMode ?? exercise.mode) : prefs.mode;
};
export function changeMode(mode) {
  if (isLesson(currentExercise())) practiceMode = mode;
  else prefs.mode = mode;
}
export const resetPracticeMode = () => (practiceMode = null);
