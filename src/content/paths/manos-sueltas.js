import { FIRST_BEAT, ONE_AND_THREE, QUARTERS } from '../patterns.js';

const SINGLES = 'DIDI DIDI DIDI DIDI';
const DOUBLES = 'DDII DDII DDII DDII';
const PARADIDDLES = 'DIDD IDII DIDD IDII';
const aroundTheKit = {
  caja: 'DIDI .... .... ....',
  tom1: '.... DIDI .... ....',
  tom2: '.... .... DIDI ....',
  base: '.... .... .... DIDI',
};
// Un paradiddle con la derecha en el charles y la izquierda en la caja
const splitParadiddle = { charles: 'D... D.D. ..D. ....', caja: '..I. .... I... I.I.' };

export default {
  id: 'manos-sueltas',
  name: 'Manos sueltas',
  description:
    'Golpes alternos, dobles y paradiddle: primero en la caja y después por toda la batería. Unos minutos al día bastan.',
  lessons: [
    {
      id: 'uno-y-uno',
      name: 'Derecha, izquierda',
      bpm: 70,
      bars: [{ caja: 'D.I. D.I. D.I. D.I.' }],
      tip: 'Golpes alternos en la caja, dos por tiempo. La app no sabe qué mano usas, así que sigue tú las letras: D derecha, I izquierda.',
      count: 'Cuenta: 1 y 2 y 3 y 4 y. La derecha va con los números.',
    },
    {
      id: 'cuatro-por-tiempo',
      name: 'Cuatro por tiempo',
      bpm: 50,
      bars: [{ caja: SINGLES }],
      tip: 'Lo mismo, el doble de seguido: cuatro golpes por tiempo, que se llaman semicorcheas. Muñecas sueltas, que rebote la baqueta.',
      count: 'Cuenta: 1 e y a, 2 e y a, 3 e y a, 4 e y a.',
    },
    {
      id: 'dobles',
      name: 'Dos con cada mano',
      bpm: 70,
      bars: [{ caja: 'D.D. I.I. D.D. I.I.' }],
      tip: 'Ahora dos golpes con cada mano. El segundo suele salir más flojo: busca que los dos suenen igual.',
      count: 'D D, I I, D D, I I.',
    },
    {
      id: 'dobles-rapidos',
      name: 'Dobles más seguidos',
      bpm: 50,
      bars: [{ caja: DOUBLES }],
      tip: 'Los mismos dobles en semicorcheas. No hagas dos movimientos: lanza la baqueta una vez y aprovecha el rebote.',
      count: 'Cuenta: 1 e y a. La mano cambia en el número y en el “y”.',
    },
    {
      id: 'alternos-y-dobles',
      name: 'De alternos a dobles',
      bpm: 55,
      barCount: 8,
      bars: [{ caja: SINGLES }, { caja: DOUBLES }],
      tip: 'Un compás de cada. Con los ojos cerrados no debería notarse cuándo cambias.',
      count: 'Un compás D I D I y otro D D I I.',
    },
    {
      id: 'paradiddle',
      name: 'Paradiddle',
      bpm: 70,
      bars: [{ caja: 'D.I. D.D. I.D. I.I.' }],
      tip: 'Mezcla alternos y dobles, y cada vez empieza con una mano distinta. Dilo en voz alta mientras lo tocas.',
      count: 'D I D D, I D I I.',
    },
    {
      id: 'paradiddle-rapido',
      name: 'Paradiddle en semicorcheas',
      bpm: 50,
      bars: [{ caja: PARADIDDLES }],
      tip: 'El mismo dibujo, uno entero en cada tiempo. Si se te enredan las manos, vuelve al anterior un rato.',
      count: 'En 1 y 3 empieza la derecha; en 2 y 4, la izquierda.',
    },
    {
      id: 'manos-y-pie',
      name: 'Manos y pie',
      bpm: 55,
      bars: [{ caja: SINGLES, bombo: QUARTERS }],
      tip: 'Golpes alternos con el bombo en cada tiempo. El pie es tu metrónomo: la mano derecha cae siempre con él.',
      count: 'Cuenta: 1 e y a. El bombo va con los números.',
    },
    {
      id: 'alternos-toms',
      name: 'Una vuelta por los toms',
      mode: 'wait',
      bpm: 50,
      bars: [aroundTheKit],
      tip: 'Cuatro golpes en cada tambor, sin prisa. Al cambiar de tambor, la derecha va delante.',
      count: 'Caja, tom 1, tom 2, tom base.',
    },
    {
      id: 'paradiddle-repartido',
      name: 'Cada mano en su sitio',
      mode: 'wait',
      bpm: 60,
      bars: [splitParadiddle],
      tip: 'El paradiddle de antes con la derecha en el charles y la izquierda en la caja. Las manos hacen lo mismo, pero ya suena a ritmo.',
      count: 'Charles, caja, charles, charles; caja, charles, caja, caja.',
    },
    {
      id: 'paradiddle-ritmo',
      name: 'El paradiddle hecho ritmo',
      bpm: 65,
      barCount: 8,
      bars: [{ ...splitParadiddle, bombo: ONE_AND_THREE }],
      tip: 'Añade el bombo en 1 y 3. No pienses en ocho golpes sueltos: es un ritmo que se repite.',
      count: 'Cuenta: 1 y 2 y 3 y 4 y.',
    },
    {
      id: 'todo-seguido',
      name: 'Todo seguido',
      bpm: 60,
      barCount: 8,
      goal: 80,
      bars: [
        { caja: SINGLES, bombo: QUARTERS },
        { caja: DOUBLES, bombo: QUARTERS },
        { caja: PARADIDDLES, bombo: QUARTERS },
        { ...aroundTheKit, bombo: FIRST_BEAT },
      ],
      tip: 'Alternos, dobles, paradiddle y vuelta a los toms, un compás de cada. Buen calentamiento para antes de tocar.',
      count: 'El bombo marca los tiempos hasta la vuelta, que solo lleva el primero.',
    },
  ],
};
