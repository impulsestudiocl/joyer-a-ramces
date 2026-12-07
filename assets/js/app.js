/* Punto de entrada: funciones comunes + módulo de la página (data-page en <body>) */
import { init } from './nucleo.js';

const PAGES = { inicio: './inicio.js', catalogo: './catalogo.js', joya: './joya.js', guias: './guias.js' };

init();
const mod = PAGES[document.body.dataset.page];
if (mod) import(mod).then(m => m.start()).catch(err => {
  console.error(err);
  const box = document.getElementById('appError');
  if (box) box.hidden = false;
});
