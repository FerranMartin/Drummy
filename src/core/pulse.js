// El pulso: a qué segundo cae cada tiempo, y al revés. El tiempo 0 es el primer 1.
//
// Un pulso es { beat, timeAt(tiempo), beatAt(segundos) }, y `beat` es lo que dura un tiempo
// de media. En una lección es constante. En una canción sale de lo que ha marcado el usuario,
// y puede variar: casi nadie graba con metrónomo.
import { median } from './scoring.js';

export const MIN_TAPS = 8; // con menos no se sabe el tempo

export function steadyPulse(bpm) {
  const beat = 60 / bpm;
  return { beat, timeAt: (n) => n * beat, beatAt: (time) => time / beat };
}

// taps: segundos de la canción en los que se ha marcado el pulso, en orden. Pueden faltar trozos.
// shift: cuántos tiempos después de la primera marca está el 1 (de 0 a 3).
// El resultado lleva además `start`: el segundo de la canción en el que cae ese 1.
export function songPulse(taps, shift = 0) {
  const curve = smoothCurve(numberTaps(taps));
  const start = curve.timeAt(shift);
  return {
    beat: curve.beat,
    start,
    timeAt: (n) => curve.timeAt(n + shift) - start,
    beatAt: (time) => curve.beatAt(time + start) - shift,
  };
}

// Cuando el pulso va a la mitad de la canción, o al doble. El 1 se queda donde está.
// Devuelven { taps, shift }.
export const doublePulse = (taps, shift) => ({
  taps: taps.flatMap((time, i) => (i ? [(taps[i - 1] + time) / 2, time] : [time])),
  shift: (2 * shift) % 4,
});

export function halvePulse(taps, shift) {
  const kept = numberTaps(taps).filter(([beat]) => (beat - shift) % 2 === 0);
  const ahead = (shift - kept[0][0]) / 2; // del primero que queda hasta el 1
  return { taps: kept.map(([, time]) => time), shift: ((ahead % 4) + 4) % 4 };
}

// Une lo que ya estaba marcado con una tanda nueva, que manda en su trozo
export function mergeTaps(taps, fresh) {
  const margin = median(gapsOf(fresh)) / 2;
  const outside = taps.filter((time) => time < fresh[0] - margin || time > fresh.at(-1) + margin);
  return [...outside, ...fresh].sort((a, b) => a - b);
}

const gapsOf = (times) => times.slice(1).map((time, i) => time - times[i]);

/* ---------- De las marcas a una curva ---------- */

// Le pone a cada marca su número de tiempo: [[tiempo, segundos], ...].
// Se puede saltar alguno, o un trozo entero, y seguir más adelante.
function numberTaps(taps) {
  const firstGap = median(gapsOf(taps.slice(0, MIN_TAPS)));
  const points = [[0, taps[0]]];
  for (const time of taps.slice(1)) {
    const [lastBeat, lastTime] = points.at(-1);
    const recent = points.slice(-32);
    const line = recent.length >= 4 ? fitLine(recent) : { at: () => lastTime, slope: firstGap };
    const beat = lastBeat + Math.round((time - line.at(lastBeat)) / line.slope);
    if (beat > lastBeat) points.push([beat, time]); // si no, es un golpe doble
  }
  return points;
}

// La recta que mejor pasa por los puntos
function fitLine(points) {
  const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const beat = mean(points.map(([x]) => x));
  const time = mean(points.map(([, y]) => y));
  const spread = points.reduce((sum, [x]) => sum + (x - beat) ** 2, 0);
  const slope = points.reduce((sum, [x, y]) => sum + (x - beat) * (y - time), 0) / spread;
  return { slope, at: (n) => time + (n - beat) * slope };
}

const ANCHOR_EVERY = 4; // tiempos entre puntos de la curva
const NEAR = 8; // tiempos a cada lado que se promedian: nadie marca clavado
const STEADY = 0.025; // si nunca se aparta más que esto (en segundos), el tempo es fijo

function smoothCurve(points) {
  const whole = fitLine(points);
  const anchors = [];
  let isSteady = true;
  for (let n = 0; n <= points.at(-1)[0]; n += ANCHOR_EVERY) {
    const near = points.filter(([beat]) => Math.abs(beat - n) <= NEAR);
    if (near.length < 6) continue;
    const time = fitLine(near).at(n);
    anchors.push([n, time]);
    // En los extremos hay menos marcas y el dato es peor: no sirve para decidir esto
    if (near.length > NEAR * 1.5 && Math.abs(time - whole.at(n)) > STEADY) isSteady = false;
  }
  if (isSteady || anchors.length < 2) {
    return {
      beat: whole.slope,
      timeAt: whole.at,
      beatAt: (time) => (time - whole.at(0)) / whole.slope,
    };
  }

  // Fuera de lo marcado se sigue al tempo del principio o del final
  const far = 1000;
  const [first, last] = [anchors[0], anchors.at(-1)];
  anchors.unshift([first[0] - far, first[1] - far * fitLine(points.slice(0, 32)).slope]);
  anchors.push([last[0] + far, last[1] + far * fitLine(points.slice(-32)).slope]);
  return {
    beat: whole.slope,
    timeAt: (n) => interpolate(anchors, n, 0, 1),
    beatAt: (time) => interpolate(anchors, time, 1, 0),
  };
}

// Busca `value` en la columna `from` de los puntos y devuelve lo que le toca en la columna `to`
function interpolate(points, value, from, to) {
  let i = points.findIndex((point) => point[from] > value);
  if (i === -1) i = points.length - 1;
  if (i === 0) i = 1;
  const [a, b] = [points[i - 1], points[i]];
  return a[to] + ((value - a[from]) / (b[from] - a[from])) * (b[to] - a[to]);
}
