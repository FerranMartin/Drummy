// La lista de ejercicios y la explicación del elegido.
import { EXERCISES } from '../data/exercises.js';
import { selectExercise } from '../actions.js';
import { currentExercise, exerciseIndex, prefs } from '../prefs.js';
import { on } from '../events.js';
import { $ } from './dom.js';

function renderList() {
  let html = '';
  EXERCISES.forEach((exercise, i) => {
    if (exercise.group !== EXERCISES[i - 1]?.group) html += `<h3>${exercise.group}</h3>`;
    const best = prefs.best[exercise.name];
    html += `
      <button class="les" id="ex-${i}" aria-pressed="${i === exerciseIndex()}">
        <span>${exercise.name}</span>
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
  $('ex-' + exerciseIndex()).scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

$('lessons').addEventListener('click', (event) => {
  const button = event.target.closest('.les');
  if (button) selectExercise(Number(button.id.replace('ex-', '')));
});
on('exercise', renderCurrent);
on('best', renderList);
