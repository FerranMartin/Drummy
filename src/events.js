// Avisos entre módulos: la partida anuncia lo que pasa y la interfaz se entera,
// sin que la partida tenga que conocer la pantalla.
//
//   idle      no se está tocando (al abrir, al parar o al cambiar un ajuste)
//   start     empieza una partida
//   progress  un fotograma de la partida
//   hit       ({ piece, stamp }) alguien ha golpeado una pieza
//   score     ({ piece, result }) un golpe o un fallo ha cambiado la puntuación
//   finish    (resultado) la partida ha terminado
//   lesson    se ha abierto otra lección
//   screen    se ha cambiado de pantalla
//   language  ha cambiado el idioma
//   best      hay un nuevo récord o una lección superada
//   skip      se ha dado una lección por sabida
//   kit       se ha conectado una batería USB
//   noAudio   no se encuentra el audio de la canción
//   problem   (error) algo ha fallado, y la app ya se lo ha dicho al usuario
const listeners = new Map();

export function on(name, listener) {
  if (!listeners.has(name)) listeners.set(name, []);
  listeners.get(name).push(listener);
}

export function emit(name, detail) {
  for (const listener of listeners.get(name) ?? []) listener(detail);
}
