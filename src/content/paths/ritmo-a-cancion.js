import { BACKBEAT, EIGHTHS, ONE_AND_THREE, QUARTERS } from '../patterns.js';

const FIRST_BEAT = 'x... .... .... ....';

// Los compases con los que se monta todo el camino
const basic = { charles: EIGHTHS, bombo: ONE_AND_THREE, caja: BACKBEAT };
const doubleKick = { ...basic, bombo: 'x... .... x.x. ....' };
const earlyKick = { ...basic, bombo: 'x... ..x. x... ....' };

// La mano derecha toca el crash en el 1, así que el charles entra después
const withCrash = (bar) => ({ ...bar, crash: FIRST_BEAT, charles: '..x. x.x. x.x. x.x.' });

// Los remates van en corcheas, a la misma velocidad que el charles, empezando con la derecha
const oneBeatFill = { ...basic, charles: 'x.x. x.x. x.x. ....', caja: '.... x... .... D.I.' };
const twoBeatFill = {
  charles: 'x.x. x.x. .... ....',
  bombo: FIRST_BEAT,
  caja: '.... x... D.I. ....',
  tom1: '.... .... .... D.I.',
};
const fullFill = {
  caja: 'D.I. .... .... ....',
  tom1: '.... D.I. .... ....',
  tom2: '.... .... D.I. ....',
  base: '.... .... .... D.I.',
};

const song = [
  withCrash(basic),
  basic,
  basic,
  twoBeatFill,
  withCrash(doubleKick),
  doubleKick,
  doubleKick,
  fullFill,
];

export default {
  id: 'ritmo-a-cancion',
  name: 'De un ritmo a una canción',
  description:
    'Mueve el bombo, marca los cambios con el crash y haz tus primeros remates sin perder el pulso.',
  lessons: [
    // Mover el bombo
    {
      id: 'bombo-doble',
      name: 'Dos bombos seguidos',
      bpm: 65,
      bars: [doubleKick],
      tip: 'El ritmo de siempre, con un bombo más justo después del 3. La mano derecha sigue igual: solo cambia el pie.',
      count: 'El bombo cae en 1, en 3 y en el “y” del 3.',
    },
    {
      id: 'bombo-adelantado',
      name: 'El bombo se adelanta',
      mode: 'wait',
      bpm: 65,
      bars: [earlyKick],
      tip: 'Ahora el bombo de más llega antes del 3, justo después de la caja. La pista te espera: fíjate en el orden.',
      count: 'El bombo cae en 1, en el “y” del 2 y en 3.',
    },
    {
      id: 'dos-ritmos',
      name: 'Un compás de cada',
      bpm: 65,
      barCount: 8,
      bars: [doubleKick, earlyKick],
      tip: 'Alterna los dos ritmos anteriores, un compás cada uno. Piensa en el siguiente antes de que llegue.',
      count: 'Primero el “y” del 3 y, en el otro compás, el “y” del 2.',
    },
    {
      id: 'bombo-negras',
      name: 'Bombo en los cuatro tiempos',
      bpm: 75,
      bars: [{ ...basic, bombo: QUARTERS }],
      tip: 'El pie marca todos los tiempos, como un reloj. En 2 y 4 suenan a la vez charles, caja y bombo.',
      count: 'Cuenta: 1 y 2 y 3 y 4 y. El bombo va con los números.',
    },

    // Marcar el principio
    {
      id: 'crash-bombo',
      name: 'Crash y bombo en el 1',
      bpm: 65,
      bars: [{ crash: FIRST_BEAT, bombo: ONE_AND_THREE, caja: BACKBEAT }],
      tip: 'El crash casi nunca va solo: el bombo le da cuerpo. Tócalos juntos en el 1, sin charles todavía.',
      count: 'Cuenta: crash, 2, 3, 4.',
    },
    {
      id: 'crash-charles',
      name: 'Del crash al charles',
      bpm: 60,
      bars: [withCrash(basic)],
      tip: 'La mano derecha toca el crash y vuelve enseguida al charles, en el “y” del 1. Empieza a volver en cuanto suene.',
      count: 'Cuenta: crash y 2 y 3 y 4 y.',
    },
    {
      id: 'crash-cada-cuatro',
      name: 'Un crash cada cuatro compases',
      bpm: 75,
      barCount: 8,
      bars: [withCrash(basic), basic, basic, basic],
      tip: 'Las canciones suelen ir en grupos de cuatro compases, y el crash anuncia que empieza uno. No pierdas la cuenta.',
      count: 'Cuenta el compás en el 1: 1, 2, 3, 4; 2, 2, 3, 4; 3, 2, 3, 4; 4, 2, 3, 4.',
    },

    // Primeros remates
    {
      id: 'remate-un-tiempo',
      name: 'Tu primer remate',
      bpm: 65,
      barCount: 8,
      bars: [basic, oneBeatFill],
      tip: 'En el 4 del segundo compás la derecha deja el charles y toca la caja con la izquierda: derecha, izquierda. Y vuelve al ritmo.',
      count: 'El remate va en “4 y”, igual de rápido que el charles.',
    },
    {
      id: 'remate-dos-tiempos',
      name: 'De la caja al tom',
      bpm: 65,
      barCount: 8,
      bars: [basic, twoBeatFill],
      tip: 'El remate empieza ahora en el 3: dos golpes en la caja y dos en el tom 1. No corras, que es donde todo el mundo se acelera.',
      count: 'Cuenta: 3 y (caja), 4 y (tom 1).',
    },
    {
      id: 'remate-entero',
      name: 'La vuelta entera',
      mode: 'wait',
      bpm: 60,
      bars: [basic, fullFill],
      tip: 'Un compás entero de remate: dos golpes en cada tambor, de izquierda a derecha. Sin prisa, la pista te espera.',
      count: 'Caja, tom 1, tom 2, tom base: dos golpes en cada uno.',
    },
    {
      id: 'remate-crash',
      name: 'Remate y crash',
      bpm: 65,
      barCount: 8,
      bars: [withCrash(basic), fullFill],
      tip: 'El remate no acaba en el último tom, sino en el crash del compás siguiente. Tócalo con el bombo y sigue con el ritmo.',
      count: 'Cuenta: 1 y 2 y 3 y 4 y, ¡crash!',
    },

    // Todo junto
    {
      id: 'cancion',
      name: 'Ocho compases de canción',
      bpm: 70,
      barCount: 8,
      bars: song,
      tip: 'Cuatro compases con el primer ritmo y un remate corto. Luego crash, cuatro con dos bombos seguidos y la vuelta entera.',
      count: 'Los remates llegan en los compases 4 y 8.',
    },
    {
      id: 'cancion-a-tempo',
      name: 'Tu primera canción',
      bpm: 90,
      barCount: 16,
      goal: 80,
      bars: song,
      tip: 'Lo mismo dos veces seguidas, a 90 pulsos por minuto. Empieza más lento y sube poco a poco. Si fallas, sigue: la música no para.',
      count: 'Remates en los compases 4, 8, 12 y 16.',
    },
  ],
};
