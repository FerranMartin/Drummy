// La ventana para cargar una canción y marcar su pulso.
import { findPulse } from '../audio/beatFinder.js';
import { canSeparateFast, startSeparation } from '../audio/separator.js';
import { startTranscription } from '../audio/transcriber.js';
import { decode, forgetSong, loadSong, withDrums, withoutDrums } from '../audio/track.js';
import { isPlayingSong, songPosition, startTapAlong, stopTapAlong, tapPosition } from '../audio/tapAlong.js';
import { currentLesson } from '../currentLesson.js';
import { MIN_TAPS, doublePulse, halvePulse, mergeTaps, songPulse } from '../core/pulse.js';
import { MAX_NAME, cleanName } from '../core/rhythm.js';
import { DEFAULT_VOLUMES, MAX_MINUTES, PARTS, addSection, partColor, sectionBars } from '../core/song.js';
import { on } from '../events.js';
import { stopRun } from '../game.js';
import { t } from '../i18n/index.js';
import { openLesson, openLibrary } from '../router.js';
import { deleteSong, newSongId, saveSong } from '../songs.js';
import { $ } from './dom.js';

const PAUSE = 4; // segundos sin marcar que dan por terminada una tanda
const MAX_MB = 200;
const [SLOWEST, FASTEST] = [40, 250]; // bpm

let editing = null; // la canción guardada que se edita, o null si es nueva
let files = {}; // { main, drums }: los archivos elegidos ahora
let buffers = null; // { main, drums }: el audio, listo para sonar
let isSplit = false; // ¿la batería la ha separado la app?
let splitting = null; // la separación en marcha
let detecting = null; // el audio en el que se busca el pulso ahora, o null
let hits = null; // lo que toca la batería de la canción, o null (ver transcribe.js)
let transcribing = null; // la escucha en marcha
let heardMessage = ''; // cómo ha ido
let peaks = []; // el dibujo de la canción
let taps = [];
let shift = 0;
let sections = []; // dónde cambia de parte
let fresh = []; // la tanda que se está marcando
let position = 0; // segundo de la canción
let loading = 0; // cambia con cada carga: solo vale la última
let original = '';

export const isSongEditorOpen = () => $('song').open;

const pulse = () => (taps.length >= MIN_TAPS ? songPulse(taps, shift) : null);
const snapshot = () =>
  JSON.stringify([
    $('s-name').value,
    taps,
    shift,
    sections,
    Boolean(hits || transcribing),
    Boolean(files.main || files.drums),
    Boolean(buffers?.drums || splitting),
  ]);

/* ---------- Pintar ---------- */

function render(message = pulseMessage()) {
  const ready = Boolean(buffers);
  $('s-pick').textContent = t(ready ? 'song.change' : 'song.pick');
  $('s-pick').classList.toggle('go', !ready);
  $('s-drums').textContent = t(buffers?.drums ? 'song.removeDrums' : 'song.addDrums');
  $('s-drums').disabled = !ready || Boolean(splitting);
  $('s-split').textContent = t(splitting ? 'song.splitCancel' : 'song.split');
  $('s-split').hidden = !ready || Boolean(buffers.drums);
  $('s-split-box').hidden = !splitting;
  $('s-pulse').hidden = !ready;
  $('s-play').textContent = t(isPlayingSong() ? 'controls.stop' : 'song.play');
  $('s-tap').disabled = !isPlayingSong();
  $('s-one').disabled = $('s-clear').disabled = !taps.length;
  const bpm = taps.length ? 60 / pulse().beat : 0;
  $('s-faster').disabled = !bpm || bpm * 2 > FASTEST;
  $('s-slower').disabled = bpm / 2 < SLOWEST || taps.length < 2 * MIN_TAPS;
  $('s-detect').disabled = Boolean(detecting);
  $('s-save').disabled = !ready || Boolean(splitting || detecting || transcribing);
  $('s-delete').hidden = !editing;
  renderHeard();
  renderSections();
  showFooter('main', message);
  draw();
}

