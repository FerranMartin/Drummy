// El fondo: telón, focos y pista. No cambia, así que se dibuja una vez y se reutiliza.
import { LANE_COUNT } from '../data/pieces.js';
import { layout, project, trackX } from './layout.js';
import { COLORS, fillPolygon } from './shapes.js';

export function createBackdrop(pixelRatio) {
  const backdrop = document.createElement('canvas');
  backdrop.width = layout.width * pixelRatio;
  backdrop.height = layout.height * pixelRatio;
  const ctx = backdrop.getContext('2d');
  ctx.scale(pixelRatio, pixelRatio);
  paintCurtain(ctx);
  paintSpotlights(ctx);
  paintTrack(ctx);
  return backdrop;
}

function paintCurtain(ctx) {
  const { width, height } = layout;
  const folds = Math.max(8, Math.round(width / 70));
  const foldWidth = width / folds;
  for (let i = 0; i < folds; i++) {
    const cloth = ctx.createLinearGradient(i * foldWidth, 0, (i + 1) * foldWidth, 0);
    cloth.addColorStop(0, '#4d0f1e');
    cloth.addColorStop(0.45, '#7c1d31');
    cloth.addColorStop(1, '#3a0a16');
    ctx.fillStyle = cloth;
    ctx.fillRect(i * foldWidth, 0, foldWidth + 1, height);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, '#1d060c33');
  shade.addColorStop(0.6, '#1d060ccc');
  shade.addColorStop(1, '#1d060c');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
}

function paintSpotlights(ctx) {
  const { width, height, centerX } = layout;
  const bottom = height * 0.9;
  for (const side of [-1, 1]) {
    const beam = ctx.createLinearGradient(0, 0, 0, bottom);
    beam.addColorStop(0, '#ffe2a855');
    beam.addColorStop(1, '#ffe2a800');
    const lampX = centerX + side * width * 0.42;
    const floorX = centerX + side * width * 0.1;
    fillPolygon(ctx, beam, [
      [lampX - 12, 0],
      [lampX + 12, 0],
      [floorX + width * 0.16, bottom],
      [floorX - width * 0.16, bottom],
    ]);
  }
}

function paintTrack(ctx) {
  const far = project(1.15);
  const near = project(-0.45);
  const at = (edge, offset) => [trackX(offset, edge.scale), edge.y];
  const strip = (fill, from, to) =>
    fillPolygon(ctx, fill, [at(far, from), at(far, to), at(near, to), at(near, from)]);

  const floor = ctx.createLinearGradient(0, far.y, 0, layout.hitY);
  floor.addColorStop(0, '#1a0509');
  floor.addColorStop(1, COLORS.track);
  strip(floor, -1, 1);

  ctx.strokeStyle = '#ffffff1c';
  for (let i = 1; i < LANE_COUNT; i++) {
    const offset = -1 + (2 * i) / LANE_COUNT;
    ctx.beginPath();
    ctx.moveTo(...at(far, offset));
    ctx.lineTo(...at(near, offset));
    ctx.stroke();
  }

  // Los bordes son dos baquetas de arce
  for (const side of [-1, 1]) {
    strip('#d9a066', side, side * 1.05);
    strip('#f6cf9a', side, side * 1.015);
  }
}
