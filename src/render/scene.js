// Pinta la pista entera en cada fotograma.
import { KICK, PIECES, piecesIn } from '../core/pieces.js';
import { BEATS_PER_BAR } from '../core/notes.js';
import { COUNT_IN_BEATS } from '../core/run.js';
import { partColor } from '../core/song.js';
import { MAX_WINDOW, PERFECT_WINDOW } from '../core/scoring.js';
import { currentLesson } from '../currentLesson.js';
import { on } from '../events.js';
import { effects, handleHit, idleView, run } from '../game.js';
import { keyName, pieceName, t } from '../i18n/index.js';
import { settings } from '../settings.js';
import { $ } from '../ui/dom.js';
import { createBackdrop } from './backdrop.js';
import { clamp01, laneX, layout, pieceAt, project, trackX, updateLayout } from './layout.js';
import { drawNotes, fadeInAt } from './notes.js';
import { COLORS, drawText, fillEllipse, fillPill, fillPolygon, strokeEllipse } from './shapes.js';

const BEATS_VISIBLE = 5; // cuántos tiempos se ven por delante

const canvas = $('cv');
const ctx = canvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let backdrop = null;

function resize() {
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!width || !height) return;
  const pixelRatio = Math.min(2, devicePixelRatio || 1);
  canvas.width = width * pixelRatio;
  canvas.height = height * pixelRatio;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  updateLayout(width, height, piecesIn(currentLesson().bars));
  backdrop = createBackdrop(pixelRatio);
}

export function drawScene(now) {
  if (!backdrop) return;
  const view = run || idleView;
  const lookahead = BEATS_VISIBLE * view.beat;
  // Con retardo calibrado, las notas también bajan más tarde
  const time = view.time - (run?.mode === 'play' ? settings.delayMs / 1000 : 0);

  ctx.drawImage(backdrop, 0, 0, layout.width, layout.height);
  drawBeatLines(ctx, view, time, lookahead);
  drawSections(ctx, view, time, lookahead);
  drawTargets(ctx, now);
  drawNotes(ctx, view.notes, time, lookahead);
  drawKeyLabels(ctx);
  drawTimingMeter(ctx, now);
  drawFloatingTexts(ctx, now);
}

// Una línea por tiempo, con su número al lado: 1, 2, 3, 4
function drawBeatLines(ctx, view, time, lookahead) {
  const { halfTrack } = layout;
  const totalBeats = view.barCount * BEATS_PER_BAR;
  const first = Math.max(-COUNT_IN_BEATS, Math.ceil(view.pulse.beatAt(time) - 0.3));
  for (let beat = first; beat <= totalBeats; beat++) {
    const depth = (view.pulse.timeAt(beat) - time) / lookahead;
    if (depth > 1.08) break;
    const { scale, y } = project(depth);
    const isBarStart = beat % BEATS_PER_BAR === 0;
    ctx.globalAlpha = fadeInAt(depth) * (depth < 0 ? 0.3 : 1);
    ctx.fillStyle = isBarStart ? '#ffffff80' : '#ffffff2e';
    ctx.fillRect(trackX(-1, scale), y, 2 * halfTrack * scale, (isBarStart ? 3 : 1.5) * scale + 0.4);
    if (depth > 0.06 && beat < totalBeats) {
      const number = (((beat % BEATS_PER_BAR) + BEATS_PER_BAR) % BEATS_PER_BAR) + 1;
      drawText(ctx, number, trackX(-1.05, scale) - 6, y, {
        size: Math.max(11, 20 * scale),
        color: COLORS.pink,
        align: 'right',
      });
    }
  }
  ctx.globalAlpha = 1;
}

// En una canción con partes, el nombre de la que empieza baja con su primer compás
function drawSections(ctx, view, time, lookahead) {
  for (const { bar, part } of view.sections) {
    const depth = (view.pulse.timeAt(bar * BEATS_PER_BAR) - time) / lookahead;
    if (bar >= view.barCount || depth < 0 || depth > 1.08) continue;
    const { scale, y } = project(depth);
    const color = partColor(part);
    ctx.globalAlpha = fadeInAt(depth);
    ctx.fillStyle = color;
    ctx.fillRect(trackX(-1, scale), y, 2 * layout.halfTrack * scale, 5 * scale);
    const size = Math.max(13, 26 * scale);
    drawText(ctx, t(`part.${part}`), layout.centerX, y - size * 0.6 - 24 * scale, { size, color });
  }
  ctx.globalAlpha = 1;
}

// glow va de 1 (recién golpeada) a 0 (apagada)
const glowOf = (piece, now, duration) => clamp01(1 - (now - effects.lastHitAt[piece]) / duration);

