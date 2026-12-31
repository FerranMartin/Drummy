// Las reglas de las canciones del usuario. Una canción guardada es:
//   { id, name, duration, hasDrums, isSplit, taps, shift, volume, drumsVolume }
//   duration     segundos
//   hasDrums     ¿tiene la batería original en un archivo aparte?
//   isSplit      ¿la ha separado la app? Entonces el archivo de la canción todavía la lleva dentro
//   taps, shift  el pulso marcado (ver pulse.js)
//   volume, drumsVolume  de 0 a 1
// El audio va aparte (ver songs.js), y el ritmo que se toca encima, en cada perfil.
import { BEATS_PER_BAR } from './notes.js';
import { MIN_TAPS, songPulse } from './pulse.js';
import { MAX_NAME } from './rhythm.js';

export const MAX_MINUTES = 15;
export const DEFAULT_VOLUMES = { volume: 0.8, drumsVolume: 0.2 };

const isSeconds = (value) => Number.isFinite(value) && value >= 0 && value <= MAX_MINUTES * 60;
const isVolume = (value) => value >= 0 && value <= 1;

// Se queda con una canción guardada si está bien, o devuelve null
export function restoreSong(data) {
  const { id, name, duration, hasDrums, isSplit, taps, shift } = data ?? {};
  if (!/^cancion-[a-z0-9]+$/.test(id) || typeof name !== 'string' || !isSeconds(duration)) return null;
  if (!Array.isArray(taps) || taps.length < MIN_TAPS || !taps.every(isSeconds)) return null;
  if (taps.some((time, i) => i > 0 && time <= taps[i - 1])) return null;
  const { volume, drumsVolume } = data;
  return {
    id,
    name: name.slice(0, MAX_NAME),
    duration,
    hasDrums: hasDrums === true,
    isSplit: hasDrums === true && isSplit === true,
    taps,
    shift: [0, 1, 2, 3].includes(shift) ? shift : 0,
    volume: isVolume(volume) ? volume : DEFAULT_VOLUMES.volume,
    drumsVolume: isVolume(drumsVolume) ? drumsVolume : DEFAULT_VOLUMES.drumsVolume,
  };
}

// Calcular el pulso cuesta, y la lección abierta se consulta a menudo
const pulses = new WeakMap();
function pulseFor(song) {
  if (!pulses.has(song)) pulses.set(song, songPulse(song.taps, song.shift));
  return pulses.get(song);
}

// Una canción se toca como una lección más, con el ritmo de otra
export function toLesson(song, rhythm) {
  const pulse = pulseFor(song);
  return {
    id: song.id,
    kind: 'song',
    name: song.name,
    song,
    rhythm: rhythm.id,
    bars: rhythm.bars,
    count: rhythm.count,
    pulse,
    bpm: Math.round(60 / pulse.beat),
    barCount: Math.max(1, Math.floor(pulse.beatAt(song.duration - pulse.start) / BEATS_PER_BAR)),
  };
}
