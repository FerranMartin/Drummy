// Busca el pulso de una canción (ver core/beat.js).
// Devuelve { taps, shift }, o null si no lo encuentra.
export function findPulse(buffer) {
  const worker = new Worker(new URL('./beat.worker.js', import.meta.url), { type: 'module' });
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) =>
    buffer.getChannelData(i).slice(),
  );
  return new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => resolve(data);
    worker.onerror = (event) => reject(new Error(event.message || 'El buscador del pulso no arranca'));
    worker.postMessage(
      { channels, sampleRate: buffer.sampleRate },
      channels.map((samples) => samples.buffer),
    );
  }).finally(() => worker.terminate());
}
