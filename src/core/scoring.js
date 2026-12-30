// Cómo se puntúa. Todo son funciones puras: no tocan ni pantalla ni sonido.

// Resultado de una nota. También es la posición en run.counts.
export const PENDING = 0; // la nota aún no se ha tocado
export const EXTRA = 0; // en run.counts: golpes de más, sin nota a la que asignarlos
export const PERFECT = 1;
export const GOOD = 2;
export const FAIR = 3;
export const MISS = 4;

// Desvío máximo en segundos para cada resultado
export const PERFECT_WINDOW = 0.035;
export const GOOD_WINDOW = 0.075;
export const MAX_WINDOW = 0.12;

const POINTS = { [PERFECT]: 1, [GOOD]: 0.75, [FAIR]: 0.4 };
const EXTRA_PENALTY = 0.5; // un golpe de más pesa como media nota fallada

export function gradeError(error) {
  const size = Math.abs(error);
  if (size <= PERFECT_WINDOW) return PERFECT;
  if (size <= GOOD_WINDOW) return GOOD;
  return FAIR;
}

// Precisión de 0 a 100, o null si todavía no hay nada que medir
export function accuracyOf(counts) {
  const judged = counts[PERFECT] + counts[GOOD] + counts[FAIR] + counts[MISS];
  if (!judged) return null;
  const points = [PERFECT, GOOD, FAIR].reduce((sum, result) => sum + counts[result] * POINTS[result], 0);
  return Math.round((100 * points) / (judged + counts[EXTRA] * EXTRA_PENALTY));
}

// "Paso a paso": ¿ha salido con pocas equivocaciones?
export const isCleanRun = ({ counts, notes }) => counts[EXTRA] <= notes.length * 0.15;

// best = [precisión, bpm]. A igual precisión gana el tempo más rápido.
export function isNewBest(best, accuracy, bpm) {
  return !best || accuracy > best[0] || (accuracy === best[0] && bpm > best[1]);
}

// Desvío medio en ms (negativo = pronto), o null con muy pocos golpes
export function averageErrorMs(errors) {
  if (errors.length <= 3) return null;
  return Math.round((errors.reduce((sum, error) => sum + error, 0) / errors.length) * 1000);
}

// Índice de la pieza con mayor proporción de fallos, o null si ninguna destaca
export function weakestPiece(perPiece) {
  const rate = ({ hits, misses }) => misses / (hits + misses || 1);
  const worst = perPiece
    .map((stats, piece) => ({ piece, misses: stats.misses, rate: rate(stats) }))
    .sort((a, b) => b.rate - a.rate)[0];
  return worst.misses > 1 ? worst.piece : null;
}

export function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}
