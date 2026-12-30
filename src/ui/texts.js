// Los textos fijos de index.html y el selector de idioma.
//   data-i18n              el texto
//   data-i18n-label        lo que lee un lector de pantalla
//   data-i18n-placeholder  la ayuda de un campo vacío, que también se lee
import { LANGUAGES, language, t } from '../i18n/index.js';
import { changeLanguage } from '../profiles.js';
import { showCurrent } from '../router.js';
import { on } from '../events.js';
import { $ } from './dom.js';

function translatePage() {
  document.documentElement.lang = language();
  $('language').value = language();
  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = t(element.dataset.i18n);
  }
  for (const element of document.querySelectorAll('[data-i18n-label]')) {
    element.setAttribute('aria-label', t(element.dataset.i18nLabel));
  }
  for (const element of document.querySelectorAll('[data-i18n-placeholder]')) {
    element.placeholder = t(element.dataset.i18nPlaceholder);
    element.setAttribute('aria-label', element.placeholder);
  }
}

$('language').innerHTML = Object.entries(LANGUAGES)
  .map(([id, name]) => `<option value="${id}" lang="${id}">${name}</option>`)
  .join('');
$('language').onchange = (event) => {
  changeLanguage(event.target.value);
  showCurrent(); // repinta lo que no está en index.html
};

translatePage();
on('language', translatePage);
