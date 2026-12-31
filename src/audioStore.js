// Los archivos de las canciones, en este navegador (IndexedDB). No salen de aquí.
const NAME = 'drummy';
const STORE = 'audio';

let opening = null;
function openDatabase() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  opening.catch(() => (opening = null)); // que se pueda volver a intentar
  return opening;
}

// Hace algo con el almacén y espera a que quede guardado
async function withStore(mode, action) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE, mode);
    const request = action(transaction.objectStore(STORE));
    transaction.oncomplete = () => resolve(request?.result);
    transaction.onerror = transaction.onabort = () => reject(transaction.error);
  });
}

export const readAudio = (key) => withStore('readonly', (store) => store.get(key));

// files: { clave: archivo }. Se guardan todos o ninguno.
export const writeAudio = (files) =>
  withStore('readwrite', (store) => {
    for (const [key, file] of Object.entries(files)) store.put(file, key);
  });

export const removeAudio = (keys) =>
  withStore('readwrite', (store) => {
    for (const key of keys) store.delete(key);
  });
