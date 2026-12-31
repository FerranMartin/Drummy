// La pantalla principal: los caminos, tus ritmos, tus canciones y las lecciones sueltas.
import { countPassed, lessonToContinue } from '../core/path.js';
import { getPaths, getSingles, songLessons } from '../library.js';
import { profile } from '../profiles.js';
import { ownLessons } from '../rhythms.js';
import { lessonUrl, screen } from '../router.js';
import { t } from '../i18n/index.js';
import { on } from '../events.js';
import { $, escapeHtml } from './dom.js';
import { patternPreview } from './patternPreview.js';

function render() {
  if (screen !== 'library') return;
  const own = ownLessons();
  $('l-paths').innerHTML = getPaths().map(pathCard).join('');
  $('l-own').hidden = own.length === 0;
  $('l-own-list').innerHTML = own.map(lessonCard).join('');
  $('l-songs').innerHTML = songLessons().map(lessonCard).join('');
  $('l-singles').innerHTML = groupsOf(getSingles())
    .map(
      ([group, lessons]) =>
        `<h3>${group}</h3><div class="lesson-grid">${lessons.map(lessonCard).join('')}</div>`,
    )
    .join('');
}

function pathCard({ name, description, lessons }) {
  const done = countPassed(lessons, profile.passed);
  const complete = done === lessons.length;
  const next = lessonToContinue(lessons, profile.passed);
  const steps = lessons.map(({ id }) => `<i class="${profile.passed[id] ? 'done' : ''}"></i>`).join('');
  return `
    <article class="path-card">
      <h3>${name}</h3>
      <p>${description}</p>
      <div class="steps" aria-hidden="true">${steps}</div>
      <p class="soft">${complete ? t('path.complete') : t('path.progress', { done, total: lessons.length })}</p>
      <div class="row">
        <a class="button go" href="${lessonUrl((complete ? lessons[0] : next).id)}">
          ${t(complete ? 'path.review' : done ? 'path.continue' : 'path.start')}
        </a>
        ${complete ? '' : `<p>${t(done ? 'path.next' : 'path.first', { name: next.name })}</p>`}
      </div>
    </article>`;
}

function lessonCard({ id, name, bpm, bars }) {
  const best = profile.best[id];
  const record = best ? t('library.record', { accuracy: best[0], bpm: best[1] }) : '';
  return `
    <a class="lesson-card" href="${lessonUrl(id)}">
      <b>${escapeHtml(name)}</b>
      ${patternPreview(bars[0])}
      <span class="soft">${bpm} bpm</span>
      <span class="soft">${record}</span>
    </a>`;
}

// [[grupo, lecciones], ...] en el orden en que aparecen
function groupsOf(lessons) {
  const groups = new Map();
  for (const lesson of lessons) groups.set(lesson.group, [...(groups.get(lesson.group) ?? []), lesson]);
  return [...groups];
}

on('screen', render);
