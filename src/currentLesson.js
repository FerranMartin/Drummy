// La lección abierta y cómo la va a tocar este perfil: tempo, duración y modo.
import { findLesson, getPaths } from './library.js';
import { profile } from './profiles.js';

const FIRST_LESSON = getPaths()[0].lessons[0].id;

export const currentLesson = () => findLesson(profile.lesson) ?? findLesson(FIRST_LESSON);
export const currentBpm = () => profile.tempos[profile.lesson] || currentLesson().bpm;
const isSong = () => currentLesson().kind === 'song';
const inPath = () => currentLesson().kind === 'path';

// En un camino la duración la pone la lección. Fuera la elige el usuario,
// pero un ritmo largo siempre se toca entero. Una canción, entera o solo el principio.
export function currentBarCount() {
  const { barCount, bars } = currentLesson();
  if (isSong()) return Math.min(barCount, profile.songBars || Infinity);
  return inPath() ? barCount : Math.max(profile.barCount, bars.length);
}

// Una canción no espera a nadie: siempre va con ritmo. En un camino cada lección trae su modo. Se puede cambiar para practicar, pero
// no se guarda: al volver a la lección, vuelve el suyo.
let practiceMode = null;
export function currentMode() {
  if (isSong()) return 'play';
  return inPath() ? (practiceMode ?? currentLesson().mode) : profile.mode;
}
export function changeMode(mode) {
  if (inPath()) practiceMode = mode;
  else profile.mode = mode;
}
export const resetPracticeMode = () => (practiceMode = null);
