// Tocar con el teclado del ordenador.
import { isCalibrating } from '../audio/calibration.js';
import { handleHit, run, stopRun } from '../game.js';
import { settings } from '../settings.js';
import { screen } from '../router.js';
import { pressMainButton } from '../ui/cards.js';
import { isDialogOpen } from '../ui/dom.js';
import { isEditorOpen, isRecording } from '../ui/editor.js';
import { isLearning, learnKey } from '../ui/settings.js';

const isPlaying = () => Boolean(run) || isCalibrating() || isRecording();
const pieceForKey = (code) => settings.keys.findIndex(([keyCode]) => keyCode === code);

document.addEventListener('keydown', (event) => {
  if (isLearning('key')) {
    event.preventDefault();
    learnKey(event);
    return;
  }
  if (isDialogOpen() && !isCalibrating() && !isEditorOpen()) return;
  if (event.target.matches?.('input[type=text]')) return; // escribiendo el nombre de un ritmo
  if (screen === 'library' && !isDialogOpen()) return; // en la biblioteca no se toca
  if (event.metaKey || event.ctrlKey || event.altKey) return; // atajos del navegador

  if (event.code === 'Escape' && run) {
    event.preventDefault();
    stopRun();
    return;
  }

  const tag = event.target.tagName;
  const piece = pieceForKey(event.code);
  if (piece >= 0) {
    // Fuera de la partida, un control con el foco conserva sus teclas
    const controlNeedsKey = tag === 'SELECT' || (event.code === 'Space' && ['BUTTON', 'INPUT'].includes(tag));
    if (!isPlaying() && controlNeedsKey) return;
    event.preventDefault();
    if (!event.repeat) handleHit(piece, 0.8, event.timeStamp, 'key');
    return;
  }

  if (
    event.code === 'Enter' &&
    !isPlaying() &&
    !isDialogOpen() &&
    !['A', 'BUTTON', 'SELECT', 'INPUT'].includes(tag)
  ) {
    event.preventDefault();
    pressMainButton();
  }
});

// Un botón con el foco se activa al soltar Espacio: lo evitamos mientras se toca
document.addEventListener('keyup', (event) => {
  if (isPlaying() && pieceForKey(event.code) >= 0) event.preventDefault();
});