function renderHeard() {
  $('s-heard').hidden = !buffers;
  $('s-heard-status').textContent = t(hits ? 'song.heard' : heardMessage || 'song.notHeard');
  $('s-heard-bar').hidden = !transcribing;
  $('s-listen').hidden = Boolean(hits || transcribing);
}

function renderSections() {
  $('s-parts').hidden = !buffers || !pulse();
  $('s-sections').innerHTML = sections
    .map(({ time, part }, i) => {
      const text = `${clock(time)} ${t(`part.${part}`)}`;
      const label = t('song.removePart', { part: text });
      return `<button data-index="${i}" style="--part: ${partColor(part)}" aria-label="${label}">${text} ✕</button>`;
    })
    .join('');
}

function showFooter(name, message = '') {
  for (const footer of ['main', 'discard', 'delete']) $('s-foot-' + footer).hidden = footer !== name;
  $('s-message').textContent = message;
}

function pulseMessage() {
  if (!buffers) return '';
  if (detecting) return t('song.detecting');
  if (!taps.length) return t('song.pulseEmpty');
  const { beat } = pulse();
  const marked = taps.reduce((sum, time, i) => {
    const gap = i ? time - taps[i - 1] : 0;
    return sum + (gap < 4.5 * beat ? gap : 0);
  }, 0);
  const percent = Math.min(100, Math.round((100 * marked) / (buffers.main.duration - taps[0])));
  const summary = t('song.pulseDone', { bpm: Math.round(60 / beat) });
  return percent < 80 ? `${summary} ${t('song.pulseMore', { percent })}` : summary;
}

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

function draw() {
  const canvas = $('s-wave');
  if (!buffers || !canvas.clientWidth) return;
  const { duration } = buffers.main;
  $('s-seek').max = duration;
  $('s-seek').value = position;
  $('s-time').textContent = `${clock(position)} / ${clock(duration)}`;

  const ratio = Math.min(2, devicePixelRatio || 1);
  const { clientWidth: width, clientHeight: height } = canvas;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  drawParts(ctx, width, height);
  ctx.fillStyle = '#8a3a50';
  peaks.forEach((peak, i) => {
    const size = Math.max(2, peak * (height - 12));
    ctx.fillRect((i * width) / peaks.length, (height - size) / 2, width / peaks.length - 1, size);
  });
  const mark = (time, color, thickness) => {
    ctx.fillStyle = color;
    ctx.fillRect((time / duration) * width, 0, thickness, height);
  };
  for (const time of taps) mark(time, '#ff6b3d99', 1);
  for (const time of fresh) mark(time, '#ffe07a', 1);
  mark(position, '#fbf1df', 2);
}

// Una franja de color por parte, abajo del todo
function drawParts(ctx, width, height) {
  const current = pulse();
  if (!sections.length || !current) return;
  const { duration } = buffers.main;
  const starts = sectionBars(sections, current);
  const xOf = (bar) => ((current.start + current.timeAt(bar * 4)) / duration) * width;
  starts.forEach(({ bar, part }, i) => {
    const from = i ? xOf(bar) : 0;
    const to = i < starts.length - 1 ? xOf(starts[i + 1].bar) : width;
    ctx.fillStyle = partColor(part);
    ctx.fillRect(from, height - 5, to - from - 1, 5);
  });
}

// La altura de cada barrita: lo más fuerte que suena en su trozo
function measurePeaks(buffer, count = 140) {
  const samples = buffer.getChannelData(0);
  const size = Math.floor(samples.length / count);
  const values = Array.from({ length: count }, (_, i) => {
    let peak = 0;
    for (let j = i * size; j < (i + 1) * size; j += 16) peak = Math.max(peak, Math.abs(samples[j]));
    return peak;
  });
  const loudest = Math.max(...values, 0.01);
  return values.map((value) => value / loudest);
}

/* ---------- Abrir y cerrar ---------- */

