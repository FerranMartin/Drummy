// Medidas de la pista y perspectiva.
//
// La profundidad se mide con `depth`: 0 es la línea donde se golpea y 1 el fondo.
// project(depth) la convierte en altura de pantalla y escala.
//
// La pista solo tiene los carriles de las piezas que se tocan en la lección. Con pocos
// carriles es más estrecha, pero las notas miden siempre lo mismo.
import { KICK, LANE_COUNT } from '../core/pieces.js';

const MIN_WIDTH = 3; // la pista más estrecha, en carriles: si no, el bombo casi no se vería

export const layout = {
  width: 0,
  height: 0,
  lanes: [], // la pieza de cada carril, de izquierda a derecha
  hasKick: false,
  centerX: 0,
  halfTrack: 0, // media anchura de la pista en la línea de golpeo
  vanishY: 0, // altura hacia la que se juntan las líneas
  hitY: 0, // altura de la línea de golpeo
  padRadius: 0,
};

// `pieces` son las piezas que se tocan, como las da piecesIn()
export function updateLayout(width, height, pieces) {
  const lanes = pieces.filter((piece) => piece !== KICK);
  const halfLane = Math.min(width * 0.47, height * 0.62, 430) / LANE_COUNT;
  Object.assign(layout, {
    width,
    height,
    lanes,
    hasKick: pieces.includes(KICK),
    centerX: width / 2,
    halfTrack: halfLane * Math.max(lanes.length, MIN_WIDTH),
    vanishY: -height * 0.06,
    hitY: height * 0.74,
    padRadius: halfLane * 0.86,
  });
}

export function project(depth) {
  const scale = 1 / (1 + 2.4 * Math.max(depth, -0.36));
  return { scale, y: layout.vanishY + (layout.hitY - layout.vanishY) * scale };
}

// Horizontal: offset -1 es el borde izquierdo de la pista y 1 el derecho
export const trackX = (offset, scale = 1) => layout.centerX + offset * layout.halfTrack * scale;

// Los bordes del carril de una pieza. Las que no tienen carril (el bombo y las que no
// salen en la lección) ocupan toda la pista.
export function laneEdges(piece) {
  const lane = layout.lanes.indexOf(piece);
  if (lane < 0) return [-1, 1];
  const width = 2 / layout.lanes.length;
  return [-1 + lane * width, -1 + (lane + 1) * width];
}

export function laneX(piece, scale = 1) {
  const [left, right] = laneEdges(piece);
  return trackX((left + right) / 2, scale);
}

// La pieza que hay en un punto de la pantalla, o null si es por encima de las dianas
export function pieceAt(x, y) {
  const { hasKick, hitY, lanes, padRadius } = layout;
  if (y < hitY - padRadius * 1.9) return null;
  const kickTop = hitY + padRadius * 0.46 + 54;
  if (!lanes.length || (hasKick && y > kickTop)) return KICK;
  const lane = Math.floor(((x - trackX(-1)) / (trackX(1) - trackX(-1))) * lanes.length);
  return lanes[Math.max(0, Math.min(lanes.length - 1, lane))];
}

export const clamp01 = (value) => Math.max(0, Math.min(1, value));
