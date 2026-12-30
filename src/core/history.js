// Deshacer y rehacer: guarda las versiones por las que se ha pasado.
const LIMIT = 100;

export const createHistory = (present) => ({ past: [], present, future: [] });

// Con merge, el cambio se suma al anterior: pintar varias casillas de un trazo se deshace de una vez.
export function change(history, next, { merge = false } = {}) {
  if (next === history.present) return history;
  const past = merge ? history.past : [...history.past, history.present].slice(-LIMIT);
  return { past, present: next, future: [] };
}

export function undo({ past, present, future }) {
  if (!past.length) return { past, present, future };
  return { past: past.slice(0, -1), present: past.at(-1), future: [present, ...future] };
}

export function redo({ past, present, future }) {
  if (!future.length) return { past, present, future };
  return { past: [...past, present], present: future[0], future: future.slice(1) };
}
