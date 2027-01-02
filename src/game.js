// Dirige la partida: une las reglas (core/) con el audio y avisa a la interfaz.
import { PIECES } from './core/pieces.js';
import { BEATS_PER_BAR } from './core/notes.js';
import { EXTRA, FAIR, GOOD, MISS, PERFECT, accuracyOf, isNewBest } from './core/scoring.js';
import { passesLesson } from './core/path.js';
import * as rules from './core/run.js';
import { audioCtx, ensureAudio, resetClock, syncClock, toAudioTime } from './audio/engine.js';
import { playClick, playPiece } from './audio/sounds.js';
import { loadSong, playTrack, stopTrack } from './audio/track.js';
import { isCalibrating, recordCalibrationHit } from './audio/calibration.js';
import { currentBarCount, currentBpm, currentLesson } from './currentLesson.js';
import { profile, saveProfile } from './profiles.js';
import { settings } from './settings.js';
import { t } from './i18n/index.js';
import { emit, on } from './events.js';

export let run = null; // partida en marcha, o null
export let idleView = null; // lo que enseña la pista cuando no hay partida

// Efectos que pinta render/
export const effects = {
  lastHitAt: PIECES.map(() => -Infinity), // hora del último golpe de cada pieza
  texts: [], // "Perfecto", "Tarde"...
  marks: [], // marcas del medidor pronto/tarde
};

const TEXT = { [PERFECT]: 'hit.perfect', [GOOD]: 'hit.good', [MISS]: 'hit.miss' }; // claves de i18n
const COLOR = {
  [EXTRA]: '#ffb08e',
  [PERFECT]: '#fff3c4',
  [GOOD]: '#ffe07a',
  [FAIR]: '#ffb08e',
  [MISS]: '#ff6b3d',
};

let scheduleTimer = 0;
let startAt = 0; // hora de audio del primer tiempo
let nextBeat = 0; // siguiente clic por programar
let nextDemoNote = 0; // siguiente nota de la demo por programar
let lastFrame = 0;
let attempt = 0; // cambia al empezar o parar, por si mientras tanto se cargaba una canción

/* ---------- Empezar y parar ---------- */

export async function startRun(mode) {
  const lesson = currentLesson();
  const thisAttempt = ++attempt;
  await ensureAudio();
  let track = null;
  if (lesson.song) {
    try {
      track = await loadSong(lesson.song);
    } catch {
      if (thisAttempt === attempt) emit('noAudio');
      return;
    }
  }
  if (thisAttempt !== attempt) return; // se ha vuelto a pulsar Empezar o se ha cambiado de lección
  stopQuietly();
  resetClock();
  effects.texts.length = 0;
  effects.marks.length = 0;

  run = rules.createRun(mode, lesson, currentBpm(), currentBarCount());
  startAt = audioCtx.currentTime + 0.2 - run.pulse.timeAt(-rules.COUNT_IN_BEATS);
  nextBeat = -rules.COUNT_IN_BEATS;
  nextDemoNote = 0;
  lastFrame = performance.now();
  if (track) startTrack(track, lesson);
  if (mode !== 'wait') scheduleTimer = setInterval(scheduleSounds, 25);
  emit('start');
}

// La canción suena ya durante los clics de entrada, si tiene música antes del primer 1
function startTrack(track, { song, pulse }) {
  const from = Math.max(run.pulse.timeAt(-rules.COUNT_IN_BEATS), -pulse.start);
  const { volume, drumsVolume } = song;
  playTrack(track, { when: startAt + from, offset: pulse.start + from, volume, drumsVolume });
}

// La canción se va cargando al abrirla, para no esperar al pulsar Empezar
on('lesson', () => {
  const { song } = currentLesson();
  if (song) loadSong(song).catch(() => {}); // si falla, se avisa al empezar
});

export function stopRun() {
  stopQuietly();
  emit('idle');
}

function stopQuietly() {
  attempt++;
  stopTrack();
  clearInterval(scheduleTimer);
  run = null;
  idleView = rules.createPreview(currentLesson(), currentBpm(), currentBarCount());
}

function finishRun() {
  const result = run;
  if (result.mode === 'demo') {
    stopRun();
    return;
  }
  clearInterval(scheduleTimer);
  stopTrack(1.5); // si solo se tocaba el principio, la canción se va apagando
  run = null;
  idleView = result;
  countAttempt(result);
  if (result.mode === 'play') saveBest(accuracyOf(result.counts));
  if (currentLesson().kind === 'path') checkLesson(result);
  emit('finish', result);
}