async function open(song) {
  stopRun();
  editing = song;
  isSplit = song?.isSplit ?? false;
  files = {};
  buffers = null;
  detecting = null;
  $('s-manual').open = false;
  fresh = [];
  position = 0;
  taps = song?.taps ?? [];
  shift = song?.shift ?? 0;
  sections = song?.sections ?? [];
  hits = song?.hits ?? null;
  heardMessage = '';
  $('s-add-part').innerHTML = PARTS.map(
    ({ id, color }) => `<button data-part="${id}" style="--part: ${color}">${t(`part.${id}`)}</button>`,
  ).join('');
  $('s-title').textContent = t(song ? 'song.edit' : 'song.add');
  $('s-name').value = song?.name ?? '';
  render();
  original = snapshot();
  $('song').showModal();
  if (!song) return;

  const thisLoad = ++loading;
  render(t('song.loading'));
  try {
    const loaded = await loadSong(song);
    if (thisLoad !== loading) return;
    useBuffers(loaded);
    original = snapshot();
    if (!hits) transcribe(); // se guardó antes de que la app supiera hacerlo
  } catch {
    if (thisLoad === loading) render(t('song.lost'));
  }
}

export const openSongEditor = () => open(currentLesson().song ?? null);

function useBuffers(next) {
  buffers = next;
  peaks = measurePeaks(buffers.main);
  render();
}

function requestClose() {
  if (snapshot() === original) $('song').close();
  else showFooter('discard');
}

$('song').addEventListener('close', () => {
  loading++;
  cancelSplit();
  cancelTranscription();
  detecting = null;
  stop();
  buffers = null; // ocupan mucha memoria
  files = {};
});

/* ---------- Elegir los archivos ---------- */

async function pick(input, onLoaded) {
  const [file] = input.files;
  input.value = ''; // para poder elegir otra vez el mismo
  if (!file) return;
  stop();
  const thisLoad = ++loading;
  render(t('song.loading'));
  let buffer = null;
  if (file.size <= MAX_MB * 1e6) buffer = await decode(file).catch(() => null);
  if (thisLoad !== loading) return;
  if (!buffer) render(t('song.unreadable'));
  else if (buffer.duration > MAX_MINUTES * 60) render(t('song.tooLong', { minutes: MAX_MINUTES }));
  else onLoaded(file, buffer);
}

$('s-pick').onclick = () => $('s-file').click();
$('s-file').onchange = (event) =>
  pick(event.target, (file, main) => {
    // Con la misma duración es la misma canción, por ejemplo ya sin batería: el pulso vale
    const before = buffers?.main.duration ?? editing?.duration ?? 0;
    const isSame = Math.abs(before - main.duration) < 0.5;
    const drums = (isSame && !isSplit && buffers?.drums) || null;
    cancelSplit();
    if (!isSame) {
      taps = [];
      shift = 0;
      sections = [];
      cancelTranscription();
      hits = null;
    }
    if (!drums) delete files.drums;
    isSplit = false;
    position = 0;
    files.main = file;
    if (!$('s-name').value) $('s-name').value = file.name.replace(/\.\w+$/, '').slice(0, MAX_NAME);
    useBuffers({ main, drums });
    if (!taps.length) detect();
    if (!hits) transcribe();
    if (!drums) splitIfFast();
  });

$('s-drums').onclick = () => {
  if (!buffers.drums) {
    $('s-drums-file').click();
    return;
  }
  stop();
  delete files.drums;
  useBuffers({ main: isSplit ? withDrums(buffers.main, buffers.drums) : buffers.main, drums: null });
  isSplit = false;
};
$('s-drums-file').onchange = (event) =>
  pick(event.target, (file, drums) => {
    if (Math.abs(drums.duration - buffers.main.duration) > 2) {
      render(t('song.drumsDifferent'));
      return;
    }
    files.drums = file;
    useBuffers({ ...buffers, drums });
    transcribe(); // puede que la canción viniera sin ella
  });

/* ---------- Separar la batería ---------- */

async function split() {
  const { main } = buffers;
  const job = startSeparation(main, showSplitProgress);
  splitting = job;
  showSplitProgress('download', 0);
  render();
  let drums = null;
  try {
    drums = await job.done;
  } catch (error) {
    console.warn(error);
  }
  if (splitting !== job) return; // cancelada
  splitting = null;
  if (drums) {
    files.drums = drums.file;
    isSplit = true;
    buffers = { main: withoutDrums(main, drums.buffer), drums: drums.buffer };
  }
  // Si se está marcando el pulso, que no se pierda de vista la cuenta
  if (fresh.length) render($('s-message').textContent);
  else render(t(drums ? 'song.splitDone' : 'song.splitFailed'));
}

