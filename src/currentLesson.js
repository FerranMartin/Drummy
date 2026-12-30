// La lección abierta y cómo la va a tocar este perfil: tempo, duración y modo.
import { findLesson, getPaths } from './library.js';
import { profile } from './profiles.js';

const FIRST_LESSON = getPaths()[0].lessons[0].id;

export const currentLesson = () => findLesson(profile.lesson) ?? findLesson(FIRST_LESSON);
export const currentBpm = () => profile.tempos[profile.lesson] || currentLesson().bpm;
const inPath = () => currentLesson().kind === 'path';

// En un camino la duración la pone la lección. Fuera la elige el usuario,
// pero un ritmo largo siempre se toca entero.
export function currentBarCount() {
  const { barCount, bars } = currentLesson();
  return inPath() ? barCount : Math.max(profile.barCount, bars.length);
}

// En un camino cada lección trae su modo. Se puede cambiar para practicar, pero
// no se guarda: al volver a la lección, vuelve el suyo.
let practiceMode = null;
export const currentMode = () => (inPath() ? (practiceMode ?? currentLesson().mode) : profile.mode);
export function changeMode(mode) {
  if (inPath()) practiceMode = mode;
  else profile.mode = mode;
}
export const resetPracticeMode = () => (practiceMode = null);
