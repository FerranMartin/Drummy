// El motor de audio y su reloj.
export let audioCtx = null;
export let audioOut = null;

// Hay que llamarla desde un clic o una tecla: el navegador no deja sonar antes.
export async function ensureAudio() {
  if (!audioCtx) {
    audioCtx = new AudioContext({ latencyHint: 'interactive' });
    // El compresor evita que sature cuando coinciden varios golpes
    audioOut = audioCtx.createDynamicsCompressor();
    audioOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') await audioCtx.resume();
}

/* ---------- Sincronización ---------- */

// Los golpes llegan con la hora del navegador y el metrónomo va con el reloj de audio.
// clockOffset es la diferencia entre ambos, en segundos, contando lo que tarda el
// sonido en salir por los altavoces: horaDeAudio = horaDelNavegador + clockOffset.
let clockOffset = null;

export function syncClock() {
  const now = performance.now() / 1000;
  const latency = audioCtx.outputLatency || audioCtx.baseLatency || 0;
  const estimate = audioCtx.currentTime - latency - now;
  let measured = estimate;

  // Si el navegador da la medida exacta y es creíble, es mejor que la estimación
  const stamp = audioCtx.getOutputTimestamp?.();
  if (stamp && stamp.contextTime > 0 && stamp.performanceTime > 0) {
    const exact = stamp.contextTime - stamp.performanceTime / 1000;
    if (Math.abs(exact - estimate) < 0.25) measured = exact;
  }

  // Suavizamos para que las notas no tiemblen, salvo que haya un salto grande
  const jumped = clockOffset === null || Math.abs(measured - clockOffset) > 0.06;
  clockOffset = jumped ? measured : clockOffset + (measured - clockOffset) * 0.08;
}

export function resetClock() {
  clockOffset = null;
  syncClock();
}

// Convierte una hora del navegador (ms) en el instante de audio que se oía entonces (s)
export const toAudioTime = (stamp) => stamp / 1000 + clockOffset;
