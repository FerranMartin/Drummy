// La columna de la izquierda, el camino o los ejercicios sueltos, y la explicación del elegido.
import { selectExercise, skipLesson } from '../actions.js';
import { countPassed, isUnlocked, lessonToContinue } from '../core/path.js';
import { allExercises, isLesson, keyOf, paths } from '../library.js';
import { currentExercise, prefs } from '../prefs.js';
import { on } from '../events.js';
import { $, escapeHtml } from './dom.js';

let shown = []; // lo que hay en la lista, en orden: los botones son ex-0, ex-1...

function renderList() {
  const inPath = isLesson(currentExercise());
  $('v-path').setAttribute('aria-pressed', inPath);
  $('v-free').setAttribute('aria-pressed', !inPath);
  shown = inPath ? paths.flatMap((path) => path.lessons) : allExercises();
  $('list').innerHTML = inPath ? paths.map(pathHtml).join('') : exercisesHtml();
}

function pathHtml({ name, lessons }) {
  const done = countPassed(lessons, prefs.passed);
  const items = lessons.map((lesson, i) => {
    const passed = Boolean(prefs.passed[lesson.id]);
    const locked = !isUnlocked(lessons, i, prefs.passed);
    const state = passed ? 'superada' : locked ? 'bloqueada' : 'pendiente';
    return `
      <li class="${passed ? 'passed' : ''}">
        <button class="les" id="ex-${shown.indexOf(lesson)}" aria-pressed="${lesson.id === prefs.exercise}"${locked ? ' disabled' : ''}>
          <span class="dot" aria-hidden="true">${passed ? '✓' : i + 1}</span>
          <span>${lesson.name}</span>
          <span class="sr">, ${state}</span>
        </button>
      </li>`;
  });
  return `
    <h3 class="path-name">${name}</h3>
    <div class="path-bar" role="img" aria-label="${done} de ${lessons.length} lecciones superadas">
      <i style="width: ${(100 * done) / lessons.length}%"></i>
    </div>
    <ol class="path">${items.join('')}</ol>`;
}

function exercisesHtml() {
  let group = null;
  return shown
    .map((exercise, i) => {
      const heading = exercise.group === group ? '' : `<h3>${exercise.group}</h3>`;
      group = exercise.group;
      const best = prefs.best[keyOf(exercise)];
      return `${heading}
        <button class="les" id="ex-${i}" aria-pressed="${keyOf(exercise) === prefs.exercise}">
          <span>${escapeHtml(exercise.name)}</span>
          ${best ? `<small>${Number(best[0])} % a ${Number(best[1])}</small>` : ''}
        </button>`;
    })
    .join('');
}

function renderCurrent() {
  renderList();
  const exercise = currentExercise();
  $('lname').textContent = exercise.name;
  $('ltip').textContent = exercise.tip;
  $('lcount').textContent = exercise.count;
  $('list').querySelector('[aria-pressed="true"]').scrollIntoView({ block: 'nearest', inline: 'nearest' });
  refreshSkip();
}

function refreshSkip() {
  $('skip').hidden = !isLesson(currentExercise()) || Boolean(prefs.passed[prefs.exercise]);
}

$('list').addEventListener('click', (event) => {
  const button = event.target.closest('.les');
  if (button) selectExercise(keyOf(shown[Number(button.id.replace('ex-', ''))]));
});
$('v-path').onclick = () => selectExercise(lessonToContinue(paths[0].lessons, prefs.passed).id);
$('v-free').onclick = () => selectExercise(prefs.lastFree);
$('skip').onclick = skipLesson;
on('exercise', renderCurrent);
on('best', () => {
  renderList();
  refreshSkip();
});
