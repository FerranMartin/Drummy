// Medidas de la pista y perspectiva.
//
// La profundidad se mide con `depth`: 0 es la línea donde se golpea y 1 el fondo.
// project(depth) la convierte en altura de pantalla y escala.
import { LANE_COUNT } from '../data/pieces.js';

export const layout = {
  width: 0,
  height: 0,
  centerX: 0,
  halfTrack: 0, // media anchura de la pista en la línea de golpeo
  vanishY: 0, // altura hacia la que se juntan las líneas
  hitY: 0, // altura de la línea de golpeo
  padRadius: 0,
};

export function updateLayout(width, height) {
  const halfTrack = Math.min(width * 0.47, height * 0.62, 430);
  Object.assign(layout, {
    width,
    height,
    centerX: width / 2,
    halfTrack,
    vanishY: -height * 0.06,
    hitY: height * 0.74,
    padRadius: (halfTrack / LANE_COUNT) * 0.86,
  });
}

export function project(depth) {
  const scale = 1 / (1 + 2.4 * Math.max(depth, -0.36));
  return { scale, y: layout.vanishY + (layout.hitY - layout.vanishY) * scale };
}

// Horizontal: offset -1 es el borde izquierdo de la pista y 1 el derecho
export const trackX = (offset, scale = 1) => layout.centerX + offset * layout.halfTrack * scale;
export const laneOffset = (lane) => -1 + (2 * lane + 1) / LANE_COUNT;
export const laneX = (lane, scale = 1) => trackX(laneOffset(lane), scale);

export const clamp01 = (value) => Math.max(0, Math.min(1, value));
