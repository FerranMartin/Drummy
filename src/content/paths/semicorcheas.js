import { FIRST_BEAT, ONE_AND_THREE, ROCK, withCrash } from '../patterns.js';

// El charles a dos manos: en 2 y 4 la derecha baja a la caja
const twoHands = { charles: 'DIDI .IDI DIDI .IDI', bombo: ONE_AND_THREE, caja: '.... D... .... D...' };

const kickBeforeSnare = { ...ROCK, bombo: 'x..x .... x..x ....' };
const kickBeforeThree = { ...ROCK, bombo: 'x... ...x x... ....' };

const oneBeatFill = { ...ROCK, charles: 'x.x. x.x. x.x. ....', caja: '.... x... .... DIDI' };
const twoBeatFill = {
  charles: 'x.x. x.x. .... ....',
  bombo: FIRST_BEAT,
  caja: '.... x... DIDI ....',
  tom1: '.... .... .... DIDI',
};
const fullFill = {
  caja: 'DIDI .... .... ....',
  tom1: '.... DIDI .... ....',
  tom2: '.... .... DIDI ....',
  base: '.... .... .... DIDI',
};
const gallopFill = {
  caja: 'D.DI D.DI .... ....',
  tom1: '.... .... D.DI ....',
  base: '.... .... .... D.DI',
};

const song = [
  withCrash(ROCK),
  ROCK,
  ROCK,
  twoBeatFill,
  withCrash(kickBeforeThree),
  kickBeforeThree,
  kickBeforeThree,
  fullFill,
];

export default {
  id: 'semicorcheas',
  name: 'Semicorcheas',
  description: 'Cuatro golpes por tiempo en el charles, en el bombo y en los remates.',
  lessons: [
    {
      id: 'contar',
      name: '1 e y a',
      bpm: 60,
      bars: [{ caja: 'DIDI D... DIDI D...' }],
      tip: 'Un tiempo de cuatro golpes y otro de uno solo. Así se oye cuánto caben entre dos clics.',
      count: 'Cuenta: 1 e y a, 2, 3 e y a, 4.',
    },
    {
      id: 'charles-dos-manos',
      name: 'El charles a dos manos',
      bpm: 55,
      bars: [{ charles: 'DIDI DIDI DIDI DIDI' }],
      tip: 'A esta velocidad una mano se cansa, así que se reparten el trabajo. Que no se note cuál toca.',
      count: 'Cuenta: 1 e y a, 2 e y a, 3 e y a, 4 e y a.',
    },
    {
      id: 'dos-manos-paso',
      name: 'La derecha baja a la caja',
      mode: 'wait',
      bpm: 55,
      bars: [twoHands],
      tip: 'En 2 y 4 la mano derecha deja el charles, toca la caja y vuelve. La izquierda no se mueve del charles.',
      count: 'Caja en el 2 y en el 4, siempre con la derecha.',
    },
    {
      id: 'dos-manos-ritmo',
      name: 'El ritmo a dos manos',
      bpm: 60,
      barCount: 8,
      bars: [twoHands],
      tip: 'El mismo ritmo, ahora con el pulso. Suena rápido aunque el tempo sea lento.',
      count: 'Cuenta: 1 e y a, caja e y a, 3 e y a, caja e y a.',
    },
    {
      id: 'bombo-antes-caja',
      name: 'Un bombo muy pegado a la caja',
      mode: 'wait',
      bpm: 60,
      bars: [kickBeforeSnare],
      tip: 'El charles vuelve a corcheas. El segundo bombo cae solo, entre dos golpes de charles y justo antes de la caja.',
      count: 'El bombo cae en 1, en el “a” del 1, en 3 y en el “a” del 3.',
    },
    {
      id: 'bombo-antes-caja-ritmo',
      name: 'Pegado a la caja, con ritmo',
      bpm: 60,
      barCount: 8,
      bars: [kickBeforeSnare],
      tip: 'Lo mismo a tempo. Si dudas, cuenta las cuatro partes en voz alta: el bombo va con la “a”.',
      count: 'Cuenta: 1 e y a, caja, 3 e y a, caja.',
    },
    {
      id: 'bombo-antes-tres',
      name: 'Dos bombos en el centro',
      bpm: 60,
      barCount: 8,
      bars: [kickBeforeThree],
      tip: 'Ahora el bombo de más va justo antes del 3: dos golpes de pie muy seguidos en mitad del compás.',
      count: 'El bombo cae en 1, en el “a” del 2 y en 3.',
    },
    {
      id: 'remate-un-tiempo',
      name: 'Cuatro golpes de remate',
      bpm: 60,
      barCount: 8,
      bars: [ROCK, oneBeatFill],
      tip: 'El remate cabe en un solo tiempo: cuatro golpes de caja en el 4 del segundo compás. Van el doble de rápido que el charles.',
      count: 'Cuenta el remate: 4 e y a.',
    },
    {
      id: 'remate-dos-tiempos',
      name: 'Caja y tom, cuatro y cuatro',
      bpm: 60,
      barCount: 8,
      bars: [ROCK, twoBeatFill],
      tip: 'Cuatro golpes en la caja y cuatro en el tom 1. No aceleres al cambiar de tambor.',
      count: 'Cuenta: 3 e y a (caja), 4 e y a (tom 1).',
    },
    {
      id: 'remate-entero',
      name: 'Un compás de semicorcheas',
      mode: 'wait',
      bpm: 55,
      bars: [ROCK, fullFill],
      tip: 'Dieciséis golpes, cuatro en cada tambor. Prepara el brazo un poco antes de cada cambio.',
      count: 'Caja, tom 1, tom 2, tom base: cuatro golpes en cada uno.',
    },
    {
      id: 'galope',
      name: 'Remate al galope',
      bpm: 60,
      barCount: 8,
      bars: [ROCK, gallopFill],
      tip: 'No hace falta llenarlo todo. Quita el segundo golpe de cada tiempo y el remate galopa: uno largo y dos cortos.',
      count: 'Cuenta: 1 y a, 2 y a, 3 y a, 4 y a.',
    },
    {
      id: 'cancion',
      name: 'Ocho compases con semicorcheas',
      bpm: 65,
      barCount: 8,
      bars: song,
      tip: 'Cuatro compases de rock y un remate de dos tiempos. Luego crash, bombo en el centro y remate entero.',
      count: 'Los remates llegan en los compases 4 y 8.',
    },
    {
      id: 'cancion-a-tempo',
      name: 'La canción, a 80',
      bpm: 80,
      barCount: 16,
      goal: 80,
      bars: song,
      tip: 'Dos vueltas a 80 pulsos por minuto. Si el remate se te atraganta, baja el tempo: vale más lento y parejo.',
      count: 'Remates en los compases 4, 8, 12 y 16.',
    },
  ],
};
