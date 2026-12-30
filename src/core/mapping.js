// Qué tecla y qué notas MIDI corresponden a cada pieza.
import { PIECES } from '../data/pieces.js';

export const defaultKeys = () => PIECES.map((piece) => [...piece.key]);
export const defaultMidi = () => PIECES.map((piece) => [...piece.midi]);

// Si la tecla ya era de otra pieza, se intercambian
export function assignKey(keys, piece, code, label) {
  return keys.map((key, i) => {
    if (i === piece) return [code, label];
    return key[0] === code ? keys[piece] : key;
  });
}

// Una pieza puede tener varias notas, pero cada nota es de una sola pieza
export function assignNote(midi, piece, note) {
  return midi.map((notes, i) => {
    const others = notes.filter((n) => n !== note);
    return i === piece ? [...others, note] : others;
  });
}

// Lee un mensaje MIDI. Devuelve { note, velocity } si es un golpe, o null.
export function parseHit([status, note, velocity]) {
  const isNoteOn = (status & 0xf0) === 0x90; // los 4 bits bajos son el canal: da igual cuál
  if (!isNoteOn || !velocity) return null; // fuerza 0 significa "soltar"
  return { note, velocity: velocity / 127 };
}
