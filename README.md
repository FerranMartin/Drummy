# Drummy

App web para aprender a tocar la batería, al estilo Guitar Hero. Se toca con el teclado del ordenador o con una batería electrónica por USB (MIDI) desde Chrome. Está en castellano y en catalán.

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

## Publicar

La app está en <https://ferranmartin.github.io/Drummy/>. Cada cambio en `main` se publica solo, si pasa `npm run check` (ver `.github/workflows/publicar.yml`).

## Cómo está organizado

```
src/
  content/     Las lecciones y los caminos. Es lo único que se toca para añadir contenido
    paths/       Un archivo por camino
    singles.js   Las lecciones sueltas
    patterns.js  Patrones y compases que se repiten, con nombre
    ca/          Las lecciones y los caminos en catalán
  i18n/        Los textos de la app, un archivo por idioma
  core/        Reglas: patrones, puntuación, caminos, teclas y edición de ritmos. Sin pantalla ni sonido
  audio/       Reloj de audio, sonidos, canciones, bucle y calibración
  input/       Teclado y batería USB
  render/      Dibujo de la pista en el canvas
  analytics/   Analíticas anónimas: qué se envía (report.js) y cuándo (index.js)
  ui/          Biblioteca, controles, tarjetas, mascota, ajustes y editores de ritmos y canciones
  styles/      Estilos, un archivo por zona
  router.js    Qué pantalla se ve: la biblioteca (#/) o una lección (#/leccion/<id>)
  library.js   El catálogo: junta caminos, lecciones sueltas, ritmos propios y canciones
  profiles.js  Los perfiles guardados y cuál está abierto
  songs.js     Las canciones cargadas, comunes a todos los perfiles
  audioStore.js  Sus archivos de audio, en IndexedDB
  rhythms.js   Los ritmos creados con el editor, dentro del perfil
  game.js      Dirige la partida: une reglas y audio
  events.js    Avisos de la partida a la interfaz
  currentLesson.js  La lección abierta: tempo, duración y modo
  settings.js  Ajustes del ordenador y la batería, comunes a todos los perfiles
  migrate.js   Convierte lo guardado por versiones anteriores
tests/
public/        El logo y los iconos. Los PNG son logo.svg sin esquinas redondas, para el móvil
```

Todos los golpes, vengan de donde vengan, pasan por `handleHit` en `src/game.js`.

## Crear lecciones y caminos

