// Separa la batería en segundo plano, para que la página no se quede parada.
// Recibe { channels, useGpu } y contesta con { stage, progress } y, al final, { drums } o { error }.
import { SHAPE, separateDrums } from '../core/separate.js';
import { loadModel, startModel } from './model.js';

// SCNet, de starrytong, con licencia MIT: https://github.com/starrytong/SCNet/issues/35
// Es la versión reducida que publica audiojs, fijada a un commit para que no cambie.
const MODEL = {
  url: 'https://huggingface.co/audiojs/scnet/resolve/e71bcdb42bce1d62b7fae25ba90fcbcf90f73f46/scnet.int8.onnx',
  sha256: '98228931494151762a1c4ab1ec7899a894b1f81fd4a509921a9d2f9bacc50845',
  size: 13e6,
};

const report = (stage, progress) => self.postMessage({ stage, progress });

self.onmessage = async ({ data: { channels, useGpu } }) => {
  try {
    const bytes = await loadModel(MODEL, (progress) => report('download', progress));
    report('separate', 0);
    const separate = async (provider) => {
      const run = await startModel(bytes, provider);
      return separateDrums(
        channels,
        (spectrum) => run(spectrum, SHAPE),
        (progress) => report('separate', progress),
      );
    };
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
