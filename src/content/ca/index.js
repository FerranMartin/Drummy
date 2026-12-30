// El contenido en catalán. Solo van los textos: los patrones son los del original.
import desdeCero from './desde-cero.js';
import ritmoACancion from './ritmo-a-cancion.js';
import singles from './singles.js';

export default {
  groups: {
    'Primeros golpes': 'Primers cops',
    Ritmos: 'Ritmes',
    Manos: 'Mans',
    'Todo junto': 'Tot junt',
  },
  singles,
  paths: { 'desde-cero': desdeCero, 'ritmo-a-cancion': ritmoACancion },
};