function drawTargets(ctx, now) {
  const { halfTrack, hasKick, hitY, lanes, padRadius } = layout;
  const kickGlow = hasKick ? glowOf(KICK, now, 200) : 0;
  ctx.fillStyle = hasKick ? `rgba(255, 107, 61, ${0.35 + kickGlow * 0.65})` : '#ffffff40';
  ctx.fillRect(trackX(-1), hitY - 3 - kickGlow * 4, 2 * halfTrack, 6 + kickGlow * 8);

  for (const piece of lanes) {
    const { color } = PIECES[piece];
    const x = laneX(piece);
    const glow = glowOf(piece, now, 220);
    if (glow) drawLaneBeam(ctx, piece, color, glow);

    const grow = 1.04 + glow * 0.1;
    fillEllipse(ctx, x, hitY, padRadius * grow, padRadius * 0.46 * grow, color);
    fillEllipse(ctx, x, hitY, padRadius * 0.88, padRadius * 0.385, glow ? color : COLORS.track);

    if (glow && !reducedMotion) {
      // onda que se expande
      const spread = 2 - glow * 0.9;
      ctx.globalAlpha = glow;
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      strokeEllipse(ctx, x, hitY, padRadius * spread, padRadius * 0.46 * spread);
      ctx.globalAlpha = 1;
    }
  }
}

function drawLaneBeam(ctx, piece, color, glow) {
  const { hitY } = layout;
  const far = project(0.45);
  const center = laneX(piece);
  const half = layout.padRadius * 1.16; // lo que ocupa la diana, aunque el carril sea más ancho
  const at = (side, scale) => layout.centerX + (center - layout.centerX + side * half) * scale;
  ctx.globalAlpha = glow * 0.55;
  fillPolygon(ctx, color, [
    [at(-1, 1), hitY],
    [at(1, 1), hitY],
    [at(1, far.scale), far.y],
    [at(-1, far.scale), far.y],
  ]);
  ctx.globalAlpha = 1;
}

function drawKeyLabels(ctx) {
  const { centerX, hasKick, height, hitY, lanes, padRadius } = layout;
  const y = hitY + padRadius * 0.46 + 20;
  const keyWidth = Math.min(34, padRadius * 1.86);
  for (const piece of lanes) {
    const x = laneX(piece);
    fillPill(ctx, x - keyWidth / 2, y - 13, keyWidth, 28, COLORS.cream);
    drawText(ctx, keyName(settings.keys[piece]).slice(0, 3), x, y + 2, { size: 16, color: '#3b0d18' });
    drawText(ctx, pieceName(PIECES[piece].id), x, y + 28, { size: 13, weight: 600, color: COLORS.pink });
  }
  if (!hasKick) return;
  const kickY = Math.min(height - 44, y + 58);
  fillPill(ctx, centerX - 90, kickY - 13, 180, 26, COLORS.orange);
  drawText(ctx, `${pieceName('bombo')}: ${keyName(settings.keys[KICK])}`, centerX, kickY + 1, {
    size: 14,
    color: COLORS.dark,
  });
}

// Barra inferior: dónde cayeron los últimos golpes, de pronto a tarde
function drawTimingMeter(ctx, now) {
  const { centerX, height, width } = layout;
  const y = height - 14;
  const half = Math.min(150, width * 0.28);
  const perfectHalf = (half * PERFECT_WINDOW) / MAX_WINDOW;
  ctx.fillStyle = '#ffffff30';
  ctx.fillRect(centerX - half, y - 2, 2 * half, 4);
  ctx.fillStyle = '#ffe07a';
  ctx.fillRect(centerX - perfectHalf, y - 2, 2 * perfectHalf, 4);
  ctx.fillStyle = COLORS.cream;
  ctx.fillRect(centerX - 1, y - 8, 2, 16);

  ctx.fillStyle = COLORS.orange;
  for (const mark of effects.marks) {
    ctx.globalAlpha = clamp01(1 - (now - mark.at) / 5000);
    ctx.fillRect(centerX + (mark.error / MAX_WINDOW) * half - 2, y - 7, 4, 14);
  }
  ctx.globalAlpha = 1;
  drawText(ctx, t('stage.early'), centerX - half - 8, y, {
    size: 13,
    weight: 600,
    color: COLORS.pink,
    align: 'right',
  });
  drawText(ctx, t('stage.late'), centerX + half + 8, y, {
    size: 13,
    weight: 600,
    color: COLORS.pink,
    align: 'left',
  });
}

function drawFloatingTexts(ctx, now) {
  const { hitY, padRadius } = layout;
  for (const { piece, text, color, at } of effects.texts) {
    const age = (now - at) / 650;
    if (age > 1) continue;
    const isKick = piece === KICK;
    const x = laneX(piece);
    const y = hitY - padRadius * 0.7 - (isKick ? 26 : 0) - (reducedMotion ? 0 : age * 22);
    ctx.globalAlpha = 1 - age * age;
    ctx.font = '700 17px Figtree, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#1d060c';
    ctx.lineWidth = 4;
    ctx.strokeText(text, x, y);
    drawText(ctx, text, x, y, { size: 17, color });
  }
  ctx.globalAlpha = 1;
}

// Tocar en la pantalla
canvas.addEventListener('pointerdown', (event) => {
  const box = canvas.getBoundingClientRect();
  const piece = pieceAt(event.clientX - box.left, event.clientY - box.top);
  if (piece !== null) handleHit(piece, 0.8, event.timeStamp, 'touch');
});

on('lesson', resize); // cada lección tiene sus carriles
new ResizeObserver(resize).observe($('stage'));
resize();
