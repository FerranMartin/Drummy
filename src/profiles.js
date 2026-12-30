// Los perfiles guardados en este navegador y cuál está abierto.
import {
  COLORS,
  DEFAULT_NAME,
  MAX_PROFILE_NAME,
  createProfile,
  isUntouched,
  mergeProfiles,
  restoreProfile,
} from './core/profile.js';
import { language, setLanguage, t } from './i18n/index.js';
import { readLegacy } from './migrate.js';
import { parseObject, readItem, removeItem, writeItem } from './storage.js';

const INDEX_KEY = 'drummy.profiles.v1'; // { current, ids }
const TAB_KEY = 'drummy.profile'; // el elegido en esta pestaña
const keyOf = (id) => `drummy.profile.v1.${id}`;

function readIndex() {
  const { current, ids } = parseObject(readItem(INDEX_KEY)) ?? {};
  return { current, ids: Array.isArray(ids) ? ids : [] };
}
const writeIndex = (changes) => writeItem(INDEX_KEY, { ...readIndex(), ...changes });

function read(id) {
  const data = parseObject(readItem(keyOf(id)));
  return data && restoreProfile(data);
}
const write = (item) => writeItem(keyOf(item.id), item);

function add(item) {
  return write(item) && writeIndex({ ids: [...readIndex().ids, item.id] });
}

/* ---------- El perfil abierto ---------- */

// Todo lo que se lee y se cambia del perfil pasa por aquí: profile.passed, profile.best...
// Después de cambiar algo hay que llamar a saveProfile.
export let profile;
use(openLast());

// Con el perfil cambia también el idioma
function use(item) {
  profile = item;
  setLanguage(item.language);
}
export const saveProfile = () => write(profile);

function openLast() {
  const { current, ids } = readIndex();
  for (const id of [chosenInTab(), current, ...ids]) {
    const found = ids.includes(id) && read(id);
    if (found) return found;
  }
  // Primera vez con perfiles: lo que ya hubiera guardado pasa al primero
  const first = ids.length ? createProfile() : restoreProfile(readLegacy().profile);
  add(first);
  writeIndex({ current: first.id });
  return first;
}

function chosenInTab() {
  return parseObject(readItem(TAB_KEY, 'sessionStorage'))?.id;
}
// Con varios perfiles se pregunta al abrir la app, pero no cada vez que se recarga
export const shouldAskWho = () => readIndex().ids.length > 1 && !chosenInTab();

export function openProfile(id) {
  use(allProfiles().find((item) => item.id === id) ?? profile);
  writeIndex({ current: profile.id });
  writeItem(TAB_KEY, { id: profile.id }, 'sessionStorage');
}

/* ---------- La lista ---------- */

export const allProfiles = () => {
  const saved = readIndex().ids.map((id) => (id === profile.id ? profile : read(id)));
  const list = saved.filter(Boolean);
  return list.includes(profile) ? list : [profile, ...list]; // por si no se puede guardar nada
};

export const displayName = ({ name }) => (name === DEFAULT_NAME ? t('profiles.default') : name);

export const isNameTaken = (name, exceptId) =>
  allProfiles().some(
    (item) => item.id !== exceptId && displayName(item).toLowerCase() === displayName({ name }).toLowerCase(),
  );

// Crea un perfil y lo abre. Devuelve si se ha podido guardar.
export function addProfile(name) {
  const used = allProfiles().map(({ color }) => color);
  const color = COLORS.find((option) => !used.includes(option)) ?? COLORS[used.length % COLORS.length];
  const created = createProfile(name, color, language());
  if (!add(created)) return false;
  openProfile(created.id);
  return true;
}

// Devuelve si se ha podido guardar
export function changeLanguage(id) {
  profile.language = id;
  setLanguage(id);
  return saveProfile();
}

export function renameProfile(name) {
  profile.name = name;
  return saveProfile();
}

// Borra el perfil abierto y abre otro. Siempre queda al menos uno.
export function deleteProfile() {
  const { id } = profile;
  removeItem(keyOf(id));
  writeIndex({ ids: readIndex().ids.filter((other) => other !== id) });
  const [next = createProfile(undefined, undefined, language())] = readIndex().ids.map(read).filter(Boolean);
  use(next);
  if (!readIndex().ids.includes(next.id)) add(next);
  openProfile(next.id);
}

/* ---------- Importar ---------- */

// Un perfil que ya está aquí se combina; los demás se añaden.
// Devuelve { added: [nombres], merged: [nombres], failed } para contárselo al usuario.
export function importProfiles(incoming) {
  const result = { added: [], merged: [], failed: false };
  const untouched = isUntouched(profile) ? profile : null;
  let firstAdded = null;

  for (const item of incoming) {
    const existing = allProfiles().find(({ id }) => id === item.id);
    const imported = existing
      ? mergeProfiles(existing, item, nameCopy)
      : { ...item, name: freeName(item.name) };
    if (!(existing ? write(imported) : add(imported))) {
      result.failed = true;
      break;
    }
    if (imported.id === profile.id) use(imported);
    if (!existing) firstAdded ??= imported;
    result[existing ? 'merged' : 'added'].push(imported);
  }

  // En un ordenador nuevo, los perfiles importados sustituyen al vacío que se crea solo
  if (untouched && firstAdded && profile === untouched) {
    deleteProfile();
    openProfile(firstAdded.id);
  }
  // Los nombres, al final: al abrir otro perfil puede haber cambiado el idioma
  return { ...result, added: result.added.map(displayName), merged: result.merged.map(displayName) };
}

const nameCopy = (name) => t('rhythm.imported', { name });

function freeName(name) {
  const onlyUntouchedHasIt = name === DEFAULT_NAME && isUntouched(profile);
  if (onlyUntouchedHasIt) return name;
  const base = displayName({ name });
  let candidate = name;
  for (let i = 2; isNameTaken(candidate); i++) {
    candidate = `${base.slice(0, MAX_PROFILE_NAME - 3)} ${i}`;
  }
  return candidate;
}
