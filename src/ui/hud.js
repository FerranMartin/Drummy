// El marcador que va encima de la pista.
import { BEATS_PER_BAR } from '../core/notes.js';
import { COUNT_IN_BEATS } from '../core/run.js';
import { accuracyOf } from '../core/scoring.js';
import { run } from '../game.js';
import { currentBpm } from '../currentLesson.js';
import { t } from '../i18n/index.js';
import { on } from '../events.js';
import { $ } from './dom.js';

function refreshScore() {
  let accuracy = '–';
  if (run?.mode === 'demo') accuracy = t('hud.listen');
  else if (run?.mode === 'play' && accuracyOf(run.counts) !== null) accuracy = accuracyOf(run.counts) + ' %';
  $('accuracy').textContent = accuracy;
  $('combo').textContent = run?.combo || 0;
}

function progressText() {
  if (run.time >= 0) {
    const bar = Math.floor(run.pulse.beatAt(run.time) / BEATS_PER_BAR) + 1;
    const progress = t('hud.bar', { n: Math.min(run.barCount, bar), total: run.barCount });
    const section = run.sections.findLast((item) => item.bar < bar);
    return section ? `${t(`part.${section.part}`)} · ${progress}` : progress;
  }
  if (run.mode === 'wait') return t('hud.wait');
  const count = Math.floor(run.pulse.beatAt(run.time)) + COUNT_IN_BEATS + 1;
  return t('hud.ready', { n: Math.min(COUNT_IN_BEATS, Math.max(1, count)) });
}

on('progress', () => ($('barProgress').textContent = progressText()));
on('idle', () => ($('barProgress').textContent = t('hud.bpm', { bpm: currentBpm() })));
for (const event of ['idle', 'start', 'score', 'finish']) on(event, refreshScore);
