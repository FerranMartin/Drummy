// Batería electrónica por USB, con la Web MIDI API de Chrome.
import { isCalibrating } from '../audio/calibration.js';
import { parseHit } from '../core/mapping.js';
import { handleHit } from '../game.js';
import { emit, on } from '../events.js';
import { t } from '../i18n/index.js';
import { settings } from '../settings.js';
import { $, isDialogOpen } from '../ui/dom.js';
import { isEditorOpen } from '../ui/editor.js';
import { isSongEditorOpen } from '../ui/songEditor.js';
import { isLearning, learnNote } from '../ui/settings.js';

let access = null;

// Se recuerda la clave, no el texto, para poder cambiar de idioma
let status = ['midi.keyboard'];
function showStatus(...message) {
  status = message;
  $('midi').textContent = t(...status);
}
on('language', () => showStatus(...status));

function handleMessage(event) {
  const hit = parseHit(event.data);
  if (!hit) return;
  if (isLearning('midi')) {
    learnNote(hit.note);
    return;
  }
  if (isDialogOpen() && !isCalibrating() && !isEditorOpen() && !isSongEditorOpen()) return;

  const piece = settings.midi.findIndex((notes) => notes.includes(hit.note));
  if (piece >= 0) handleHit(piece, hit.velocity, event.timeStamp || performance.now(), 'midi');
}

// Se llama al conectar y cada vez que se enchufa o desenchufa algo
function refreshInputs() {
  const inputs = [...access.inputs.values()].filter((input) => input.state === 'connected');
  for (const input of inputs) input.onmidimessage = handleMessage;
  $('connect').hidden = inputs.length > 0;
  if (!inputs.length) {
    showStatus('midi.none');
    return;
  }
  showStatus('midi.connected', { names: inputs.map((input) => input.name).join(', ') });
  emit('kit');
}

async function connect() {
  if (!navigator.requestMIDIAccess) {
    showStatus('midi.unsupported');
    return;
  }
  try {
    access = await navigator.requestMIDIAccess();
  } catch (error) {
    const denied = ['NotAllowedError', 'SecurityError'].includes(error.name);
    showStatus(denied ? 'midi.denied' : 'midi.failed');
    if (!denied) emit('problem', error);
    return;
  }
  access.onstatechange = refreshInputs;
  refreshInputs();
}

// Si ya se dio permiso otro día, conectamos sin preguntar
async function reconnect() {
  try {
    const permission = await navigator.permissions.query({ name: 'midi' });
    if (permission.state === 'granted') await connect();
  } catch {
    // Este navegador no conoce el permiso MIDI: queda el botón
  }
}

showStatus('midi.keyboard');
$('connect').onclick = connect;
reconnect();
