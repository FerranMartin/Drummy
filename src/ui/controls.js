// La barra de controles bajo la pista.
import { setBarCount, setBpm, setMode } from '../actions.js';
import { run, startRun, stopRun } from '../game.js';
import { currentBpm, currentLesson, currentMode } from '../currentLesson.js';
import { setTrackVolumes } from '../audio/track.js';
import { profile, saveProfile } from '../profiles.js';
import { setVolumes } from '../songs.js';
import { BAR_COUNTS } from '../core/profile.js';
import { t } from '../i18n/index.js';
import { on } from '../events.js';
import { $, isDialogOpen } from './dom.js';

function refresh() {
  const lesson = currentLesson();
  const isSong = lesson.kind === 'song';
  $('play').textContent = t(run ? 'controls.stop' : 'controls.start');
  $('demo').disabled = Boolean(run);
  $('bpm').value = currentBpm();
  $('bpmo').textContent = currentBpm() + ' bpm';
  // En una canción el tempo es el suyo, y no puede pararse a esperar
  for (const id of ['tempo', 'mode']) $(id).hidden = isSong;
  $('mix').hidden = !isSong;
  refreshLength(lesson);
  if (isSong) refreshMix(lesson.song);
  $('click').checked = profile.metronome;
  $('m-play').setAttribute('aria-pressed', currentMode() === 'play');
  $('m-wait').setAttribute('aria-pressed', currentMode() === 'wait');
}

function refreshLength({ kind, barCount }) {
  const isSong = kind === 'song';
  const counts = isSong ? BAR_COUNTS.filter((n) => n < barCount) : BAR_COUNTS;
  const options = counts.map((n) => `<option value="${n}">${t('controls.bars', { n })}</option>`);
  if (isSong) options.unshift(`<option value="0">${t('controls.whole')}</option>`);
  $('bars').innerHTML = options.join('');
  $('bars').value = isSong ? (counts.includes(profile.songBars) ? profile.songBars : 0) : profile.barCount;
  $('bars').hidden = kind === 'path'; // ahí la duración la pone la lección
}

function refreshMix({ hasDrums, volume, drumsVolume }) {
  $('song-volume').value = volume;
  $('drums-volume').value = drumsVolume;
  $('drums-mix').hidden = !hasDrums;
}

function changeMix() {
  const volumes = {
    volume: Number($('song-volume').value),
    drumsVolume: Number($('drums-volume').value),
  };
  setVolumes(currentLesson().id, volumes);
  setTrackVolumes(volumes);
}
for (const id of ['song-volume', 'drums-volume']) {
  $(id).oninput = changeMix;
  $(id).onchange = (event) => event.target.blur();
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
