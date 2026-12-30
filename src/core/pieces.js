// Las piezas de la batería, en el orden de los carriles de la pista (de izquierda a derecha).
// El bombo va el último porque no tiene carril: es la barra que cruza toda la pista.
//
//   cymbal  true si es un plato (cambia el dibujo)
//   key     tecla por defecto: [código físico, texto que se muestra]
//   midi    notas MIDI por defecto (estándar General MIDI más las habituales de Roland)
//   kit     posición y tamaño en el dibujo de la batería: [x, y, radio]
export const PIECES = [
  {
    id: 'crash',
    name: 'Crash',
    color: '#f2a81d',
    cymbal: true,
    key: ['KeyA', 'A'],
    midi: [49, 52, 55, 57],
    kit: [62, 42, 34],
  },
  {
    id: 'charles',
    name: 'Charles',
    color: '#ffe07a',
    cymbal: true,
    key: ['KeyS', 'S'],
    midi: [42, 46, 22, 26],
    kit: [32, 118, 30],
  },
  {
    id: 'caja',
    name: 'Caja',
    color: '#fbf1df',
    cymbal: false,
    key: ['KeyD', 'D'],
    midi: [37, 38, 40],
    kit: [90, 152, 31],
  },
  {
    id: 'tom1',
    name: 'Tom 1',
    color: '#5fd0e6',
    cymbal: false,
    key: ['KeyF', 'F'],
    midi: [48, 50],
    kit: [112, 88, 25],
  },
  {
    id: 'tom2',
    name: 'Tom 2',
    color: '#5a9cf5',
    cymbal: false,
    key: ['KeyJ', 'J'],
    midi: [45, 47],
    kit: [164, 88, 25],
  },
  {
    id: 'base',
    name: 'Base',
    color: '#a18bff',
    cymbal: false,
    key: ['KeyK', 'K'],
    midi: [41, 43, 58],
    kit: [196, 152, 35],
  },
  {
    id: 'ride',
    name: 'Ride',
    color: '#e08a4a',
    cymbal: true,
    key: ['KeyL', 'L'],
    midi: [51, 53, 59],
    kit: [218, 58, 38],
  },
  {
    id: 'bombo',
    name: 'Bombo',
    color: '#ff6b3d',
    cymbal: false,
    key: ['Space', 'Espacio'],
    midi: [35, 36],
    kit: [138, 40, 27],
  },
];

export const KICK = 7; // índice del bombo en PIECES
export const LANE_COUNT = 7; // carriles de la pista (todas las piezas menos el bombo)

export const pieceIndex = (id) => PIECES.findIndex((piece) => piece.id === id);

// Orden de partitura, de arriba abajo: platos, tambores y bombo. Lo usan el editor y la biblioteca.
export const SCORE_ORDER = ['crash', 'ride', 'charles', 'tom1', 'tom2', 'caja', 'base', 'bombo'];
