import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // rutas relativas: la app compilada funciona en cualquier carpeta de un servidor
  test: { setupFiles: './tests/setup.js' },
});
