// La pantalla principal: los caminos, tus ritmos y las lecciones sueltas.
import { countPassed, lessonToContinue } from '../core/path.js';
import { paths, singles } from '../library.js';
import { profile } from '../profiles.js';
import { ownLessons } from '../rhythms.js';
import { lessonUrl, screen } from '../router.js';
import { on } from '../events.js';
import { $, escapeHtml } from './dom.js';
import { patternPreview } from './patternPreview.js';

function render() {
  if (screen !== 'library') return;
  const own = ownLessons();
  $('l-paths').innerHTML = paths.map(pathCard).join('');
  $('l-own').hidden = own.length === 0;
  $('l-own-list').innerHTML = own.map(lessonCard).join('');
  $('l-singles').innerHTML = groupsOf(singles)
    .map(
      ([group, lessons]) => `<h3>${group}</h3><div class="cards">${lessons.map(lessonCard).join('')}</div>`,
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
      <p class="soft">${complete ? 'Camino completado' : `${done} de ${lessons.length} lecciones superadas`}</p>
      <div class="row">
        <a class="button go" href="${lessonUrl((complete ? lessons[0] : next).id)}">
          ${complete ? 'Repasar' : done ? 'Continuar' : 'Empezar'}
        </a>
        ${complete ? '' : `<p>${done ? 'Te toca' : 'Primera lección'}: ${next.name}</p>`}
      </div>
    </article>`;
}

function lessonCard({ id, name, bpm, bars }) {
  const best = profile.best[id];
  const record = best ? `Récord: ${Number(best[0])} % a ${Number(best[1])}` : '';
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
