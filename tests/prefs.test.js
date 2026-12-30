import { expect, test } from 'vitest';
import { defaultKeys } from '../src/core/mapping.js';
import { migrateV1 } from '../src/migrate.js';
import { restorePrefs } from '../src/prefs.js';

test('las preferencias rotas o incompletas no rompen la app', () => {
  expect(restorePrefs(null).barCount).toBe(8);
  expect(restorePrefs('{mal').lesson).toBe('desde-cero/pulso');
  const incomplete = restorePrefs('{"lesson":"ya-no-existe","keys":[],"barCount":16}');
  expect(incomplete).toMatchObject({ lesson: 'desde-cero/pulso', barCount: 16, keys: defaultKeys() });
});

test('se conserva el progreso guardado por la versión anterior', () => {
  const v1 = {
    exercise: 'Primer ritmo',
    lastFree: 'Funk',
    passed: { 'desde-cero/pulso': true },
    best: { 'Ritmo de rock': [91, 90], 'desde-cero/pulso': [94, 60], 'mio-abc': [80, 70] },
    tempos: { Funk: 65 },
    delayMs: 40,
  };
  const restored = restorePrefs(JSON.stringify(v1), migrateV1);
  expect(restored).toMatchObject({
    lesson: 'primer-ritmo',
    passed: { 'desde-cero/pulso': true },
    best: { 'ritmo-rock': [91, 90], 'desde-cero/pulso': [94, 60], 'mio-abc': [80, 70] },
    tempos: { funk: 65 },
    delayMs: 40,
  });
  expect(restored).not.toHaveProperty('exercise');
});

test('sin nada guardado, la migración no estorba', () => {
  expect(restorePrefs(null, migrateV1).lesson).toBe('desde-cero/pulso');
});
