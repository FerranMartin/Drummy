// La batería y el metrónomo se sintetizan aquí: no hay archivos de audio.
import { OPEN } from '../core/pattern.js';
import { PIECES } from '../core/pieces.js';
import { audioCtx, audioOut } from './engine.js';

let noiseBuffer = null;

// Dos segundos de ruido blanco, la base de platos y caja
function getNoise() {
  if (!noiseBuffer) {
    noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 2, audioCtx.sampleRate);
    const samples = noiseBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

// El charles abierto sigue sonando hasta que se vuelve a tocar el charles
let openHat = null;
function closeHat(time) {
  openHat?.gain.setTargetAtTime(0, time, 0.012);
  openHat = null;
}

// Volumen que arranca en `volume` y se apaga en `duration` segundos
function fadeOut(time, volume, duration) {
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);
  gain.connect(audioOut);
  return gain;
}

// Ráfaga de ruido filtrado
function playNoise(time, volume, duration, filterType, frequency, q = 0.7) {
  const source = audioCtx.createBufferSource();
  const filter = audioCtx.createBiquadFilter();
  source.buffer = getNoise();
  filter.type = filterType;
  filter.frequency.value = frequency;
  filter.Q.value = q;
  const level = audioCtx.createGain(); // para poder cortarlo antes de que se apague
  source
    .connect(filter)
    .connect(level)
    .connect(fadeOut(time, volume, duration));
  source.start(time, Math.random());
  source.stop(time + duration);
  return level;
}

// Tono que baja de una frecuencia a otra, como un parche al golpearlo
function playTone(time, volume, duration, fromHz, toHz, wave = 'sine') {
  const osc = audioCtx.createOscillator();
  osc.type = wave;
  osc.frequency.setValueAtTime(fromHz, time);
  osc.frequency.exponentialRampToValueAtTime(toHz, time + duration * 0.6);
  osc.connect(fadeOut(time, volume, duration));
  osc.start(time);
  osc.stop(time + duration);
}

const PIECE_SOUNDS = {
  bombo(time, volume) {
    playTone(time, volume, 0.32, 150, 45);
    playNoise(time, volume * 0.2, 0.02, 'lowpass', 2500);
  },
  caja(time, volume) {
    playNoise(time, volume * 0.6, 0.18, 'highpass', 1600);
    playTone(time, volume * 0.5, 0.12, 230, 160, 'triangle');
  },
  charles(time, volume, mark) {
    closeHat(time);
    if (mark === OPEN) openHat = playNoise(time, volume * 0.35, 0.7, 'highpass', 6500);
    else playNoise(time, volume * 0.35, 0.06, 'highpass', 8000);
  },
  crash(time, volume) {
    playNoise(time, volume * 0.4, 1.3, 'highpass', 4500);
    playNoise(time, volume * 0.25, 0.5, 'bandpass', 3200, 1);
  },
  ride(time, volume) {
    playNoise(time, volume * 0.16, 0.7, 'highpass', 7000);
    playTone(time, volume * 0.07, 0.5, 3150, 3140, 'square');
  },
  tom1(time, volume) {
    playTone(time, volume * 0.8, 0.34, 240, 140);
  },
  tom2(time, volume) {
    playTone(time, volume * 0.8, 0.38, 185, 105);
  },
  base(time, volume) {
    playTone(time, volume * 0.9, 0.5, 130, 68);
  },
};

// time = 0 significa "ahora mismo". La marca (ver pattern.js) dice si el charles va abierto.
export function playPiece(piece, time, volume = 0.8, mark = 'x') {
  PIECE_SOUNDS[PIECES[piece].id](Math.max(time, audioCtx.currentTime), volume, mark);
}

export function playClick(time, accent) {
  playTone(time, accent ? 0.3 : 0.18, 0.05, accent ? 1700 : 1150, accent ? 1600 : 1100, 'square');
}
