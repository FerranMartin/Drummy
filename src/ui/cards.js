// Las tarjetas sobre la pista: la de inicio y la de resultados.
import { PIECES } from '../data/pieces.js';
import {
  EXTRA,
  FAIR,
  GOOD,
  MISS,
  PERFECT,
  accuracyOf,
  averageErrorMs,
  weakestPiece,
} from '../core/scoring.js';
import { selectExercise, setBpm, setMode } from '../actions.js';
import { startRun } from '../game.js';
import { exerciseAfter, keyOf } from '../library.js';
import { MAX_BPM, MIN_BPM, currentBpm, currentExercise, prefs } from '../prefs.js';
import { on } from '../events.js';
import { $, escapeHtml } from './dom.js';

const BPM_STEP = 10;

function showIntro() {
  const explanation =
    prefs.mode === 'wait' ? 'Las notas esperan a que aciertes.' : 'Cuatro clics de entrada y a tocar.';
  $('over').innerHTML = `
    <div class="card intro">
      <h2>${escapeHtml(currentExercise().name)}</h2>
      <p>${explanation} Pulsa cada tecla cuando su nota llegue a la línea.</p>
      <div class="row">
        <button id="o-go" class="go">Empezar</button>
        <button id="o-demo">Escuchar antes</button>
      </div>
    </div>`;
  $('over').hidden = false;
  $('o-go').onclick = () => startRun(prefs.mode);
  $('o-demo').onclick = () => startRun('demo');
}

// Pulsa el botón destacado de la tarjeta (Empezar, Repetir...)
export const pressMainButton = () => $('over').querySelector('.go')?.click();

/* ---------- Resultados ---------- */

function replayAt(bpm) {
  setBpm(bpm);
  startRun(prefs.mode);
}

function switchTo(mode) {
  setMode(mode);
  startRun(mode);
}

// Lo que se puede hacer al terminar
const ACTIONS = {
  again: { label: () => 'Repetir', run: () => startRun(prefs.mode) },
  faster: {
    label: () => `Subir a ${currentBpm() + BPM_STEP}`,
    run: () => replayAt(currentBpm() + BPM_STEP),
  },
  slower: {
    label: () => `Bajar a ${currentBpm() - BPM_STEP}`,
    run: () => replayAt(currentBpm() - BPM_STEP),
  },
  next: { label: () => 'Siguiente', run: () => selectExercise(keyOf(exerciseAfter(prefs.exercise))) },
  withBeat: { label: () => 'Con ritmo', run: () => switchTo('play') },
  stepwise: { label: () => 'Paso a paso', run: () => switchTo('wait') },
};

function showResults(result) {
  const summary = result.mode === 'wait' ? summarizeSteps(result) : summarizeTiming(result);
  // El primer botón es el destacado
  const buttons = summary.actions.map(
    (id, i) => `<button id="r-${id}"${i === 0 ? ' class="go"' : ''}>${ACTIONS[id].label()}</button>`,
  );
  $('over').innerHTML = `
    <div class="card">
      <h2>${summary.title}</h2>
      <div class="big">${summary.score}</div>
      ${summary.table ?? ''}
      <p>${summary.message}</p>
      <div class="row">${buttons.join('')}</div>
    </div>`;
  $('over').hidden = false;
  for (const id of summary.actions) $('r-' + id).onclick = ACTIONS[id].run;
}

function summarizeSteps(result) {
  const errors = result.counts[EXTRA];
  const tooMany = errors > result.notes.length * 0.15;
  return {
    title: 'Ya te sabes el orden',
    score: errors === 0 ? 'Limpio' : errors === 1 ? '1 error' : `${errors} errores`,
    message: tooMany ? 'Dale otra vuelta hasta que salga sin errores.' : 'Ahora pruébalo con ritmo.',
    actions: tooMany ? ['again', 'withBeat'] : ['withBeat', 'again'],
  };
}

function summarizeTiming(result) {
  const accuracy = accuracyOf(result.counts);
  const rows = [
    ['Perfecto', PERFECT],
    ['Bien', GOOD],
    ['Justo', FAIR],
    ['Fallos', MISS],
    ['De más', EXTRA],
  ].map(([label, kind]) => `<div><dt>${label}</dt><dd>${result.counts[kind]}</dd></div>`);
  return {
    title: titleFor(accuracy),
    score: accuracy + ' %',
    table: `<dl>${rows.join('')}</dl>`,
    message: adviceFor(result),
    actions: actionsFor(accuracy),
  };
}

function titleFor(accuracy) {
  if (accuracy >= 95) return 'Clavado';
  if (accuracy >= 85) return 'Muy bien';
  if (accuracy >= 65) return 'Va saliendo';
  return 'A por otra';
}

function adviceFor(result) {
  const advice = [];
  const ms = averageErrorMs(result.errors);
  if (ms !== null) {
    const centered = Math.abs(ms) < 12;
    advice.push(
      centered
        ? 'Vas centrado con el pulso.'
        : `De media tocas ${Math.abs(ms)} ms ${ms < 0 ? 'antes' : 'tarde'}.`,
    );
  }
  const weakest = weakestPiece(result.perPiece);
  if (weakest !== null) advice.push(`Donde más fallas: ${PIECES[weakest].name.toLowerCase()}.`);
  return advice.join(' ');
}

function actionsFor(accuracy) {
  const bpm = currentBpm();
  if (accuracy < 85)
    return bpm - BPM_STEP >= MIN_BPM ? ['again', 'slower', 'stepwise'] : ['again', 'stepwise'];
  const actions = [];
  if (bpm + BPM_STEP <= MAX_BPM) actions.push('faster');
  if (exerciseAfter(prefs.exercise)) actions.push('next');
  return [...actions, 'again'];
}

on('idle', showIntro);
on('start', () => ($('over').hidden = true));
on('finish', showResults);
