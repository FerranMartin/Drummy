// Las reglas de los caminos. `passed` es { clave de la lección: true }.
import { accuracyOf, isCleanRun } from './scoring.js';

// Precisión que pide. Las de "paso a paso" también se superan tocándolas con ritmo.
export const goalOf = (lesson) => lesson.goal ?? 70;

// ¿Se supera la lección con esta partida?
export function passesLesson(lesson, result, bpm) {
  if (result.mode === 'wait') return lesson.mode === 'wait' && isCleanRun(result);
  return result.mode === 'play' && bpm >= lesson.bpm && accuracyOf(result.counts) >= goalOf(lesson);
}

// La primera está abierta; las demás, cuando se supera la anterior
export const isUnlocked = (lessons, index, passed) =>
  index === 0 || Boolean(passed[lessons[index].id] || passed[lessons[index - 1].id]);

export const countPassed = (lessons, passed) => lessons.filter(({ id }) => passed[id]).length;

// Por dónde seguir: la primera sin superar o, con el camino completo, la última
export const lessonToContinue = (lessons, passed) => lessons.find(({ id }) => !passed[id]) ?? lessons.at(-1);
