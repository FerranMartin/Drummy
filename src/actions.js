// Cambios que hace el usuario en la lección abierta. Todos paran la partida, porque cambian las notas.
import { MAX_BPM, MIN_BPM, changeMode, currentLesson, prefs, resetPracticeMode, savePrefs } from './prefs.js';
import { stopRun } from './game.js';
import { emit } from './events.js';

// Prepara una lección. Para que además se vea, usa openLesson, de router.js.
export function loadLesson(id) {
  prefs.lesson = id;
  resetPracticeMode();
  savePrefs();
  stopRun();
  emit('lesson');
}

export function setBpm(value) {
  prefs.tempos[prefs.lesson] = Math.max(MIN_BPM, Math.min(MAX_BPM, value));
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
export function markAsPassed() {
  prefs.passed[currentLesson().id] = true;
  savePrefs();
  emit('best');
}
