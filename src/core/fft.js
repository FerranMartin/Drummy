// Transformada rápida de Fourier, para tamaños que sean potencia de 2.
// Devuelve { order, transform }: los datos se colocan en re[order[i]] e im[order[i]], y
// transform(re, im) deja el resultado en esas mismas listas.
export function createFft(size) {
  const order = new Uint16Array(size);
  const cos = new Float64Array(size / 2);
  const sin = new Float64Array(size / 2);
  for (let i = 0; i < size; i++) order[i] = (order[i >> 1] >> 1) | (i & 1 ? size / 2 : 0);
  for (let i = 0; i < size / 2; i++) {
    cos[i] = Math.cos((2 * Math.PI * i) / size);
    sin[i] = Math.sin((2 * Math.PI * i) / size);
  }

  function transform(re, im) {
    for (let width = 2; width <= size; width *= 2) {
      const half = width / 2;
      const step = size / width;
      for (let start = 0; start < size; start += width) {
        for (let i = 0, k = 0; i < half; i++, k += step) {
          const a = start + i;
          const b = a + half;
          const x = re[b] * cos[k] + im[b] * sin[k];
          const y = im[b] * cos[k] - re[b] * sin[k];
          re[b] = re[a] - x;
          im[b] = im[a] - y;
          re[a] += x;
          im[a] += y;
        }
      }
    }
  }
  return { order, transform };
}
