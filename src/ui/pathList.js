// La columna de la izquierda: las lecciones del camino. En una lección suelta no aparece.
import { countPassed, isUnlocked } from '../core/path.js';
import { pathOf } from '../library.js';
import { currentLesson } from '../currentLesson.js';
import { profile } from '../profiles.js';
import { lessonUrl } from '../router.js';
import { t } from '../i18n/index.js';
import { on } from '../events.js';
import { $ } from './dom.js';

function render() {
  const current = currentLesson();
  const path = pathOf(current);
  $('pathList').hidden = !path;
  $('lesson').classList.toggle('in-path', Boolean(path));
  if (!path) return;

  const { name, lessons } = path;
  const done = countPassed(lessons, profile.passed);
  $('pathList').innerHTML = `
    <h2>${name}</h2>
    <div class="path-bar" role="img" aria-label="${t('path.progress', { done, total: lessons.length })}">
      <i style="width: ${(100 * done) / lessons.length}%"></i>
    </div>
    <ol>${lessons.map((lesson, i) => item(lessons, i, lesson === current)).join('')}</ol>`;
  $('pathList').querySelector('[aria-current]').scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function item(lessons, i, isCurrent) {
  const { id, name } = lessons[i];
  const passed = Boolean(profile.passed[id]);
  // La que está abierta nunca sale bloqueada: se puede llegar a ella con un enlace
  const locked = !isCurrent && !isUnlocked(lessons, i, profile.passed);
  const state = t(passed ? 'path.passed' : locked ? 'path.locked' : 'path.pending');
  const content = `
    <span class="dot" aria-hidden="true">${passed ? '✓' : i + 1}</span>
    <span>${name}</span>
    <span class="sr">, ${state}</span>`;
  return `
    <li class="${passed ? 'passed' : ''}">
      ${
        locked
          ? `<span class="les locked">${content}</span>`
          : `<a class="les" href="${lessonUrl(id)}"${isCurrent ? ' aria-current="page"' : ''}>${content}</a>`
      }
    </li>`;
}

on('lesson', render);
on('best', render);
