// Arranque de la app.
import { reportVisit } from './analytics/index.js'; // el primero, para enterarse de los errores de los demás
import { updateRun } from './game.js';
import { libraryProblems } from './library.js';
import { screen, startRouter } from './router.js';
import { drawScene } from './render/scene.js';

// Estos módulos se conectan solos a los eventos y a la página
import './ui/texts.js';
import './ui/hud.js';
import './ui/cards.js';
import './ui/library.js';
import './ui/pathList.js';
import './ui/lessonInfo.js';
import './ui/kit.js';
import { updateMascot } from './ui/mascot.js';
import './ui/controls.js';
import './ui/settings.js';
import { askWhoPlays } from './ui/profiles.js';
import { updateEditor } from './ui/editor.js';
import { updateSongEditor } from './ui/songEditor.js';
import './input/keyboard.js';
import './input/midi.js';

function frame() {
  const now = performance.now();
  updateRun(now);
  if (screen === 'lesson') drawScene(now);
  updateMascot(now);
  updateEditor(now);
  updateSongEditor(now);
  requestAnimationFrame(frame);
}

startRouter(); // enseña la pantalla que diga la dirección
askWhoPlays();
frame();
reportVisit();

// Mientras desarrollas, las erratas de content/ salen en la consola al guardar
if (import.meta.env.DEV) for (const problem of libraryProblems()) console.error(problem);
