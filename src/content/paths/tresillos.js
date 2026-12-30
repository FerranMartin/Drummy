import { withCrash } from '../patterns.js';

// Aquí cada tiempo tiene tres pasos, no cuatro
const FIRST_BEAT = 'x.. ... ... ...';
const ONE_AND_THREE = 'x.. ... x.. ...';
const BACKBEAT = '... x.. ... x..';
const ALTERNATING = 'DID IDI DID IDI';

const blues = { charles: 'xxx xxx xxx xxx', bombo: ONE_AND_THREE, caja: BACKBEAT };
const shuffle = { charles: 'x.x x.x x.x x.x', bombo: ONE_AND_THREE, caja: BACKBEAT };
const shuffleKick = { ...shuffle, bombo: 'x.. ..x x.. ...' };
const HATS_AFTER_CRASH = '..x x.x x.x x.x';

const twoBeatFill = {
  charles: 'x.x x.x ... ...',
  bombo: FIRST_BEAT,
  caja: '... x.. DID ...',
  tom1: '... ... ... IDI',
};
const fullFill = {
  caja: 'DID ... ... ...',
  tom1: '... IDI ... ...',
  tom2: '... ... DID ...',
  base: '... ... ... IDI',
};

const song = [
  withCrash(shuffle, HATS_AFTER_CRASH),
  shuffle,
  shuffle,
  twoBeatFill,
  withCrash(shuffleKick, HATS_AFTER_CRASH),
  shuffleKick,
  shuffleKick,
  fullFill,
];

export default {
  id: 'tresillos',
  name: 'Tresillos y shuffle',
  description: 'Dividir el tiempo en tres: blues lento, shuffle y swing.',
  lessons: [
    {
      id: 'contar',
      name: 'Tres por tiempo',
      bpm: 60,
      bars: [{ caja: ALTERNATING }],
      tip: 'Tres golpes iguales entre clic y clic. Al alternar manos, cada tiempo empieza con una distinta.',
      count: 'Cuenta: 1 y a, 2 y a, 3 y a, 4 y a.',
    },
    {
      id: 'con-bombo',
      name: 'Tresillos con el pie',
      bpm: 60,
      bars: [{ caja: ALTERNATING, bombo: 'x.. x.. x.. x..' }],
      tip: 'El bombo marca cada tiempo. Unas veces cae con la derecha y otras con la izquierda: es lo normal.',
      count: 'El bombo va con los números.',
    },
    {
      id: 'blues-paso',
      name: 'Blues lento, paso a paso',
      mode: 'wait',
      bpm: 60,
      bars: [blues],
      tip: 'El ritmo base de siempre, pero con tres golpes de charles por tiempo. Todo con la mano derecha.',
      count: 'Bombo en 1 y 3, caja en 2 y 4.',
    },
    {
      id: 'blues',
      name: 'Blues lento',
      bpm: 60,
      barCount: 8,
      bars: [blues],
      tip: 'Ahora con el pulso. Es lento: deja que cada tiempo respire y no te adelantes.',
      count: 'Cuenta: 1 y a, 2 y a, 3 y a, 4 y a.',
    },
    {
      id: 'charles-shuffle',
      name: 'Quita el del medio',
      bpm: 70,
      bars: [{ charles: shuffle.charles }],
      tip: 'Toca el primero y el tercero de cada tres y calla el del medio. Eso es el shuffle: largo, corto, largo, corto.',
      count: 'Cuenta: 1 (y) a, 2 (y) a, 3 (y) a, 4 (y) a.',
    },
    {
      id: 'shuffle-paso',
      name: 'Shuffle, paso a paso',
      mode: 'wait',
      bpm: 70,
      bars: [shuffle],
      tip: 'Bombo y caja debajo del charles. Los golpes cortos van siempre solos.',
      count: 'Bombo, corto, caja, corto, y otra vez igual.',
    },
    {
      id: 'shuffle',
      name: 'Shuffle',
      bpm: 80,
      barCount: 8,
      bars: [shuffle],
      tip: 'Tiene que balancearse, como al andar. Si te suena recto, acerca el golpe corto al tiempo siguiente.',
      count: 'Cuenta: 1 (y) a, 2 (y) a, 3 (y) a, 4 (y) a.',
    },
    {
      id: 'shuffle-bombo',
      name: 'El bombo también se balancea',
      bpm: 80,
      barCount: 8,
      bars: [shuffleKick],
      tip: 'Un bombo más en el golpe corto antes del 3. Pie y charles caen juntos.',
      count: 'El bombo cae en 1, en el “a” del 2 y en 3.',
    },
    {
      id: 'remate',
      name: 'Remate en tresillos',
      bpm: 70,
      barCount: 8,
      bars: [shuffle, twoBeatFill],
      tip: 'Seis golpes seguidos, tres en la caja y tres en el tom 1. El tom empieza con la izquierda.',
      count: 'Cuenta: 3 y a (caja), 4 y a (tom 1).',
    },
    {
      id: 'ride-swing',
      name: 'El ride del jazz',
      bpm: 90,
      bars: [{ ride: 'x.. x.x x.. x.x' }],
      tip: 'El patrón más conocido del jazz: un golpe largo y luego largo y corto. Déjalo sonar, sin apretar la baqueta.',
      count: 'Cuenta: 1, 2 a, 3, 4 a.',
    },
    {
      id: 'swing',
      name: 'Swing',
      bpm: 95,
      barCount: 8,
      bars: [{ ride: 'x.. x.x x.. x.x', bombo: ONE_AND_THREE, caja: BACKBEAT }],
      tip: 'Añade bombo y caja, muy suaves. En el swing manda el ride; lo demás acompaña.',
      count: 'Cuenta: 1, 2 a, 3, 4 a.',
    },
    {
      id: 'cancion',
      name: 'Un blues entero',
      bpm: 85,
      barCount: 16,
      goal: 80,
      bars: song,
      tip: 'Shuffle, remate corto, crash, bombo balanceado y vuelta entera. Dos veces seguidas.',
      count: 'Remates en los compases 4, 8, 12 y 16.',
    },
  ],
};
