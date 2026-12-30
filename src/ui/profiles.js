// La ventana de perfiles: elegir quién toca, crear, borrar y hacer copias.
import { cleanProfileName, readBackup, toBackup } from '../core/profile.js';
import { countPassed } from '../core/path.js';
import { stopRun } from '../game.js';
import { getPaths } from '../library.js';
import {
  addProfile,
  allProfiles,
  deleteProfile,
  displayName,
  importProfiles,
  isNameTaken,
  openProfile,
  profile,
  renameProfile,
  shouldAskWho,
} from '../profiles.js';
import { t } from '../i18n/index.js';
import { on } from '../events.js';
import { openLibrary } from '../router.js';
import { parseObject } from '../storage.js';
import { $, escapeHtml } from './dom.js';

function avatar(item) {
  const initial = [...displayName(item)][0].toUpperCase();
  return `<span class="avatar" style="--color: ${item.color}" aria-hidden="true">${escapeHtml(initial)}</span>`;
}

function renderButton() {
  $('who').innerHTML = `${avatar(profile)}<span>${escapeHtml(displayName(profile))}</span>`;
  $('who').setAttribute('aria-label', t('header.profile', { name: displayName(profile) }));
}

function render(message = '') {
  const profiles = allProfiles();
  const lessons = getPaths().flatMap((path) => path.lessons);
  $('p-list').innerHTML = profiles
    .map(
      (item) => `
        <button class="profile" data-id="${item.id}" aria-pressed="${item === profile}"${item === profile ? ' autofocus' : ''}>
          ${avatar(item)}
          <span>
            <b>${escapeHtml(displayName(item))}</b>
            <small>${t('profiles.lessons', { n: countPassed(lessons, item.passed) })},
              ${t('profiles.rhythms', { n: item.rhythms.length })}</small>
          </span>
        </button>`,
    )
    .join('');
  $('p-current').textContent = t('profiles.current', { name: displayName(profile) });
  $('p-name').value = displayName(profile);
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
  $('p-title').textContent = t(onlyChoose ? 'profiles.who' : 'profiles.title');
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
  $('p-message').textContent = t(name ? 'profiles.nameTaken' : 'profiles.nameEmpty');
  input.focus();
  return null;
}

$('p-create').onsubmit = (event) => {
  event.preventDefault();
  const name = readName($('p-new'));
  if (!name) return;
  if (!addProfile(name)) {
    $('p-message').textContent = t('notSaved');
    return;
  }
  $('profiles').close();
  showProfile();
};

$('p-rename').onsubmit = (event) => {
  event.preventDefault();
  const name = readName($('p-name'), profile.id);
  if (!name) return;
  render(renameProfile(name) ? t('profiles.renamed') : t('notSaved'));
  renderButton();
};

$('p-delete').onclick = () => {
  showQuestion(true);
  $('p-delete-no').focus();
};
$('p-delete-no').onclick = () => showQuestion(false);
$('p-delete-yes').onclick = () => {
  const name = displayName(profile);
  deleteProfile();
  showProfile();
  render(t('profiles.deleted', { name }));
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
  $('p-message').textContent = t('profiles.exported', { file: fileName });
}

// Para el nombre del archivo: "Año Núñez" → "ano-nunez"
const toFileName = (name) =>
  name
    .normalize('NFD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'perfil';

$('p-export').onclick = () => exportProfiles([profile], toFileName(displayName(profile)));
$('p-export-all').onclick = () => exportProfiles(allProfiles(), t('profiles.fileAll'));

$('p-import').onclick = () => $('p-file').click();
$('p-file').onchange = async (event) => {
  const [file] = event.target.files;
  if (!file) return;
  const { profiles, error } = readBackup(parseObject(await file.text()));
  event.target.value = ''; // para poder elegir otra vez el mismo archivo
  if (error) {
    $('p-message').textContent = t(`backup.${error}`);
    return;
  }
  const result = importProfiles(profiles);
  showProfile();
  render(describeImport(result));
};

function describeImport({ added, merged, failed }) {
  const parts = [];
  if (added.length) parts.push(t('profiles.added', { names: added.join(', ') }));
  if (merged.length) parts.push(t('profiles.merged', { names: merged.join(', ') }));
  if (failed) parts.push(t('profiles.full'));
  return parts.join(' ');
}

renderButton();
on('language', renderButton);
