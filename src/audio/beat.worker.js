// Busca el pulso en segundo plano: en una canción larga son unos segundos de cálculo.
import { detectPulse } from '../core/beat.js';

self.onmessage = ({ data: { channels, sampleRate } }) => self.postMessage(detectPulse(channels, sampleRate));
