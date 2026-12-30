import { BACKBEAT, FIRST_BEAT, ONE_AND_THREE, QUARTERS, ROCK, withCrash } from '../patterns.js';

// `>` es un golpe fuerte y `o`, el charles abierto. Se ven y suenan, pero no se puntúan.
const accented = { ...ROCK, charles: '>.x. >.x. >.x. >.x.' };
const openAtEnd = { ...ROCK, charles: 'x.x. x.x. x.x. x.o.' };
const openTwice = { ...ROCK, charles: 'x.x. x.o. x.x. x.o.' };
const openDisco = { charles: 'x.o. x.o. x.o. x.o.', bombo: QUARTERS, caja: BACKBEAT };
const accentFill = {
  caja: '>IDI .... .... ....',
  tom1: '.... >IDI .... ....',
  tom2: '.... .... >IDI ....',
  base: '.... .... .... >IDI',
};

export default {
  id: 'abierto-y-acentos',
  name: 'Charles abierto y acentos',
  description:
    'Que no todo suene igual: golpes fuertes y flojos, y el charles que se abre y se cierra. La app puntúa cuándo tocas; la fuerza y la apertura las vigilas tú.',
  lessons: [
    {
      id: 'acento-uno',
      name: 'Uno fuerte y tres flojos',
      bpm: 55,
      bars: [{ caja: '>IDI >IDI >IDI >IDI' }],
      tip: 'El golpe marcado con > va fuerte; los demás, muy bajitos. Levanta más la baqueta solo para el fuerte.',
      count: 'Cuenta: UNO e y a, DOS e y a, TRES e y a, CUATRO e y a.',
    },
    {
      id: 'acento-dos-cuatro',
      name: 'Fuerte en 2 y 4',
      bpm: 75,
      bars: [{ caja: 'D.I. >.I. D.I. >.I.' }],
      tip: 'Golpes alternos con el acento donde iría la caja en un ritmo. Ya suena a canción con un solo tambor.',
      count: 'Cuenta: 1 y DOS y 3 y CUATRO y.',
    },
    {
      id: 'acento-izquierda',
      name: 'Le toca a la izquierda',
      bpm: 50,
      bars: [{ caja: 'D>DI D>DI D>DI D>DI' }],
      tip: 'El acento pasa al segundo golpe de cada tiempo, que es de la mano izquierda. Que suene tan fuerte como la derecha.',
      count: 'Cuenta: 1 E y a, 2 E y a, 3 E y a, 4 E y a.',
    },
    {
      id: 'acento-bombo',
      name: 'Acentos con el bombo',
      bpm: 60,
      bars: [{ caja: '>IDI >IDI >IDI >IDI', bombo: ONE_AND_THREE }],
      tip: 'Bombo en 1 y 3 debajo de los acentos. El pie no debe hacer que los golpes flojos suban.',
      count: 'Un acento en cada número; el bombo, en 1 y 3.',
    },
    {
      id: 'charles-acentos',
      name: 'El charles respira',
      bpm: 75,
      barCount: 8,
      bars: [accented],
      tip: 'El ritmo de rock con el charles fuerte en los números y flojo en los “y”. Las mismas notas, mucho más vivas.',
      count: 'Cuenta: UNO y DOS y TRES y CUATRO y.',
    },
    {
      id: 'abrir',
      name: 'Abrir y cerrar',
      bpm: 60,
      bars: [{ charles: openAtEnd.charles }],
      tip: 'En la nota con la o, levanta el pie izquierdo y toca: el charles se queda sonando. Ciérralo con el pie en el 1.',
      count: 'Se abre en el “y” del 4 y se cierra en el 1.',
    },
    {
      id: 'abrir-paso',
      name: 'Abrir dentro del ritmo',
      mode: 'wait',
      bpm: 65,
      bars: [openAtEnd],
      tip: 'Bombo y caja como siempre. En el 1 pasan tres cosas a la vez: bombo, charles y pie izquierdo que cierra.',
      count: 'Solo se abre el último charles del compás.',
    },
    {
      id: 'abrir-ritmo',
      name: 'El ritmo que se abre',
      bpm: 70,
      barCount: 8,
      bars: [openAtEnd],
      tip: 'Ahora con el pulso. El charles abierto lleva al compás siguiente, como una respiración.',
      count: 'Cuenta: 1 y 2 y 3 y 4 abre.',
    },
    {
      id: 'abrir-dos',
      name: 'Dos veces por compás',
      bpm: 70,
      barCount: 8,
      bars: [openTwice],
      tip: 'Se abre después de cada golpe de caja y se cierra con el bombo. Los dos pies bajan juntos.',
      count: 'Abierto en el “y” del 2 y en el “y” del 4.',
    },
    {
      id: 'disco-abierto',
      name: 'El disco de verdad',
      bpm: 90,
      barCount: 8,
      bars: [openDisco],
      tip: 'Bombo en todos los tiempos y charles abierto en todos los “y”. El pie izquierdo cierra en cada número.',
      count: 'Cuenta: cierra, abre, cierra, abre.',
    },
    {
      id: 'cancion',
      name: 'Una canción con matices',
      bpm: 85,
      barCount: 16,
      goal: 80,
      bars: [
        withCrash(accented, '..x. >.x. >.x. >.x.'),
        accented,
        accented,
        openAtEnd,
        withCrash(openDisco, '..o. x.o. x.o. x.o.'),
        openDisco,
        openDisco,
        { ...accentFill, bombo: FIRST_BEAT },
      ],
      tip: 'Estrofa con acentos, estribillo con el charles abierto y un remate con cuatro golpes fuertes. Escucha cómo cambia.',
      count: 'Cuatro compases de estrofa y cuatro de estribillo, dos veces.',
    },
  ],
};
