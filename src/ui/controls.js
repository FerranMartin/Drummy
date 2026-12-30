// La barra de controles bajo la pista.
import { setBarCount, setBpm, setMode } from '../actions.js';
import { run, startRun, stopRun } from '../game.js';
import { currentBpm, currentLesson, currentMode } from '../currentLesson.js';
import { profile, saveProfile } from '../profiles.js';
import { BAR_COUNTS } from '../core/profile.js';
import { t } from '../i18n/index.js';
import { on } from '../events.js';
import { $, isDialogOpen } from './dom.js';

function refresh() {
  $('play').textContent = t(run ? 'controls.stop' : 'controls.start');
  $('demo').disabled = Boolean(run);
  $('bpm').value = currentBpm();
  $('bpmo').textContent = currentBpm() + ' bpm';
  $('bars').innerHTML = BAR_COUNTS.map(
    (n) => `<option value="${n}">${t('controls.bars', { n })}</option>`,
  ).join('');
  $('bars').value = profile.barCount;
  $('bars').hidden = currentLesson().kind === 'path'; // ahí la duración la pone la lección
  $('click').checked = profile.metronome;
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
  profile.metronome = event.target.checked;
  saveProfile();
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