function cancelSplit() {
  splitting?.cancel();
  splitting = null;
}

// Sin tarjeta gráfica tarda mucho: entonces solo si se pide
async function splitIfFast() {
  const { main } = buffers;
  if ((await canSeparateFast()) && buffers?.main === main && !buffers.drums && !splitting) split();
}

function showSplitProgress(stage, progress) {
  $('s-split-bar').value = progress;
  const percent = Math.floor(100 * progress);
  $('s-split-status').textContent = t(stage === 'download' ? 'song.splitDownload' : 'song.splitting', {
    percent,
  });
}

$('s-split').onclick = () => {
  if (splitting) {
    cancelSplit();
    render();
  } else split();
};

/* ---------- Lo que toca la batería ---------- */

// La canción entera, con su batería
const wholeSong = () => (buffers.drums ? withDrums(buffers.main, buffers.drums) : buffers.main);

async function transcribe() {
  cancelTranscription();
  const job = startTranscription(wholeSong(), (progress) => ($('s-heard-bar').value = progress));
  transcribing = job;
  hits = null;
  heardMessage = 'song.hearing';
  $('s-heard-bar').value = 0;
  render();
  let failed = false;
  let found = null;
  try {
    found = await job.done;
  } catch (error) {
    console.warn(error);
    failed = true;
  }
  if (transcribing !== job) return; // cancelada
  transcribing = null;
  hits = found;
  heardMessage = failed ? 'song.hearFailed' : 'song.noDrums';
  // Lo que se esté diciendo del pulso no se toca
  render($('s-message').textContent);
}

function cancelTranscription() {
  transcribing?.cancel();
  transcribing = null;
}

$('s-listen').onclick = transcribe;

/* ---------- Buscar el pulso ---------- */

async function detect() {
  const sound = wholeSong(); // sin la batería cuesta mucho más encontrarlo
  detecting = sound;
  render();
  let found = null;
  try {
    found = await findPulse(sound);
  } catch (error) {
    console.warn(error);
  }
  if (detecting !== sound) return; // se ha cerrado, se ha cambiado de canción o se ha marcado a mano
  detecting = null;
  if (found) ({ taps, shift } = found);
  $('s-manual').open = !found;
  render(found ? undefined : t('song.notDetected'));
}

$('s-detect').onclick = () => {
  stop();
  detect();
};

/* ---------- Escuchar y marcar ---------- */

// Mientras se marca no suenan los clics de antes: despistarían
const audiblePulse = () => (fresh.length ? null : pulse());

async function play() {
  if (position > buffers.main.duration - 1) position = 0;
  await startTapAlong(buffers, position, audiblePulse);
  document.activeElement?.blur(); // Espacio marca el pulso: que no pulse el botón
  render();
}

function stop() {
  if (!isPlayingSong()) return;
  stopTapAlong();
  if (!finishTaps()) render();
}

function tap(stamp) {
  // Solo con el apartado abierto: si no, una tecla cualquiera estropearía el pulso encontrado
  if (!isPlayingSong() || !$('s-manual').open) return;
  detecting = null; // manda lo que se marque
  const time = Math.round(tapPosition(stamp) * 1000) / 1000;
  if (time < 0 || time > buffers.main.duration || time <= (fresh.at(-1) ?? -1)) return;
  fresh.push(time);
  $('s-message').textContent = t('song.tapping', { n: fresh.length });
}

// Une la tanda a lo que ya había. Devuelve si había algo que unir.
function finishTaps() {
  if (!fresh.length) return false;
  const series = fresh;
  fresh = [];
  if (series.length < MIN_TAPS) {
    render(t('song.tooFew', { n: MIN_TAPS }));
    return true;
  }
  const beat = (series.at(-1) - series[0]) / (series.length - 1);
  if (!taps.length || series[0] < taps[0] + beat / 2) shift = 0; // la primera marca es un 1
  taps = mergeTaps(taps, series);
  render();
  return true;
}

