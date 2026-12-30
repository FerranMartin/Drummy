// Un compás en miniatura, con una fila por pieza, para reconocer el ritmo de un vistazo.
import { isHit } from '../core/pattern.js';
import { PIECES, SCORE_ORDER, pieceIndex } from '../core/pieces.js';

const MIN_ROWS = 3; // con menos filas se dejan centradas, para que no salgan enormes
const ROW_HEIGHT = 10;
const WIDTH = 192; // divisible entre 16 y entre 12

export function patternPreview(bar) {
  const pieces = SCORE_ORDER.filter((id) => bar[id]);
  const height = Math.max(MIN_ROWS, pieces.length) * ROW_HEIGHT;
  const top = (height - pieces.length * ROW_HEIGHT) / 2;
  const rows = pieces.map((id, row) => {
    const width = WIDTH / bar[id].length;
    const { color } = PIECES[pieceIndex(id)];
    return [...bar[id]]
      .map((mark, step) => {
        const fill = isHit(mark) ? color : '#2a0911';
        return `<rect x="${step * width + 1}" y="${top + row * ROW_HEIGHT + 1}" width="${width - 2}" height="${ROW_HEIGHT - 2}" rx="2" fill="${fill}"/>`;
      })
      .join('');
  });
  return `<svg viewBox="0 0 ${WIDTH} ${height}" preserveAspectRatio="none" aria-hidden="true">${rows.join('')}</svg>`;
}
