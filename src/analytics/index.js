// Analíticas anónimas: errores y cómo van las lecciones. Las recibe PostHog, en la UE.
//
// Se usa su API en vez de su librería para que solo salga lo que pone en report.js.
// No se guarda nada en el navegador para reconocer a nadie: el identificador es al azar
// y dura lo que la página abierta. Se apaga en Ajustes.
import { currentBpm, currentLesson } from '../currentLesson.js';
import { on } from '../events.js';
import { run } from '../game.js';
import { language } from '../i18n/index.js';
import { screen } from '../router.js';
import { settings } from '../settings.js';
import { describeBrowser, describeError, describeLesson, describeResult, isPublic } from './report.js';

const API = 'https://eu.i.posthog.com/i/v0/e/';
const KEY = import.meta.env.VITE_POSTHOG_KEY; // en .env.production. Es pública: solo sirve para enviar
const HOME = new URL('.', location.href).href;
const MAX_ERRORS = 5; // por visita

const isPublished = Boolean(KEY) && !['localhost', '127.0.0.1'].includes(location.hostname);
const visit = isPublished ? crypto.randomUUID() : null;
const browser = describeBrowser(navigator.userAgent);
let usesKit = false;

function send(event, properties) {
  if (!isPublished || !settings.shareUsage) return;
  const body = {
    api_key: KEY,
    event,
    distinct_id: visit,
    timestamp: new Date().toISOString(),
    properties: {
      $process_person_profile: false, // sin ficha de persona
      $geoip_disable: true, // sin ubicación
      ...browser,
      version: import.meta.env.VITE_VERSION,
      idioma: language(),
      bateria_usb: usesKit,
      ...properties,
    },
  };
  fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    keepalive: true, // que llegue aunque se cierre la página
    credentials: 'omit',
  }).catch(() => {}); // sin conexión o con un bloqueador: no pasa nada
}

/* ---------- Errores ---------- */

const reported = new Set();

function reportError(error, handled) {
  const report = describeError(error, HOME, handled);
  if (!report) return;
  const [{ type, value }] = report.$exception_list;
  const id = `${type}: ${value}`;
  if (reported.has(id) || reported.size >= MAX_ERRORS) return;
  reported.add(id);
  const lesson = currentLesson();
  send('$exception', {
    ...report,
    pantalla: screen,
    leccion: screen === 'lesson' && isPublic(lesson) ? lesson.id : null,
  });
}

// Sin `error` es de otra web y el navegador no da detalles
addEventListener('error', (event) => event.error && reportError(event.error, false));
addEventListener('unhandledrejection', (event) => reportError(event.reason, false));
on('problem', (error) => reportError(error, true));

/* ---------- Uso ---------- */

function sendLesson(event, mode, properties) {
  const lesson = currentLesson();
  if (isPublic(lesson)) send(event, { ...describeLesson(lesson, mode, currentBpm()), ...properties });
}

on('start', () => run.mode !== 'demo' && sendLesson('leccion_empezada', run.mode));
on('finish', (result) => sendLesson('leccion_terminada', result.mode, describeResult(result)));
on('skip', () => send('leccion_saltada', { leccion: currentLesson().id, camino: currentLesson().path }));
on('kit', () => {
  if (usesKit) return;
  usesKit = true;
  send('bateria_conectada');
});

export const reportVisit = () => send('app_abierta');
