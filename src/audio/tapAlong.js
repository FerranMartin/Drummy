// Suena una canción mientras se marca su pulso. Si ya hay uno, se oye encima con clics.
import { settings } from '../settings.js';
import { audioCtx, ensureAudio, resetClock, syncClock, toAudioTime } from './engine.js';
import { playClick } from './sounds.js';
import { playTrack, stopTrack } from './track.js';

const VOLUME = 0.8;

let session = null;

export const isPlayingSong = () => session !== null;

// getPulse devuelve el pulso que hay que oír (ver songPulse), o null para no oír ninguno
export async function startTapAlong(buffers, offset, getPulse) {
  await ensureAudio();
  stopTapAlong();
  resetClock();
  const when = audioCtx.currentTime + 0.1;
  playTrack(buffers, { when, offset, volume: VOLUME, drumsVolume: VOLUME });
  session = {
    startAt: when - offset, // hora de audio del segundo 0 de la canción
    from: offset,
    clickedUntil: offset,
    getPulse,
    timer: setInterval(scheduleClicks, 25),
  };
}

export function stopTapAlong() {
  if (!session) return;
  clearInterval(session.timer);
  session = null;
  stopTrack();
}

function scheduleClicks() {
  const horizon = audioCtx.currentTime + 0.14 - session.startAt; // en segundos de la canción
  const pulse = session.getPulse();
  if (pulse) {
    let beat = Math.max(0, Math.ceil(pulse.beatAt(session.clickedUntil - pulse.start)));
    for (; pulse.start + pulse.timeAt(beat) < horizon; beat++) {
      playClick(session.startAt + pulse.start + pulse.timeAt(beat), beat % 4 === 0);
    }
  }
  session.clickedUntil = Math.max(session.clickedUntil, horizon);
}

// El segundo de la canción que se está oyendo
export function songPosition(now) {
  syncClock();
  return Math.max(session.from, toAudioTime(now) - session.startAt);
}

// El segundo de la canción en el que se ha dado un golpe
export const tapPosition = (stamp) => songPosition(stamp) - settings.delayMs / 1000;
