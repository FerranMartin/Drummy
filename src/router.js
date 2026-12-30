// Qué pantalla se ve. Va en la dirección, así funcionan Atrás y los enlaces:
//   #/                    la biblioteca
//   #/leccion/<id>        una lección
import { loadLesson } from './actions.js';
import { stopRun } from './game.js';
import { findLesson } from './library.js';
import { currentLesson } from './currentLesson.js';
import { t } from './i18n/index.js';
import { emit } from './events.js';
import { $ } from './ui/dom.js';

export const LIBRARY_URL = '#/';
export const lessonUrl = (id) => `#/leccion/${id}`;

export let screen = null; // 'library' o 'lesson'
let libraryScroll = 0; // para volver a la biblioteca por donde estabas

export function openLesson(id) {
  goTo(lessonUrl(id));
}
export function openLibrary() {
  goTo(LIBRARY_URL);
}

function goTo(url) {
  if (location.hash === url)
    showCurrent(); // ya estamos ahí: solo hay que refrescar
  else location.hash = url;
}

// También sirve para repintarlo todo, por ejemplo al cambiar de idioma
export function showCurrent() {
  if (screen === 'library') libraryScroll = window.scrollY;
  const id = location.hash.match(/^#\/leccion\/(.+)$/)?.[1];
  const lesson = findLesson(id);
  screen = lesson ? 'lesson' : 'library'; // una lección que no existe lleva a la biblioteca
  document.body.dataset.screen = screen;
  $('library').hidden = Boolean(lesson);
  $('lesson').hidden = !lesson;
  if (lesson) loadLesson(id);
  else stopRun();
  document.title = lesson ? `${currentLesson().name} · ${t('app.name')}` : t('app.name');
  emit('screen');
  window.scrollTo(0, lesson ? 0 : libraryScroll);
}

export function startRouter() {
  history.scrollRestoration = 'manual';
  window.addEventListener('hashchange', showCurrent);
  showCurrent();
}
