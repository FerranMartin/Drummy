// Qué se cuenta de cada error y de cada partida. Son funciones puras: aquí se ve todo
// lo que sale del navegador. Los nombres van en castellano porque se leen en el panel.
import { PIECES } from '../core/pieces.js';
import { EXTRA, MISS, accuracyOf, averageErrorMs, weakestPiece } from '../core/scoring.js';

const MAX_TEXT = 300;

/* ---------- Partidas ---------- */

// Los ritmos propios y las canciones no se cuentan: son de quien los ha creado o cargado
export const isPublic = (lesson) => lesson.kind === 'path' || lesson.kind === 'single';

export const describeLesson = (lesson, mode, bpm) => ({
  leccion: lesson.id,
  camino: lesson.path ?? null,
  modo: mode === 'wait' ? 'paso a paso' : 'con ritmo',
  bpm,
  bpm_leccion: lesson.bpm,
});

export function describeResult(run) {
  const weakest = weakestPiece(run.perPiece);
  const inTime = run.mode === 'play';
  return {
    intento: run.attempt,
    superada: Boolean(run.passedLesson),
    primera_vez: Boolean(run.firstPass), // antes no la tenía superada
    precision: inTime ? accuracyOf(run.counts) : null,
    desvio_ms: inTime ? averageErrorMs(run.errors) : null, // negativo = van pronto
    fallos: run.counts[MISS],
    de_mas: run.counts[EXTRA],
    pieza_mas_fallada: weakest === null ? null : PIECES[weakest].id,
  };
}

/* ---------- Errores ---------- */

const CHROME_LINE = /^\s*at (?:async )?(?:(.+?) \()?(\S+?):(\d+):(\d+)\)?$/;
const FIREFOX_SAFARI_LINE = /^(.*?)@(\S+?):(\d+):(\d+)$/;

// Los pasos de un error, del más reciente al más antiguo
export function parseStack(stack) {
  return String(stack ?? '')
    .split('\n')
    .map((line) => line.match(CHROME_LINE) ?? line.match(FIREFOX_SAFARI_LINE))
    .filter(Boolean)
    .map(([, name, filename, line, column]) => ({
      platform: 'web:javascript',
      function: name || '?',
      filename,
      lineno: Number(line),
      colno: Number(column),
      in_app: true,
    }));
}

// Los datos de un error como los espera PostHog, o null si no es de la app
// (extensiones del navegador, por ejemplo). `home` es la dirección de la app.
export function describeError(error, home, handled = false) {
  const frames = parseStack(error?.stack);
  if (frames.length && !frames.some(({ filename }) => filename.startsWith(home))) return null;
  return {
    $exception_list: [
      {
        type: error?.name ?? 'Error',
        value: String(error?.message ?? error).slice(0, MAX_TEXT),
        mechanism: { handled, synthetic: false },
        // PostHog los quiere al revés: del más antiguo al más reciente
        ...(frames.length && { stacktrace: { type: 'raw', frames: frames.reverse() } }),
      },
    ],
  };
}

/* ---------- Navegador ---------- */

const BROWSERS = [
  ['Microsoft Edge', /Edg\/(\d+)/],
  ['Opera', /OPR\/(\d+)/],
  ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/],
  ['Chrome', /(?:Chrome|CriOS)\/(\d+)/],
  ['Safari', /Version\/(\d+).*Safari/],
];
const SYSTEMS = [
  ['Android', /Android/],
  ['iOS', /iPhone|iPad/],
  ['Mac OS X', /Mac OS X/],
  ['Windows', /Windows/],
  ['Linux', /Linux|CrOS/],
];

// Solo el nombre y la versión principal: la descripción completa identifica demasiado
export function describeBrowser(userAgent) {
  const [browser, pattern] = BROWSERS.find(([, test]) => test.test(userAgent)) ?? [];
  return {
    $browser: browser ?? 'Otro',
    $browser_version: browser ? Number(userAgent.match(pattern)[1]) : null,
    $os: SYSTEMS.find(([, test]) => test.test(userAgent))?.[0] ?? 'Otro',
  };
}
