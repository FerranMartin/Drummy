// Preferencias y progreso. Se guardan en el navegador (localStorage).
import { PIECES } from './core/pieces.js';
import { findLesson, paths } from './library.js';
import { migrateV1 } from './migrate.js';
import { readItem, writeItem } from './storage.js';
import { defaultKeys, defaultMidi } from './core/mapping.js';

const STORAGE_KEY = 'drummy.v2';
const V1_KEY = 'drummy.v1';
export const MIN_BPM = 40;
export const MAX_BPM = 180;
const FIRST_LESSON = paths[0].lessons[0].id;

// Si cambias la forma de estos datos, sube la versión de STORAGE_KEY y convierte
// los anteriores en migrate.js.
const defaults = () => ({
  lesson: FIRST_LESSON, // id de la última lección abierta
  passed: {}, // lecciones superadas: { id: true }
  tempos: {}, // tempo elegido por lección: { id: bpm }
  barCount: 8, // duración en compases, fuera de los caminos
  mode: 'play', // fuera de los caminos: 'play' = con ritmo, 'wait' = paso a paso
  metronome: true,
  delayMs: 0, // retardo a compensar
  soundOnKeys: true, // sonar al tocar con el teclado
  soundOnMidi: false, // sonar al tocar con la batería USB
  best: {}, // mejor resultado por lección: { id: [precisión, bpm] }
  keys: defaultKeys(), // tecla de cada pieza: [[código, texto], ...]
  midi: defaultMidi(), // notas MIDI de cada pieza: [[nota, ...], ...]
});

// Combina lo guardado con los valores por defecto. Aguanta datos rotos o incompletos.
export function restorePrefs(json, migrate = (saved) => saved) {
  const restored = defaults();
  try {
    if (json) Object.assign(restored, migrate(JSON.parse(json)));
  } catch {
    return defaults();
  }
  if (!findLesson(restored.lesson)) restored.lesson = FIRST_LESSON;
  if (restored.keys?.length !== PIECES.length) restored.keys = defaultKeys();
  if (restored.midi?.length !== PIECES.length) restored.midi = defaultMidi();
  return restored;
}

const saved = readItem(STORAGE_KEY);
export const prefs = saved ? restorePrefs(saved) : restorePrefs(readItem(V1_KEY), migrateV1);

export const savePrefs = () => writeItem(STORAGE_KEY, prefs);

// Al cambiar o borrar un ritmo propio, su tempo y su récord dejan de valer
export function forgetProgress(id, { keepBest = false } = {}) {
  delete prefs.tempos[id];
  if (!keepBest) delete prefs.best[id];
  savePrefs();
}

/* ---------- La lección abierta ---------- */

export const currentLesson = () => findLesson(prefs.lesson) ?? findLesson(FIRST_LESSON);
export const currentBpm = () => prefs.tempos[prefs.lesson] || currentLesson().bpm;
const inPath = () => currentLesson().kind === 'path';

// En un camino la duración la pone la lección. Fuera la elige el usuario,
// pero un ritmo largo siempre se toca entero.
export function currentBarCount() {
  const { barCount, bars } = currentLesson();
  return inPath() ? barCount : Math.max(prefs.barCount, bars.length);
}

// En un camino cada lección trae su modo. Se puede cambiar para practicar, pero
// no se guarda: al volver a la lección, vuelve el suyo.
let practiceMode = null;
export const currentMode = () => (inPath() ? (practiceMode ?? currentLesson().mode) : prefs.mode);
export function changeMode(mode) {
  if (inPath()) practiceMode = mode;
  else prefs.mode = mode;
}
export const resetPracticeMode = () => (practiceMode = null);
