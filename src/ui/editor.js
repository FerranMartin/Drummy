// El editor de ritmos.
import { selectExercise } from '../actions.js';
import { ensureAudio } from '../audio/engine.js';
import { isLooping, loopPosition, placeHit, startLoop, stopLoop } from '../audio/loop.js';
import { playPiece } from '../audio/sounds.js';
import { change, createHistory, redo, undo } from '../core/history.js';
import * as rhythm from '../core/rhythm.js';
import { PIECES, pieceIndex } from '../data/pieces.js';
import { deleteRhythm, isCustom, saveRhythm } from '../library.js';
import { handleHit, stopRun } from '../game.js';
import { MAX_BPM, MIN_BPM, currentBpm, currentExercise, forgetProgress, prefs, savePrefs } from '../prefs.js';
import { on } from '../events.js';
import { $ } from './dom.js';
import { createGrid } from './editorGrid.js';

let history = null; // versiones del patrón
let original = null; // cómo estaba al abrir, para saber si hay cambios
let editingId = null; // id del ritmo que se edita, o null si es nuevo
let bpm = 80;
let barIndex = 0; // compás a la vista
let recording = false;
let recordedLap = null; // vuelta del bucle en la que se grabó el último golpe

export const isEditorOpen = () => $('editor').open;
export const isRecording = () => recording;

const pattern = () => history.present;
const snapshot = () => JSON.stringify([$('e-name').value, bpm, pattern()]);

const grid = createGrid($('e-grid'), {
  onPaint(id, step, isOn, sameStroke) {
    edit(rhythm.setHit(pattern(), barIndex, id, step, isOn), { merge: sameStroke });
    if (isOn && !isLooping()) preview(id);
  },
  onPiece: (piece, stamp) => handleHit(piece, 0.8, stamp, 'touch'),
});

async function preview(id) {
  await ensureAudio();
  playPiece(pieceIndex(id), 0);
}

function edit(next, options) {
  recordedLap = null;
  history = change(history, next, options);
  render();
}

function render() {
  const { steps, bars } = pattern();
  barIndex = Math.min(barIndex, bars.length - 1);
  grid.render(bars[barIndex], steps);

  $('e-bars').innerHTML = bars
    .map((_, i) => `<button data-bar="${i}" aria-pressed="${i === barIndex}">Compás ${i + 1}</button>`)
    .join('');
  $('e-add').disabled = $('e-copy').disabled = bars.length >= rhythm.MAX_BARS;
  $('e-remove').disabled = bars.length === 1;
  $('e-undo').disabled = !history.past.length;
  $('e-redo').disabled = !history.future.length;
  $('e-16').setAttribute('aria-pressed', steps === rhythm.SIXTEENTHS);
  $('e-12').setAttribute('aria-pressed', steps === rhythm.TRIPLETS);
  $('e-bpm').value = bpm;
  $('e-bpmo').textContent = bpm + ' bpm';
  $('e-click').checked = prefs.metronome;
  $('e-play').textContent = isLooping() ? 'Parar' : 'Escuchar';
  $('e-record').textContent = recording ? 'Dejar de grabar' : 'Grabar';
  $('e-record').setAttribute('aria-pressed', recording);
  $('e-delete').hidden = !editingId;
  showFooter('main');
}

const RECORDING_HELP =
  'Grabando: toca y cada golpe se escribe en su casilla. Deshacer quita la última vuelta.';

// El pie enseña los botones normales ('main') o una pregunta ('discard', 'delete')
function showFooter(name, message = recording ? RECORDING_HELP : '') {
  for (const footer of ['main', 'discard', 'delete']) $('e-foot-' + footer).hidden = footer !== name;
  $('e-message').textContent = message;
}

/* ---------- Abrir y cerrar ---------- */

function open({ id, name, bpm: startBpm, startPattern }) {
  stopRun();
  editingId = id;
  bpm = startBpm;
  barIndex = 0;
  history = createHistory(startPattern);
  $('e-title').textContent = id ? 'Editar ritmo' : 'Crear ritmo';
  $('e-name').value = name;
  original = snapshot();
  render();
  $('editor').showModal();
}

const openNew = () => open({ id: null, name: '', bpm: 80, startPattern: rhythm.emptyPattern() });

// Un ritmo propio se edita; de uno de la app se hace una copia
function openCurrent() {
  const exercise = currentExercise();
  const custom = isCustom(exercise);
  open({
    id: custom ? exercise.id : null,
    name: custom ? exercise.name : `${exercise.name} (mi versión)`.slice(0, rhythm.MAX_NAME),
    bpm: currentBpm(),
    startPattern: rhythm.patternOf(exercise),
  });
}

function requestClose() {
  if (snapshot() === original) $('editor').close();
  else showFooter('discard');
}

function save() {
  if (rhythm.isEmpty(pattern())) {
    showFooter('main', 'Pon al menos un golpe antes de guardar.');
    return;
  }
  const previous = editingId && currentExercise();
  const saved = {
    id: editingId ?? `mio-${Date.now().toString(36)}`,
    name: rhythm.cleanName($('e-name').value),
    bpm,
    bars: rhythm.compactBars(pattern().bars),
  };
  if (!saveRhythm(saved)) {
    showFooter('main', 'El navegador no ha dejado guardarlo.');
    return;
  }
  // El récord era de otro patrón. Si solo cambian el nombre o el tempo, se conserva.
  const samePattern = previous && JSON.stringify(previous.bars) === JSON.stringify(saved.bars);
  forgetProgress(saved.id, { keepBest: samePattern });
  $('editor').close();
  selectExercise(saved.id);
}

