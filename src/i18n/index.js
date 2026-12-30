// El idioma de la app. Los textos están en es.js y ca.js, con las mismas claves;
// los de las lecciones, en content/. Cada perfil guarda su idioma (ver profiles.js).
import { emit } from '../events.js';
import ca from './ca.js';
import es from './es.js';

// Para añadir un idioma: su diccionario aquí y sus lecciones en library.js
const MESSAGES = { es, ca };
export const LANGUAGES = { es: 'Castellano', ca: 'Català' };
const DEFAULT = 'es';

let current = DEFAULT;
export const language = () => current;
export const isLanguage = (id) => Object.hasOwn(LANGUAGES, id);

// Sin idioma elegido, el primero del navegador que tengamos
export function setLanguage(id) {
  current = isLanguage(id) ? id : browserLanguage();
  emit('language');
}

function browserLanguage() {
  const preferred = globalThis.navigator?.languages ?? [];
  return preferred.map((tag) => tag.slice(0, 2).toLowerCase()).find(isLanguage) ?? DEFAULT;
}

// El texto de una clave. En t('hud.bar', { n: 1 }), n sustituye a {n}.
export function t(key, params = {}) {
  const message = MESSAGES[current][key] ?? MESSAGES[DEFAULT][key] ?? key;
  if (typeof message === 'function') return message(params);
  return message.replace(/\{(\w+)\}/g, (_, name) => params[name]);
}

/* ---------- Nombres que salen en muchos sitios ---------- */

export const pieceName = (id) => t(`piece.${id}`);

// En los patrones la mano siempre se escribe D o I; lo que se enseña depende del idioma
export const handName = (mark) => t(`hand.${mark}`);

// Una tecla es [código, texto]. El espacio es la única con nombre que se traduce.
export const keyName = ([code, label]) => (code === 'Space' ? t('key.space') : label);
