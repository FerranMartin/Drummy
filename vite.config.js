import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';

// El commit que se publica, para saber en qué versión ha fallado algo
function version() {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim();
  } catch {
    return 'desconocida';
  }
}

export default defineConfig({
  base: './', // rutas relativas: la app compilada funciona en cualquier carpeta de un servidor
  worker: { format: 'es' },
  build: { sourcemap: true }, // para que PostHog enseñe los errores con el código original
  define: { 'import.meta.env.VITE_VERSION': JSON.stringify(version()) },
  test: { setupFiles: './tests/setup.js' },
});
