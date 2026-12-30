// Los patrones: cómo se escribe un compás.
//
// Una fila es un texto con una marca por paso:
//   x  un golpe
//   D  un golpe con la derecha
//   I  un golpe con la izquierda
//   .  silencio
// Con 16 pasos cada tiempo se divide en 4 (semicorcheas); con 12, en 3 (tresillos).
// Los espacios son solo para leerlo mejor: 'x.x. x.x. x.x. x.x.'

export const SIXTEENTHS = 16;
export const TRIPLETS = 12;

export const isHit = (mark) => mark === 'x' || mark === 'D' || mark === 'I';
export const handOf = (mark) => (mark === 'D' || mark === 'I' ? mark : undefined);

// Aplica un cambio a cada fila de un compás
export const mapRows = (bar, change) =>
  Object.fromEntries(Object.entries(bar).map(([piece, row]) => [piece, change(row)]));

export const removeSpaces = (bars) => bars.map((bar) => mapRows(bar, (row) => row.replaceAll(' ', '')));

// Pasos por compás. Todas las filas de una lección tienen los mismos.
export const stepsOf = (bars) => bars.flatMap((bar) => Object.values(bar))[0]?.length ?? SIXTEENTHS;

export const usedPieces = (bars) => new Set(bars.flatMap((bar) => Object.keys(bar)));
