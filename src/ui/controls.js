// La barra de controles bajo la pista.
import { setBarCount, setBpm, setMode } from '../actions.js';
import { run, startRun, stopRun } from '../game.js';
import { currentBpm, currentExercise, currentMode, prefs, savePrefs } from '../prefs.js';
import { isLesson } from '../library.js';
import { on } from '../events.js';
import { $, isDialogOpen } from './dom.js';

function refresh() {
  $('play').textContent = run ? 'Parar' : 'Empezar';
  $('demo').disabled = Boolean(run);
  $('bpm').value = currentBpm();
  $('bpmo').textContent = currentBpm() + ' bpm';
  $('bars').value = prefs.barCount;
  $('bars').hidden = isLesson(currentExercise()); // las lecciones ya tienen su duración
  $('click').checked = prefs.metronome;
  $('m-play').setAttribute('aria-pressed', currentMode() === 'play');
  $('m-wait').setAttribute('aria-pressed', currentMode() === 'wait');
}

$('play').onclick = () => (run ? stopRun() : startRun(currentMode()));
$('demo').onclick = () => startRun('demo');
$('bpm').oninput = (event) => setBpm(Number(event.target.value));
$('slower').onclick = () => setBpm(currentBpm() - 5);
$('faster').onclick = () => setBpm(currentBpm() + 5);
$('m-play').onclick = () => setMode('play');
$('m-wait').onclick = () => setMode('wait');
$('bars').onchange = (event) => {
  setBarCount(Number(event.target.value));
  event.target.blur();
};
$('click').onchange = (event) => {
  prefs.metronome = event.target.checked;
  savePrefs();
  event.target.blur();
};

for (const event of ['idle', 'start', 'finish']) on(event, refresh);

// Al empezar o tras un clic de ratón quitamos el foco del botón. Si no,
// al tocar el bombo con Espacio se volvería a pulsar ese botón.
on('start', () => document.activeElement?.blur());
document.addEventListener('click', (event) => {
  const byMouse = event.detail > 0;
  if (byMouse && !isDialogOpen()) event.target.closest?.('button')?.blur();
});

// Si se cambia de pestaña, el navegador frena la app: mejor parar
document.addEventListener('visibilitychange', () => {
  if (document.hidden && run) stopRun();
});
