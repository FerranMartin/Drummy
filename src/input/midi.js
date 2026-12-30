// Batería electrónica por USB, con la Web MIDI API de Chrome.
import { isCalibrating } from '../audio/calibration.js';
import { parseHit } from '../core/mapping.js';
import { handleHit } from '../game.js';
import { settings } from '../settings.js';
import { $, isDialogOpen } from '../ui/dom.js';
import { isEditorOpen } from '../ui/editor.js';
import { isLearning, learnNote } from '../ui/settings.js';

let access = null;

const showStatus = (text) => ($('midi').textContent = text);

function handleMessage(event) {
  const hit = parseHit(event.data);
  if (!hit) return;
  if (isLearning('midi')) {
    learnNote(hit.note);
    return;
  }
  if (isDialogOpen() && !isCalibrating() && !isEditorOpen()) return;

  const piece = settings.midi.findIndex((notes) => notes.includes(hit.note));
  if (piece >= 0) handleHit(piece, hit.velocity, event.timeStamp || performance.now(), 'midi');
}

// Se llama al conectar y cada vez que se enchufa o desenchufa algo
function refreshInputs() {
  const inputs = [...access.inputs.values()].filter((input) => input.state === 'connected');
  for (const input of inputs) input.onmidimessage = handleMessage;
  $('connect').hidden = inputs.length > 0;
  showStatus(
    inputs.length
      ? 'Conectada: ' + inputs.map((input) => input.name).join(', ')
      : 'No veo ninguna batería. Enchúfala y enciéndela',
  );
}

async function connect() {
  if (!navigator.requestMIDIAccess) {
    showStatus('Este navegador no admite baterías USB. Usa Chrome');
    return;
  }
  try {
    access = await navigator.requestMIDIAccess();
  } catch (error) {
    const denied = ['NotAllowedError', 'SecurityError'].includes(error.name);
    showStatus(
      denied
        ? 'Chrome no tiene permiso para MIDI. Actívalo en el candado de la barra'
        : 'Chrome no ha podido iniciar el MIDI. Reinícialo y vuelve a probar',
    );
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

$('connect').onclick = connect;
reconnect();
