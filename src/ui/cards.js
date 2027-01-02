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
import { pieceName, t } from '../i18n/index.js';
import { on } from '../events.js';
import { $, escapeHtml } from './dom.js';
import { openSongEditor } from './songEditor.js';

const BPM_STEP = 10;

function showIntro() {
  const lesson = currentLesson();
  const explanation = t(
    lesson.kind === 'song' ? 'intro.song' : currentMode() === 'wait' ? 'intro.wait' : 'intro.play',
  );
  const inPath = lesson.kind === 'path';
  $('cards').innerHTML = `
    <div class="card intro">
      ${inPath ? `<p>${lessonPosition(lesson)}</p>` : ''}
      <h2>${escapeHtml(lesson.name)}</h2>
      <p>${explanation} ${t('intro.how')}</p>
      ${inPath ? `<p class="goal">${goalText(lesson)}</p>` : ''}
      <div class="row">
        <button id="o-go" class="go">${t('controls.start')}</button>
        <button id="o-demo">${t('intro.listenFirst')}</button>
      </div>
    </div>`;
  $('cards').hidden = false;
  $('o-go').onclick = () => startRun(currentMode());
  $('o-demo').onclick = () => startRun('demo');
}

// El navegador ha borrado el audio de la canción
function showNoAudio() {
  $('cards').innerHTML = `
    <div class="card">
      <h2>${escapeHtml(currentLesson().name)}</h2>
      <p>${t('song.lost')}</p>
      <div class="row"><button id="o-reload" class="go">${t('song.pick')}</button></div>
    </div>`;
  $('cards').hidden = false;
  $('o-reload').onclick = openSongEditor;
}

function lessonPosition(lesson) {
  const { lessons } = pathOf(lesson);
  return t('intro.position', { n: lessons.indexOf(lesson) + 1, total: lessons.length });
}

function goalText(lesson) {
  if (lesson.mode === 'wait') return t('goal.wait');
  const goal = t('goal.play', { goal: lesson.goal, bpm: lesson.bpm });
  if (currentMode() === 'wait') return `${goal} ${t('goal.nowStepwise')}`;
  if (currentBpm() < lesson.bpm) return `${goal} ${t('goal.nowSlower', { bpm: currentBpm() })}`;
  return goal;
}

// Pulsa el botón destacado de la tarjeta (Empezar, Repetir...)
export const pressMainButton = () => $('cards').querySelector('.go')?.click();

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
  again: { label: () => t('action.again'), run: () => startRun(currentMode()) },
  faster: {
    label: () => t('action.faster', { bpm: currentBpm() + BPM_STEP }),
    run: () => replayAt(currentBpm() + BPM_STEP),
  },
  slower: {
    label: () => t('action.slower', { bpm: currentBpm() - BPM_STEP }),
    run: () => replayAt(currentBpm() - BPM_STEP),
  },
  next: {
    label: () => t(currentLesson().kind === 'path' ? 'action.nextLesson' : 'action.next'),
    run: () => openLesson(lessonAfter(currentLesson()).id),
  },
  withBeat: { label: () => t('controls.withBeat'), run: () => switchTo('play') },
  lessonTempo: {
    label: () => t('action.faster', { bpm: currentLesson().bpm }),
    run: () => replayAt(currentLesson().bpm),
  },
  nextPath: {
    label: () => t('action.nextPath'),
    run: () => openLesson(pathAfter(pathOf(currentLesson())).lessons[0].id),
  },
  library: { label: () => t('action.library'), run: openLibrary },
  stepwise: { label: () => t('controls.stepwise'), run: () => switchTo('wait') },
};

