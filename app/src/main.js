import './style.css';
import {bus, toast} from './data.js';
import {initPokedex} from './pokedex.js';
import {initSearch} from './search.js';
import {initTypes} from './types.js';
import {initCalc} from './calc.js';
import {initTeam} from './teambuilder.js';
import {applyTheme, toggleTheme} from './prefs.js';

applyTheme();

const inits = {pokedex: initPokedex, search: initSearch, types: initTypes, calc: initCalc, team: initTeam};
const ORDER = Object.keys(inits);
const inited = {};
let currentTab = 'pokedex';

function ensure(name) {
  if (!inited[name]) { inited[name] = true; inits[name](document.getElementById('tab-' + name)); }
}
function show(name) {
  if (!inits[name]) name = 'pokedex';
  currentTab = name;
  document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  document.querySelectorAll('.tab').forEach(s => s.classList.toggle('active', s.id === 'tab-' + name));
  ensure(name);
  const h = location.hash.slice(1).split('/')[0];
  if (h !== name) history.replaceState(null, '', '#' + name);
}

document.querySelectorAll('.tabs').forEach(nav => nav.addEventListener('click', e => {
  const b = e.target.closest('button[data-tab]');
  if (b) { show(b.dataset.tab); window.scrollTo({top: 0}); }
}));
bus.addEventListener('tab', e => show(e.detail));
bus.addEventListener('ensure', e => ensure(e.detail));
window.addEventListener('hashchange', () => {
  if (location.hash.startsWith('#team/')) { show('team'); bus.dispatchEvent(new Event('team-hash')); }
});

// ---------- Tema ----------
document.getElementById('theme-btn').addEventListener('click', () => {
  const t = toggleTheme();
  toast(t === 'light' ? 'Tema claro activado' : 'Tema oscuro activado');
});

// ---------- Ayuda y atajos de teclado ----------
const help = document.getElementById('help');
const openHelp = () => help.classList.remove('hidden');
const closeHelp = () => help.classList.add('hidden');
document.getElementById('help-btn').addEventListener('click', openHelp);
help.addEventListener('click', e => { if (e.target === help || e.target.closest('[data-close]')) closeHelp(); });

document.addEventListener('keydown', e => {
  const typing = e.target.closest?.('input, textarea, select, [contenteditable]');
  if (e.key === 'Escape') {
    if (!help.classList.contains('hidden')) { closeHelp(); return; }
    if (typing) { e.target.blur(); return; }
    if (currentTab === 'pokedex') bus.dispatchEvent(new CustomEvent('dex-key', {detail: 'back'}));
    return;
  }
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '/') {
    const target = {pokedex: '#dex-q', search: '#s-q', calc: '#pk1 .species', team: '#tb-name'}[currentTab];
    const el = target && document.querySelector('#tab-' + currentTab + ' ' + target);
    if (currentTab === 'pokedex') bus.dispatchEvent(new CustomEvent('dex-key', {detail: 'back'}));
    if (el) { e.preventDefault(); el.focus(); el.select?.(); }
    return;
  }
  if (e.key === '?') { openHelp(); return; }
  if (/^[1-5]$/.test(e.key)) { show(ORDER[+e.key - 1]); return; }
  if (currentTab === 'pokedex') {
    const map = {ArrowLeft: 'prev', ArrowRight: 'next', f: 'fav', F: 'fav', s: 'shiny', S: 'shiny'};
    if (map[e.key]) bus.dispatchEvent(new CustomEvent('dex-key', {detail: map[e.key]}));
  }
  if (e.key === 't' || e.key === 'T') document.getElementById('theme-btn').click();
});

// ---------- App instalable (PWA) y uso sin conexión ----------
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
let installPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installPrompt = e;
  document.getElementById('install-btn').classList.remove('hidden');
});
document.getElementById('install-btn').addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice.catch(() => {});
  installPrompt = null;
  document.getElementById('install-btn').classList.add('hidden');
});

const start = location.hash.slice(1).split('/')[0] || 'pokedex';
show(start);

// Móvil: en Android, la app instalada puede dibujarse a pantalla completa por detrás de la
// barra de estado y de la barra de navegación sin informar de su tamaño (env() = 0).
// Detectamos ese caso y reservamos el hueco para que la cabecera y las pestañas se vean enteras.
function readEnvInsets() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;'
    + 'padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const r = {top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0};
  probe.remove();
  return r;
}
function fitSafeArea() {
  const root = document.documentElement.style;
  const env = readEnvInsets();
  const vv = window.visualViewport;
  const hidden = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
  const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches;
  const android = /Android/i.test(navigator.userAgent);
  // A pantalla completa la ventana mide casi lo mismo que la pantalla física.
  const edgeToEdge = installed && android && !env.top && !env.bottom && window.innerHeight >= screen.height - 30;
  root.setProperty('--safe-top', (edgeToEdge ? 36 : 0) + 'px');
  root.setProperty('--nav-lift', Math.round(Math.max(hidden, edgeToEdge ? 50 : 0)) + 'px');
}
fitSafeArea();
window.addEventListener('resize', fitSafeArea);
window.addEventListener('orientationchange', () => setTimeout(fitSafeArea, 300));
window.visualViewport?.addEventListener('resize', fitSafeArea);
