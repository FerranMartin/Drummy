// La explicación de la lección abierta, a la derecha.
import { markAsPassed, setSongRhythm } from '../actions.js';
import { getPaths, getSingles, lessonAfter } from '../library.js';
import { currentLesson } from '../currentLesson.js';
import { profile } from '../profiles.js';
import { ownLessons } from '../rhythms.js';
import { openLesson } from '../router.js';
import { t } from '../i18n/index.js';
import { on } from '../events.js';
import { $, escapeHtml } from './dom.js';
import { openCurrent } from './editor.js';
import { openSongEditor } from './songEditor.js';

const EDIT = { own: 'lesson.edit', song: 'song.edit' };

function render() {
  const lesson = currentLesson();
  $('lname').textContent = lesson.name;
  $('ltip').textContent = lesson.tip ?? t('song.tip');
  $('lcount').textContent = lesson.count;
  $('edit').textContent = t(EDIT[lesson.kind] ?? 'lesson.copy');
  $('rhythm-box').hidden = lesson.kind !== 'song';
  if (lesson.kind === 'song') renderRhythms(lesson);
  $('skip').hidden = lesson.kind !== 'path' || Boolean(profile.passed[lesson.id]);
}

// Encima de una canción se puede tocar cualquier ritmo de la app
function renderRhythms(song) {
  const groups = [
    [t('library.own'), ownLessons()],
    ...getPaths().map(({ name, lessons }) => [name, lessons]),
    [t('library.singles'), getSingles()],
  ];
  $('rhythm').innerHTML = groups
    .filter(([, lessons]) => lessons.length)
    .map(([label, lessons]) => {
      const options = lessons.map(({ id, name }) => `<option value="${id}">${escapeHtml(name)}</option>`);
      return `<optgroup label="${label}">${options.join('')}</optgroup>`;
    })
    .join('');
  $('rhythm').value = song.rhythm;
}

$('rhythm').onchange = (event) => {
  setSongRhythm(event.target.value);
  event.target.blur();
};
$('edit').onclick = () => (currentLesson().kind === 'song' ? openSongEditor() : openCurrent());
$('skip').onclick = () => {
  const next = lessonAfter(currentLesson());
  markAsPassed();
  if (next) openLesson(next.id);
};

on('lesson', render);
on('best', render);