function remove() {
  if (!deleteRhythm(editingId)) {
    showFooter('main', 'El navegador no ha dejado borrarlo.');
    return;
  }
  forgetProgress(editingId);
  $('editor').close();
  selectExercise(prefs.exercise); // ya no existe: vuelve al ejercicio por defecto
}

/* ---------- Botones ---------- */

$('create').onclick = openNew;
$('edit').onclick = openCurrent;
$('e-save').onclick = save;
$('e-cancel').onclick = requestClose;
$('e-delete').onclick = () => showFooter('delete');
$('e-delete-yes').onclick = remove;
$('e-discard-yes').onclick = () => $('editor').close();
for (const id of ['e-discard-no', 'e-delete-no']) $(id).onclick = () => showFooter('main');

// Escape para el bucle si suena y, si no, cierra sin perder cambios por sorpresa
$('editor').addEventListener('cancel', (event) => {
  event.preventDefault();
  if (isLooping()) stopPlayback();
  else requestClose();
});
$('editor').addEventListener('close', () => {
  stopPlayback();
});

$('e-bpm').oninput = (event) => setBpm(Number(event.target.value));
$('e-slower').onclick = () => setBpm(bpm - 5);
$('e-faster').onclick = () => setBpm(bpm + 5);
$('e-click').onchange = (event) => {
  prefs.metronome = event.target.checked;
  savePrefs();
};

function setBpm(value) {
  bpm = Math.max(MIN_BPM, Math.min(MAX_BPM, value));
  render();
}

$('e-16').onclick = () => edit(rhythm.changeSteps(pattern(), rhythm.SIXTEENTHS));
$('e-12').onclick = () => edit(rhythm.changeSteps(pattern(), rhythm.TRIPLETS));

$('e-bars').onclick = (event) => {
  const tab = event.target.closest('[data-bar]');
  if (!tab) return;
  barIndex = Number(tab.dataset.bar);
  render();
  $('e-bars').children[barIndex].focus();
};
$('e-add').onclick = () => insertBar(false);
$('e-copy').onclick = () => insertBar(true);
$('e-clear').onclick = () => edit(rhythm.clearBar(pattern(), barIndex));
$('e-remove').onclick = () => edit(rhythm.removeBar(pattern(), barIndex));

function insertBar(copy) {
  const next = rhythm.insertBar(pattern(), barIndex, copy);
  if (next !== pattern()) barIndex++;
  edit(next);
}

/* ---------- Escuchar y grabar ---------- */

const loopSource = () => ({ bpm, ...pattern() });

function stopPlayback() {
  stopLoop();
  recording = false;
  grid.showPlayhead(-1);
  render();
}

$('e-play').onclick = async () => {
  if (isLooping()) {
    stopPlayback();
    return;
  }
  await startLoop(loopSource, { firstBar: barIndex });
  render();
};

// Como un pedal de loop: Grabar da la entrada y empieza; al volver a pulsarlo se deja
// de escribir, pero el bucle sigue sonando. Si ya sonaba, se graba encima sin parar.
$('e-record').onclick = async () => {
  recording = !recording;
  recordedLap = null;
  if (recording && !isLooping()) await startLoop(loopSource, { firstBar: barIndex, countIn: true });
  document.activeElement?.blur(); // Espacio es el bombo: que no pulse el botón
  render();
};

// Cada vuelta del bucle es una capa: Deshacer quita la última entera
on('hit', ({ piece, stamp }) => {
  if (!recording) return;
  const place = placeHit(piece, stamp);
  if (!place) return;
  const next = rhythm.setHit(pattern(), place.bar, PIECES[piece].id, place.step, true);
  if (next === pattern()) return;
  edit(next, { merge: recordedLap === place.lap });
  recordedLap = place.lap;
});

/* ---------- Deshacer y rehacer ---------- */

function travel(step) {
  recordedLap = null;
  history = step(history);
  render();
}
$('e-undo').onclick = () => travel(undo);
$('e-redo').onclick = () => travel(redo);
$('editor').addEventListener('keydown', (event) => {
  const isZ = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z';
  if (!isZ || event.target === $('e-name')) return; // en el nombre, el deshacer de siempre
  event.preventDefault();
  travel(event.shiftKey ? redo : undo);
});

/* ---------- Mientras suena ---------- */

function followRecording(position) {
  if (!$('e-foot-main').hidden) {
    $('e-message').textContent = position?.count ? `Prepárate: ${position.count}` : RECORDING_HELP;
  }
  if (position?.bar !== undefined && position.bar !== barIndex) {
    barIndex = position.bar; // la rejilla sigue al bucle
    render();
  }
}

export function updateEditor(now) {
  if (!isLooping()) return;
  const position = loopPosition(now);
  if (recording) followRecording(position);
  grid.showPlayhead(position?.bar === barIndex ? position.step : -1);
  [...$('e-bars').children].forEach((tab, i) => tab.classList.toggle('now', i === position?.bar));
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && isLooping()) stopPlayback();
});

on(
  'exercise',
  () => ($('edit').textContent = isCustom(currentExercise()) ? 'Editar ritmo' : 'Crear mi versión'),
);
