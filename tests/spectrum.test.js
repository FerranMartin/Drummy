import { expect, test } from 'vitest';
import { BINS, FFT_SIZE, HOP, toSamples, toSpectrum } from '../src/core/spectrum.js';

const frames = 12;
const length = (frames - 1) * HOP;
const tone = (bin) => Float32Array.from({ length }, (_, i) => Math.cos((2 * Math.PI * bin * i) / FFT_SIZE));

test('un tono sale en su frecuencia', () => {
  const spectrum = new Float32Array(2 * BINS * frames);
  toSpectrum(tone(100), frames, spectrum, 0);
  const column = Array.from({ length: BINS }, (_, bin) => Math.abs(spectrum[bin * frames + 5]));
  expect(column.indexOf(Math.max(...column))).toBe(100);
  expect(column[100]).toBeCloseTo(Math.sqrt(FFT_SIZE) / 2, 2);
});

test('ir y volver deja el sonido igual', () => {
  const samples = Float32Array.from({ length }, (_, i) => Math.sin(i * i * 0.0001) * 0.7 + Math.cos(i) * 0.2);
  const spectrum = new Float32Array(3 + 2 * BINS * frames);
  toSpectrum(samples, frames, spectrum, 3);
  const back = toSamples(spectrum, 3, frames, length);
  expect(Math.max(...back.map((value, i) => Math.abs(value - samples[i])))).toBeLessThan(1e-5);
});
