// Las tarjetas sobre la pista: la de inicio y la de resultados.
import { PIECES } from '../core/pieces.js';
import {
  EXTRA,
  FAIR,
  GOOD,
  MISS,
  PERFECT,
  accuracyOf,
  averageErrorMs,
  isCleanRun,
  weakestPiece,
} from '../core/scoring.js';
import { setBpm, setMode } from '../actions.js';
import { startRun } from '../game.js';
import { lessonAfter, pathAfter, pathOf } from '../library.js';
import { MAX_BPM, MIN_BPM } from '../core/lesson.js';
import { currentBpm, currentLesson, currentMode } from '../currentLesson.js';
import { openLesson, openLibrary } from '../router.js';
import { on } from '../events.js';
import { $, escapeHtml } from './dom.js';

const BPM_STEP = 10;

function showIntro() {
  const explanation =
    currentMode() === 'wait' ? 'Las notas esperan a que aciertes.' : 'Cuatro clics de entrada y a tocar.';
  const lesson = currentLesson();
  const inPath = lesson.kind === 'path';
  $('over').innerHTML = `
    <div class="card intro">
      ${inPath ? `<p>${lessonPosition(lesson)}</p>` : ''}
      <h2>${escapeHtml(lesson.name)}</h2>
      <p>${explanation} Pulsa cada tecla cuando su nota llegue a la línea.</p>
      ${inPath ? `<p class="goal">${goalText(lesson)}</p>` : ''}
      <div class="row">
        <button id="o-go" class="go">Empezar</button>
        <button id="o-demo">Escuchar antes</button>
      </div>
    </div>`;
  $('over').hidden = false;
  $('o-go').onclick = () => startRun(currentMode());
  $('o-demo').onclick = () => startRun('demo');
}

function lessonPosition(lesson) {
  const { lessons } = pathOf(lesson);
  return `Lección ${lessons.indexOf(lesson) + 1} de ${lessons.length}`;
}

function goalText(lesson) {
  if (lesson.mode === 'wait') return 'Objetivo: tocarla entera casi sin errores.';
  const goal = `Objetivo: ${lesson.goal} % a ${lesson.bpm} bpm.`;
  if (currentMode() === 'wait') return `${goal} Ahora estás practicando paso a paso.`;
  if (currentBpm() < lesson.bpm) return `${goal} Ahora estás practicando a ${currentBpm()}.`;
  return goal;
}

// Pulsa el botón destacado de la tarjeta (Empezar, Repetir...)
export const pressMainButton = () => $('over').querySelector('.go')?.click();

/* ---------- Resultados ---------- */

function replayAt(bpm) {
  setBpm(bpm);
  startRun(currentMode());
}

function switchTo(mode) {
  setMode(mode);
  startRun(mode);
}

// Lo que se puede hacer al terminar
const ACTIONS = {
  again: { label: () => 'Repetir', run: () => startRun(currentMode()) },
  faster: {
    label: () => `Subir a ${currentBpm() + BPM_STEP}`,
    run: () => replayAt(currentBpm() + BPM_STEP),
  },
  slower: {
    label: () => `Bajar a ${currentBpm() - BPM_STEP}`,
    run: () => replayAt(currentBpm() - BPM_STEP),
  },
  next: {
    label: () => (currentLesson().kind === 'path' ? 'Siguiente lección' : 'Siguiente'),
    run: () => openLesson(lessonAfter(currentLesson()).id),
  },
  withBeat: { label: () => 'Con ritmo', run: () => switchTo('play') },
  lessonTempo: {
    label: () => `Subir a ${currentLesson().bpm}`,
    run: () => replayAt(currentLesson().bpm),
  },
  nextPath: {
    label: () => 'Siguiente camino',
    run: () => openLesson(pathAfter(pathOf(currentLesson())).lessons[0].id),
  },
  library: { label: () => 'Ir a la biblioteca', run: openLibrary },
  stepwise: { label: () => 'Paso a paso', run: () => switchTo('wait') },
};

function showResults(result) {
  const summary = result.mode === 'wait' ? summarizeSteps(result) : summarizeTiming(result);
  if (currentLesson().kind === 'path') Object.assign(summary, summarizeLesson(result, summary));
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
  const tooMany = !isCleanRun(result);
  return {
    title: 'Ya te sabes el orden',
    score: errors === 0 ? 'Limpio' : errors === 1 ? '1 error' : `${errors} errores`,
    message: tooMany ? 'Dale otra vuelta hasta que salga sin errores.' : 'Ahora pruébalo con ritmo.',
    actions: tooMany ? ['again', 'withBeat'] : ['withBeat', 'again'],
  };
}

// En un camino manda el objetivo de la lección: cambia el título, el mensaje y los botones
function summarizeLesson(result, { message }) {
  const lesson = currentLesson();
  if (result.passedLesson) {
    if (lessonAfter(lesson)) {
      return { title: 'Lección superada', message, actions: ['next', 'again'] };
    }
    const path = pathOf(lesson);
    return {
      title: 'Camino completado',
      message: `Has terminado “${path.name}”. ${message}`,
      actions: [pathAfter(path) ? 'nextPath' : 'library', 'again'],
    };
  }

  if (result.mode === 'wait') {
    // Practicar paso a paso una lección que se supera con ritmo no la supera
    return lesson.mode === 'wait' ? { actions: ['again'] } : {};
  }
  const reached = accuracyOf(result.counts) >= lesson.goal;
  if (reached) {
    return {
      title: 'Ya casi',
      message: `A este tempo te sale. Para superarla, tócala a ${lesson.bpm} bpm.`,
      actions: ['lessonTempo', 'again'],
    };
  }
  const actions =
    currentBpm() - BPM_STEP >= MIN_BPM ? ['again', 'slower', 'stepwise'] : ['again', 'stepwise'];
  return { message: `Para superarla necesitas un ${lesson.goal} %. ${message}`, actions };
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
  if (lessonAfter(currentLesson())) actions.push('next');
  return [...actions, 'again'];
}

on('idle', showIntro);
on('start', () => ($('over').hidden = true));
on('finish', showResults);
