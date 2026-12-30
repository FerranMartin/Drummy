// Acceso a localStorage. Puede estar bloqueado o lleno: la app tiene que seguir funcionando.
export function readItem(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

// Devuelve si se ha podido guardar
export function writeItem(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
