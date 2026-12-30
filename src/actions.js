// Cambios que hace el usuario. Todos paran la partida, porque cambian las notas.
import { exerciseAfter, isLesson, keyOf } from './library.js';
import {
  MAX_BPM,
  MIN_BPM,
  changeMode,
  currentExercise,
  prefs,
  resetPracticeMode,
  savePrefs,
} from './prefs.js';
import { stopRun } from './game.js';
import { emit } from './events.js';

export function selectExercise(key) {
  prefs.exercise = key;
  prefs.exercise = keyOf(currentExercise()); // si ya no existe, el de por defecto
  if (!isLesson(currentExercise())) prefs.lastFree = prefs.exercise;
  resetPracticeMode();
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
  changeMode(mode);
  savePrefs();
  stopRun();
}

export function setBarCount(barCount) {
  prefs.barCount = barCount;
  savePrefs();
  stopRun();
}

// "Ya me la sé": da la lección por superada sin tocarla
export function skipLesson() {
  prefs.passed[prefs.exercise] = true;
  selectExercise(keyOf(exerciseAfter(prefs.exercise) ?? currentExercise()));
}
