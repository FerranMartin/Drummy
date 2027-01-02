// Busca el pulso de una canción en su sonido, para no tener que marcarlo a mano.
//
// 1. Mide cuánto sonido nuevo aparece en cada momento: ahí están los golpes.
// 2. Busca cada cuánto se repiten: eso da varios tempos posibles, como el bueno y su doble.
// 3. Con cada uno, busca los tiempos que mejor pasan por los golpes sin salirse del tempo.
// 4. Se queda con el que más se parece a un pulso, y decide cuál de cada cuatro tiempos es el 1.
//
// Los pesos de 4 están aprendidos de 313 fragmentos de canciones con el pulso anotado a mano
// (GTZAN, con las anotaciones de github.com/TempoBeatDownbeat/gtzan_tempo_beat).
import { BEATS_PER_BAR } from './notes.js';
import { createFft } from './fft.js';
import { MIN_TAPS } from './pulse.js';

const RATE = 22050; // con menos detalle va el doble de rápido y basta
const SIZE = 1024;
const HOP = 256;
const FPS = RATE / HOP; // mediciones por segundo
const LATE = 0.01; // segundos: el golpe se nota justo antes de que se oiga del todo
const BAND_EDGES = Array.from({ length: 25 }, (_, i) => 40 * (9000 / 40) ** (i / 24)); // Hz, de grave a agudo
const ALL = [0, 24];
const LOW = [0, 6]; // el bombo
const MID = [8, 17]; // la caja
const HIGH = [17, 24]; // los platos
const NOTES = [6, 16]; // los acordes y las melodías

/* ---------- 1. Los golpes ---------- */

function toMono(channels, sampleRate) {
  const step = Math.round(sampleRate / RATE);
  const mono = new Float32Array(Math.floor(channels[0].length / step));
  for (let i = 0; i < mono.length; i++) {
    let sum = 0;
    for (const samples of channels) for (let j = 0; j < step; j++) sum += samples[i * step + j];
    mono[i] = sum;
  }
  // Todas las canciones, igual de fuertes
  const size = Math.sqrt(mono.reduce((sum, value) => sum + value * value, 0) / mono.length);
  return size > 0 ? mono.map((value) => (0.1 * value) / size) : null;
}

// La fuerza de cada banda de frecuencias en cada momento, en escala logarítmica: [momento][banda]
function measureBands(mono) {
  const { order, transform } = createFft(SIZE);
  const window = Float64Array.from(
    { length: SIZE },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE),
  );
  const edges = BAND_EDGES.map((hz) => Math.round((hz * SIZE) / RATE));
  const re = new Float64Array(SIZE);
  const im = new Float64Array(SIZE);
  const frames = Math.floor(mono.length / HOP);
  const bands = [];
  for (let frame = 0; frame < frames; frame++) {
    const start = frame * HOP - SIZE / 2;
    for (let i = 0; i < SIZE; i++) re[order[i]] = (mono[start + i] ?? 0) * window[i];
    im.fill(0);
    transform(re, im);
    const row = new Float32Array(edges.length - 1);
    for (let band = 0; band < row.length; band++) {
      const from = Math.max(1, edges[band]);
      const to = Math.max(from + 1, edges[band + 1]);
      let sum = 0;
      for (let bin = from; bin < to; bin++) sum += Math.hypot(re[bin], im[bin]);
      row[band] = Math.log1p((20 * sum) / (to - from));
    }
    bands.push(row);
  }
  return bands;
}

// Cuánto sube el sonido entre las bandas `from` y `to`, sin contar lo que es habitual ahí
function onsets(bands, [from, to]) {
  const rise = new Float32Array(bands.length);
  for (let i = 2; i < bands.length; i++) {
    for (let band = from; band < to; band++) rise[i] += Math.max(0, bands[i][band] - bands[i - 2][band]);
  }
  const around = average(rise, Math.round(FPS * 0.4));
  const result = rise.map((value, i) => Math.max(0, value - around[i]));
  const size = Math.sqrt(result.reduce((sum, value) => sum + value * value, 0) / result.length) || 1;
  return result.map((value) => value / size);
}

// La media de lo que hay alrededor de cada punto
function average(values, radius) {
  const sums = new Float64Array(values.length + 1);
  values.forEach((value, i) => (sums[i + 1] = sums[i] + value));
  return values.map((_, i) => {
    const [from, to] = [Math.max(0, i - radius), Math.min(values.length, i + radius + 1)];
    return (sums[to] - sums[from]) / (to - from);
  });
}

