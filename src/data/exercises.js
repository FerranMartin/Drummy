// Los ejercicios.
//
// Cada compás es { pieza: patrón }. En el patrón, 'x' es un golpe y '.' un silencio.
// El compás siempre dura 4 tiempos y se reparte entre los pasos del patrón:
//   16 pasos = semicorcheas (4 por tiempo)
//   12 pasos = tresillos    (3 por tiempo)
//
//   bars      uno o varios compases, que se repiten hasta completar la duración elegida
//   sticking  opcional: mano de cada golpe, D (derecha) o I (izquierda)
//   tip       cómo tocarlo
//   count     cómo contarlo

// Patrones que se repiten en muchos ritmos
const EIGHTHS = 'x.x.x.x.x.x.x.x.'; // corcheas
const BACKBEAT = '....x.......x...'; // tiempos 2 y 4
const ONE_AND_THREE = 'x.......x.......'; // tiempos 1 y 3

export const EXERCISES = [
  {
    group: 'Primeros golpes',
    name: 'El pulso',
    bpm: 70,
    bars: [{ caja: 'x...x...x...x...' }],
    sticking: { caja: 'D...I...D...I...' },
    tip: 'Un golpe de caja en cada tiempo, alternando derecha (D) e izquierda (I). Deja que la baqueta rebote sola.',
    count: 'Cuenta: 1, 2, 3, 4.',
  },
  {
    group: 'Primeros golpes',
    name: 'Bombo y caja',
    bpm: 70,
    bars: [{ bombo: ONE_AND_THREE, caja: BACKBEAT }],
    tip: 'El pie derecho toca el bombo en 1 y 3. La mano izquierda responde en la caja en 2 y 4.',
    count: 'Cuenta: bombo, caja, bombo, caja.',
  },
  {
    group: 'Primeros golpes',
    name: 'Corcheas en el charles',
    bpm: 70,
    bars: [{ charles: EIGHTHS }],
    tip: 'Mano derecha en el charles (hi-hat), dos golpes por tiempo. Busca que todos suenen igual.',
    count: 'Cuenta: 1 y 2 y 3 y 4 y.',
  },
  {
    group: 'Ritmos',
    name: 'Primer ritmo',
    bpm: 65,
    bars: [{ charles: 'x...x...x...x...', bombo: ONE_AND_THREE, caja: BACKBEAT }],
    tip: 'El charles marca los cuatro tiempos. Debajo van el bombo en 1 y 3 y la caja en 2 y 4.',
    count: 'Los golpes que llegan juntos deben sonar como uno solo.',
  },
  {
    group: 'Ritmos',
    name: 'Ritmo de rock',
    bpm: 70,
    bars: [{ charles: EIGHTHS, bombo: ONE_AND_THREE, caja: BACKBEAT }],
    tip: 'Igual que el anterior, con el charles en corcheas. Es la base de miles de canciones.',
    count: 'Cuenta: 1 y 2 y 3 y 4 y.',
  },
  {
    group: 'Ritmos',
    name: 'Bombo doble',
    bpm: 75,
    bars: [{ charles: EIGHTHS, bombo: 'x.......x.x.....', caja: BACKBEAT }],
    tip: 'Añade un segundo bombo justo después del 3. La mano del charles no se altera.',
    count: 'El bombo cae en 1, en 3 y en el “y” del 3.',
  },
  {
    group: 'Ritmos',
    name: 'Disco',
    bpm: 100,
    bars: [{ bombo: 'x...x...x...x...', charles: '..x...x...x...x.', caja: BACKBEAT }],
    tip: 'Bombo en todos los tiempos y charles entre medias. Pie y mano derecha se alternan.',
    count: 'Cuenta: bombo y, bombo y, bombo y, bombo y.',
  },
  {
    group: 'Ritmos',
    name: 'Shuffle',
    bpm: 80,
    bars: [{ charles: 'x.xx.xx.xx.x', bombo: 'x.....x.....', caja: '...x.....x..' }],
    tip: 'Cada tiempo se divide en tres y se toca el primero y el tercero. Tiene que balancearse.',
    count: 'Cuenta: 1 (y) a, 2 (y) a, 3 (y) a, 4 (y) a.',
  },
  {
    group: 'Ritmos',
    name: 'Swing en el ride',
    bpm: 95,
    bars: [{ ride: 'x..x.xx..x.x', bombo: 'x.....x.....', caja: '...x.....x..' }],
    tip: 'La mano derecha pasa al ride con el patrón clásico del jazz. Bombo y caja, muy suaves.',
    count: 'Cuenta: 1, 2 a, 3, 4 a.',
  },
  {
    group: 'Ritmos',
    name: 'Funk',
    bpm: 75,
    bars: [{ charles: EIGHTHS, bombo: 'x.x.......x..x..', caja: BACKBEAT }],
    tip: 'El bombo cae en sitios inesperados. Apréndelo antes en “Paso a paso”.',
    count: 'Bombo en 1, en el “y” del 1, en el “y” del 3 y justo después del 4.',
  },
  {
    group: 'Manos',
    name: 'Golpes alternos',
    bpm: 55,
    bars: [{ caja: 'xxxxxxxxxxxxxxxx' }],
    sticking: { caja: 'DIDIDIDIDIDIDIDI' },
    tip: 'Cuatro golpes por tiempo, siempre alternando manos. Muñecas sueltas y sin prisa.',
    count: 'Cuenta: 1 e y a, 2 e y a, 3 e y a, 4 e y a.',
  },
  {
    group: 'Manos',
    name: 'Paradiddle',
    bpm: 80,
    bars: [{ caja: EIGHTHS }],
    sticking: { caja: 'D.I.D.D.I.D.I.I.' },
    tip: 'El ejercicio de manos más famoso: derecha, izquierda, derecha, derecha, y al revés.',
    count: 'D I D D, I D I I.',
  },
  {
    group: 'Manos',
    name: 'Vuelta a los toms',
    bpm: 55,
    bars: [
      {
        caja: 'xxxx............',
        tom1: '....xxxx........',
        tom2: '........xxxx....',
        base: '............xxxx',
      },
    ],
    sticking: {
      caja: 'DIDI............',
      tom1: '....DIDI........',
      tom2: '........DIDI....',
      base: '............DIDI',
    },
    tip: 'Cuatro golpes en cada tambor, de izquierda a derecha. Mueve los brazos antes de que cambie el tiempo.',
    count: 'Caja, tom 1, tom 2, tom base.',
  },
  {
    group: 'Todo junto',
    name: 'Ritmo con remate',
    bpm: 70,
    bars: [
      { crash: 'x...............', charles: '..x.x.x.x.x.x.x.', bombo: ONE_AND_THREE, caja: BACKBEAT },
      { charles: EIGHTHS, bombo: ONE_AND_THREE, caja: BACKBEAT },
      { charles: EIGHTHS, bombo: ONE_AND_THREE, caja: BACKBEAT },
      {
        charles: 'x.x.x.x.........',
        bombo: 'x...............',
        caja: '....x...x.x.....',
        tom1: '............x...',
        base: '..............x.',
      },
    ],
    tip: 'Tres compases de rock y, al final del cuarto, un remate por los toms que lleva al crash del siguiente.',
    count: 'El crash y el bombo del 1 van juntos.',
  },
];
