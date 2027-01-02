// Las reglas de una partida, sin pantalla ni sonido.
// Los tiempos van en segundos y el 0 es el primer tiempo del primer compás.
import { PIECES } from './pieces.js';
import { BEATS_PER_BAR, buildNotes, groupChords, pulseOf } from './notes.js';
import { EXTRA, FAIR, GOOD, MISS, PENDING, PERFECT, gradeError } from './scoring.js';

export const COUNT_IN_BEATS = 4; // clics antes de empezar

// Lo que se ve en la pista cuando no se está tocando
export function createPreview(lesson, bpm, barCount) {
  const pulse = pulseOf(lesson, bpm);
  return {
    mode: 'idle',
    pulse, // a qué segundo cae cada tiempo (ver pulse.js)
    beat: pulse.beat, // lo que dura un tiempo, de media
    barCount,
    sections: lesson.sections ?? [], // dónde cambia de parte una canción (ver song.js)
    notes: buildNotes(lesson, bpm, barCount),
    time: pulse.timeAt(-0.35), // posición actual
    length: pulse.timeAt(barCount * BEATS_PER_BAR),
  };
}

// mode: 'play' (con ritmo), 'wait' (paso a paso) o 'demo' (escuchar)
export function createRun(mode, lesson, bpm, barCount) {
  const run = {
    ...createPreview(lesson, bpm, barCount),
    mode,
    combo: 0,
    counts: [0, 0, 0, 0, 0], // golpes por resultado (ver scoring.js)
    errors: [], // desvío de cada golpe, en segundos
    perPiece: PIECES.map(() => ({ hits: 0, misses: 0 })),
  };
  run.time = run.pulse.timeAt(mode === 'wait' ? -2 : -COUNT_IN_BEATS);
  if (mode === 'wait') {
    run.chords = groupChords(run.notes);
    run.chordIndex = 0;
  }
  return run;
}

/* ---------- Golpes ---------- */
// Devuelven { result, piece, error }, o null si el golpe no cuenta.

// "Con ritmo": busca la nota pendiente más cercana y mide el desvío
export function hitInTime(run, piece, time) {
  const distance = (note) => Math.abs(note.time - time);
  let closest = null;
  for (const note of run.notes) {
    if (note.piece !== piece || note.result !== PENDING || distance(note) > note.window) continue;
    if (!closest || distance(note) < distance(closest)) closest = note;
  }
  if (closest) {
    const error = time - closest.time; // negativo = pronto, positivo = tarde
    run.errors.push(error);
    return score(run, closest, gradeError(error), error);
  }
  const warmingUp = time <= -run.beat / 2; // durante la entrada no se penaliza
  return warmingUp ? null : scoreExtra(run, piece);
}

// "Paso a paso": solo importa acertar la pieza
export function hitStep(run, piece) {
  const chord = run.chords[run.chordIndex];
  if (!chord) return null;
  const note = chord.notes.find((n) => n.piece === piece && n.result === PENDING);
  const closeEnough = chord.time - run.time < run.beat * 0.45;
  if (!note || !closeEnough) return scoreExtra(run, piece);

  const outcome = score(run, note, PERFECT, 0);
  if (chord.notes.every((n) => n.result !== PENDING)) run.chordIndex++;
  return outcome;
}

function score(run, note, result, error) {
  note.result = result;
  run.counts[result]++;
  if (result === MISS) {
    run.perPiece[note.piece].misses++;
    run.combo = 0;
  } else {
    run.perPiece[note.piece].hits++;
    run.combo++;
  }
  return { result, piece: note.piece, error, note };
}

function scoreExtra(run, piece) {
  run.counts[EXTRA]++;
  run.combo = 0;
  return { result: EXTRA, piece, error: 0 };
}

/* ---------- Avance ---------- */

// "Paso a paso": el tiempo se detiene en cada nota hasta que se acierta
export function advanceSteps(run, elapsed) {
  const stopAt = run.chords[run.chordIndex]?.time ?? Infinity;
  run.time = Math.min(run.time + elapsed, stopAt);
}

// Da por falladas las notas que ya se han pasado. Devuelve las nuevas.
export function collectMisses(run, time) {
  return notesUpTo(run, time)
    .filter((note) => time > note.time + note.window)
    .map((note) => score(run, note, MISS, 0));
}

// En la demo las notas se tocan solas. Devuelve las piezas que acaban de sonar.
export function playDueNotes(run) {
  const due = notesUpTo(run, run.time);
  for (const note of due) note.result = PERFECT;
  return due.map((note) => note.piece);
}

const notesUpTo = (run, time) => run.notes.filter((note) => note.result === PENDING && note.time <= time);

export function isOver(run) {
  if (run.mode !== 'wait') return run.time > run.length + 0.15;
  const allPlayed = run.chordIndex >= run.chords.length;
  return allPlayed && (run.time >= run.length || run.time > (run.notes.at(-1)?.time ?? 0) + 0.4);
}

export const wasPlayed = (note) => [PERFECT, GOOD, FAIR].includes(note.result);
