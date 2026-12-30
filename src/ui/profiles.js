// La ventana de perfiles: elegir quién toca, crear, borrar y hacer copias.
import { cleanProfileName, readBackup, toBackup } from '../core/profile.js';
import { countPassed } from '../core/path.js';
import { stopRun } from '../game.js';
import { paths } from '../library.js';
import {
  addProfile,
  allProfiles,
  deleteProfile,
  importProfiles,
  isNameTaken,
  openProfile,
  profile,
  renameProfile,
  shouldAskWho,
} from '../profiles.js';
import { openLibrary } from '../router.js';
import { parseObject } from '../storage.js';
import { $, escapeHtml } from './dom.js';

const NOT_SAVED = 'El navegador no ha dejado guardarlo.';
const lessons = paths.flatMap((path) => path.lessons);

const avatar = ({ name, color }) =>
  `<span class="avatar" style="--color: ${color}" aria-hidden="true">${escapeHtml([...name][0].toUpperCase())}</span>`;
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

function renderButton() {
  $('who').innerHTML = `${avatar(profile)}<span>${escapeHtml(profile.name)}</span>`;
  $('who').setAttribute('aria-label', `Perfil: ${profile.name}`);
}

function render(message = '') {
  const profiles = allProfiles();
  $('p-list').innerHTML = profiles
    .map(
      (item) => `
        <button class="profile" data-id="${item.id}" aria-pressed="${item === profile}"${item === profile ? ' autofocus' : ''}>
          ${avatar(item)}
          <span>
            <b>${escapeHtml(item.name)}</b>
            <small>${plural(countPassed(lessons, item.passed), 'lección superada', 'lecciones superadas')},
              ${plural(item.rhythms.length, 'ritmo propio', 'ritmos propios')}</small>
          </span>
        </button>`,
    )
    .join('');
  $('p-current').textContent = `Perfil abierto: ${profile.name}`;
  $('p-name').value = profile.name;
  $('p-export-all').hidden = profiles.length < 2;
  $('p-message').textContent = message;
  showQuestion(false);
}

function showQuestion(visible) {
  $('p-sure').hidden = !visible;
  $('p-rename').hidden = visible;
}

// Al abrir la app con varios perfiles solo se pregunta quién toca, sin nada más que tocar
function open({ onlyChoose }) {
  stopRun();
  $('p-title').textContent = onlyChoose ? '¿Quién toca?' : 'Perfiles';
  $('p-manage').hidden = onlyChoose;
  $('p-new').value = '';
  render();
  $('profiles').showModal();
}

export function askWhoPlays() {
  if (shouldAskWho()) open({ onlyChoose: true });
}

// Tras cambiar de perfil, todo lo que se ve es de otra persona: se vuelve a la biblioteca
function showProfile() {
  renderButton();
  openLibrary();
}

/* ---------- Elegir, crear, cambiar el nombre y borrar ---------- */

$('who').onclick = () => open({ onlyChoose: false });
$('p-close').onclick = () => $('profiles').close();
// Cerrar sin elegir es seguir con el que está abierto
$('profiles').onclose = () => openProfile(profile.id);

$('p-list').onclick = (event) => {
  const button = event.target.closest('.profile');
  if (!button) return;
  openProfile(button.dataset.id);
  $('profiles').close();
  showProfile();
};

// Devuelve el nombre, o null si no vale (y explica por qué)
function readName(input, exceptId) {
  const name = cleanProfileName(input.value);
  if (name && !isNameTaken(name, exceptId)) return name;
  $('p-message').textContent = name ? 'Ya hay un perfil con ese nombre.' : 'Escribe un nombre.';
  input.focus();
  return null;
}

$('p-create').onsubmit = (event) => {
  event.preventDefault();
  const name = readName($('p-new'));
  if (!name) return;
  if (!addProfile(name)) {
    $('p-message').textContent = NOT_SAVED;
    return;
  }
  $('profiles').close();
  showProfile();
};

$('p-rename').onsubmit = (event) => {
  event.preventDefault();
  const name = readName($('p-name'), profile.id);
  if (!name) return;
  render(renameProfile(name) ? 'Nombre cambiado.' : NOT_SAVED);
  renderButton();
};

$('p-delete').onclick = () => {
  showQuestion(true);
  $('p-delete-no').focus();
};
$('p-delete-no').onclick = () => showQuestion(false);
$('p-delete-yes').onclick = () => {
  const { name } = profile;
  deleteProfile();
  showProfile();
  render(`Perfil borrado: ${name}.`);
};

/* ---------- Copias ---------- */

function exportProfiles(profiles, label) {
  const now = new Date();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
  const fileName = `drummy-${label}-${day}.json`;
  const blob = new Blob([JSON.stringify(toBackup(profiles, now), null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  $('p-message').textContent = `Copia guardada en tus descargas: ${fileName}`;
}

// Para el nombre del archivo: "Año Núñez" → "ano-nunez"
const toFileName = (name) =>
  name
    .normalize('NFD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'perfil';

$('p-export').onclick = () => exportProfiles([profile], toFileName(profile.name));
$('p-export-all').onclick = () => exportProfiles(allProfiles(), 'todos');

$('p-import').onclick = () => $('p-file').click();
$('p-file').onchange = async (event) => {
  const [file] = event.target.files;
  if (!file) return;
  const { profiles, error } = readBackup(parseObject(await file.text()));
  event.target.value = ''; // para poder elegir otra vez el mismo archivo
  if (error) {
    $('p-message').textContent = error;
    return;
  }
  const result = importProfiles(profiles);
  showProfile();
  render(describeImport(result));
};

function describeImport({ added, merged, failed }) {
  const parts = [];
  if (added.length) parts.push(`Añadido: ${added.join(', ')}.`);
  if (merged.length) parts.push(`Combinado con el que ya había: ${merged.join(', ')}.`);
  if (failed) parts.push('El navegador no tiene sitio para el resto.');
  return parts.join(' ');
}

renderButton();
