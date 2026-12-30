// Cambios que hace el usuario. Todos paran la partida, porque cambian las notas.
import { EXERCISES } from './data/exercises.js';
import { MAX_BPM, MIN_BPM, prefs, savePrefs } from './prefs.js';
import { stopRun } from './game.js';
import { emit } from './events.js';

export function selectExercise(index) {
  prefs.exercise = EXERCISES[index].name;
  savePrefs();
  stopRun();
  emit('exercise');
}

export function setBpm(value) {
  prefs.tempos[prefs.exercise] = Math.max(MIN_BPM, Math.min(MAX_BPM, value));
  savePrefs();
  stopRun();
}

export function setMode(mode) {
  prefs.mode = mode;
  savePrefs();
  stopRun();
}

export function setBarCount(barCount) {
  prefs.barCount = barCount;
  savePrefs();
  stopRun();
}
