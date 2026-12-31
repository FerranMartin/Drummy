// Reproduce una canción y, si la hay, su batería por separado, a la vez y clavadas al reloj de audio.
import { readSongFiles } from '../songs.js';
import { audioCtx } from './engine.js';

const FADE = 0.04; // segundos: cortar de golpe hace un chasquido

/* ---------- Cargar ---------- */

// Se puede descodificar sin que el usuario haya pulsado nada todavía
export async function decode(file) {
  return new OfflineAudioContext(1, 1, 48000).decodeAudioData(await file.arrayBuffer());
}

export async function decodeFiles({ main, drums }) {
  const [mainBuffer, drumsBuffer] = await Promise.all([decode(main), drums ? decode(drums) : null]);
  return { main: mainBuffer, drums: drumsBuffer };
}

// Solo se guarda la última: cada una ocupa unos 100 MB de memoria
let loaded = { id: null, buffers: null };

export function loadSong(song) {
  if (loaded.id !== song.id) {
    const buffers = readSongFiles(song).then(decodeFiles);
    loaded = { id: song.id, buffers };
    buffers.catch(() => forgetSong());
  }
  return loaded.buffers;
}
export const forgetSong = () => (loaded = { id: null, buffers: null });

/* ---------- Tocar ---------- */

let playing = null; // { main, drums }: el volumen de cada parte, mientras suena

// when: hora de audio a la que tiene que sonar el segundo `offset` de la canción
export function playTrack(buffers, { when, offset, volume, drumsVolume }) {
  stopTrack();
  playing = {
    main: playPart(buffers.main, when, offset, volume),
    drums: buffers.drums && playPart(buffers.drums, when, offset, drumsVolume),
  };
}

function playPart(buffer, when, offset, volume) {
  const source = audioCtx.createBufferSource();
  const gain = audioCtx.createGain();
  source.buffer = buffer;
  gain.gain.value = volume;
  // Directa a la salida: por el compresor, la canción bajaría con cada golpe
  source.connect(gain).connect(audioCtx.destination);
  source.start(when, offset);
  return { source, gain };
}

export function setTrackVolumes({ volume, drumsVolume }) {
  const now = audioCtx?.currentTime;
  playing?.main.gain.gain.setTargetAtTime(volume, now, 0.02);
  playing?.drums?.gain.gain.setTargetAtTime(drumsVolume, now, 0.02);
}

export function stopTrack(fade = FADE) {
  for (const part of Object.values(playing ?? {})) {
    if (!part) continue;
    part.gain.gain.setTargetAtTime(0, audioCtx.currentTime, fade / 4);
    part.source.stop(audioCtx.currentTime + fade);
  }
  playing = null;
}
