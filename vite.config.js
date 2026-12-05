import {defineConfig} from 'vite';

// El código fuente vive en app/ y la web compilada se genera en la raíz del repositorio
// (index.html + assets/), que es lo que sirve GitHub Pages desde la rama Main.
export default defineConfig({
  root: 'app',
  base: './',
  build: {
    outDir: '..',
    emptyOutDir: false,
    chunkSizeWarningLimit: 4000,
  },
});
