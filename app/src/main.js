import './style.css';
import {bus} from './data.js';
import {initPokedex} from './pokedex.js';
import {initCalc} from './calc.js';
import {initTeam} from './teambuilder.js';

const inited = {};
const inits = {pokedex: initPokedex, calc: initCalc, team: initTeam};

function show(name) {
  if (!inits[name]) name = 'pokedex';
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  document.querySelectorAll('.tab').forEach(s => s.classList.toggle('active', s.id === 'tab-' + name));
  if (!inited[name]) { inited[name] = true; inits[name](document.getElementById('tab-' + name)); }
  if (location.hash.slice(1).split('/')[0] !== name) history.replaceState(null, '', '#' + name);
}

document.getElementById('tabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-tab]');
  if (b) show(b.dataset.tab);
});
bus.addEventListener('tab', e => show(e.detail));
// Las demás secciones se inicializan bajo demanda, pero se aseguran antes de recibir datos.
bus.addEventListener('ensure', e => {
  const name = e.detail;
  if (!inited[name]) { inited[name] = true; inits[name](document.getElementById('tab-' + name)); }
});

show(location.hash.slice(1).split('/')[0] || 'pokedex');
