// Descarga un modelo de IA y lo guarda en el navegador. Solo la primera vez: después sale de ahí.
import { InferenceSession, Tensor } from 'onnxruntime-web/webgpu';

const CACHE = 'drummy-modelo';

// model: { url, sha256, size }. La dirección va fijada a un commit, y se comprueba que sea el esperado.
export async function loadModel(model, onProgress) {
  onProgress(0);
  const cache = await caches.open(CACHE).catch(() => null);
  const saved = await cache?.match(model.url);
  if (saved) return saved.arrayBuffer();
  const bytes = await download(model, onProgress);
  await cache?.put(model.url, new Response(bytes)).catch(() => {}); // sin sitio, se descargará otra vez
  return bytes;
}

async function download({ url, sha256, size }, onProgress) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`El modelo no se puede descargar: ${response.status}`);
  const total = Number(response.headers.get('content-length')) || size;
  const parts = [];
  let received = 0;
  for await (const part of response.body) {
    parts.push(part);
    received += part.length;
    onProgress(Math.min(1, received / total));
  }
  const bytes = await new Blob(parts).arrayBuffer();
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const found = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
  if (found !== sha256) throw new Error('El modelo descargado no es el esperado');
  return bytes;
}

// Devuelve una función que recibe los datos y su forma, y contesta con lo que dice el modelo
export async function startModel(bytes, provider) {
  const session = await InferenceSession.create(new Uint8Array(bytes), { executionProviders: [provider] });
  return async (data, shape) => {
    const results = await session.run({ [session.inputNames[0]]: new Tensor('float32', data, shape) });
    return results[session.outputNames[0]].data;
  };
}
