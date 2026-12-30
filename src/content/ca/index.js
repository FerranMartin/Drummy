// El contenido en catalán. Solo van los textos: los patrones son los del original.
import desdeCero from './desde-cero.js';
import ritmoACancion from './ritmo-a-cancion.js';
import manosSueltas from './manos-sueltas.js';
import semicorcheas from './semicorcheas.js';
import tresillos from './tresillos.js';
import estilos from './estilos.js';
import abiertoYAcentos from './abierto-y-acentos.js';
import singles from './singles.js';

export default {
  groups: {
    'Primeros golpes': 'Primers cops',
    Ritmos: 'Ritmes',
    Manos: 'Mans',
    'Todo junto': 'Tot junt',
  },
  singles,
  paths: {
    'desde-cero': desdeCero,
    'ritmo-a-cancion': ritmoACancion,
    'manos-sueltas': manosSueltas,
    semicorcheas: semicorcheas,
    tresillos: tresillos,
    estilos: estilos,
    'abierto-y-acentos': abiertoYAcentos,
  },
};
