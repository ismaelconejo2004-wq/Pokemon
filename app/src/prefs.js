// Preferencias del usuario guardadas en el navegador: favoritos, historial, tema y shiny.
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));

export const favorites = () => get('poketools-favs', []);
export const isFavorite = name => favorites().includes(name);
export function toggleFavorite(name) {
  const f = favorites();
  const i = f.indexOf(name);
  if (i >= 0) f.splice(i, 1); else f.unshift(name);
  set('poketools-favs', f);
  return i < 0;
}
export const history = () => get('poketools-history', []);
export function pushHistory(name) {
  const h = history().filter(x => x !== name);
  h.unshift(name);
  set('poketools-history', h.slice(0, 16));
}
export const shiny = () => get('poketools-shiny', false);
export const setShiny = v => set('poketools-shiny', !!v);

export function theme() { return get('poketools-theme', 'dark'); }
export function applyTheme(t = theme()) {
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'light' ? '#f4f6fb' : '#0b1020');
}
export function toggleTheme() {
  const t = theme() === 'light' ? 'dark' : 'light';
  set('poketools-theme', t);
  applyTheme(t);
  return t;
}
