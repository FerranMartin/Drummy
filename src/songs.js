// Las canciones cargadas en este ordenador. Son las mismas para todos los perfiles, pero
// cada uno elige qué ritmo toca encima.
import { readAudio, removeAudio, writeAudio } from './audioStore.js';
import { restoreSong } from './core/song.js';
import { parseObject, readItem, writeItem } from './storage.js';

const KEY = 'drummy.songs.v1';
const mainKey = (id) => id;
const drumsKey = (id) => `${id}/bateria`;

let songs = Object.values(parseObject(readItem(KEY)) ?? {})
  .map(restoreSong)
  .filter(Boolean);
export const allSongs = () => songs;

export const newSongId = () => `cancion-${Date.now().toString(36)}`;

function store(next) {
  if (!writeItem(KEY, next)) return false;
  songs = next;
  return true;
}

// files: { main, drums }, solo los que hayan cambiado. Devuelve si se ha podido guardar.
export async function saveSong(song, files) {
  const isNew = !songs.some(({ id }) => id === song.id);
  const changed = {};
  if (files.main) changed[mainKey(song.id)] = files.main;
  if (files.drums) changed[drumsKey(song.id)] = files.drums;
  try {
    if (Object.keys(changed).length) await writeAudio(changed);
    if (!song.hasDrums) await removeAudio([drumsKey(song.id)]);
  } catch {
    return false;
  }
  const saved = store(isNew ? [...songs, song] : songs.map((old) => (old.id === song.id ? song : old)));
  if (!saved && isNew) await removeAudio(Object.keys(changed)).catch(() => {});
  // Que el navegador no lo borre por su cuenta si le falta sitio
  if (saved) navigator.storage?.persist?.().catch(() => {});
  return saved;
}

export function setVolumes(id, volumes) {
  const song = songs.find((item) => item.id === id);
  if (!song) return;
  Object.assign(song, volumes); // sin crear otra: la partida en marcha la está usando
  store(songs);
}

export async function deleteSong(id) {
  if (!store(songs.filter((song) => song.id !== id))) return false;
  await removeAudio([mainKey(id), drumsKey(id)]).catch(() => {}); // ya no sale en ningún sitio
  return true;
}

// { main, drums }, con drums = null si no tiene. Falla si el navegador ha perdido el audio.
export async function readSongFiles({ id, hasDrums }) {
  const [main, drums] = await Promise.all([
    readAudio(mainKey(id)),
    hasDrums ? readAudio(drumsKey(id)) : null,
  ]);
  if (!main || (hasDrums && !drums)) throw new Error('Falta el audio de la canción');
  return { main, drums };
}
