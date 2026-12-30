// La ventana de ajustes: asignar teclas y pads, calibrar el retardo y elegir sonidos.
import { PIECES } from '../data/pieces.js';
import { assignKey, assignNote, defaultKeys, defaultMidi } from '../core/mapping.js';
import { cancelCalibration, isCalibrating, startCalibration } from '../audio/calibration.js';
import { stopRun } from '../game.js';
import { prefs, savePrefs } from '../prefs.js';
import { $ } from './dom.js';

export const isSettingsOpen = () => $('dlg').open;

/* ---------- Asignar teclas y pads ---------- */

// Casilla que espera una tecla o un golpe: { piece, kind: 'key' | 'midi' }, o null
let learning = null;
export const isLearning = (kind) => learning?.kind === kind;

export function learnKey(event) {
  if (event.code !== 'Escape') {
    let label = event.key.length === 1 ? event.key.toUpperCase() : event.key;
    if (event.code === 'Space') label = 'Espacio';
    prefs.keys = assignKey(prefs.keys, learning.piece, event.code, label);
  }
  finishLearning();
}

export function learnNote(note) {
  prefs.midi = assignNote(prefs.midi, learning.piece, note);
  finishLearning();
}

function finishLearning() {
  learning = null;
  savePrefs();
  render();
}

function render() {
  const rows = PIECES.map(
    (piece, i) => `
      <span>${piece.id === 'base' ? 'Tom base' : piece.name}</span>
      <button id="mk-${i}"></button>
      <button id="mm-${i}"></button>`,
  );
  $('map').innerHTML = '<b>Pieza</b><b>Tecla</b><b>Notas MIDI</b>' + rows.join('');
  PIECES.forEach((_, i) => {
    setupButton('mk-' + i, i, 'key', prefs.keys[i][1], 'Pulsa…');
    setupButton('mm-' + i, i, 'midi', prefs.midi[i].join(', ') || 'Ninguna', 'Golpea…');
  });
  $('lag').value = prefs.delayMs;
  $('lago').textContent = prefs.delayMs + ' ms';
  $('sndk').checked = prefs.soundOnKeys;
  $('sndm').checked = prefs.soundOnMidi;
}

function setupButton(id, piece, kind, value, prompt) {
  const button = $(id);
  const active = learning?.piece === piece && learning.kind === kind;
  button.textContent = active ? prompt : value;
  button.classList.toggle('wait', active);
  button.setAttribute('aria-label', `${PIECES[piece].name}: ${button.textContent}`);
  button.onclick = () => {
    learning = active ? null : { piece, kind };
    render();
    $(id).focus();
  };
}

/* ---------- Retardo ---------- */

function setDelay(ms) {
  prefs.delayMs = Math.max(-100, Math.min(300, ms));
  savePrefs();
  render();
}

$('cal').onclick = () => {
  if (isCalibrating()) return;
  $('cal').textContent = 'Escucha y toca…';
  $('cal').blur();
  startCalibration((delayMs) => {
    $('cal').textContent = delayMs === null ? 'Pocos golpes: repetir' : 'Calibrar';
    if (delayMs !== null) setDelay(delayMs);
  });
};
$('lag').oninput = (event) => setDelay(Number(event.target.value));

/* ---------- Botones de la ventana ---------- */

$('setup').onclick = () => {
  stopRun();
  render();
  $('dlg').showModal();
};
$('close').onclick = () => $('dlg').close();
$('dlg').onclose = () => {
  learning = null;
  cancelCalibration();
  $('cal').textContent = 'Calibrar';
};
$('reset').onclick = () => {
  prefs.keys = defaultKeys();
  prefs.midi = defaultMidi();
  finishLearning();
};
$('sndk').onchange = (event) => {
  prefs.soundOnKeys = event.target.checked;
  savePrefs();
};
$('sndm').onchange = (event) => {
  prefs.soundOnMidi = event.target.checked;
  savePrefs();
};
