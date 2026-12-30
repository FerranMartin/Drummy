// Los caminos: lecciones encadenadas. Al superar una se abre la siguiente.
//
// Cada lección es un ejercicio (mismo formato que en exercises.js) y además:
//   id        no lo cambies: con él se guarda el progreso
//   mode      cómo se supera: 'play' = con ritmo, 'wait' = paso a paso
//   barCount  duración en compases
//   goal      precisión mínima en %, tocando al tempo de la lección o más rápido
//             (en 'wait' no hace falta: basta con equivocarse poco)
//
// `afterwards` es el ejercicio que se propone al terminar el camino.

const QUARTERS = 'x...x...x...x...'; // negras: un golpe por tiempo
const EIGHTHS = 'x.x.x.x.x.x.x.x.'; // corcheas: dos golpes por tiempo
const BACKBEAT = '....x.......x...'; // tiempos 2 y 4
const ONE_AND_THREE = 'x.......x.......'; // tiempos 1 y 3

export const PATHS = [
  {
    id: 'desde-cero',
    name: 'Tu primer ritmo, desde cero',
    afterwards: 'Bombo doble',
    lessons: [
      {
        id: 'pulso',
        name: 'Sentir el pulso',
        mode: 'play',
        bpm: 60,
        barCount: 4,
        goal: 70,
        bars: [{ caja: QUARTERS }],
        sticking: { caja: 'D...I...D...I...' },
        tip: 'Todo empieza aquí: un golpe de caja con cada clic, alternando derecha (D) e izquierda (I). Escucha los cuatro clics de entrada y sigue igual.',
        count: 'Cuenta en voz alta: 1, 2, 3, 4.',
      },
      {
        id: 'caja',
        name: 'La caja en 2 y 4',
        mode: 'play',
        bpm: 60,
        barCount: 4,
        goal: 70,
        bars: [{ caja: BACKBEAT }],
        tip: 'Ahora la caja solo suena en 2 y 4, con la mano izquierda. Lo difícil es el silencio: sigue contando aunque no toques.',
        count: 'Cuenta: (1), 2, (3), 4.',
      },
      {
        id: 'bombo',
        name: 'El bombo en 1 y 3',
        mode: 'play',
        bpm: 60,
        barCount: 4,
        goal: 70,
        bars: [{ bombo: ONE_AND_THREE }],
        tip: 'Turno del pie derecho: bombo en 1 y 3, justo donde antes callabas.',
        count: 'Cuenta: 1, (2), 3, (4).',
      },
      {
        id: 'bombo-caja',
        name: 'Bombo y caja',
        mode: 'play',
        bpm: 60,
        barCount: 4,
        goal: 75,
        bars: [{ bombo: ONE_AND_THREE, caja: BACKBEAT }],
        tip: 'Junta las dos lecciones anteriores: pie, mano, pie, mano. Es el esqueleto del ritmo.',
        count: 'Cuenta: bombo, caja, bombo, caja.',
      },
      {
        id: 'charles-caja',
        name: 'Charles y caja',
        mode: 'play',
        bpm: 60,
        barCount: 4,
        goal: 75,
        bars: [{ charles: QUARTERS, caja: BACKBEAT }],
        tip: 'La mano derecha marca los cuatro tiempos en el charles. En 2 y 4 la izquierda toca la caja a la vez.',
        count: 'En 2 y 4 las dos manos caen juntas, como un solo golpe.',
      },
      {
        id: 'charles-bombo',
        name: 'Charles y bombo',
        mode: 'play',
        bpm: 60,
        barCount: 4,
        goal: 75,
        bars: [{ charles: QUARTERS, bombo: ONE_AND_THREE }],
        tip: 'La mano derecha no cambia. Ahora quien la acompaña en 1 y 3 es el pie.',
        count: 'En 1 y 3, mano y pie caen juntos.',
      },
      {
        id: 'tres-piezas',
        name: 'Las tres piezas, sin prisa',
        mode: 'wait',
        bpm: 60,
        barCount: 4,
        bars: [{ charles: QUARTERS, bombo: ONE_AND_THREE, caja: BACKBEAT }],
        tip: 'Todo junto, pero la pista te espera en cada golpe. Fíjate en qué se toca a la vez.',
        count: 'Charles y bombo, charles y caja, charles y bombo, charles y caja.',
      },
      {
        id: 'ritmo-negras',
        name: 'El ritmo, en sencillo',
        mode: 'play',
        bpm: 60,
        barCount: 4,
        goal: 75,
        bars: [{ charles: QUARTERS, bombo: ONE_AND_THREE, caja: BACKBEAT }],
        tip: 'Lo mismo, ahora con el pulso. Si te pierdes, no pares: vuelve a entrar en el siguiente 1.',
        count: 'Cuenta: 1, 2, 3, 4.',
      },
      {
        id: 'corcheas',
        name: 'El charles, el doble de rápido',
        mode: 'play',
        bpm: 60,
        barCount: 4,
        goal: 75,
        bars: [{ charles: EIGHTHS }],
        tip: 'Dos golpes por tiempo con la mano derecha: uno con el clic y otro justo en medio. Se llaman corcheas.',
        count: 'Cuenta: 1 y 2 y 3 y 4 y.',
      },
      {
        id: 'ritmo-sin-prisa',
        name: 'El ritmo completo, sin prisa',
        mode: 'wait',
        bpm: 60,
        barCount: 4,
        bars: [{ charles: EIGHTHS, bombo: ONE_AND_THREE, caja: BACKBEAT }],
        tip: 'El charles en corcheas y debajo bombo y caja. En los “y” solo suena el charles.',
        count: 'Bombo, charles, caja, charles, y otra vez igual.',
      },
      {
        id: 'ritmo-4-4',
        name: 'Tu primer ritmo de 4/4',
        mode: 'play',
        bpm: 60,
        barCount: 8,
        goal: 75,
        bars: [{ charles: EIGHTHS, bombo: ONE_AND_THREE, caja: BACKBEAT }],
        tip: 'Este es el ritmo base de miles de canciones. Mantén la mano derecha constante y deja que el resto encaje.',
        count: 'Cuenta: 1 y 2 y 3 y 4 y.',
      },
      {
        id: 'a-tempo',
        name: 'A velocidad de canción',
        mode: 'play',
        bpm: 80,
        barCount: 8,
        goal: 80,
        bars: [{ charles: EIGHTHS, bombo: ONE_AND_THREE, caja: BACKBEAT }],
        tip: 'El mismo ritmo a 80 pulsos por minuto. Si se te escapa, baja el tempo, asegúralo y vuelve a subir.',
        count: 'Cuenta: 1 y 2 y 3 y 4 y.',
      },
    ],
  },
];
