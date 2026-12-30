import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, describe, expect, test } from 'vitest';
import ca from '../src/i18n/ca.js';
import es from '../src/i18n/es.js';
import { keyName, markLabel, setLanguage, t } from '../src/i18n/index.js';

afterEach(() => setLanguage('es'));

describe('los diccionarios', () => {
  test('tienen las mismas claves', () => {
    expect(Object.keys(ca).sort()).toEqual(Object.keys(es).sort());
  });

  test('usan los mismos datos en cada texto', () => {
    const shape = (message) =>
      typeof message === 'function' ? 'función' : (message.match(/\{\w+\}/g) ?? []).sort().join();
    for (const key of Object.keys(es)) expect(`${key} ${shape(ca[key])}`).toBe(`${key} ${shape(es[key])}`);
  });

  // Una clave se puede escribir entera ('hud.bar') o a medias (`piece.${id}`)
  test('no falta ni sobra ninguna clave de las que usa la app', () => {
    const files = readdirSync('src', { recursive: true }).filter(
      (file) => file.endsWith('.js') && !/i18n.(es|ca)\.js$/.test(file),
    );
    const code = [...files.map((file) => `src/${file}`), 'index.html']
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');
    const inHtml = [...code.matchAll(/data-i18n(?:-\w+)?="([^"]+)"/g)].map(([, key]) => key);
    const inCalls = [...code.matchAll(/\bt\('([^']+)'/g)].map(([, key]) => key);
    const missing = [...inHtml, ...inCalls].filter((key) => !Object.hasOwn(es, key));
    expect(missing).toEqual([]);

    const prefixes = [...code.matchAll(/\bt\(`([\w.]+\.)\$\{/g)].map(([, prefix]) => prefix);
    const unused = Object.keys(es).filter(
      (key) =>
        !code.includes(`'${key}'`) &&
        !code.includes(`"${key}"`) &&
        !prefixes.some((prefix) => key.startsWith(prefix)),
    );
    expect(unused).toEqual([]);
  });
});

test('los textos cambian con el idioma', () => {
  expect(t('hud.bar', { n: 2, total: 4 })).toBe('Compás 2 de 4');
  expect(t('profiles.lessons', { n: 1 })).toBe('1 lección superada');
  expect([markLabel('I'), keyName(['Space', 'Espacio']), keyName(['KeyA', 'A'])]).toEqual([
    'I',
    'Espacio',
    'A',
  ]);
  setLanguage('ca');
  expect(t('hud.bar', { n: 2, total: 4 })).toBe('Compàs 2 de 4');
  expect(t('profiles.lessons', { n: 3 })).toBe('3 lliçons superades');
  expect([markLabel('I'), keyName(['Space', 'Espacio'])]).toEqual(['E', 'Espai']);
});
