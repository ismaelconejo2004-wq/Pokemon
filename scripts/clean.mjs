// Borra la compilación anterior de la raíz antes de generar una nueva.
import fs from 'node:fs';
fs.rmSync('assets', {recursive: true, force: true});
fs.rmSync('index.html', {force: true});
fs.writeFileSync('.nojekyll', '');
