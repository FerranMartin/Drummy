// Un archivo WAV de 16 bits, sin compresión: al restar la batería de la canción no puede haber diferencias
export function encodeWav(channels, sampleRate) {
  const { length } = channels[0];
  const blockSize = channels.length * 2;
  const dataSize = length * blockSize;
  const view = new DataView(new ArrayBuffer(44 + dataSize));
  const text = (at, value) => [...value].forEach((char, i) => view.setUint8(at + i, char.charCodeAt(0)));

  text(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // sin comprimir
  view.setUint16(22, channels.length, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockSize, true);
  view.setUint16(32, blockSize, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, dataSize, true);

  let at = 44;
  for (let i = 0; i < length; i++) {
    for (const samples of channels) {
      const value = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(at, Math.round(value * 32767), true);
      at += 2;
    }
  }
  return view.buffer;
}