/* ---------- 2. Los tempos posibles ---------- */

const [MIN_BPM, MAX_BPM] = [50, 210];

// Cuánto se parecen los golpes a ellos mismos `lag` momentos después, de 0 a 1
function similarity(flux, longest) {
  const values = Float64Array.from({ length: longest }, (_, lag) => {
    let sum = 0;
    for (let i = lag; i < flux.length; i++) sum += flux[i] * flux[i - lag];
    return sum / flux.length;
  });
  return values.map((value) => value / values[0]);
}

// El valor entre dos posiciones de una lista
function valueAt(values, x) {
  const i = Math.floor(x);
  const [a, b] = [values[i] ?? 0, values[i + 1] ?? 0];
  return a + (x - i) * (b - a);
}

// Cuánto dura un tiempo, en momentos, en cada uno de los tempos posibles
function possiblePeriods(similar) {
  const options = [];
  for (let bpm = MIN_BPM; bpm <= MAX_BPM; bpm *= 1.01) {
    const period = (60 * FPS) / bpm;
    const [one, two, three, four] = [1, 2, 3, 4].map((n) => valueAt(similar, n * period));
    options.push({ period, fit: one + two + three / 2 + four });
  }
  const peaks = options
    .filter(({ fit }, i) => fit >= (options[i - 1]?.fit ?? 0) && fit > (options[i + 1]?.fit ?? 0))
    .sort((a, b) => b.fit - a.fit)
    .map(({ period }) => period);
  const periods = [];
  for (const period of [...peaks.slice(0, 5), ...peaks.slice(0, 2).flatMap((best) => [best / 2, best * 2])]) {
    const bpm = (60 * FPS) / period;
    const isNew = periods.every((other) => Math.abs(Math.log2(other / period)) > 0.03);
    if (isNew && bpm >= MIN_BPM && bpm <= MAX_BPM) periods.push(period);
  }
  return periods;
}

/* ---------- 3. Los tiempos ---------- */

const TIGHTNESS = 300; // cuánto cuesta apartarse del tempo: con poco, se pasa al contratiempo

// Para cada momento, el mejor camino que acaba en él. Después se sigue hacia atrás desde el final.
function trackBeats(flux, period) {
  const strength = average(flux, 1);
  const total = new Float64Array(flux.length);
  const previous = new Int32Array(flux.length).fill(-1);
  const [near, far] = [Math.round(period / 1.5), Math.round(period * 1.5)];
  const cost = Float64Array.from({ length: far + 1 }, (_, gap) => TIGHTNESS * Math.log(gap / period) ** 2);
  for (let i = 0; i < flux.length; i++) {
    let best = 0;
    for (let gap = near; gap <= far && gap <= i; gap++) {
      const score = total[i - gap] - cost[gap];
      if (score > best) {
        best = score;
        previous[i] = i - gap;
      }
    }
    total[i] = strength[i] + best;
  }

  let last = Math.max(0, flux.length - far);
  for (let i = last; i < flux.length; i++) if (total[i] > total[last]) last = i;
  const beats = [];
  for (let i = last; i >= 0; i = previous[i]) beats.push(i);
  return beats.reverse();
}

const halfway = (beats) => beats.slice(1).map((beat, i) => (beat + beats[i]) / 2);

/* ---------- 4. Elegir ---------- */

const mean = (values) => values.reduce((sum, value) => sum + value, 0) / (values.length || 1);
const weigh = (values, weights) => values.reduce((sum, value, i) => sum + value * weights[i], 0);

// La fuerza del golpe que hay en un momento, o casi
function hitAt(flux, moment) {
  const i = Math.round(moment);
  return Math.sqrt(Math.max(...flux.subarray(Math.max(0, i - 2), i + 3), 0));
}

// En el mismo orden que describePulse
// prettier-ignore
const PULSE_WEIGHTS = [
  1.94, -0.243, // bombo: en los tiempos y entre medias
  3.41, -0.348, // caja
  2.93, 0.549, // platos
  1.9, 1.11, 1.52, // alternancia: bombo, caja y los dos a la vez
  0.686, 3.42, -0.75, 1.81, 3.87, // se repite cada medio tiempo, y cada 1, 2, 3 y 4
  2.12, -2.97, // tempo
];

