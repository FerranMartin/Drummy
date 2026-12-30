// Las reglas del editor de ritmos. Son funciones puras: nunca modifican lo que
// reciben, devuelven una copia cambiada (así deshacer es volver a la anterior).
//
// Un patrón es { steps, bars }:
//   steps  pasos por compás: 16 (semicorcheas) o 12 (tresillos)
//   bars   compases, en el formato de pattern.js, sin espacios
import { MAX_BPM, MIN_BPM } from './lesson.js';
import { SIXTEENTHS, TRIPLETS, isHit, isRow, mapRows, stepsOf } from './pattern.js';
import { PIECES } from './pieces.js';

export const MAX_BARS = 8;
export const MAX_NAME = 40;

const PIECE_IDS = PIECES.map((piece) => piece.id);

export const emptyPattern = () => ({ steps: SIXTEENTHS, bars: [{}] });

// Copia el patrón de una lección para editarlo
export const patternOf = ({ bars }) => ({ steps: stepsOf(bars), bars: bars.map((bar) => ({ ...bar })) });

const sounds = (row) => [...row].some(isHit);

export const hasHit = (bar, id, step) => isHit(bar[id]?.[step]);
export const isEmpty = ({ bars }) => !bars.some((bar) => Object.values(bar).some(sounds));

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
      if (!isHit(mark)) return;
      const beat = Math.floor(i / oldPerBeat);
      const inside = Math.round(((i % oldPerBeat) / oldPerBeat) * newPerBeat);
      converted[beat * newPerBeat + Math.min(inside, newPerBeat - 1)] = mark; // sin saltar al tiempo siguiente
    });
    return converted.join('');
  };
  return { steps, bars: pattern.bars.map((bar) => mapRows(bar, convert)) };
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
  bars.map((bar) => Object.fromEntries(Object.entries(bar).filter(([, row]) => sounds(row))));

export const cleanName = (name) => name.trim().slice(0, MAX_NAME);

// ¿Se puede tocar? Protege la app de datos guardados rotos y de copias manipuladas.
export function isValidRhythm(rhythm) {
  const { id, name, bpm, bars } = rhythm ?? {};
  if (!/^mio-[a-z0-9-]+$/.test(id) || typeof name !== 'string') return false;
  if (!(bpm >= MIN_BPM && bpm <= MAX_BPM)) return false;
  if (!Array.isArray(bars) || bars.length < 1 || bars.length > MAX_BARS) return false;
  if (!bars.every((bar) => bar && typeof bar === 'object')) return false;
  const steps = stepsOf(bars);
  const validRow = ([piece, row]) =>
    PIECE_IDS.includes(piece) &&
    typeof row === 'string' &&
    isRow(row) &&
    row.length === steps &&
    [SIXTEENTHS, TRIPLETS].includes(steps);
  return bars.every((bar) => Object.entries(bar).every(validRow)) && !isEmpty(rhythm);
}
