export const $ = (id) => document.getElementById(id);

export const isDialogOpen = () => document.querySelector('dialog[open]') !== null;

// Para meter en HTML un texto escrito por el usuario, como el nombre de un ritmo
export const escapeHtml = (text) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
