// Quita la batería de una canción, sin que el audio salga del ordenador (ver separator.worker.js).
import { encodeWav } from '../core/wav.js';

// Sin tarjeta gráfica también se puede, pero tarda más que lo que dura la canción
export const canSeparateFast = async () => Boolean(await navigator.gpu?.requestAdapter().catch(() => null));

// Devuelve { done, cancel }. `done` acaba con { buffer, file }: la batería, para sonar y para guardar.
// onProgress(stage, progress): 'download' o 'separate', de 0 a 1.
export function startSeparation(main, onProgress) {
  const worker = new Worker(new URL('./separator.worker.js', import.meta.url), { type: 'module' });
  const finished = new Promise((resolve, reject) => {
    worker.onerror = (event) => reject(new Error(event.message || 'El separador no arranca'));
    worker.onmessage = ({ data }) => {
      if (data.drums) resolve(data.drums);
      else if (data.error) reject(new Error(data.error));
      else onProgress(data.stage, data.progress);
    };
  });

  const left = main.getChannelData(0).slice();
  const right = main.numberOfChannels > 1 ? main.getChannelData(1).slice() : left.slice();
  canSeparateFast().then((useGpu) =>
    worker.postMessage({ channels: [left, right], useGpu }, [left.buffer, right.buffer]),
  );

  const done = finished
    .then((drums) => toResult(drums.slice(0, main.numberOfChannels), main.sampleRate))
    .finally(() => worker.terminate());
  return { done, cancel: () => worker.terminate() };
}

function toResult(channels, sampleRate) {
  const buffer = new AudioBuffer({
    length: channels[0].length,
    numberOfChannels: channels.length,
    sampleRate,
  });
  channels.forEach((samples, i) => buffer.copyToChannel(samples, i));
  return { buffer, file: new Blob([encodeWav(channels, sampleRate)], { type: 'audio/wav' }) };
}
