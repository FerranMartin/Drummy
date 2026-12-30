// Calibración del retardo: suenan unos clics, el usuario toca encima
// y medimos cuánto se desvía.
import { median } from '../core/scoring.js';
import { audioCtx, ensureAudio, resetClock, syncClock, toAudioTime } from './engine.js';
import { playClick } from './sounds.js';

const BEAT = 0.6; // segundos entre clics
const LISTEN_CLICKS = 4; // clics para coger el pulso
const TOTAL_CLICKS = 16;
const MIN_HITS = 6;

let session = null; // { startAt, errors, timer } mientras se calibra

export const isCalibrating = () => session !== null;

// Al acabar llama a onDone con el retardo en ms, o con null si faltaron golpes
export async function startCalibration(onDone) {
  await ensureAudio();
  resetClock();
  const startAt = audioCtx.currentTime + 0.3;
  for (let i = 0; i < TOTAL_CLICKS; i++) playClick(startAt + i * BEAT, i < LISTEN_CLICKS);

  const finish = () => {
    const { errors } = session;
    session = null;
    onDone(errors.length >= MIN_HITS ? Math.round(median(errors) * 1000) : null);
  };
  session = { startAt, errors: [], timer: setTimeout(finish, TOTAL_CLICKS * BEAT * 1000 + 300) };
}

export function cancelCalibration() {
  clearTimeout(session?.timer);
  session = null;
}

export function recordCalibrationHit(stamp) {
  syncClock();
  const time = toAudioTime(stamp) - session.startAt;
  const click = Math.round(time / BEAT);
  if (click >= LISTEN_CLICKS && click < TOTAL_CLICKS) session.errors.push(time - click * BEAT);
}
