import { expect, test } from 'vitest';
import { pieceIndex } from '../src/data/pieces.js';
import { assignKey, assignNote, defaultKeys, defaultMidi, parseHit } from '../src/core/mapping.js';
import { restorePrefs } from '../src/prefs.js';

const CAJA = pieceIndex('caja');
const CHARLES = pieceIndex('charles');

test('ninguna tecla ni nota MIDI está repetida de fábrica', () => {
  const codes = defaultKeys().map(([code]) => code);
  const notes = defaultMidi().flat();
  expect(new Set(codes).size).toBe(codes.length);
  expect(new Set(notes).size).toBe(notes.length);
});

test('asignar una tecla ocupada las intercambia', () => {
  const keys = assignKey(defaultKeys(), CAJA, 'KeyS', 'S');
  expect(keys[CAJA]).toEqual(['KeyS', 'S']);
  expect(keys[CHARLES]).toEqual(['KeyD', 'D']);
});

test('una nota MIDI cambia de pieza sin duplicarse', () => {
  const midi = assignNote(defaultMidi(), CAJA, 42);
  expect(midi[CAJA]).toContain(42);
  expect(midi[CHARLES]).not.toContain(42);
});

test('mensajes MIDI', () => {
  expect(parseHit([0x99, 38, 127])).toEqual({ note: 38, velocity: 1 }); // canal 10
  expect(parseHit([0x90, 38, 127])).toEqual({ note: 38, velocity: 1 }); // canal 1
  expect(parseHit([0x99, 38, 0])).toBeNull(); // soltar
  expect(parseHit([0x89, 38, 64])).toBeNull(); // note off
  expect(parseHit([0xf8])).toBeNull(); // reloj
});

test('las preferencias rotas o antiguas no rompen la app', () => {
  expect(restorePrefs(null).barCount).toBe(8);
  expect(restorePrefs('{mal').exercise).toBe('desde-cero/pulso'); // quien empieza, por el camino
  const old = restorePrefs('{"exercise":"Ya no existe","keys":[],"barCount":16}');
  expect(old).toMatchObject({ exercise: 'Primer ritmo', barCount: 16, keys: defaultKeys() });
});
