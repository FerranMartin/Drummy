// De lo que oye el modelo (ver audio/transcriber.worker.js) a los compases que se tocan.
//
// Los golpes de una canción se guardan en milisegundos, por grupos: { kick: [1250, 2250…], … }.
// Así valen aunque después se corrija el pulso: los compases se calculan cada vez.
import { BEATS_PER_BAR } from './notes.js';
import { SIXTEENTHS, TRIPLETS } from './pattern.js';
import { PIECES } from './pieces.js';

// Lo que distingue el modelo, en el orden en que lo devuelve, y cuánta seguridad se le pide
export const GROUPS = [
  { id: 'kick', threshold: 0.22 },
  { id: 'snare', threshold: 0.24 },
  { id: 'toms', threshold: 0.5 },
  { id: 'hihat', threshold: 0.22 },
  { id: 'cymbals', threshold: 0.3 },
];
const FPS = 100; // momentos por segundo
const MIN_HITS = 16; // con menos, es que no hay batería

/* ---------- Escuchar ---------- */

const HOP = 441; // muestras por momento, a 44100 Hz
const CHUNK = 30 * FPS; // va por trozos, para no llenar la memoria…
const MARGIN = 3 * FPS; // …que se solapan, porque en los bordes oye peor

// Pasa la canción por el modelo. channels: a 44100 Hz. Devuelve la actividad (ver findHits).
export async function listen(channels, runModel, onProgress = () => {}) {
  const mono = Float32Array.from(
    channels[0],
    (_, i) => channels.reduce((sum, samples) => sum + samples[i], 0) / channels.length,
  );
  const total = Math.ceil(mono.length / HOP);
  const activity = new Float32Array(total * GROUPS.length);
  for (let start = 0; start < total; start += CHUNK) {
    const from = Math.max(0, start - MARGIN);
    const to = Math.min(total, start + CHUNK + MARGIN);
    const heard = await runModel(mono.slice(from * HOP, to * HOP));
    const end = Math.min(total, start + CHUNK);
    activity.set(
      heard.subarray((start - from) * GROUPS.length, (end - from) * GROUPS.length),
      start * GROUPS.length,
    );
    onProgress(end / total);
  }
  return activity;
}

/* ---------- Los golpes ---------- */

// Devuelve null si no hay batería.
// activity: la seguridad de cada grupo en cada momento, seguidas: [momento 0 grupo 0, momento 0 grupo 1…]
export function findHits(activity) {
  const hits = Object.fromEntries(
    GROUPS.map(({ id, threshold }, group) => {
      const values = Float32Array.from(
        { length: activity.length / GROUPS.length },
        (_, i) => activity[i * GROUPS.length + group],
      );
      return [id, findPeaks(values, threshold).map((i) => (i * 1000) / FPS)];
    }),
  );
  return Object.values(hits).flat().length < MIN_HITS ? null : hits;
}

// Los momentos que destacan sobre los de alrededor
function findPeaks(values, threshold) {
  const peaks = [];
  for (let i = 0; i < values.length; i++) {
    if (values[i] < threshold) continue;
    if (values[i] < Math.max(...values.subarray(Math.max(0, i - 2), i + 2))) continue;
    const around = values.subarray(Math.max(0, i - 10), i + 2);
    const usual = around.reduce((sum, value) => sum + value, 0) / around.length;
    if (values[i] < usual + threshold) continue;
    if (i - (peaks.at(-1) ?? -Infinity) > 2) peaks.push(i);
  }
  return peaks;
}

// ¿Son golpes guardados por esta app? Protege de datos rotos.
export const areHits = (hits) =>
  Boolean(hits) &&
  typeof hits === 'object' &&
  GROUPS.every(
    ({ id }) =>
      Array.isArray(hits[id]) &&
      hits[id].every((time, i) => Number.isFinite(time) && time >= 0 && (i === 0 || time > hits[id][i - 1])),
  );

/* ---------- Los compases ---------- */

// Los compases de toda la canción, tal como suenan
export function toBars(hits, pulse, barCount) {
  const beatsOf = Object.fromEntries(
    GROUPS.map(({ id }) => [id, hits[id].map((ms) => pulse.beatAt(ms / 1000 - pulse.start))]),
  );
  const all = Object.values(beatsOf).flat();
  const perBeat = divisionOf(all);
  const late = lateness(all, perBeat);
  const stepCount = barCount * BEATS_PER_BAR * perBeat;
  const stepsOf = (id) => {
    const steps = beatsOf[id].map((beat) => Math.round((beat - late) * perBeat));
    return [...new Set(steps)].filter((step) => step >= 0 && step < stepCount);
  };

  const pieces = {
    bombo: stepsOf('kick'),
    caja: stepsOf('snare'),
    charles: stepsOf('hihat'),
    ...splitCymbals(stepsOf('cymbals'), perBeat),
    ...splitToms(stepsOf('toms'), perBeat),
  };
  limitHands(pieces);
  const perBar = perBeat * BEATS_PER_BAR;
  const bars = Array.from({ length: barCount }, () => ({}));
  for (const [piece, steps] of Object.entries(pieces)) {
    for (const step of steps) {
      const bar = bars[Math.floor(step / perBar)];
      bar[piece] ??= Array(perBar).fill('.');
      bar[piece][step % perBar] = 'x';
    }
  }
  return bars.map((bar) =>
    Object.fromEntries(Object.entries(bar).map(([piece, row]) => [piece, row.join('')])),
  );
}

