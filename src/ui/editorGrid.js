// La rejilla del editor: una fila por pieza y una columna por paso.
import { handOf, TRIPLETS } from '../core/pattern.js';
import { PIECES, SCORE_ORDER, pieceIndex } from '../core/pieces.js';
import { hasHit } from '../core/rhythm.js';

const ROWS = SCORE_ORDER.map((id) => PIECES[pieceIndex(id)]);
const COUNTS = { 16: ['', 'e', 'y', 'a'], 12: ['', 'y', 'a'] };

// onPaint(id, step, on, sameStroke): se ha pintado o borrado una casilla
// onPiece(piece, stamp): se ha tocado el nombre de una pieza
export function createGrid(container, { onPaint, onPiece }) {
  let steps = 0;
  let focused = { row: 0, step: 0 }; // la única casilla a la que se llega con Tab
  let stroke = null; // { on } mientras se arrastra el ratón
  let playhead = -1;

  const cellAt = (row, step) => container.querySelector(`[data-row="${row}"][data-step="${step}"]`);
  const isOn = (cell) => cell.getAttribute('aria-pressed') === 'true';

  function build() {
    const perBeat = steps / 4;
    const label = (step) => COUNTS[steps][step % perBeat] || step / perBeat + 1;
    const beatClass = (step) => (step % perBeat === 0 ? ' beat' : '');
    const columns = [...Array(steps).keys()];
    container.style.setProperty('--steps', steps);
    container.classList.toggle('triplets', steps === TRIPLETS);
    container.innerHTML = `
      <span class="corner"></span>
      ${columns.map((step) => `<span class="count${beatClass(step)}" data-count="${step}">${label(step)}</span>`).join('')}
      ${ROWS.map(
        (piece, row) => `
          <button class="piece" data-piece="${piece.id}">${piece.name}</button>
          ${columns
            .map(
              (
                step,
              ) => `<button class="cell${beatClass(step)}" data-row="${row}" data-step="${step}" tabindex="-1"
                style="--color:${piece.color}" aria-label="${piece.name}, tiempo ${Math.floor(step / perBeat) + 1}, paso ${(step % perBeat) + 1}"></button>`,
            )
            .join('')}`,
      ).join('')}`;
    focused = { row: Math.min(focused.row, ROWS.length - 1), step: Math.min(focused.step, steps - 1) };
    cellAt(focused.row, focused.step).tabIndex = 0;
    playhead = -1;
  }

  function moveFocus(row, step) {
    cellAt(focused.row, focused.step).tabIndex = -1;
    focused = { row, step };
    const cell = cellAt(row, step);
    cell.tabIndex = 0;
    cell.focus();
  }

  function paint(cell, on, sameStroke) {
    if (isOn(cell) !== on) onPaint(ROWS[cell.dataset.row].id, Number(cell.dataset.step), on, sameStroke);
  }

  // Con ratón se puede arrastrar para pintar varias casillas. Con el dedo no,
  // porque arrastrar sirve para desplazar la rejilla: ahí basta el clic.
  container.addEventListener('pointerdown', (event) => {
    const name = event.target.closest('.piece');
    if (name) onPiece(pieceIndex(name.dataset.piece), event.timeStamp);
    const cell = event.target.closest('.cell');
    if (!cell || event.pointerType === 'touch' || event.button !== 0) return;
    stroke = { on: !isOn(cell) };
    paint(cell, stroke.on, false);
  });
  container.addEventListener('pointerover', (event) => {
    const cell = event.target.closest('.cell');
    if (cell && stroke) paint(cell, stroke.on, true);
  });
  for (const end of ['pointerup', 'pointercancel']) window.addEventListener(end, () => (stroke = null));

  container.addEventListener('click', (event) => {
    const name = event.target.closest('.piece');
    const byKeyboard = event.detail === 0; // con el ratón ya ha sonado en pointerdown
    if (name && byKeyboard) onPiece(pieceIndex(name.dataset.piece), event.timeStamp);
    const cell = event.target.closest('.cell');
    if (!cell) return;
    moveFocus(Number(cell.dataset.row), Number(cell.dataset.step));
    // El ratón ya la ha pintado en pointerdown
    const alreadyPainted = event.detail > 0 && event.pointerType !== 'touch';
    if (!alreadyPainted) paint(cell, !isOn(cell), false);
  });

  container.addEventListener('keydown', (event) => {
    if (!event.target.closest('.cell')) return;
    const move = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[event.key];
    if (!move) return;
    event.preventDefault();
    moveFocus((focused.row + move[0] + ROWS.length) % ROWS.length, (focused.step + move[1] + steps) % steps);
  });

  return {
    render(bar, barSteps) {
      if (barSteps !== steps) {
        steps = barSteps;
        build();
      }
      for (const cell of container.querySelectorAll('.cell')) {
        const { id } = ROWS[cell.dataset.row];
        cell.setAttribute('aria-pressed', hasHit(bar, id, cell.dataset.step));
        cell.textContent = handOf(bar[id]?.[cell.dataset.step]) ?? '';
      }
    },
    // Marca la columna que está sonando (-1: ninguna)
    showPlayhead(step) {
      if (step === playhead) return;
      playhead = step;
      for (const item of container.querySelectorAll('[data-step], [data-count]')) {
        item.classList.toggle('now', Number(item.dataset.step ?? item.dataset.count) === step);
      }
    },
  };
}