function showResults(result) {
  const summary = result.mode === 'wait' ? summarizeSteps(result) : summarizeTiming(result);
  if (currentLesson().kind === 'path') Object.assign(summary, summarizeLesson(result, summary));
  // El primer botón es el destacado
  const buttons = summary.actions.map(
    (id, i) => `<button id="r-${id}"${i === 0 ? ' class="go"' : ''}>${ACTIONS[id].label()}</button>`,
  );
  $('cards').innerHTML = `
    <div class="card">
      <h2>${summary.title}</h2>
      <div class="big">${summary.score ?? '–'}</div>
      ${summary.table ?? ''}
      <p>${summary.message}</p>
      <div class="row">${buttons.join('')}</div>
    </div>`;
  $('cards').hidden = false;
  for (const id of summary.actions) $('r-' + id).onclick = ACTIONS[id].run;
}

function summarizeSteps(result) {
  const errors = result.counts[EXTRA];
  const tooMany = !isCleanRun(result);
  return {
    title: t('result.stepsTitle'),
    score: errors === 0 ? t('result.clean') : t('result.errors', { n: errors }),
    message: t(tooMany ? 'result.stepsAgain' : 'result.stepsNext'),
    actions: tooMany ? ['again', 'withBeat'] : ['withBeat', 'again'],
  };
}

// En un camino manda el objetivo de la lección: cambia el título, el mensaje y los botones
function summarizeLesson(result, { message }) {
  const lesson = currentLesson();
  if (result.passedLesson) {
    if (lessonAfter(lesson)) {
      return { title: t('result.passed'), message, actions: ['next', 'again'] };
    }
    const path = pathOf(lesson);
    return {
      title: t('path.complete'),
      message: `${t('result.pathDone', { name: path.name })} ${message}`,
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
      title: t('result.almost'),
      message: t('result.almostHelp', { bpm: lesson.bpm }),
      actions: ['lessonTempo', 'again'],
    };
  }
  const actions =
    currentBpm() - BPM_STEP >= MIN_BPM ? ['again', 'slower', 'stepwise'] : ['again', 'stepwise'];
  return { message: `${t('result.need', { goal: lesson.goal })} ${message}`, actions };
}

function summarizeTiming(result) {
  const accuracy = accuracyOf(result.counts);
  if (accuracy === null) {
    return { title: t('result.silence'), message: t('result.silenceHelp'), actions: ['again'] };
  }
  const rows = [
    ['result.perfect', PERFECT],
    ['result.good', GOOD],
    ['result.fair', FAIR],
    ['result.misses', MISS],
    ['result.extra', EXTRA],
  ].map(([key, kind]) => `<div><dt>${t(key)}</dt><dd>${result.counts[kind]}</dd></div>`);
  return {
    title: titleFor(accuracy),
    score: accuracy + ' %',
    table: `<dl>${rows.join('')}</dl>`,
    message: adviceFor(result),
    actions: actionsFor(accuracy),
  };
}

function titleFor(accuracy) {
  if (accuracy >= 95) return t('result.title95');
  if (accuracy >= 85) return t('result.title85');
  if (accuracy >= 65) return t('result.title65');
  return t('result.title0');
}

function adviceFor(result) {
  const advice = [];
  const ms = averageErrorMs(result.errors);
  if (ms !== null) {
    const centered = Math.abs(ms) < 12;
    advice.push(
      centered ? t('advice.centered') : t(ms < 0 ? 'advice.early' : 'advice.late', { ms: Math.abs(ms) }),
    );
  }
  const weakest = weakestPiece(result.perPiece);
  if (weakest !== null)
    advice.push(t('advice.weakest', { piece: pieceName(PIECES[weakest].id).toLowerCase() }));
  return advice.join(' ');
}

function actionsFor(accuracy) {
  const bpm = currentBpm();
  if (currentLesson().kind === 'song') return ['again']; // su tempo no se puede cambiar
  if (accuracy < 85)
    return bpm - BPM_STEP >= MIN_BPM ? ['again', 'slower', 'stepwise'] : ['again', 'stepwise'];
  const actions = [];
  if (bpm + BPM_STEP <= MAX_BPM) actions.push('faster');
  if (lessonAfter(currentLesson())) actions.push('next');
  return [...actions, 'again'];
}

on('idle', showIntro);
on('start', () => ($('cards').hidden = true));
on('finish', showResults);
on('noAudio', showNoAudio);
