// El tambor del logo, al fondo de la pista: toca al tempo y pone cara según cómo va.
import { START_MOOD, bounce, nextMood, stickLift } from '../core/mascot.js';
import { accuracyOf, isCleanRun } from '../core/scoring.js';
import { run } from '../game.js';
import { settings } from '../settings.js';
import { on } from '../events.js';
import { $ } from './dom.js';

const SWING = 34; // grados que baja la baqueta hasta el parche
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let mood = START_MOOD; // el ánimo de verdad
let shown = START_MOOD; // el que enseña la cara, que cambia poco a poco
let lastFrame = 0;

/* ---------- Dibujo ---------- */

// Los mismos trazos que public/logo.svg, por partes para poder moverlas. Las baquetas
// son de madera: en blanco no se verían al pasar por encima del parche.
const stick = (id, mirror) => `
  <g id="${id}" fill="#e3a75c"><g ${mirror ? 'transform="matrix(-1 0 0 1 512 0)"' : ''}>
    <path d="M80.3 304.6L141.5 99.1L122.5 92.9L51.7 295.4Z" />
    <circle cx="66" cy="300" r="15" />
    <ellipse cx="132" cy="96" rx="30" ry="20.4" transform="rotate(-72.1 132 96)" />
  </g></g>`;

$('mascot').innerHTML = `
  <g id="m-body">
    <path class="halo" d="M96 212C96 100 416 100 416 212V384C416 426 338 458 256 458S96 426 96 384Z" />
    <path fill="#5c1a29" d="M108 208V372C108 414 174 446 256 446S404 414 404 372V208Z" />
    <circle cx="198" cy="322" r="25" />
    <circle cx="314" cy="322" r="25" />
    <g fill="#5c1a29">
      <rect id="m-lid-left" x="158" y="240" width="80" height="50" />
      <rect id="m-lid-right" x="274" y="240" width="80" height="50" />
    </g>
    <path id="m-mouth" stroke="#fbf1df" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" />
    <path fill="#ffe07a" d="M108 356V384C108 426 174 458 256 458S404 426 404 384V356C404 398 338 430 256 430S108 398 108 356Z" />
    <ellipse cx="256" cy="216" rx="160" ry="66" fill="#ffe07a" />
    <ellipse cx="256" cy="206" rx="140" ry="52" />
  </g>
  ${stick('m-left', false)}
  ${stick('m-right', true)}`;

function drawFace() {
  const smile = shown * 2 - 1; // de -1 (triste) a 1 (feliz)
  const corners = 374 - 10 * smile;
  const open = smile > 0.6; // muy contento, abre la boca
  const mouth = `M218 ${corners}Q256 ${corners + 46 * smile} 294 ${corners}`;
  $('m-mouth').setAttribute('d', open ? mouth + 'Z' : mouth);
  $('m-mouth').setAttribute('fill', open ? '#fbf1df' : 'none');

  // Los párpados caen hacia fuera cuando está triste
  const droop = Math.max(0, -smile) ** 0.7;
  $('m-lid-left').setAttribute('transform', `translate(0 ${26 * droop}) rotate(${-26 * droop} 198 290)`);
  $('m-lid-right').setAttribute('transform', `translate(0 ${26 * droop}) rotate(${26 * droop} 314 290)`);
}

function drawPose(beats) {
  const playing = beats !== null && !reducedMotion;
  const angle = (stickNumber) => (playing ? SWING * (1 - stickLift(beats, stickNumber)) : 0);
  const squash = playing ? 0.07 * bounce(beats) : 0;
  $('m-left').setAttribute('transform', `rotate(${angle(0)} 66 300)`);
  $('m-right').setAttribute('transform', `rotate(${-angle(1)} 446 300)`);
  $('m-body').setAttribute(
    'transform',
    `translate(256 458) scale(${1 + squash * 0.6} ${1 - squash}) translate(-256 -458)`,
  );
}

/* ---------- Cada fotograma ---------- */

export function updateMascot(now) {
  const elapsed = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  shown += (mood - shown) * (1 - Math.exp(-6 * elapsed));
  drawFace();
  // Con retardo calibrado se mueve con las notas de la pista, que también bajan más tarde
  const delay = run?.mode === 'play' ? settings.delayMs / 1000 : 0;
  drawPose(run ? (run.time - delay) / run.beat : null);
}

function moodAfter(result) {
  if (result.passedLesson) return 1;
  if (result.mode === 'wait') return isCleanRun(result) ? 1 : START_MOOD;
  return accuracyOf(result.counts) / 100;
}

on('start', () => (mood = START_MOOD));
on('idle', () => (mood = START_MOOD));
on('score', ({ result }) => (mood = nextMood(mood, result)));
on('finish', (result) => (mood = moodAfter(result)));
