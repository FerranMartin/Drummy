// Escucha qué toca la batería de una canción, en segundo plano.
// Recibe { channels } y contesta con { progress } y, al final, { hits } o { error }.
import { findHits, listen } from '../core/transcribe.js';
import { loadModel, startModel } from './model.js';

// ADTOF, de Mickaël Zehren, Marco Alunno y Paolo Bientinesi: https://github.com/MZehren/ADTOF
// Licencia CC BY-NC-SA 4.0: solo para uso no comercial. La conversión a ONNX es de Sillybit.
const MODEL = {
  url: 'https://huggingface.co/thebluescreen/adtof-drums-onnx/resolve/d0e809bb1c1b6fe8a4a00c576852117a0636ab5a/adtof_frame_rnn.onnx',
  sha256: '189ca3c2bc7339a5f0fdc0bb11069d4bcc4fafabd142e945228c368c379b6227',
  size: 2171762,
};

self.onmessage = async ({ data: { channels } }) => {
  try {
    const report = (progress) => self.postMessage({ progress });
    const run = await startModel(await loadModel(MODEL, () => report(0)), 'wasm');
    const activity = await listen(channels, (samples) => run(samples, [1, samples.length]), report);
    self.postMessage({ hits: findHits(activity) });
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
