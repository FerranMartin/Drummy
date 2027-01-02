// La explicación de la lección abierta, a la derecha.
import { markAsPassed, setSongRhythm } from '../actions.js';
import { getPaths, getSingles, lessonAfter } from '../library.js';
import { currentLesson } from '../currentLesson.js';
import { profile } from '../profiles.js';
import { AS_PLAYED, BASIC } from '../core/song.js';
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
  $('lcount').hidden = !lesson.count;
  $('rhythm-box').hidden = lesson.kind !== 'song';
  if (lesson.kind === 'song') renderRhythms(lesson);
  $('skip').hidden = lesson.kind !== 'path' || Boolean(profile.passed[lesson.id]);
}

// Encima de una canción se puede tocar su propia batería o cualquier ritmo de la app, y uno distinto en cada parte
function renderRhythms({ rhythms, song }) {
  const fromSong = [
    { id: AS_PLAYED, name: t('song.asPlayed') },
    { id: BASIC, name: t('song.basic') },
  ];
  const groups = [
    [t('song.itsDrums'), song.hits ? fromSong : []],
    [t('library.own'), ownLessons()],
    ...getPaths().map(({ name, lessons }) => [name, lessons]),
    [t('library.singles'), getSingles()],
  ];
  const options = groups
    .filter(([, lessons]) => lessons.length)
    .map(([label, lessons]) => {
      const items = lessons.map(({ id, name }) => `<option value="${id}">${escapeHtml(name)}</option>`);
      return `<optgroup label="${label}">${items.join('')}</optgroup>`;
    })
    .join('');
  const parts = Object.keys(rhythms);
  $('rhythm-box').innerHTML = parts
    .map((part) => {
      const label = parts.length > 1 ? t(`part.${part}`) : t('song.rhythm');
      return `<label><span>${label}</span><select data-part="${part}">${options}</select></label>`;
    })
    .join('');
  for (const select of $('rhythm-box').querySelectorAll('select')) {
    select.value = rhythms[select.dataset.part].id;
  }
}

$('rhythm-box').onchange = ({ target }) => {
  target.blur();
  setSongRhythm(target.dataset.part, target.value);
};
$('edit').onclick = () => (currentLesson().kind === 'song' ? openSongEditor() : openCurrent());
$('skip').onclick = () => {
  const next = lessonAfter(currentLesson());
  markAsPassed();
  if (next) openLesson(next.id);
};

on('lesson', render);
on('best', render);
