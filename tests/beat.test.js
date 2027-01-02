import { describe, expect, test } from 'vitest';
import { detectPulse } from '../src/core/beat.js';
import { songPulse } from '../src/core/pulse.js';

const RATE = 22050;

// Una canción inventada: bombo en 1 y 3, caja en 2 y 4, charles en corcheas y un acorde por compás
function song({ seconds = 40, start = 0.7, beatAt = (n) => n * 0.5 }) {
  const samples = new Float32Array(seconds * RATE);
  let seed = 1;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const play = (time, length, sound) => {
    const first = Math.round((start + time) * RATE);
    for (let i = 0; i < length * RATE && first + i < samples.length; i++)
      samples[first + i] += sound(i / RATE);
  };
  const chords = [220, 262, 294, 196];
  for (let n = 0; start + beatAt(n) < seconds; n++) {
    const length = beatAt(n + 1) - beatAt(n);
    if (n % 2 === 0) play(beatAt(n), 0.15, (t) => Math.sin(2 * Math.PI * 60 * t) * Math.exp(-t * 25) * 0.8);
    else play(beatAt(n), 0.12, (t) => noise() * Math.exp(-t * 30) * 0.5);
    for (const half of [0, 0.5])
      play(beatAt(n) + half * length, 0.04, (t) => noise() * Math.exp(-t * 90) * 0.15);
    if (n % 4 === 0) {
      const hz = chords[(n / 4) % 4];
      play(
        beatAt(n),
        4 * length,
        (t) => (Math.sin(2 * Math.PI * hz * t) + Math.sin(3 * Math.PI * hz * t)) * 0.08,
      );
    }
  }
  return [samples];
}

const check = (found, start, beatAt) => {
  const pulse = songPulse(found.taps, found.shift);
  const first = Math.round(pulse.beatAt(start - pulse.start)); // el tiempo que cae donde empieza
  expect(Math.abs(first % 4)).toBe(0); // y es un 1
  for (let n = 0; n < 60; n++) {
    expect(Math.abs(pulse.start + pulse.timeAt(first + n) - start - beatAt(n))).toBeLessThan(0.03);
  }
};

describe('el pulso de una canción', () => {
  test.each([92, 120, 138])('se encuentra, con su 1, a %i bpm', (bpm) => {
    const beatAt = (n) => (n * 60) / bpm;
    check(detectPulse(song({ beatAt }), RATE), 0.7, beatAt);
  });

  test('aunque vaya acelerando', () => {
    const beatAt = (n) => n * 0.52 - n * n * 0.0003; // de 115 a 124 bpm
    check(detectPulse(song({ beatAt }), RATE), 0.7, beatAt);
  });

  test('en silencio, o con un archivo muy corto, no lo hay', () => {
    expect(detectPulse([new Float32Array(10 * RATE)], RATE)).toBeNull();
    expect(detectPulse(song({ seconds: 1 }), RATE)).toBeNull();
  });
});
