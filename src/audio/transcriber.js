// Averigua qué toca la batería de una canción (ver core/transcribe.js).
// Devuelve { done, cancel }. `done` acaba con los golpes, o con null si no hay batería.
export function startTranscription(buffer, onProgress) {
  const worker = new Worker(new URL('./transcriber.worker.js', import.meta.url), { type: 'module' });
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) =>
    buffer.getChannelData(i).slice(),
  );
  const done = new Promise((resolve, reject) => {
    worker.onerror = (event) => reject(new Error(event.message || 'El detector de batería no arranca'));
    worker.onmessage = ({ data }) => {
      if (data.error) reject(new Error(data.error));
      else if ('hits' in data) resolve(data.hits);
      else onProgress(data.progress);
    };
    worker.postMessage(
      { channels },
      channels.map((samples) => samples.buffer),
    );
  }).finally(() => worker.terminate());
  return { done, cancel: () => worker.terminate() };
}