$('s-play').onclick = () => (isPlayingSong() ? stop() : play());
$('s-tap').onpointerdown = (event) => tap(event.timeStamp);
$('s-one').onclick = () => {
  shift = (shift + 1) % 4;
  render(t('song.oneMoved'));
};
function changeSpeed(change, message) {
  ({ taps, shift } = change(taps, shift));
  render(t(message));
}
$('s-faster').onclick = () => changeSpeed(doublePulse, 'song.nowFaster');
$('s-slower').onclick = () => changeSpeed(halvePulse, 'song.nowSlower');
$('s-clear').onclick = () => {
  taps = [];
  fresh = [];
  shift = 0;
  sections = [];
  render();
};
$('s-seek').oninput = (event) => {
  const wasPlaying = isPlayingSong();
  const target = Number(event.target.value);
  stop();
  position = target;
  if (wasPlaying) play();
  else draw();
};

$('s-add-part').onclick = ({ target }) => {
  const { part } = target.dataset;
  if (!part) return;
  sections = addSection(sections, pulse(), position, part);
  render();
};
$('s-sections').onclick = ({ target }) => {
  if (!target.dataset.index) return;
  sections = sections.filter((_, i) => i !== Number(target.dataset.index));
  render();
};

// Mientras suena, cualquier letra, número o Espacio marca el pulso, si se está marcando a mano
const marksPulse = (event) =>
  isPlayingSong() &&
  $('s-manual').open &&
  event.target !== $('s-name') &&
  !(event.metaKey || event.ctrlKey || event.altKey) &&
  /^(Space|Key|Digit)/.test(event.code);
$('song').addEventListener('keydown', (event) => {
  if (!marksPulse(event)) return;
  event.preventDefault();
  if (!event.repeat) tap(event.timeStamp);
});
$('song').addEventListener('keyup', (event) => marksPulse(event) && event.preventDefault());
on('hit', ({ stamp }) => isSongEditorOpen() && tap(stamp)); // con la batería USB

export function updateSongEditor(now) {
  if (!isSongEditorOpen() || !isPlayingSong()) return;
  position = songPosition(now);
  if (position >= buffers.main.duration) stop();
  else if (fresh.length && position - fresh.at(-1) > PAUSE) finishTaps();
  else draw();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
});

/* ---------- Guardar y borrar ---------- */

async function save() {
  stop();
  if (taps.length < MIN_TAPS) {
    render(t('song.needPulse'));
    return;
  }
  const { volume, drumsVolume } = editing ?? DEFAULT_VOLUMES;
  const song = {
    id: editing?.id ?? newSongId(),
    name: cleanName($('s-name').value) || t('song.default'),
    duration: buffers.main.duration,
    hasDrums: Boolean(buffers.drums),
    isSplit,
    taps,
    shift,
    sections,
    hits,
    volume,
    drumsVolume,
  };
  $('s-save').disabled = true; // que no se guarde dos veces
  const saved = await saveSong(song, files);
  if (!saved) {
    render(t('song.notSaved'));
    return;
  }
  forgetSong(); // puede que el audio haya cambiado
  $('song').close();
  openLesson(song.id);
}

async function remove() {
  if (!(await deleteSong(editing.id))) {
    render(t('editor.notDeleted'));
    return;
  }
  forgetSong();
  $('song').close();
  openLibrary();
}

$('add-song').onclick = () => open(null);
$('s-save').onclick = save;
$('s-cancel').onclick = requestClose;
$('s-delete').onclick = () => {
  stop();
  showFooter('delete');
};
$('s-delete-yes').onclick = remove;
$('s-discard-yes').onclick = () => $('song').close();
for (const id of ['s-discard-no', 's-delete-no']) $(id).onclick = () => render();

$('song').addEventListener('cancel', (event) => {
  if (event.target !== $('song')) return; // cancelar la elección de un archivo no cierra la ventana
  event.preventDefault();
  if (isPlayingSong()) stop();
  else requestClose();
});
