// Convierte los patrones de un ejercicio en notas con su momento exacto.
import { PIECES, pieceIndex } from '../data/pieces.js';
import { MAX_WINDOW, PENDING } from './scoring.js';

export const BEATS_PER_BAR = 4;

export function buildNotes(exercise, bpm, barCount) {
  const secondsPerBar = (BEATS_PER_BAR * 60) / bpm;
  const notes = [];

  for (let barIndex = 0; barIndex < barCount; barIndex++) {
    const bar = exercise.bars[barIndex % exercise.bars.length];
    for (const [id, pattern] of Object.entries(bar)) {
      for (let step = 0; step < pattern.length; step++) {
        if (pattern[step] !== 'x') continue;
        const hand = exercise.sticking?.[id]?.[step];
        notes.push({
          time: (barIndex + step / pattern.length) * secondsPerBar, // segundos
          piece: pieceIndex(id),
          hand: hand === '.' ? undefined : hand,
          result: PENDING,
          window: MAX_WINDOW, // margen para acertarla, en segundos
        });
      }
    }
  }
  notes.sort((a, b) => a.time - b.time || a.piece - b.piece);
  narrowWindows(notes);
  return notes;
}

// Si dos notas de la misma pieza van muy seguidas, estrechamos el margen
// para que un golpe no pueda contar para la nota de al lado.
function narrowWindows(notes) {
  PIECES.forEach((_, piece) => {
    const samePiece = notes.filter((note) => note.piece === piece);
    samePiece.forEach((note, i) => {
      const before = i > 0 ? note.time - samePiece[i - 1].time : Infinity;
      const after = i < samePiece.length - 1 ? samePiece[i + 1].time - note.time : Infinity;
      note.window = Math.min(MAX_WINDOW, Math.min(before, after) * 0.48);
    });
  });
}

// Agrupa las notas que suenan a la vez (para "Paso a paso")
export function groupChords(notes) {
  const chords = [];
  for (const note of notes) {
    const last = chords.at(-1);
    if (last && Math.abs(last.time - note.time) < 0.001) last.notes.push(note);
    else chords.push({ time: note.time, notes: [note] });
  }
  return chords;
}