// En qué se nota que unos tiempos son el pulso: golpes en ellos y no entre medias, bombo y caja
// que se alternan, y un tempo de los habituales
export function describePulse(beats, { low, mid, high, similar }) {
  const between = halfway(beats);
  const period = (beats.at(-1) - beats[0]) / (beats.length - 1);
  const alternation = (flux) => {
    const [even, odd] = [0, 1].map((side) =>
      mean(beats.filter((_, i) => i % 2 === side).map((beat) => hitAt(flux, beat))),
    );
    return even - odd;
  };
  const [lowSwing, midSwing] = [alternation(low), alternation(mid)];
  const octave = Math.log2((60 * FPS) / period / 110);
  return [
    ...[low, mid, high].flatMap((flux) =>
      [beats, between].map((moments) => mean(moments.map((moment) => hitAt(flux, moment)))),
    ),
    Math.abs(lowSwing),
    Math.abs(midSwing),
    -lowSwing * midSwing,
    ...[0.5, 1, 2, 3, 4].map((n) => valueAt(similar, n * period)),
    octave,
    octave * octave,
  ];
}

// Bombo, bombo a medio tiempo, caja, platos y cambio de acorde (ver describeBar)
// prettier-ignore
const ONE_WEIGHTS = [
  1.56, -1.31, -0.715, -2.37, 5.23, // en el 1
  -0.485, 0.0743, -0.411, -0.956, -2.09, // en el 2
  0.845, -0.132, -1.15, -1.54, -2.61, // en el 3
];

// Lo que pasa de media en cada uno de los cuatro tiempos del compás: [tiempo][dato]
export function describeBar(beats, { bands, low, mid, high }) {
  const notesBetween = (from, to) => {
    const sums = new Float64Array(NOTES[1] - NOTES[0]);
    for (let i = from; i < to; i++) sums.forEach((_, j) => (sums[j] += bands[i][NOTES[0] + j] / (to - from)));
    return sums;
  };
  const spans = beats.slice(1).map((beat, i) => notesBetween(beats[i], beat));
  const rows = spans.map((notes, i) => [
    hitAt(low, beats[i]),
    hitAt(low, (beats[i] + beats[i + 1]) / 2),
    hitAt(mid, beats[i]),
    hitAt(high, beats[i]),
    // Los acordes suelen cambiar en el 1
    i ? mean([...notes].map((value, j) => Math.abs(value - spans[i - 1][j]))) : 0,
  ]);
  return Array.from({ length: BEATS_PER_BAR }, (_, n) => {
    const same = rows.filter((_, i) => i % BEATS_PER_BAR === n);
    return rows[0].map((_, column) => mean(same.map((row) => row[column])));
  });
}

// Cuántos tiempos después del primero cae el 1
function findOne(bar) {
  const scores = bar.map((_, one) =>
    weigh(
      [0, 1, 2].flatMap((n) => bar[(one + n) % BEATS_PER_BAR]),
      ONE_WEIGHTS,
    ),
  );
  return scores.indexOf(Math.max(...scores));
}

// Todo lo que se puede probar: { sound, candidates: [momentos de cada tiempo] }
export function listenTo(channels, sampleRate) {
  const mono = toMono(channels, sampleRate);
  if (!mono) return null;
  const bands = measureBands(mono);
  const flux = onsets(bands, ALL);
  const similar = similarity(flux, Math.ceil((4.1 * 60 * FPS) / MIN_BPM));
  const sound = {
    bands,
    similar,
    low: onsets(bands, LOW),
    mid: onsets(bands, MID),
    high: onsets(bands, HIGH),
  };
  const candidates = possiblePeriods(similar)
    .map((period) => trackBeats(flux, period))
    .flatMap((beats) => [beats, halfway(beats).map(Math.round)])
    .filter((beats) => beats.length > MIN_TAPS);
  return { sound, candidates };
}

export const toSeconds = (beats) => beats.map((i) => Math.round(1000 * (i / FPS + LATE)) / 1000);

// Devuelve { taps, shift }, como si lo hubiera marcado el usuario (ver pulse.js), o null si no hay pulso
export function detectPulse(channels, sampleRate) {
  const { sound, candidates } = listenTo(channels, sampleRate) ?? { candidates: [] };
  let best = { score: -Infinity, beats: null };
  for (const beats of candidates) {
    const score = weigh(describePulse(beats, sound), PULSE_WEIGHTS);
    if (score > best.score) best = { score, beats };
  }
  if (!best.beats) return null;
  return { taps: toSeconds(best.beats), shift: findOne(describeBar(best.beats, sound)) };
}
