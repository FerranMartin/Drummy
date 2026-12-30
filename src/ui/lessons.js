// La lista de ejercicios y la explicación del elegido.
import { selectExercise } from '../actions.js';
import { allExercises, keyOf } from '../library.js';
import { currentExercise, prefs } from '../prefs.js';
import { on } from '../events.js';
import { $, escapeHtml } from './dom.js';

function renderList() {
  let html = '';
  let group = null;
  allExercises().forEach((exercise, i) => {
    if (exercise.group !== group) html += `<h3>${exercise.group}</h3>`;
    group = exercise.group;
    const best = prefs.best[keyOf(exercise)];
    html += `
      <button class="les" id="ex-${i}" aria-pressed="${keyOf(exercise) === prefs.exercise}">
        <span>${escapeHtml(exercise.name)}</span>
        ${best ? `<small>${Number(best[0])} % a ${Number(best[1])}</small>` : ''}
      </button>`;
  });
  $('lessons').innerHTML = html;
}

function renderCurrent() {
  renderList();
  const { name, tip, count } = currentExercise();
  $('lname').textContent = name;
  $('ltip').textContent = tip;
  $('lcount').textContent = count;
  $('lessons').querySelector('[aria-pressed="true"]').scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

$('lessons').addEventListener('click', (event) => {
  const button = event.target.closest('.les');
  if (button) selectExercise(keyOf(allExercises()[Number(button.id.replace('ex-', ''))]));
});
on('exercise', renderCurrent);
on('best', renderList);
