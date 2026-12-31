import { expect, test } from 'vitest';
import { SAMPLE_RATE, SHAPE, separateDrums } from '../src/core/separate.js';
import { encodeWav } from '../src/core/wav.js';

// Un modelo de mentira: cuatro instrumentos, y la batería es una parte de lo que oye
const fakeModel = (share) => async (spectrum) => {
  expect(spectrum).toHaveLength(SHAPE.reduce((a, b) => a * b));
  const result = new Float32Array(4 * spectrum.length);
  spectrum.forEach((value, i) => (result[i] = value * share));
  return result;
};
const song = (seconds) =>
  [0.3, 0.2].map((volume) =>
    Float32Array.from(
      { length: seconds * SAMPLE_RATE },
      (_, i) => volume * Math.sin(i * 0.05 + i * i * 1e-8),
    ),
  );
const difference = (a, b) => a.reduce((worst, value, i) => Math.max(worst, Math.abs(value - b[i])), 0);

test.each([3, 25])('los trozos de una canción de %i s encajan sin que se note', async (seconds) => {
  const channels = song(seconds);
  const progress = [];
  const drums = await separateDrums(channels, fakeModel(0.5), (value) => progress.push(value));
  drums.forEach((samples, side) => {
    expect(samples).toHaveLength(channels[side].length);
    expect(
      difference(
        samples,
        channels[side].map((value) => value / 2),
      ),
    ).toBeLessThan(1e-4);
  });
  expect(progress[0]).toBe(0);
  expect(progress.at(-1)).toBe(1);
  expect(progress).toEqual(progress.toSorted((a, b) => a - b));
});

test('una canción en silencio no se rompe', async () => {
  const silence = [new Float32Array(1000), new Float32Array(1000)];
  const [left] = await separateDrums(silence, fakeModel(1));
  expect(difference(left, silence[0])).toBeLessThan(1e-6);
});

test('el WAV lleva su cabecera y las muestras, sin pasarse de volumen', () => {
  const view = new DataView(encodeWav([Float32Array.of(0, 2), Float32Array.of(-0.5, 0)], SAMPLE_RATE));
  expect(view.byteLength).toBe(44 + 8);
  expect(view.getUint32(24, true)).toBe(SAMPLE_RATE);
  expect([44, 46, 48, 50].map((at) => view.getInt16(at, true))).toEqual([0, -16383, 32767, 0]);
});
