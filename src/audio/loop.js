// Toca un patrón en bucle mientras se edita o se graba encima.
// Los cambios se oyen en cuanto el bucle vuelve a pasar por ahí.
import { PIECES } from '../core/pieces.js';
import { nearestStep } from '../core/record.js';
import { hasHit } from '../core/rhythm.js';
import { volumeAt } from '../core/pattern.js';
import { profile } from '../profiles.js';
import { settings } from '../settings.js';
import { audioCtx, ensureAudio, resetClock, syncClock, toAudioTime } from './engine.js';
import { playClick, playPiece } from './sounds.js';

const COUNT_IN_BEATS = 4;
const HISTORY = 64; // pasos que se recuerdan, para situar golpes que llegan con retardo

let loop = null;

export const isLooping = () => loop !== null;

// getPattern devuelve { bpm, steps, bars } y se consulta en cada paso
export async function startLoop(getPattern, { firstBar = 0, countIn = false } = {}) {
  await ensureAudio();
  stopLoop(); // después de esperar, por si se ha pulsado dos veces
  resetClock();
  loop = {
    getPattern,
    countInLeft: countIn ? COUNT_IN_BEATS : 0,
    next: { time: audioCtx.currentTime + 0.1, bar: firstBar, step: 0, lap: 0 }, // próximo paso por programar
    barsPlayed: 0,
    timeline: [], // lo ya programado: pasos, o { time, count } durante la entrada
    muted: new Set(), // piezas que no deben sonar en el próximo paso
    timer: setInterval(schedule, 25),
  };
}

export function stopLoop() {
  clearInterval(loop?.timer);
  loop = null;
}

function schedule() {
  while (loop.next.time < audioCtx.currentTime + 0.14) {
    if (loop.countInLeft > 0) scheduleCountIn();
    else scheduleStep();
    if (loop.timeline.length > HISTORY) loop.timeline.shift();
  }
}

function scheduleCountIn() {
  const { time } = loop.next;
  const count = COUNT_IN_BEATS - loop.countInLeft + 1;
  playClick(time, count === 1);
  loop.timeline.push({ time, count });
  loop.countInLeft--;
  loop.next.time += 60 / loop.getPattern().bpm;
}

function scheduleStep() {
  const { bars } = loop.getPattern();
  const current = upcomingStep();
  const { time, duration, bar, step, stepsPerBeat } = current;

  if (profile.metronome && step % stepsPerBeat === 0) playClick(time, step === 0);
  PIECES.forEach(({ id }, piece) => {
    if (!hasHit(bars[bar], id, step) || loop.muted.has(piece)) return;
    const row = bars[bar][id];
    playPiece(piece, time, volumeAt(row, step), row[step]);
  });
  loop.muted.clear();
  loop.timeline.push(current);
  loop.next = { time: time + duration, bar, step: step + 1, lap: current.lap };
}

// El próximo paso ya colocado en su compás. Al editar puede haber ahora menos pasos o compases.
function upcomingStep() {
  const { bpm, steps, bars } = loop.getPattern();
  let { time, bar, step, lap } = loop.next;
  if (step >= steps) {
    step = 0;
    bar++;
  }
  if (bar >= bars.length) {
    bar = 0;
    lap++;
  }
  const stepsPerBeat = steps / 4;
  return { time, duration: 60 / bpm / stepsPerBeat, bar, step, lap, stepsPerBeat };
}

// Lo que se está oyendo: { bar, step }, { count } durante la entrada, o null
export function loopPosition(now) {
  if (!loop) return null;
  syncClock();
  const time = toAudioTime(now);
  return loop.timeline.findLast((entry) => entry.time <= time) ?? null;
}

// Sitúa un golpe en el bucle. Devuelve { bar, step, lap } o null.
// stamp es la hora del golpe según el navegador, en ms.
export function placeHit(piece, stamp) {
  if (!loop) return null;
  syncClock();
  const time = toAudioTime(stamp) - settings.delayMs / 1000;
  const played = loop.timeline.filter((entry) => entry.step !== undefined);
  const upcoming = loop.countInLeft > 0 ? [] : [upcomingStep()];
  const place = nearestStep([...played, ...upcoming], time);
  // Si el golpe se adelanta a un paso que aún no ha sonado, ya se ha oído al tocarlo:
  // que el bucle no lo repita un instante después.
  if (place && place === upcoming[0]) loop.muted.add(piece);
  return place;
}
