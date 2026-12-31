// Separa la batería en segundo plano, para que la página no se quede parada.
// Recibe { channels, useGpu } y contesta con { stage, progress } y, al final, { drums } o { error }.
import { InferenceSession, Tensor } from 'onnxruntime-web/webgpu';
import { SHAPE, separateDrums } from '../core/separate.js';

// SCNet, de starrytong, con licencia MIT: https://github.com/starrytong/SCNet/issues/35
// Es la versión reducida que publica audiojs, fijada a un commit para que no cambie.
const MODEL = {
  url: 'https://huggingface.co/audiojs/scnet/resolve/e71bcdb42bce1d62b7fae25ba90fcbcf90f73f46/scnet.int8.onnx',
  sha256: '98228931494151762a1c4ab1ec7899a894b1f81fd4a509921a9d2f9bacc50845',
};
const CACHE = 'drummy-modelo';

const report = (stage, progress) => self.postMessage({ stage, progress });

async function download() {
  const response = await fetch(MODEL.url);
  if (!response.ok) throw new Error(`El modelo no se puede descargar: ${response.status}`);
  const total = Number(response.headers.get('content-length')) || 13e6;
  const parts = [];
  let received = 0;
  for await (const part of response.body) {
    parts.push(part);
    received += part.length;
    report('download', Math.min(1, received / total));
  }
  const bytes = await new Blob(parts).arrayBuffer();
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const sha256 = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
  if (sha256 !== MODEL.sha256) throw new Error('El modelo descargado no es el esperado');
  return bytes;
}

// Se descarga una vez y queda en el navegador
async function loadModel() {
  report('download', 0);
  const cache = await caches.open(CACHE).catch(() => null);
  const saved = await cache?.match(MODEL.url);
  if (saved) return saved.arrayBuffer();
  const bytes = await download();
  await cache?.put(MODEL.url, new Response(bytes)).catch(() => {}); // sin sitio, se descargará otra vez
  return bytes;
}

async function createModel(bytes, provider) {
  const session = await InferenceSession.create(new Uint8Array(bytes), { executionProviders: [provider] });
  return async (spectrum) => {
    const results = await session.run({ [session.inputNames[0]]: new Tensor('float32', spectrum, SHAPE) });
    return results[session.outputNames[0]].data;
  };
}

self.onmessage = async ({ data: { channels, useGpu } }) => {
  try {
    const bytes = await loadModel();
    report('separate', 0);
    const separate = async (provider) =>
      separateDrums(channels, await createModel(bytes, provider), (progress) => report('separate', progress));
    let drums = null;
    if (useGpu) {
      // Si la tarjeta gráfica no puede con él, queda el procesador
      drums = await separate('webgpu').catch((error) => console.warn(error));
    }
    drums ??= await separate('wasm');
    self.postMessage({ drums }, { transfer: drums.map(({ buffer }) => buffer) });
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