// ¿Divide cada tiempo en 4 o en 3? Lo dicen los golpes que no caen en el tiempo.
function divisionOf(beats) {
  const distance = (beat, parts) => Math.abs(beat * parts - Math.round(beat * parts)) / parts;
  const between = beats.filter((beat) => distance(beat, 1) > 0.12);
  const inThrees = between.filter((beat) => distance(beat, 3) < distance(beat, 4)).length;
  return (inThrees > between.length * 0.6 ? TRIPLETS : SIXTEENTHS) / BEATS_PER_BAR;
}

// Cuánto se retrasan los golpes respecto al pulso, en tiempos: el que se marca a mano nunca es exacto
function lateness(beats, perBeat) {
  const limit = 0.3 / perBeat;
  let best = { error: Infinity, late: 0 };
  for (let late = -limit; late <= limit; late += limit / 10) {
    const error = beats.reduce((sum, beat) => {
      const steps = (beat - late) * perBeat;
      return sum + Math.abs(steps - Math.round(steps));
    }, 0);
    if (error < best.error) best = { error, late };
  }
  return best.late;
}

// El modelo no distingue el crash del ride. Si se repite llevando el ritmo es el ride; si no, el crash.
function splitCymbals(steps, perBeat) {
  const isRide = (step) => steps.filter((other) => Math.abs(other - step) <= 4 * perBeat).length >= 7;
  return { ride: steps.filter(isRide), crash: steps.filter((step) => !isRide(step)) };
}

// Tampoco distingue los toms. En un adorno se suele bajar del agudo al grave; en un ritmo, va en el grave.
function splitToms(steps, perBeat) {
  const pieces = { tom1: [], tom2: [], base: [] };
  const runs = [];
  for (const step of steps) {
    if (step - (runs.at(-1)?.at(-1) ?? -Infinity) <= perBeat) runs.at(-1).push(step);
    else runs.push([step]);
  }
  for (const run of runs) {
    const isFill = run.at(-1) - run[0] < 2 * BEATS_PER_BAR * perBeat;
    run.forEach((step, i) => {
      const piece = isFill ? ['tom1', 'tom2', 'base'][Math.floor((3 * i) / run.length)] : 'base';
      pieces[piece].push(step);
    });
  }
  return pieces;
}

// Solo hay dos manos: si en un paso hacen falta más, sobra lo que menos se nota
const HAND_PIECES = ['caja', 'crash', 'base', 'tom2', 'tom1', 'ride', 'charles'];
function limitHands(pieces) {
  const used = new Map();
  for (const piece of HAND_PIECES) {
    pieces[piece] = pieces[piece].filter((step) => {
      const hands = (used.get(step) ?? 0) + 1;
      if (hands <= 2) used.set(step, hands);
      return hands <= 2;
    });
  }
}

/* ---------- El ritmo básico ---------- */

// Lo que más se repite en unos compases, sin adornos ni variaciones. Son dos compases,
// porque muchos ritmos se contestan de uno a otro; si salen iguales, uno.
export function typicalBars(bars) {
  const pair = [0, 1].map((side) => typicalBar(bars.filter((_, i) => i % 2 === side)));
  const isSame = JSON.stringify(pair[0]) === JSON.stringify(pair[1]);
  return bars.length < 8 || isSame ? [typicalBar(bars)] : pair;
}

// Solo con los golpes que están en más de la mitad de los compases con batería
function typicalBar(bars) {
  const playing = bars.filter((bar) => Object.keys(bar).length);
  const typical = {};
  for (const { id } of PIECES) {
    const rows = playing.flatMap((bar) => bar[id] ?? []);
    if (!rows.length) continue;
    const isUsual = (_, step) => rows.filter((row) => row[step] === 'x').length > playing.length / 2;
    const row = Array.from(rows[0], (mark, step) => (isUsual(mark, step) ? 'x' : '.')).join('');
    if (row.includes('x')) typical[id] = row;
  }
  return typical;
}
