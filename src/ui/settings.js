// La ventana de ajustes: asignar teclas y pads, calibrar el retardo y elegir sonidos.
import { PIECES } from '../core/pieces.js';
import { assignKey, assignNote, defaultKeys, defaultMidi } from '../core/mapping.js';
import { cancelCalibration, isCalibrating, startCalibration } from '../audio/calibration.js';
import { stopRun } from '../game.js';
import { saveSettings, settings } from '../settings.js';
import { keyName, pieceName, t } from '../i18n/index.js';
import { $ } from './dom.js';

/* ---------- Asignar teclas y pads ---------- */

// Casilla que espera una tecla o un golpe: { piece, kind: 'key' | 'midi' }, o null
let learning = null;
export const isLearning = (kind) => learning?.kind === kind;

export function learnKey(event) {
  if (event.code !== 'Escape') {
    let label = event.key.length === 1 ? event.key.toUpperCase() : event.key;
    if (event.code === 'Space') label = 'Espacio';
    settings.keys = assignKey(settings.keys, learning.piece, event.code, label);
  }
  finishLearning();
}

export function learnNote(note) {
  settings.midi = assignNote(settings.midi, learning.piece, note);
  finishLearning();
}

function finishLearning() {
  learning = null;
  saveSettings();
  render();
}

// En la pista no cabe, pero aquí «Base» a secas no se entiende
const longName = ({ id }) => (id === 'base' ? t('piece.baseLong') : pieceName(id));

function render() {
  const rows = PIECES.map(
    (piece, i) => `
      <span>${longName(piece)}</span>
      <button id="mk-${i}"></button>
      <button id="mm-${i}"></button>`,
  );
  $('map').innerHTML = `
    <b>${t('settings.piece')}</b><b>${t('settings.key')}</b><b>${t('settings.midi')}</b>${rows.join('')}`;
  PIECES.forEach((_, i) => {
    setupButton('mk-' + i, i, 'key', keyName(settings.keys[i]), t('settings.pressKey'));
    setupButton(
      'mm-' + i,
      i,
      'midi',
      settings.midi[i].join(', ') || t('settings.none'),
      t('settings.hitPad'),
    );
  });
  $('lag').value = settings.delayMs;
  $('lago').textContent = settings.delayMs + ' ms';
  $('sndk').checked = settings.soundOnKeys;
  $('sndm').checked = settings.soundOnMidi;
  $('share').checked = settings.shareUsage;
}

function setupButton(id, piece, kind, value, prompt) {
  const button = $(id);
  const active = learning?.piece === piece && learning.kind === kind;
  button.textContent = active ? prompt : value;
  button.classList.toggle('wait', active);
  button.setAttribute('aria-label', `${longName(PIECES[piece])}: ${button.textContent}`);
  button.onclick = () => {
    learning = active ? null : { piece, kind };
    render();
    $(id).focus();
  };
}

/* ---------- Retardo ---------- */

function setDelay(ms) {
  settings.delayMs = Math.max(-100, Math.min(300, ms));
  saveSettings();
  render();
}

$('cal').onclick = () => {
  if (isCalibrating()) return;
  $('cal').textContent = t('settings.calibrating');
  $('cal').blur();
  startCalibration((delayMs) => {
    $('cal').textContent = t(delayMs === null ? 'settings.calibrateAgain' : 'settings.calibrate');
    if (delayMs !== null) setDelay(delayMs);
  });
};
$('lag').oninput = (event) => setDelay(Number(event.target.value));

/* ---------- Botones de la ventana ---------- */

function open() {
  stopRun();
  render();
  $('dlg').showModal();
}
$('setup').onclick = open;
$('privacy').onclick = () => {
  open();
  $('share').focus(); // baja hasta esa casilla
};
$('close').onclick = () => $('dlg').close();
$('dlg').onclose = () => {
  learning = null;
  cancelCalibration();
  $('cal').textContent = t('settings.calibrate');
};
$('reset').onclick = () => {
  settings.keys = defaultKeys();
  settings.midi = defaultMidi();
  finishLearning();
};
$('sndk').onchange = (event) => {
  settings.soundOnKeys = event.target.checked;
  saveSettings();
};
$('sndm').onchange = (event) => {
  settings.soundOnMidi = event.target.checked;
  saveSettings();
};
$('share').onchange = (event) => {
  settings.shareUsage = event.target.checked;
  saveSettings();
};
