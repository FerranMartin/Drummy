// Los ajustes de este ordenador y su batería. Son los mismos para todos los perfiles.
import { PIECES } from './core/pieces.js';
import { defaultKeys, defaultMidi } from './core/mapping.js';
import { readLegacy } from './migrate.js';
import { parseObject, readItem, writeItem } from './storage.js';

const STORAGE_KEY = 'drummy.settings.v1';

const defaults = () => ({
  delayMs: 0, // retardo a compensar
  soundOnKeys: true, // sonar al tocar con el teclado
  soundOnMidi: false, // sonar al tocar con la batería USB
  shareUsage: !globalThis.navigator?.globalPrivacyControl, // analíticas anónimas
  keys: defaultKeys(), // tecla de cada pieza: [[código, texto], ...]
  midi: defaultMidi(), // notas MIDI de cada pieza: [[nota, ...], ...]
});

// Combina lo guardado con los valores por defecto. Aguanta datos incompletos.
export function restoreSettings(saved) {
  const { delayMs, soundOnKeys, soundOnMidi, shareUsage, keys, midi } = { ...defaults(), ...saved };
  return {
    delayMs,
    soundOnKeys,
    soundOnMidi,
    shareUsage,
    keys: keys?.length === PIECES.length ? keys : defaultKeys(),
    midi: midi?.length === PIECES.length ? midi : defaultMidi(),
  };
}

export const settings = restoreSettings(parseObject(readItem(STORAGE_KEY)) ?? readLegacy().settings);
export const saveSettings = () => writeItem(STORAGE_KEY, settings);
