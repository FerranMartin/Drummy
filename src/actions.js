// Cambios que hace el usuario en la lección abierta. Todos paran la partida, porque cambian las notas.
import { MAX_BPM, MIN_BPM } from './core/lesson.js';
import { rhythmKey } from './core/profile.js';
import { changeMode, currentLesson, resetPracticeMode } from './currentLesson.js';
import { profile, saveProfile } from './profiles.js';
import { stopRun } from './game.js';
import { emit } from './events.js';

// Prepara una lección. Para que además se vea, usa openLesson, de router.js.
export function loadLesson(id) {
  profile.lesson = id;
  resetPracticeMode();
  saveProfile();
  stopRun();
  emit('lesson');
}

export function setBpm(value) {
  profile.tempos[profile.lesson] = Math.max(MIN_BPM, Math.min(MAX_BPM, value));
  saveProfile();
  stopRun();
}

export function setMode(mode) {
  changeMode(mode);
  saveProfile();
  stopRun();
}

export function setBarCount(barCount) {
  if (currentLesson().kind === 'song') profile.songBars = barCount;
  else profile.barCount = barCount;
  saveProfile();
  stopRun();
}

// El ritmo que se toca en una parte de la canción abierta. El récord era con el otro.
export function setSongRhythm(part, rhythmId) {
  const { id } = currentLesson();
  profile.songRhythms[rhythmKey(id, part)] = rhythmId;
  delete profile.best[id];
  loadLesson(id);
}

// "Ya me la sé": da la lección por superada sin tocarla
export function markAsPassed() {
  profile.passed[currentLesson().id] = true;
  saveProfile();
  emit('best');
  emit('skip');
}
