// Los perfiles sobre un navegador de mentira: cada open() es como abrir la app.
import { beforeEach, expect, test, vi } from 'vitest';

const createStorage = (initial = {}) => {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: (key) => items.delete(key),
  };
};

const open = async ({ newTab = true } = {}) => {
  if (newTab) vi.stubGlobal('sessionStorage', createStorage());
  vi.resetModules();
  return import('../src/profiles.js');
};
const useBrowser = (initial) => vi.stubGlobal('localStorage', createStorage(initial));
const names = (app) => app.allProfiles().map(({ name }) => name);

beforeEach(() => useBrowser());

test('la primera vez hay un perfil, y sigue ahí al volver', async () => {
  const { profile, shouldAskWho } = await open();
  expect(profile.name).toBe('Mi perfil');
  expect(shouldAskWho()).toBe(false);
  expect((await open()).profile.id).toBe(profile.id);
});

test('cada perfil guarda lo suyo', async () => {
  let app = await open();
  app.renameProfile('Ana');
  app.profile.passed['desde-cero/pulso'] = true;
  app.saveProfile();
  const ana = app.profile;
  app.addProfile('Leo');
  expect(app.profile).toMatchObject({ name: 'Leo', passed: {}, rhythms: [] });
  expect(app.profile.color).not.toBe(ana.color);
  expect(app.isNameTaken('ANA')).toBe(true);

  app = await open();
  expect(names(app)).toEqual(['Ana', 'Leo']);
  expect(app.profile.name).toBe('Leo'); // el último que tocó
  app.openProfile(ana.id);
  expect(app.profile.passed).toEqual({ 'desde-cero/pulso': true });
});

test('se pregunta quién toca al abrir la app, no al recargar', async () => {
  let app = await open();
  app.addProfile('Leo');
  app = await open();
  expect(app.shouldAskWho()).toBe(true);
  app.openProfile(app.allProfiles()[0].id);
  app = await open({ newTab: false });
  expect(app.shouldAskWho()).toBe(false);
  expect(app.profile.name).toBe('Mi perfil');
});

test('al borrar el último queda uno nuevo y vacío', async () => {
  useBrowser({ 'drummy.v2': JSON.stringify({ passed: { a: true } }) });
  const app = await open();
  const { id } = app.profile;
  app.deleteProfile();
  expect(app.profile.id).not.toBe(id);
  expect(app.profile.passed).toEqual({}); // no resucita lo de la versión anterior
  expect((await open()).allProfiles()).toHaveLength(1);
});

test('en un ordenador nuevo, lo importado sustituye al perfil vacío', async () => {
  let app = await open();
  app.renameProfile('Ana');
  app.addProfile('Leo');
  const copies = structuredClone(app.allProfiles());

  useBrowser();
  app = await open();
  expect(app.importProfiles(copies)).toEqual({ added: ['Ana', 'Leo'], merged: [], failed: false });
  expect(names(app)).toEqual(['Ana', 'Leo']);
  expect(app.profile.name).toBe('Ana');
  // La segunda vez se combinan
  expect(app.importProfiles(copies).merged).toEqual(['Ana', 'Leo']);
  expect(names(await open())).toEqual(['Ana', 'Leo']);
});

test('dos personas distintas con el mismo nombre no se mezclan', async () => {
  let app = await open();
  app.renameProfile('Ana');
  const copies = structuredClone(app.allProfiles());
  useBrowser();
  app = await open();
  app.renameProfile('Ana');
  app.importProfiles(copies);
  expect(names(app)).toEqual(['Ana', 'Ana 2']);
});

test('sin almacenamiento la app funciona, pero avisa de que no guarda', async () => {
  vi.stubGlobal('localStorage', undefined);
  const app = await open();
  expect(app.profile.name).toBe('Mi perfil');
  expect(app.addProfile('Leo')).toBe(false);
  expect(app.importProfiles([app.profile]).failed).toBe(true);
  expect(names(app)).toEqual(['Mi perfil']);
});

test('lo guardado por versiones anteriores pasa al primer perfil', async () => {
  const v1 = {
    exercise: 'Primer ritmo',
    passed: { 'desde-cero/pulso': true },
    best: { 'Ritmo de rock': [91, 90], 'mio-abc': [80, 70] },
    tempos: { Funk: 65 },
    delayMs: 40,
  };
  const rhythm = { id: 'mio-abc', name: 'Uno', bpm: 70, bars: [{ caja: 'x...........' }] };
  useBrowser({ 'drummy.v1': JSON.stringify(v1), 'drummy.rhythms.v1': JSON.stringify([rhythm]) });
  const { profile } = await open();
  expect(profile).toMatchObject({
    lesson: 'primer-ritmo',
    passed: { 'desde-cero/pulso': true },
    best: { 'ritmo-rock': [91, 90], 'mio-abc': [80, 70] },
    tempos: { funk: 65 },
    rhythms: [rhythm],
  });
  const { settings } = await import('../src/settings.js');
  expect(settings).toMatchObject({ delayMs: 40, soundOnKeys: true });
  expect(settings).not.toHaveProperty('passed');

  useBrowser({ 'drummy.v2': JSON.stringify({ lesson: 'funk', best: { funk: [70, 75] } }) });
  expect((await open()).profile).toMatchObject({ lesson: 'funk', best: { funk: [70, 75] } });
});

test('cada perfil tiene su idioma, y uno nuevo empieza con el que hay puesto', async () => {
  let app = await open();
  let i18n = await import('../src/i18n/index.js');
  expect(i18n.language()).toBe('es');
  const first = app.profile.id;
  app.changeLanguage('ca');
  expect(app.displayName(app.profile)).toBe('El meu perfil');
  expect(app.isNameTaken('el meu perfil')).toBe(true);
  app.addProfile('Leo');
  expect(i18n.language()).toBe('ca');
  app.changeLanguage('es');
  app.openProfile(first);
  expect(i18n.language()).toBe('ca');

  app = await open();
  i18n = await import('../src/i18n/index.js');
  expect(i18n.language()).toBe('ca'); // sigue ahí al volver
  app.deleteProfile();
  expect(app.profile.name).toBe('Leo');
  expect(i18n.language()).toBe('es');
});

test('sin idioma elegido, el del navegador', async () => {
  const languageFor = async (...languages) => {
    vi.stubGlobal('navigator', { languages });
    useBrowser();
    await open();
    return (await import('../src/i18n/index.js')).language();
  };
  expect(await languageFor('ca-ES', 'es')).toBe('ca');
  expect(await languageFor('en-US', 'ca')).toBe('ca');
  expect(await languageFor('en-US')).toBe('es');
  vi.stubGlobal('navigator', { languages: ['es-ES'] });
});

test('al importar, el aviso sale en el idioma del perfil que se abre', async () => {
  let app = await open();
  app.changeLanguage('ca');
  app.profile.passed['desde-cero/pulso'] = true;
  const copies = structuredClone(app.allProfiles());
  useBrowser();
  app = await open();
  expect(app.importProfiles(copies).added).toEqual(['El meu perfil']);
});
