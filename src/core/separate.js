// Saca la batería de una canción con un modelo que separa instrumentos (SCNet).
// El modelo solo oye trozos de 11 segundos: aquí se corta la canción, se funden los trozos y se
// pasa de sonido a frecuencias y al revés (ver spectrum.js).
import { BINS, HOP, toSamples, toSpectrum } from './spectrum.js';

export const SAMPLE_RATE = 44100; // el único que entiende el modelo
export const FRAMES = 476;
export const SHAPE = [1, 4, BINS, FRAMES]; // izquierda y derecha, cada una con parte real e imaginaria

const PADDED = (FRAMES - 1) * HOP;
export const SEGMENT = 485100; // muestras: 11 segundos
const STEP = SEGMENT / 2; // cada momento se oye en dos trozos: con más, tarda más y casi no se nota
const FADE = SEGMENT / 10;

// El modelo espera oír todas las canciones igual de fuertes
function loudness([left, right]) {
  let sum = 0;
  let squares = 0;
  for (let i = 0; i < left.length; i++) {
    const value = (left[i] + right[i]) / 2;
    sum += value;
    squares += value * value;
  }
  const mean = sum / left.length;
  return { mean, deviation: Math.sqrt(Math.max(0, squares / left.length - mean * mean)) + 1e-8 };
}

// Cuánto cuenta la muestra `i` de un trozo: entra y sale poco a poco, menos en las puntas de la canción
function weight(i, isFirst, isLast) {
  const fadeIn = isFirst ? 1 : (i + 1) / FADE;
  const fadeOut = isLast ? 1 : (SEGMENT - i) / FADE;
  return Math.min(1, fadeIn, fadeOut);
}

// channels: [izquierda, derecha], a SAMPLE_RATE. runModel recibe un espectro con la forma SHAPE y
// devuelve los de todos los instrumentos seguidos; la batería es el primero.
// Devuelve la batería: [izquierda, derecha].
export async function separateDrums(channels, runModel, onProgress = () => {}) {
  const { length } = channels[0];
  const { mean, deviation } = loudness(channels);
  const count = Math.max(1, Math.ceil((length - SEGMENT) / STEP) + 1);
  const drums = channels.map(() => new Float32Array(length));
  const weights = new Float32Array(length);

  for (let n = 0; n < count; n++) {
    onProgress(n / count);
    const start = n * STEP;
    const size = Math.min(SEGMENT, length - start);
    const spectrum = new Float32Array(4 * BINS * FRAMES);
    channels.forEach((samples, side) => {
      const part = new Float32Array(PADDED);
      for (let i = 0; i < size; i++) part[i] = (samples[start + i] - mean) / deviation;
      toSpectrum(part, FRAMES, spectrum, side * 2 * BINS * FRAMES);
    });

    const result = await runModel(spectrum);
    drums.forEach((total, side) => {
      const part = toSamples(result, side * 2 * BINS * FRAMES, FRAMES, PADDED);
      for (let i = 0; i < size; i++) {
        total[start + i] += part[i] * deviation * weight(i, n === 0, n === count - 1);
      }
    });
    for (let i = 0; i < size; i++) weights[start + i] += weight(i, n === 0, n === count - 1);
  }

  for (const total of drums) for (let i = 0; i < length; i++) total[i] /= weights[i];
  onProgress(1);
  return drums;
}
