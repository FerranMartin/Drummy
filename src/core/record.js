// Grabar tocando: a qué casilla corresponde cada golpe.
//
// steps son los pasos que han sonado y el próximo: [{ time, duration, bar, step, lap }]
// Devuelve el más cercano, o null si el golpe cae fuera (por ejemplo, durante la entrada).
export function nearestStep(steps, time) {
  let nearest = null;
  for (const candidate of steps) {
    if (!nearest || Math.abs(candidate.time - time) < Math.abs(nearest.time - time)) nearest = candidate;
  }
  const margin = nearest && nearest.duration / 2 + 0.01;
  return nearest && Math.abs(nearest.time - time) <= margin ? nearest : null;
}
