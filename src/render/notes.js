// Las notas que bajan por la pista.
import { ACCENT } from '../core/pattern.js';
import { markLabel } from '../i18n/index.js';
import { KICK, PIECES } from '../core/pieces.js';
import { MISS } from '../core/scoring.js';
import { wasPlayed } from '../core/run.js';
import { clamp01, laneX, layout, project, trackX } from './layout.js';
import { COLORS, drawText, fillEllipse, fillPolygon, strokeEllipse } from './shapes.js';

// Todo aparece poco a poco por el fondo
export const fadeInAt = (depth) => clamp01((1.08 - depth) * 6);

export function drawNotes(ctx, notes, time, lookahead) {
  // De la más lejana a la más cercana, para que las cercanas tapen a las otras
  for (let i = notes.length - 1; i >= 0; i--) {
    const note = notes[i];
    const depth = (note.time - time) / lookahead;
    if (depth > 1.08 || depth < -0.3 || wasPlayed(note)) continue;
    ctx.globalAlpha = note.result === MISS ? 0.25 : fadeInAt(depth);
    if (note.piece === KICK) drawKickBar(ctx, depth);
    else drawPad(ctx, note, depth);
  }
  ctx.globalAlpha = 1;
}

function drawPad(ctx, note, depth) {
  const piece = PIECES[note.piece];
  const { scale, y } = project(depth);
  const x = laneX(note.piece, scale);
  const accent = note.mark === ACCENT;
  const r = layout.padRadius * scale * (accent ? 1.06 : 0.9);
  const top = y - layout.padRadius * scale * 0.12;
  if (piece.cymbal) drawCymbal(ctx, piece, x, top, r);
  else drawDrum(ctx, piece, x, top, r);
  if (accent) {
    ctx.lineWidth = Math.max(1, r * 0.1);
    ctx.strokeStyle = COLORS.orange;
    strokeEllipse(ctx, x, top, r, r * 0.44);
  }
  const label = markLabel(note.mark);
  if (label && r > 9) drawText(ctx, label, x, top + 1, { size: Math.round(r * 0.72), color: COLORS.dark });
}

function drawCymbal(ctx, piece, x, y, r) {
  const ry = r * 0.44; // vista en perspectiva, el círculo se achata
  fillEllipse(ctx, x, y + r * 0.12, r, ry, '#6b3d08');
  fillEllipse(ctx, x, y, r, ry, piece.color);
  ctx.strokeStyle = '#7a4a0a66';
  ctx.lineWidth = Math.max(0.6, r * 0.03);
  for (const groove of [0.82, 0.6]) strokeEllipse(ctx, x, y, r * groove, ry * groove);
  fillEllipse(ctx, x, y - r * 0.06, r * 0.26, ry * 0.3, '#fff2c0');
}

function drawDrum(ctx, piece, x, y, r) {
  const ry = r * 0.44;
  const isSnare = piece.id === 'caja';
  const shell = isSnare ? '#8d8271' : piece.color;
  const rim = isSnare ? '#d8cdb9' : piece.color;
  const depth = r * 0.3;
  fillEllipse(ctx, x, y + depth, r, ry, shell);
  ctx.fillStyle = shell;
  ctx.fillRect(x - r, y, 2 * r, depth);
  ctx.fillStyle = '#0003'; // sombra en el lado derecho
  ctx.fillRect(x + r * 0.3, y, r * 0.7, depth);
  fillEllipse(ctx, x, y, r, ry, rim);
  fillEllipse(ctx, x, y, r * 0.84, ry * 0.82, COLORS.cream);
}

function drawKickBar(ctx, depth) {
  const back = project(depth + 0.022);
  const front = project(depth - 0.022);
  const base = project(depth - 0.04);
  const left = (p) => trackX(-1, p.scale);
  const right = (p) => trackX(1, p.scale);
  fillPolygon(ctx, '#a8371a', [
    [left(front), front.y],
    [right(front), front.y],
    [right(front), base.y + 2],
    [left(front), base.y + 2],
  ]);
  fillPolygon(ctx, COLORS.orange, [
    [left(back), back.y],
    [right(back), back.y],
    [right(front), front.y],
    [left(front), front.y],
  ]);
}