// Cuántas veces se ha terminado cada lección. Las canciones y los ritmos propios cambian: ahí no dice nada.
function countAttempt(result) {
  const { id, kind } = currentLesson();
  if (kind === 'own' || kind === 'song') return;
  result.attempt = (profile.attempts[id] ?? 0) + 1;
  profile.attempts[id] = result.attempt;
  saveProfile();
}

// Anota en el resultado si se ha superado la lección, para que lo cuente la tarjeta
function checkLesson(result) {
  result.passedLesson = passesLesson(currentLesson(), result, currentBpm());
  if (!result.passedLesson) return;
  result.firstPass = !profile.passed[profile.lesson];
  profile.passed[profile.lesson] = true;
  saveProfile();
  emit('best');
}

function saveBest(accuracy) {
  if (accuracy === null) return; // un trozo de canción en el que la batería no suena
  if (!isNewBest(profile.best[profile.lesson], accuracy, currentBpm())) return;
  profile.best[profile.lesson] = [accuracy, currentBpm()];
  saveProfile();
  emit('best');
}

// Programa los sonidos con un poco de adelanto: así salen clavados
// aunque el navegador vaya cargado.
function scheduleSounds() {
  const horizon = audioCtx.currentTime + 0.14;

  while (nextBeat < run.barCount * BEATS_PER_BAR && startAt + run.pulse.timeAt(nextBeat) < horizon) {
    const isCountIn = nextBeat < 0;
    if (isCountIn || profile.metronome) {
      playClick(startAt + run.pulse.timeAt(nextBeat), nextBeat % BEATS_PER_BAR === 0);
    }
    nextBeat++;
  }

  if (run.mode !== 'demo') return;
  while (nextDemoNote < run.notes.length && startAt + run.notes[nextDemoNote].time < horizon) {
    const note = run.notes[nextDemoNote++];
    playPiece(note.piece, startAt + note.time, note.volume, note.mark);
  }
}

/* ---------- Golpes ---------- */

// Punto de entrada de todos los golpes.
//   velocity  fuerza, de 0 a 1
//   stamp     hora del golpe según el navegador, en ms
//   source    'key', 'midi' o 'touch'
export function handleHit(piece, velocity, stamp, source) {
  const outcome = isCalibrating() ? null : judgeHit(piece, stamp);
  if (source === 'midi' ? settings.soundOnMidi : settings.soundOnKeys)
    playHit(piece, velocity, source, outcome);
  effects.lastHitAt[piece] = performance.now();
  emit('hit', { piece, stamp });

  if (isCalibrating()) recordCalibrationHit(stamp);
  showOutcome(outcome);
}

function judgeHit(piece, stamp) {
  if (run?.mode === 'wait') return rules.hitStep(run, piece);
  if (run?.mode !== 'play') return null;
  const outcome = rules.hitInTime(run, piece, toAudioTime(stamp) - startAt - settings.delayMs / 1000);
  if (outcome && outcome.result !== EXTRA) addCapped(effects.marks, { error: outcome.error }, 16);
  return outcome;
}

// El teclado no mide la fuerza ni abre el charles: suena como la nota que se ha acertado
function playHit(piece, velocity, source, outcome) {
  ensureAudio();
  const { volume, mark } = outcome?.note ?? {};
  const played = 0.25 + 0.75 * velocity;
  playPiece(piece, 0, source === 'midi' ? played : (volume ?? played), mark);
}

function showOutcome(outcome) {
  if (!outcome) return;
  const { piece, result, error } = outcome;
  let key = TEXT[result];
  if (result === FAIR) key = error < 0 ? 'stage.early' : 'stage.late';
  if (result === EXTRA) key = run.mode === 'wait' ? 'hit.wrong' : 'hit.extra';
  addCapped(effects.texts, { piece, text: t(key), color: COLOR[result] }, 12);
  emit('score', outcome);
}

function addCapped(list, item, max) {
  list.push({ ...item, at: performance.now() });
  if (list.length > max) list.shift();
}

/* ---------- Cada fotograma ---------- */

export function updateRun(now) {
  if (!run) return;

  if (run.mode === 'wait') {
    rules.advanceSteps(run, Math.min(0.05, (now - lastFrame) / 1000));
    lastFrame = now;
  } else {
    syncClock();
    run.time = toAudioTime(now) - startAt;
    if (run.mode === 'demo') {
      for (const piece of rules.playDueNotes(run)) effects.lastHitAt[piece] = now;
    } else {
      rules.collectMisses(run, run.time - settings.delayMs / 1000).forEach(showOutcome);
    }
  }

  emit('progress');
  if (rules.isOver(run)) finishRun();
}