Una lección es un objeto. Solo hay que traducirla después (ver [Idiomas](#idiomas)): la biblioteca, los tests y el progreso la recogen solos.

```js
{
  id: 'mi-ritmo',
  name: 'Mi ritmo',
  bpm: 80,
  bars: [{ charles: EIGHTHS, bombo: 'x... .... x.x. ....', caja: BACKBEAT }],
  tip: 'Cómo tocarlo.',
  count: 'Cómo contarlo.',
}
```

**Patrones.** `bars` es una lista de compases, y cada compás tiene una fila por pieza: `crash`, `charles`, `caja`, `tom1`, `tom2`, `base`, `ride` o `bombo`. En una fila, cada marca es un paso:

| Marca | Significa                 |
| ----- | ------------------------- |
| `x`   | Un golpe                  |
| `D`   | Un golpe con la derecha   |
| `I`   | Un golpe con la izquierda |
| `>`   | Un golpe fuerte           |
| `o`   | El charles, abierto       |
| `.`   | Silencio                  |
| ` `   | Nada: separa los tiempos  |

El acento y el charles abierto se ven en la nota y suenan distinto, pero no se puntúan: solo cuenta tocar la pieza a tiempo.

Con 16 pasos cada tiempo se divide en cuatro; con 12, en tres. Si se dan menos compases de los que se tocan, se repiten.

**Lección suelta.** Va en `src/content/singles.js` y lleva además `group`, el apartado de la biblioteca en el que sale.

**Camino.** Crea un archivo en `src/content/paths/` y añádelo a la lista de `index.js`:

```js
export default {
  id: 'mi-camino',
  name: 'Mi camino',
  description: 'Qué se aprende.',
  lessons: [/* en orden: al superar una se abre la siguiente */],
};
```

Las lecciones de un camino pueden llevar además:

| Campo      | Qué es                                                             | Si no se pone |
| ---------- | ------------------------------------------------------------------ | ------------- |
| `goal`     | Precisión para superarla, en %                                     | `75`          |
| `barCount` | Compases que se tocan                                              | `4`           |
| `mode`     | `'play'` con ritmo, o `'wait'` paso a paso (se supera sin errores) | `'play'`      |

Para superarla hay que tocarla, como mínimo, al `bpm` de la lección.

**Erratas.** Con `npm run dev` salen en la consola del navegador, y `npm test` también las caza. Dicen dónde está el fallo: `mi-camino/uno: compás 1, caja: tiene 15 pasos y son 16 o 12`.

**No cambies un `id` ya publicado:** con él se guarda el progreso de quien la ha tocado. El nombre sí se puede cambiar.

## Idiomas

El idioma se elige en la biblioteca y se guarda en el perfil. Mientras no se elige, se usa el del navegador, o castellano si no lo tenemos.

**Textos de la app.** Están en `src/i18n/es.js` y `src/i18n/ca.js`, con las mismas claves. En el código se usan con `t('hud.bar', { n: 1, total: 4 })`, y en `index.html` con `data-i18n="clave"`.

**Lecciones y caminos.** Se escriben en castellano, y su traducción va en `src/content/ca/` con el mismo `id`:

```js
'mi-ritmo': { name: 'El meu ritme', tip: 'Com tocar-lo.', count: 'Com comptar-lo.' },
```

Si falta una traducción, la app enseña el texto en castellano, y `npm test` dice cuál es: `[ca] mi-ritmo: falta traducir "tip"`. Como la web solo se publica si pasan los tests, no se publica nada a medio traducir.

**Otro idioma.** Copia `src/i18n/ca.js` y `src/content/ca/`, tradúcelos y añádelos en `src/i18n/index.js` y en `TRANSLATIONS` de `src/library.js`.

## Crear ritmos desde la app

El botón «Crear ritmo» de la biblioteca abre un editor con una casilla por golpe. «Crear mi versión», dentro de una lección, abre una copia para cambiarla. «Grabar» funciona como un pedal de loop: da cuatro clics de entrada y escribe en la casilla más cercana cada golpe que toques, vuelta tras vuelta.

## Tocar encima de una canción

«Añadir canción», en la biblioteca, carga un archivo de audio y busca su pulso. Después se toca como una lección: con su propia batería, tal como suena o solo el ritmo básico, o con cualquier otro ritmo de la app.

- **El audio** se guarda en IndexedDB (`src/audioStore.js`) y no sale del navegador. **No subas canciones a este repositorio:** es público.
- **La batería original** la separa la app, para bajarla o quitarla. Si hay tarjeta gráfica (WebGPU) empieza sola al elegir la canción; si no, se pide con un botón y tarda bastante más. También se puede cargar en un archivo aparte.
- **Las partes** (estrofa, estribillo y puente) se marcan en la ventana de la canción, y cada una lleva su ritmo. Se guardan en segundos y se ajustan al compás más cercano, así que valen aunque se vuelva a marcar el pulso.
- **El pulso** se busca en el sonido (`src/core/beat.js`), en segundo plano. Si no acierta, se puede mover el 1, pasar al doble o a la mitad, o marcarlo a mano mientras suena. En los dos casos queda una lista de marcas, que `src/core/pulse.js` promedia para decidir si el tempo es fijo o va cambiando.
- **Cuánto acierta:** con fragmentos de 30 segundos que no había visto (GTZAN: blues, country, disco, hip hop, metal, pop, reggae y rock), encuentra los tiempos en el 75 % y, con los tiempos bien, el 1 en el 70 %. De ahí salen los pesos que lleva `beat.js`.
- **Lo demás** (nombre, marcas, partes, golpes y volúmenes) va en `localStorage` y vale para todos los perfiles. Los ritmos elegidos y el récord son de cada perfil.

### Cómo se sabe qué toca la batería

`src/audio/transcriber.worker.js` escucha la canción entera, sin necesidad de separarla, con el modelo [ADTOF](https://github.com/MZehren/ADTOF) convertido a ONNX ([aquí](https://huggingface.co/thebluescreen/adtof-drums-onnx)). Se guardan los golpes en milisegundos, y `src/core/transcribe.js` los coloca en los compases cada vez, así que valen aunque se corrija el pulso.

- **Licencia:** el modelo es [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es), de Mickaël Zehren, Marco Alunno y Paolo Bientinesi. **Solo se puede usar sin ánimo de lucro:** si la app llegara a cobrarse, habría que cambiarlo.
- **Cuánto acierta** (F1, con el pulso que encuentra la app, en [MDB Drums](https://github.com/CarlSouthall/MDBDrums)): en 15 canciones de rock, pop, disco, metal y parecidos, 96 % en el bombo, 92 % en la caja y 92 % en el charles. El ride baja al 87 %, y el crash y los toms, al 53 %. En 8 de jazz, entre el 67 % y el 80 % en lo principal.
- **Lo que no distingue el modelo** lo decide la app por el ritmo: crash o ride, y qué tom es. El charles abierto sale como cerrado.

### Cómo se separa la batería

`src/audio/separator.worker.js` ejecuta en el navegador, con [ONNX Runtime Web](https://onnxruntime.ai), el modelo [SCNet](https://github.com/starrytong/SCNet) (licencia MIT). Lo descarga la primera vez de [Hugging Face](https://huggingface.co/audiojs/scnet), fijado a un commit y comprobando su SHA-256, y lo guarda en la caché. El audio no se envía a ningún sitio.

La batería se guarda como WAV y el archivo original no se toca: al cargar la canción se resta una de otro (`withoutDrums`, en `src/audio/track.js`). Por eso las dos tienen que descodificarse a la misma frecuencia.

## Perfiles y copias

Cada perfil guarda su idioma, su progreso, sus récords, sus intentos y su tempo por lección y sus ritmos. Las teclas, los pads, el retardo y las canciones son del ordenador y valen para todos. Con más de un perfil, la app pregunta quién toca al abrirla.

Todo se guarda en el navegador (`localStorage`), así que se pierde si se borran los datos del sitio. Desde la ventana de perfiles se exporta a un archivo y se importa en otro ordenador. Al importar un perfil que ya existe se combinan los dos: queda lo superado en cualquiera, el mejor récord y todos los ritmos.

Los datos de un perfil están en `src/core/profile.js`. Si añades un campo, ponlo en `createProfile` y compruébalo en `restoreProfile`: lo que no se comprueba ahí se descarta al leerlo.

## Analíticas

La web publicada envía a [PostHog](https://eu.posthog.com), en la UE, los errores y cómo van las lecciones. En `localhost` no se envía nada, y cualquiera lo puede apagar en Ajustes. Si el navegador pide privacidad (`globalPrivacyControl`), viene apagado.

| Evento              | Cuándo                                                        |
| ------------------- | ------------------------------------------------------------- |
| `app_abierta`       | Al abrir la web                                               |
| `leccion_empezada`  | Al empezar a tocar una lección                                |
| `leccion_terminada` | Al acabarla, con la precisión, el intento y si se ha superado |
| `leccion_saltada`   | Al pulsar «Ya me la sé»                                       |
| `bateria_conectada` | La primera vez que se conecta una batería USB en la visita    |
| `$exception`        | Cuando algo falla                                             |

No se envían nombres, perfiles, ritmos propios ni canciones, y no se guarda nada para reconocer a nadie: cada visita lleva un identificador al azar que se olvida al cerrar la página. Todo lo que sale está en `src/analytics/report.js`. Si añades un dato, actualiza también el texto de Ajustes (`settings.usageHelp`).

La clave del proyecto va en `.env.production`. Es pública: solo sirve para enviar. Sin clave no se envía nada.
