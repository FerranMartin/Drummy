# Drummy

App web para aprender a tocar la batería, al estilo Guitar Hero. Se toca con el teclado del ordenador o con una batería electrónica por USB (MIDI) desde Chrome.

## Empezar

Necesitas [Node.js](https://nodejs.org) 22.13 o posterior.

```bash
npm install
npm run dev
```

Abre en Chrome la dirección que aparece (normalmente `http://localhost:5173`). Los cambios en el código se ven al guardar.

| Comando          | Qué hace                                          |
| ---------------- | ------------------------------------------------- |
| `npm run dev`    | Arranca la app para desarrollar                   |
| `npm test`       | Pasa los tests                                    |
| `npm run check`  | Lint, formato, tests y compilación, todo a la vez |
| `npm run format` | Formatea el código                                |
| `npm run build`  | Compila la app en `dist/`                         |

## Cómo está organizado

```
src/
  data/      Piezas de la batería, ejercicios y caminos
  core/      Reglas del juego: notas, puntuación, teclas, caminos y edición de ritmos. Sin pantalla ni sonido
  audio/     Reloj de audio, sonidos y calibración
  input/     Teclado y batería USB
  render/    Dibujo de la pista en el canvas
  ui/        Lista de ejercicios, controles, tarjetas, ajustes y editor de ritmos
  game.js    Dirige la partida: une reglas y audio
  events.js  Avisos de la partida a la interfaz
  library.js Ejercicios, lecciones y ritmos propios
  prefs.js   Lo que se guarda en el navegador
tests/       Tests de data/, core/, library.js y prefs.js
```

Todos los golpes, vengan de donde vengan, pasan por `handleHit` en `src/game.js`.

## Caminos

Un camino es una serie de lecciones encadenadas: al superar una se abre la siguiente. Están en `src/data/paths.js`, con el mismo formato que los ejercicios más un objetivo (precisión y tempo). Para añadir un camino, copia uno y cambia sus lecciones; aparece solo en la pestaña «Camino». No cambies los `id` de las lecciones publicadas: con ellos se guarda el progreso.

## Crear ritmos

El botón «Crear ritmo» abre un editor con una casilla por golpe. «Crear mi versión» abre una copia del ejercicio elegido. «Grabar» funciona como un pedal de loop: da cuatro clics de entrada y escribe en la casilla más cercana cada golpe que toques, vuelta tras vuelta.

Tus ritmos se guardan en el navegador (`localStorage`), así que no pasan a otro navegador ni a otro ordenador.

## Añadir un ejercicio a la app

Copia uno en `src/data/exercises.js` y cambia los patrones: `x` es un golpe y `.` un silencio. Con 16 pasos cada tiempo se divide en cuatro; con 12, en tres.

```js
{
  group: 'Ritmos',
  name: 'Mi ritmo',
  bpm: 80,
  bars: [{ charles: 'x.x.x.x.x.x.x.x.', bombo: 'x.......x.......', caja: '....x.......x...' }],
  tip: 'Cómo tocarlo.',
  count: 'Cómo contarlo.',
}
```

`npm test` avisa si hay una errata en un patrón.
