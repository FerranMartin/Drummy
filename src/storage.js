// Acceso a localStorage. Puede estar bloqueado o lleno: la app tiene que seguir funcionando.
// Con area = 'sessionStorage' solo dura lo que la pestaña.
export function readItem(key, area = 'localStorage') {
  try {
    return globalThis[area].getItem(key);
  } catch {
    return null;
  }
}

// Devuelve si se ha podido guardar
export function writeItem(key, value, area = 'localStorage') {
  try {
    globalThis[area].setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeItem(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Si está bloqueado, tampoco había nada que borrar
  }
}

// El objeto que hay en un texto JSON, o null si está roto o no es un objeto
export function parseObject(json) {
  try {
    const value = JSON.parse(json);
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
}
