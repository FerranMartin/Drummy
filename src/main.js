// Arranque de la app.
import { selectExercise } from './actions.js';
import { updateRun } from './game.js';
import { exerciseIndex } from './prefs.js';
import { drawScene } from './render/scene.js';

// Estos módulos se conectan solos a los eventos y a la página
import './ui/hud.js';
import './ui/cards.js';
import './ui/lessons.js';
import './ui/kit.js';
import './ui/controls.js';
import './ui/settings.js';
import './input/keyboard.js';
import './input/midi.js';

function frame() {
  const now = performance.now();
  updateRun(now);
  drawScene(now);
  requestAnimationFrame(frame);
}

selectExercise(exerciseIndex()); // pinta por primera vez toda la interfaz
frame();
