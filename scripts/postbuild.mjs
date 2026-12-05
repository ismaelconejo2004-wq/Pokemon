// Marca el service worker con la fecha de compilación para que los navegadores renueven la caché.
import fs from 'node:fs';
const sw = fs.readFileSync('sw.js', 'utf8').replace(/__BUILD__/g, Date.now().toString(36));
fs.writeFileSync('sw.js', sw);
