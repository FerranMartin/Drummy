// Los patrones: cómo se escribe un compás.
//
// Una fila es un texto con una marca por paso:
//   x  un golpe
//   D  un golpe con la derecha
//   I  un golpe con la izquierda
//   >  un golpe acentuado, más fuerte que los demás
//   o  el charles, abierto
//   .  silencio
// Con 16 pasos cada tiempo se divide en 4 (semicorcheas); con 12, en 3 (tresillos).
// Los espacios son solo para leerlo mejor: 'x.x. x.x. x.x. x.x.'

export const SIXTEENTHS = 16;
export const TRIPLETS = 12;

export const ACCENT = '>';
export const OPEN = 'o';
const HITS = ['x', 'D', 'I', ACCENT, OPEN];

export const isHit = (mark) => HITS.includes(mark);
export const isRow = (row) => [...row].every((mark) => mark === '.' || isHit(mark));

// Con qué fuerza suena un golpe. Si su fila tiene acentos, los demás bajan para que se noten.
export function volumeAt(row, step) {
  if (row[step] === ACCENT) return 1;
  return row.includes(ACCENT) ? 0.4 : 0.8;
}

// Aplica un cambio a cada fila de un compás
export const mapRows = (bar, change) =>
  Object.fromEntries(Object.entries(bar).map(([piece, row]) => [piece, change(row)]));

export const removeSpaces = (bars) => bars.map((bar) => mapRows(bar, (row) => row.replaceAll(' ', '')));

// Pasos por compás. Todas las filas de una lección tienen los mismos.
export const stepsOf = (bars) => bars.flatMap((bar) => Object.values(bar))[0]?.length ?? SIXTEENTHS;

export const usedPieces = (bars) => new Set(bars.flatMap((bar) => Object.keys(bar)));
