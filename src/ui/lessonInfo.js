// La explicación de la lección abierta, a la derecha.
import { markAsPassed } from '../actions.js';
import { lessonAfter } from '../library.js';
import { currentLesson } from '../currentLesson.js';
import { profile } from '../profiles.js';
import { openLesson } from '../router.js';
import { t } from '../i18n/index.js';
import { on } from '../events.js';
import { $ } from './dom.js';

function render() {
  const lesson = currentLesson();
  $('lname').textContent = lesson.name;
  $('ltip').textContent = lesson.tip;
  $('lcount').textContent = lesson.count;
  $('edit').textContent = t(lesson.kind === 'own' ? 'lesson.edit' : 'lesson.copy');
  $('skip').hidden = lesson.kind !== 'path' || Boolean(profile.passed[lesson.id]);
}

$('skip').onclick = () => {
  const next = lessonAfter(currentLesson());
  markAsPassed();
  if (next) openLesson(next.id);
};

on('lesson', render);
on('best', render);
