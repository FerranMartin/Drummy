// Preferencias y progreso. Se guardan en el navegador (localStorage).
import { EXERCISES } from './data/exercises.js';
import { PIECES } from './data/pieces.js';
import { defaultKeys, defaultMidi } from './core/mapping.js';

const STORAGE_KEY = 'drummy.v1';
export const MIN_BPM = 40;
export const MAX_BPM = 180;

// Si cambias la forma de estos datos, convierte lo ya guardado en restorePrefs.
const defaults = () => ({
  exercise: 'Primer ritmo', // nombre del ejercicio elegido
  tempos: {}, // tempo elegido por ejercicio: { nombre: bpm }
  barCount: 8, // duración en compases
  mode: 'play', // 'play' = con ritmo, 'wait' = paso a paso
  metronome: true,
  delayMs: 0, // retardo a compensar
  soundOnKeys: true, // sonar al tocar con el teclado
  soundOnMidi: false, // sonar al tocar con la batería USB
  best: {}, // mejor resultado por ejercicio: { nombre: [precisión, bpm] }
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
  if (!EXERCISES.some(({ name }) => name === restored.exercise)) restored.exercise = defaults().exercise;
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

export const exerciseIndex = () => EXERCISES.findIndex(({ name }) => name === prefs.exercise);
export const currentExercise = () => EXERCISES[exerciseIndex()];
export const currentBpm = () => prefs.tempos[prefs.exercise] || currentExercise().bpm;
