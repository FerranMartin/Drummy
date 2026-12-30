// Las reglas del editor de ritmos. Son funciones puras: nunca modifican lo que
// reciben, devuelven una copia cambiada (así deshacer es volver a la anterior).
//
// Un patrón es { steps, bars }:
//   steps  pasos por compás: 16 (semicorcheas) o 12 (tresillos)
//   bars   compases, con el mismo formato que en data/exercises.js
import { PIECES } from '../data/pieces.js';

export const MAX_BARS = 8;
export const MAX_NAME = 40;
export const SIXTEENTHS = 16;
export const TRIPLETS = 12;

const PIECE_IDS = PIECES.map((piece) => piece.id);

export const emptyPattern = () => ({ steps: SIXTEENTHS, bars: [{}] });

// Copia el patrón de un ejercicio para editarlo
export const patternOf = ({ bars }) => ({
  steps: Object.values(bars.find((bar) => Object.keys(bar).length) ?? {})[0]?.length ?? SIXTEENTHS,
  bars: bars.map((bar) => ({ ...bar })),
});

export const hasHit = (bar, id, step) => bar[id]?.[step] === 'x';
export const isEmpty = ({ bars }) => !bars.some((bar) => Object.values(bar).some((row) => row.includes('x')));

function replaceBar(pattern, index, bar) {
  return { ...pattern, bars: pattern.bars.map((old, i) => (i === index ? bar : old)) };
}

export function setHit(pattern, barIndex, id, step, on) {
  const bar = pattern.bars[barIndex];
  if (hasHit(bar, id, step) === on) return pattern;
  const row = [...(bar[id] ?? '.'.repeat(pattern.steps))];
  row[step] = on ? 'x' : '.';
  return replaceBar(pattern, barIndex, { ...bar, [id]: row.join('') });
}

// Cambia entre semicorcheas y tresillos llevando cada golpe al paso más cercano
export function changeSteps(pattern, steps) {
  if (steps === pattern.steps) return pattern;
  const oldPerBeat = pattern.steps / 4;
  const newPerBeat = steps / 4;
  const convert = (row) => {
    const converted = Array(steps).fill('.');
    [...row].forEach((mark, i) => {
      if (mark !== 'x') return;
      const beat = Math.floor(i / oldPerBeat);
      const inside = Math.round(((i % oldPerBeat) / oldPerBeat) * newPerBeat);
      converted[beat * newPerBeat + Math.min(inside, newPerBeat - 1)] = 'x'; // sin saltar al tiempo siguiente
    });
    return converted.join('');
  };
  const bars = pattern.bars.map((bar) =>
    Object.fromEntries(Object.entries(bar).map(([id, row]) => [id, convert(row)])),
  );
  return { steps, bars };
}

// Inserta un compás detrás de `index`: vacío o copia de ese mismo
export function insertBar(pattern, index, copy) {
  if (pattern.bars.length >= MAX_BARS) return pattern;
  const bars = [...pattern.bars];
  bars.splice(index + 1, 0, copy ? { ...bars[index] } : {});
  return { ...pattern, bars };
}

export function removeBar(pattern, index) {
  if (pattern.bars.length === 1) return pattern;
  return { ...pattern, bars: pattern.bars.filter((_, i) => i !== index) };
}

export const clearBar = (pattern, index) => replaceBar(pattern, index, {});

// Quita las filas que se quedaron sin golpes, para guardar solo lo que suena
export const compactBars = (bars) =>
  bars.map((bar) => Object.fromEntries(Object.entries(bar).filter(([, row]) => row.includes('x'))));

export const cleanName = (name) => name.trim().slice(0, MAX_NAME) || 'Mi ritmo';

// ¿Se puede tocar? Protege la app de datos guardados rotos.
export function isValidRhythm(rhythm) {
  const { id, name, bpm, bars } = rhythm ?? {};
  if (typeof id !== 'string' || typeof name !== 'string' || !Number.isFinite(bpm)) return false;
  if (!Array.isArray(bars) || bars.length < 1 || bars.length > MAX_BARS) return false;
  if (!bars.every((bar) => bar && typeof bar === 'object')) return false;
  const { steps } = patternOf(rhythm);
  const validRow = ([piece, row]) =>
    PIECE_IDS.includes(piece) && /^[x.]+$/.test(row) && row.length === steps && [12, 16].includes(steps);
  return bars.every((bar) => Object.entries(bar).every(validRow)) && !isEmpty(rhythm);
}
