// Toca un patrón en bucle mientras se edita: los cambios se oyen en la vuelta siguiente.
import { PIECES } from '../data/pieces.js';
import { hasHit } from '../core/rhythm.js';
import { prefs } from '../prefs.js';
import { audioCtx, ensureAudio, resetClock, syncClock, toAudioTime } from './engine.js';
import { playClick, playPiece } from './sounds.js';

let timer = 0;
let queue = []; // pasos ya programados: { time, bar, step }

export const isLooping = () => timer !== 0;

// getPattern devuelve { bpm, steps, bars } y se consulta en cada paso
export async function startLoop(getPattern, firstBar = 0) {
  await ensureAudio();
  stopLoop(); // después de esperar, por si se ha pulsado dos veces
  resetClock();
  let bar = firstBar;
  let step = 0;
  let nextTime = audioCtx.currentTime + 0.1;

  timer = setInterval(() => {
    while (nextTime < audioCtx.currentTime + 0.14) {
      const { bpm, steps, bars } = getPattern();
      // Al editar puede haber ahora menos pasos o compases
      if (step >= steps) {
        step = 0;
        bar++;
      }
      if (bar >= bars.length) bar = 0;

      const stepsPerBeat = steps / 4;
      if (prefs.metronome && step % stepsPerBeat === 0) playClick(nextTime, step === 0);
      PIECES.forEach(({ id }, piece) => {
        if (hasHit(bars[bar], id, step)) playPiece(piece, nextTime);
      });
      queue.push({ time: nextTime, bar, step });
      nextTime += 60 / bpm / stepsPerBeat;
      step++;
    }
  }, 25);
}

export function stopLoop() {
  clearInterval(timer);
  timer = 0;
  queue = [];
}

// El paso que se está oyendo, { bar, step }, o null
export function loopPosition(now) {
  if (!isLooping()) return null;
  syncClock();
  const time = toAudioTime(now);
  while (queue[1]?.time <= time) queue.shift();
  return queue[0]?.time <= time ? queue[0] : null;
}
