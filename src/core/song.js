// Las reglas de las canciones del usuario. Una canción guardada es:
//   { id, name, duration, hasDrums, isSplit, taps, shift, sections, volume, drumsVolume }
//   duration     segundos
//   hasDrums     ¿tiene la batería original en un archivo aparte?
//   isSplit      ¿la ha separado la app? Entonces el archivo de la canción todavía la lleva dentro
//   taps, shift  el pulso marcado (ver pulse.js)
//   sections     dónde cambia de parte: [{ time: segundos, part: id de PARTS }]
//   volume, drumsVolume  de 0 a 1
// El audio va aparte (ver songs.js), y el ritmo que se toca encima, en cada perfil.
import { BEATS_PER_BAR } from './notes.js';
import { MIN_TAPS, songPulse } from './pulse.js';
import { MAX_NAME } from './rhythm.js';

export const MAX_MINUTES = 15;
// Las partes de una canción. Cada una lleva su ritmo, y hasta la primera marca se toca la estrofa.
export const PARTS = [
  { id: 'verse', color: '#5fd0e0' },
  { id: 'chorus', color: '#ffe07a' },
  { id: 'bridge', color: '#b79bff' },
];
const FIRST_PART = PARTS[0].id;
const MAX_SECTIONS = 60;
export const partColor = (id) => PARTS.find((part) => part.id === id).color;

export const DEFAULT_VOLUMES = { volume: 0.8, drumsVolume: 0.2 };

const isSeconds = (value) => Number.isFinite(value) && value >= 0 && value <= MAX_MINUTES * 60;
const isSection = (value) => isSeconds(value?.time) && PARTS.some(({ id }) => id === value.part);
const isVolume = (value) => value >= 0 && value <= 1;

// Se queda con una canción guardada si está bien, o devuelve null
export function restoreSong(data) {
  const { id, name, duration, hasDrums, isSplit, taps, shift } = data ?? {};
  if (!/^cancion-[a-z0-9]+$/.test(id) || typeof name !== 'string' || !isSeconds(duration)) return null;
  if (!Array.isArray(taps) || taps.length < MIN_TAPS || !taps.every(isSeconds)) return null;
  if (taps.some((time, i) => i > 0 && time <= taps[i - 1])) return null;
  const { sections, volume, drumsVolume } = data;
  return {
    id,
    name: name.slice(0, MAX_NAME),
    duration,
    hasDrums: hasDrums === true,
    isSplit: hasDrums === true && isSplit === true,
    taps,
    shift: [0, 1, 2, 3].includes(shift) ? shift : 0,
    sections: Array.isArray(sections) ? sections.filter(isSection).slice(0, MAX_SECTIONS) : [],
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

/* ---------- Partes ---------- */

// El compás más cercano a un segundo de la canción
export const nearestBar = (pulse, time) =>
  Math.max(0, Math.round(pulse.beatAt(time - pulse.start) / BEATS_PER_BAR));

// Marca que ahí empieza una parte, en el 1 más cercano. Sustituye a la que hubiera en ese compás.
export function addSection(sections, pulse, time, part) {
  const bar = nearestBar(pulse, time);
  const start = Math.max(0, pulse.start + pulse.timeAt(bar * BEATS_PER_BAR));
  const others = sections.filter((section) => nearestBar(pulse, section.time) !== bar);
  return [...others, { time: start, part }].sort((a, b) => a.time - b.time).slice(0, MAX_SECTIONS);
}

// Las partes de toda la canción: [{ bar: compás en el que empieza, part }]. La primera empieza en el 0.
export function sectionBars(sections, pulse) {
  const starts = new Map([[0, FIRST_PART]]);
  for (const { time, part } of sections) starts.set(nearestBar(pulse, time), part);
  return [...starts].map(([bar, part]) => ({ bar, part })).sort((a, b) => a.bar - b.bar);
}

/* ---------- La lección ---------- */

// Una canción se toca como una lección más, con el ritmo de otra en cada parte.
// rhythmOf(parte) devuelve la lección de la que se toma.
export function toLesson(song, rhythmOf) {
  const pulse = pulseFor(song);
  const barCount = Math.max(1, Math.floor(pulse.beatAt(song.duration - pulse.start) / BEATS_PER_BAR));
  const sections = sectionBars(song.sections, pulse).filter(({ bar }) => bar < barCount);
  const parts = PARTS.map(({ id }) => id).filter((id) => sections.some(({ part }) => part === id));
  const rhythms = Object.fromEntries(parts.map((part) => [part, rhythmOf(part)]));
  return {
    id: song.id,
    kind: 'song',
    name: song.name,
    song,
    rhythms, // { parte: la lección cuyo ritmo se toca }
    sections: parts.length > 1 ? sections : [],
    bars: sections.flatMap(({ bar, part }, i) => {
      const { bars } = rhythms[part];
      // Cada parte empieza el ritmo desde su primer compás
      return Array.from(
        { length: (sections[i + 1]?.bar ?? barCount) - bar },
        (_, n) => bars[n % bars.length],
      );
    }),
    count: parts.length > 1 ? '' : rhythms[parts[0]].count,
    pulse,
    bpm: Math.round(60 / pulse.beat),
    barCount,
  };
}
