// Patrones que se repiten en muchas lecciones, para no escribirlos cada vez.
// Los espacios separan los tiempos y no cuentan.

export const QUARTERS = 'x... x... x... x...'; // negras: un golpe por tiempo
export const EIGHTHS = 'x.x. x.x. x.x. x.x.'; // corcheas: dos golpes por tiempo
export const BACKBEAT = '.... x... .... x...'; // tiempos 2 y 4, lo típico de la caja
export const ONE_AND_THREE = 'x... .... x... ....'; // tiempos 1 y 3, lo típico del bombo
export const FIRST_BEAT = 'x... .... .... ....'; // solo el 1

// Compases enteros
export const ROCK = { charles: EIGHTHS, bombo: ONE_AND_THREE, caja: BACKBEAT };

// El mismo compás empezando con un crash en el 1. La mano que lo toca es la del charles, así
// que `hats` es la fila del charles sin ese primer golpe.
export const withCrash = (bar, hats = '..x. x.x. x.x. x.x.') => ({
  ...bar,
  crash: 'x' + '.'.repeat(hats.replaceAll(' ', '').length - 1),
  charles: hats,
});
