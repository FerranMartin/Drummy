// El dibujo de la batería vista desde el asiento.
import { KICK, PIECES, pieceIndex } from '../core/pieces.js';
import { handleHit } from '../game.js';
import { currentLesson } from '../currentLesson.js';
import { pieceName } from '../i18n/index.js';
import { on } from '../events.js';
import { $ } from './dom.js';

// Orden en que se dibujan las piezas: las últimas quedan por encima
const KIT_ORDER = ['bombo', 'crash', 'ride', 'charles', 'caja', 'tom1', 'tom2', 'base'].map(pieceIndex);

function renderKit() {
  const used = new Set(currentLesson().bars.flatMap((bar) => Object.keys(bar)));
  $('kit').innerHTML = KIT_ORDER.map((i) => {
    const piece = PIECES[i];
    const [x, y] = piece.kit;
    const isKick = i === KICK;
    return `
      <g data-piece="${i}" class="${used.has(piece.id) ? '' : 'off'}">
        ${isKick ? kickShape(piece) : piece.cymbal ? cymbalShape(piece) : drumShape(piece)}
        <text x="${x}" y="${y + (isKick ? 9 : 5)}"${isKick ? ' class="light"' : ''}>${pieceName(piece.id)}</text>
      </g>`;
  }).join('');
}

function kickShape({ color, kit: [x, y] }) {
  return `
    <rect x="${x - 34}" y="${y - 28}" width="68" height="62" rx="9" fill="#a8371a"/>
    <rect x="${x - 34}" y="${y - 28}" width="68" height="9" rx="4" fill="${color}"/>
    <rect x="${x - 34}" y="${y + 22}" width="68" height="12" rx="4" fill="${color}"/>`;
}

function cymbalShape({ color, kit: [x, y, r] }) {
  return `
    <circle cx="${x + 2}" cy="${y + 4}" r="${r}" fill="#1d060c" opacity=".5"/>
    <circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>
    <circle cx="${x}" cy="${y}" r="${r * 0.72}" fill="none" stroke="#7a4a0a" stroke-opacity=".35"/>
    <circle cx="${x}" cy="${y}" r="${r * 0.86}" fill="none" stroke="#7a4a0a" stroke-opacity=".3"/>`;
}

function drumShape({ id, color, kit: [x, y, r] }) {
  const rim = id === 'caja' ? '#c9bfae' : color;
  return `
    <circle cx="${x + 2}" cy="${y + 5}" r="${r}" fill="#1d060c" opacity=".5"/>
    <circle cx="${x}" cy="${y}" r="${r}" fill="${rim}"/>
    <circle cx="${x}" cy="${y}" r="${r - 5}" fill="#fbf1df"/>`;
}

function flashPiece({ piece }) {
  const shape = $('kit').querySelector(`[data-piece="${piece}"]`);
  if (!shape) return; // aún no se ha abierto ninguna lección
  shape.classList.add('hit');
  setTimeout(() => shape.classList.remove('hit'), 110);
}

$('kit').addEventListener('pointerdown', (event) => {
  const shape = event.target.closest('g');
  if (shape) handleHit(Number(shape.dataset.piece), 0.8, event.timeStamp, 'touch');
});
on('lesson', renderKit);
on('hit', flashPiece);
