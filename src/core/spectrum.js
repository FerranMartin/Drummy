// Del sonido a sus frecuencias y al revés, como las quiere el modelo que separa la batería
// (el de SCNet: ventanas de 4096 muestras cada 1024, sin suavizar y con los bordes reflejados).
import { createFft } from './fft.js';

export const FFT_SIZE = 4096;
export const HOP = 1024;
export const BINS = FFT_SIZE / 2 + 1;

const SCALE = 1 / Math.sqrt(FFT_SIZE);

const { order, transform } = createFft(FFT_SIZE);
const re = new Float64Array(FFT_SIZE);
const im = new Float64Array(FFT_SIZE);

// Escribe en `out`, a partir de `offset`, las partes real e imaginaria: [BINS x frames] cada una
export function toSpectrum(samples, frames, out, offset) {
  const last = samples.length - 1;
  const size = BINS * frames;
  for (let frame = 0; frame < frames; frame++) {
    const start = frame * HOP - FFT_SIZE / 2;
    for (let i = 0; i < FFT_SIZE; i++) {
      let at = Math.abs(start + i);
      if (at > last) at = 2 * last - at;
      re[order[i]] = samples[at];
    }
    im.fill(0);
    transform(re, im);
    for (let bin = 0; bin < BINS; bin++) {
      out[offset + bin * frames + frame] = re[bin] * SCALE;
      out[offset + size + bin * frames + frame] = im[bin] * SCALE;
    }
  }
}

// Lo contrario: devuelve `length` muestras
export function toSamples(spectrum, offset, frames, length) {
  const size = BINS * frames;
  const total = new Float32Array(length);
  const overlap = new Uint8Array(length);
  for (let frame = 0; frame < frames; frame++) {
    for (let bin = 0; bin < BINS; bin++) {
      const x = spectrum[offset + bin * frames + frame];
      const y = bin === 0 || bin === BINS - 1 ? 0 : spectrum[offset + size + bin * frames + frame];
      // Al revés es la misma transformada con la parte imaginaria cambiada de signo
      re[order[bin]] = x;
      im[order[bin]] = -y;
      if (bin > 0 && bin < BINS - 1) {
        re[order[FFT_SIZE - bin]] = x;
        im[order[FFT_SIZE - bin]] = y;
      }
    }
    transform(re, im);
    const start = frame * HOP - FFT_SIZE / 2;
    for (let i = Math.max(0, -start); i < FFT_SIZE && start + i < length; i++) {
      total[start + i] += re[i] * SCALE;
      overlap[start + i]++;
    }
  }
  for (let i = 0; i < length; i++) if (overlap[i]) total[i] /= overlap[i];
  return total;
}
