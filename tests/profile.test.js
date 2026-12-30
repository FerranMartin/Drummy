import { describe, expect, test } from 'vitest';
import {
  createProfile,
  isUntouched,
  mergeProfiles,
  readBackup,
  restoreProfile,
  toBackup,
} from '../src/core/profile.js';

const rhythm = (id, caja, name = id) => ({ id, name, bpm: 80, bars: [{ caja }] });
const ONE = 'x...............';
const TWO = 'x.......x.......';
const THREE = 'x...x...x.......';

const nameCopy = (name) => `${name} (copia)`;
const ana = {
  ...createProfile('Ana'),
  language: 'ca',
  passed: { 'desde-cero/pulso': true },
  attempts: { 'desde-cero/pulso': 3 },
  best: { funk: [80, 75] },
  tempos: { funk: 70 },
  rhythms: [rhythm('mio-1', ONE)],
};

describe('restaurar', () => {
  test('un perfil bueno vuelve igual', () => {
    expect(restoreProfile(JSON.parse(JSON.stringify(ana)))).toEqual(ana);
  });

  test('los datos rotos o manipulados se quedan fuera', () => {
    const restored = restoreProfile({
      id: '"><img>',
      name: '   ',
      color: 'url(x)',
      language: 'toString',
      passed: { a: 'sí', b: true },
      best: { a: 'mucho', b: [90, 80], c: [900, 80] },
      tempos: null,
      barCount: 1e9,
      mode: 'otro',
      rhythms: [null, { ...rhythm('mio-2', ONE), extra: 1 }, rhythm('"><img>', ONE)],
    });
    expect(restored.id).toMatch(/^p-[a-z0-9]+$/);
    expect(restored).toMatchObject({ name: 'Mi perfil', color: '#ff6b3d', barCount: 8, mode: 'play' });
    expect(restored.language).toBeNull();
    expect(restored.passed).toEqual({ b: true });
    expect(restored.best).toEqual({ b: [90, 80] });
    expect(restored.rhythms).toEqual([rhythm('mio-2', ONE)]);
  });

  test('sin usar es que nadie le ha puesto nombre ni ha tocado', () => {
    expect(isUntouched(createProfile())).toBe(true);
    expect(isUntouched(createProfile('Leo'))).toBe(false);
    expect(isUntouched({ ...createProfile(), rhythms: [rhythm('mio-1', ONE)] })).toBe(false);
  });
});

describe('combinar dos copias del mismo perfil', () => {
  test('no se pierde nada y gana el mejor récord', () => {
    const other = {
      ...ana,
      passed: { 'desde-cero/caja': true },
      attempts: { 'desde-cero/pulso': 2, 'desde-cero/caja': 1 },
      best: { funk: [75, 90], disco: [60, 100] },
      tempos: { funk: 90, disco: 95 },
      rhythms: [rhythm('mio-9', TWO)],
    };
    expect(mergeProfiles(ana, other, nameCopy)).toEqual({
      ...ana,
      passed: { 'desde-cero/pulso': true, 'desde-cero/caja': true },
      attempts: { 'desde-cero/pulso': 3, 'desde-cero/caja': 1 },
      best: { funk: [80, 75], disco: [60, 100] },
      tempos: { funk: 70, disco: 95 },
      rhythms: [rhythm('mio-1', ONE), rhythm('mio-9', TWO)],
    });
  });

  test('un ritmo cambiado en los dos sitios conserva las dos versiones, cada una con su récord', () => {
    const here = { ...ana, best: { 'mio-1': [70, 80] } };
    const there = { ...ana, best: { 'mio-1': [95, 80] }, rhythms: [rhythm('mio-1', THREE)] };
    const merged = mergeProfiles(here, there, nameCopy);
    expect(merged.rhythms).toEqual([rhythm('mio-1', ONE), rhythm('mio-1-b', THREE, 'mio-1 (copia)')]);
    expect(merged.best).toEqual({ 'mio-1': [70, 80], 'mio-1-b': [95, 80] });
    // Y sigue siendo un perfil válido
    expect(restoreProfile(merged)).toEqual(merged);
  });

  test('manda el idioma de aquí, si se ha elegido', () => {
    const here = { ...ana, language: null };
    expect(mergeProfiles(here, ana, nameCopy).language).toBe('ca');
    expect(mergeProfiles({ ...ana, language: 'es' }, ana, nameCopy).language).toBe('es');
  });

  test('importar dos veces lo mismo no duplica nada', () => {
    const there = { ...ana, rhythms: [rhythm('mio-1', THREE)] };
    const once = mergeProfiles(ana, there, nameCopy);
    expect(mergeProfiles(once, there, nameCopy)).toEqual(once);
  });
});

describe('copias', () => {
  const load = (backup) => readBackup(JSON.parse(JSON.stringify(backup)));

  test('ida y vuelta', () => {
    expect(load(toBackup([ana], new Date())).profiles).toEqual([ana]);
  });

  test('explica por qué no puede leer un archivo', () => {
    expect(readBackup(null).error).toBe('unknown');
    expect(load({ app: 'otra', profiles: [ana] }).error).toBe('unknown');
    expect(load({ ...toBackup([ana], new Date()), format: 99 }).error).toBe('newer');
    expect(load(toBackup([], new Date())).error).toBe('empty');
  });
});
