// Cómo se siente la mascota y cómo se mueve. Son números; los dibuja ui/mascot.js.
import { EXTRA, FAIR, GOOD, MISS, PERFECT } from './scoring.js';

// El ánimo va de 0 (triste) a 1 (feliz). Se empieza de buen humor.
export const START_MOOD = 0.75;

const MOOD_OF = { [PERFECT]: 1, [GOOD]: 0.85, [FAIR]: 0.5, [EXTRA]: 0.15, [MISS]: 0 };

// Cada golpe acerca el ánimo al suyo. Se alegra más deprisa de lo que se entristece, para animar.
export function nextMood(mood, result) {
  const target = MOOD_OF[result];
  return mood + (target - mood) * (target > mood ? 0.3 : 0.18);
}

// Lo levantada que está una baqueta, de 0 (golpea) a 1. Se turnan: la 0 da los tiempos
// pares y la 1 los impares. `beats` es la posición en la canción, en tiempos.
export function stickLift(beats, stick) {
  const turn = (((beats - stick) / 2) % 1) + 1; // en la entrada los tiempos son negativos
  return Math.sin(Math.PI * (turn % 1)) ** 0.6;
}

// El bote del cuerpo: 1 justo en el tiempo y baja a 0 antes del siguiente
export function bounce(beats) {
  const sinceBeat = beats - Math.floor(beats);
  return (1 - sinceBeat) ** 3;
}
