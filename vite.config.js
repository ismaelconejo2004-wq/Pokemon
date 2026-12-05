import {defineConfig} from 'vite';

// base relativa: permite abrir el build desde cualquier ruta (GitHub Pages, carpeta local...)
export default defineConfig({
  base: './',
  build: {chunkSizeWarningLimit: 4000},
});
