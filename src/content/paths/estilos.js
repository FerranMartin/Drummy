import { BACKBEAT, FIRST_BEAT, QUARTERS, ROCK, withCrash } from '../patterns.js';

const rock = { ...ROCK, bombo: 'x... .... x.x. ....' };
const drivingRock = { ...ROCK, bombo: 'x.x. .... x.x. ....' };
const disco = { charles: '..x. ..x. ..x. ..x.', bombo: QUARTERS, caja: BACKBEAT };
const funk = { ...ROCK, bombo: 'x.x. .... ..x. ....' };
const funkKick = { ...ROCK, bombo: 'x.x. ...x ..x. ....' };
const funkSnare = { ...funk, caja: '.... x..x .... x...' };

// El mismo compás con la mano derecha en el ride, como en muchos estribillos
const onRide = ({ charles, ...bar }) => ({ ...bar, ride: charles });
const discoWithCrash = withCrash(disco, disco.charles);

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
const funkFill = { ...funk, charles: 'x.x. x.x. x.x. ....', caja: '.... x... .... DIDI' };

export default {
  id: 'estilos',
  name: 'Rock, disco y funk',
  description: 'Los ritmos de tres estilos, con una canción al final de cada uno y un popurrí para acabar.',
  lessons: [
    {
      id: 'rock-ride',
      name: 'Rock: del charles al ride',
      bpm: 85,
      barCount: 8,
      bars: [rock, onRide(rock)],
      tip: 'Un compás con el charles y otro con el ride. Muchas canciones cambian así de la estrofa al estribillo.',
      count: 'El bombo y la caja no cambian; solo se mueve la mano derecha.',
    },
    {
      id: 'rock-directo',
      name: 'Rock: más bombo',
      bpm: 95,
      barCount: 8,
      bars: [drivingRock],
      tip: 'Dos bombos en el 1 y dos en el 3. Empuja mucho: sujétalo con el charles para no acelerar.',
      count: 'Bombo en “1 y” y en “3 y”; caja en 2 y 4.',
    },
    {
      id: 'rock-cancion',
      name: 'Canción de rock',
      bpm: 100,
      barCount: 16,
      bars: [
        withCrash(rock),
        rock,
        rock,
        twoBeatFill,
        onRide(withCrash(drivingRock)),
        onRide(drivingRock),
        onRide(drivingRock),
        fullFill,
      ],
      tip: 'Estrofa con el charles y estribillo con el ride y más bombo. El crash marca cada cambio.',
      count: 'Cuatro compases de estrofa y cuatro de estribillo, dos veces.',
    },
    {
      id: 'disco-contratiempo',
      name: 'Disco: pie y mano se turnan',
      bpm: 90,
      bars: [{ charles: disco.charles, bombo: QUARTERS }],
      tip: 'Bombo en cada tiempo y charles justo en medio. Si se te juntan, para, cuenta y vuelve a entrar.',
      count: 'Cuenta: bombo y, bombo y, bombo y, bombo y.',
    },
    {
      id: 'disco',
      name: 'Disco: con la caja',
      bpm: 100,
      barCount: 8,
      bars: [disco],
      tip: 'La caja cae con el bombo en 2 y 4. El charles sigue solo, en los “y”.',
      count: 'Cuenta: 1 y 2 y 3 y 4 y. El charles va con los “y”.',
    },
    {
      id: 'disco-cancion',
      name: 'Canción de disco',
      bpm: 110,
      barCount: 16,
      bars: [
        discoWithCrash,
        disco,
        disco,
        twoBeatFill,
        onRide(discoWithCrash),
        onRide(disco),
        onRide(disco),
        fullFill,
      ],
      tip: 'Lo difícil es no parar el pie. En los remates descansa un momento y vuelve con el crash.',
      count: 'Cuatro compases con el charles y cuatro con el ride, dos veces.',
    },
    {
      id: 'funk-uno',
      name: 'Funk: el 3 se calla',
      mode: 'wait',
      bpm: 75,
      bars: [funk],
      tip: 'El bombo esquiva el 3 y cae justo después. Ese hueco es lo que hace que suene a funk.',
      count: 'El bombo cae en 1, en el “y” del 1 y en el “y” del 3.',
    },
    {
      id: 'funk-bombo',
      name: 'Funk: un bombo escondido',
      bpm: 75,
      barCount: 8,
      bars: [funk, funkKick],
      tip: 'El segundo compás añade un bombo en el “a” del 2, entre dos golpes de charles. Tócalo suave.',
      count: 'Cuenta el 2 entero: 2 e y a.',
    },
    {
      id: 'funk-caja',
      name: 'Funk: la caja contesta',
      bpm: 75,
      barCount: 8,
      bars: [funkSnare],
      tip: 'Un golpe de caja de más en el “a” del 2, cuando nadie lo espera. La mano derecha ni se entera.',
      count: 'La caja cae en 2, en el “a” del 2 y en 4.',
    },
    {
      id: 'funk-cancion',
      name: 'Canción de funk',
      bpm: 85,
      barCount: 16,
      bars: [withCrash(funk), funk, funkKick, funkFill, withCrash(funkSnare), funkSnare, funkSnare, funkFill],
      tip: 'Primero juega el bombo y después la caja. No llenes los huecos: en el funk el silencio también toca.',
      count: 'Remate de cuatro golpes en los compases 4, 8, 12 y 16.',
    },
    {
      id: 'popurri',
      name: 'El popurrí',
      bpm: 95,
      barCount: 16,
      goal: 80,
      bars: [
        withCrash(rock),
        rock,
        discoWithCrash,
        disco,
        withCrash(funk),
        funk,
        onRide(withCrash(drivingRock)),
        fullFill,
      ],
      tip: 'Dos compases de rock, dos de disco, dos de funk y vuelta al rock. Piensa en el siguiente estilo antes de que llegue.',
      count: 'El crash avisa de cada cambio de estilo.',
    },
  ],
};
