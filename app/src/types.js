// Pestaña "Tipos": tabla de tipos interactiva (defensa, ataque y tabla completa).
import {TYPES, TYPE_ES, typeBadge, effectiveness, allSpecies, iconHTML, esc, bus} from './data.js';

let root;
let mode = 'def';
let defSel = [];
let atkSel = '';

export function initTypes(el) {
  root = el;
  root.innerHTML = `
    <div class="page-title">
      <div><h1>Tabla de tipos</h1><p>Elige tipos para ver al momento qué les afecta, o qué tipo te conviene usar.</p></div>
      <div class="seg" id="tt-mode">
        <label><input type="radio" name="ttmode" value="def" checked>Defensa</label>
        <label><input type="radio" name="ttmode" value="atk">Ataque</label>
        <label><input type="radio" name="ttmode" value="chart">Tabla completa</label>
      </div>
    </div>
    <div id="tt-body"></div>`;
  root.querySelector('#tt-mode').addEventListener('change', e => { mode = e.target.value; render(); });
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-pick]');
    if (t) {
      const type = t.dataset.pick;
      if (mode === 'def') {
        if (defSel.includes(type)) defSel = defSel.filter(x => x !== type);
        else defSel = [...defSel, type].slice(-2);
      } else atkSel = atkSel === type ? '' : type;
      render();
      return;
    }
    const sp = e.target.closest('[data-species]');
    if (sp) bus.dispatchEvent(new CustomEvent('dex-open', {detail: sp.dataset.species}));
    const cell = e.target.closest('[data-cell]');
    if (cell) {
      const [a, d] = cell.dataset.cell.split('|');
      mode = 'def'; defSel = [d]; root.querySelector('input[value=def]').checked = true; render();
      void a;
    }
  });
  render();
}

function picker(selected) {
  return `<div class="type-picker">${TYPES.map(t =>
    `<button class="type t-${t}${selected.includes(t) ? ' on' : ''}" data-pick="${t}">${TYPE_ES[t]}</button>`).join('')}</div>`;
}
const MULT = [[4, '×4', 'mult-4', 'Muy débil'], [2, '×2', 'mult-2', 'Débil'], [1, '×1', 'mult-1', 'Neutro'],
  [0.5, '×½', 'mult-05', 'Resiste'], [0.25, '×¼', 'mult-025', 'Resiste mucho'], [0, '×0', 'mult-0', 'Inmune']];

function render() {
  const body = root.querySelector('#tt-body');
  root.querySelectorAll('.type-picker').forEach(x => x.remove());
  if (mode === 'chart') { body.innerHTML = chart(); return; }
  if (mode === 'def') {
    const res = Object.fromEntries(TYPES.map(a => [a, effectiveness(a, defSel)]));
    const examples = defSel.length ? allSpecies().filter(s => !s.forme && s.types.length === defSel.length && defSel.every(t => s.types.includes(t))).slice(0, 24) : [];
    body.innerHTML = `
      <div class="card"><h3>Elige uno o dos tipos defensores</h3>${picker(defSel)}
        <p class="small muted" style="margin:10px 0 0">${defSel.length ? `Pokémon de tipo ${defSel.map(t => TYPE_ES[t]).join(' / ')}:` : 'Pulsa uno o dos tipos (como un Pokémon de doble tipo).'}</p></div>
      ${defSel.length ? `<div class="tt-grid">${MULT.map(([v, label, cls, txt]) => {
        const list = TYPES.filter(t => res[t] === v);
        return `<div class="card tt-group"><div class="tt-head"><span class="mult ${cls}">${label}</span><b>${txt}</b><span class="muted small">${list.length}</span></div>
          <div class="chips">${list.length ? list.map(t => typeBadge(t)).join('') : '<span class="muted small">—</span>'}</div></div>`;
      }).join('')}</div>
      ${examples.length ? `<div class="card"><h3>Pokémon con estos tipos</h3><div class="chips">${examples.map(s =>
        `<span class="chip" data-species="${esc(s.name)}">${iconHTML(s.name)} ${esc(s.name)}</span>`).join('')}</div></div>` : ''}` : ''}`;
  } else {
    const res = Object.fromEntries(TYPES.map(d => [d, atkSel ? effectiveness(atkSel, [d]) : 1]));
    const groups = [[2, '×2', 'mult-2', 'Supereficaz contra'], [1, '×1', 'mult-1', 'Daño normal contra'],
      [0.5, '×½', 'mult-05', 'Poco eficaz contra'], [0, '×0', 'mult-0', 'No afecta a']];
    // Tipos defensores que reciben daño ×0.5 o menos: útiles para saber qué cubrir.
    body.innerHTML = `
      <div class="card"><h3>Elige el tipo del ataque</h3>${picker(atkSel ? [atkSel] : [])}</div>
      ${atkSel ? `<div class="tt-grid">${groups.map(([v, label, cls, txt]) => {
        const list = TYPES.filter(t => res[t] === v);
        return `<div class="card tt-group"><div class="tt-head"><span class="mult ${cls}">${label}</span><b>${txt}</b><span class="muted small">${list.length}</span></div>
          <div class="chips">${list.length ? list.map(t => typeBadge(t)).join('') : '<span class="muted small">—</span>'}</div></div>`;
      }).join('')}</div>
      <div class="card"><h3>Mejores tipos contra ${TYPE_ES[atkSel]} (como defensor)</h3>
        <p class="small muted" style="margin-top:0">Si un rival te ataca con ${TYPE_ES[atkSel]}, estos tipos aguantan mejor:</p>
        <div class="chips">${TYPES.filter(t => effectiveness(atkSel, [t]) < 1).map(t => typeBadge(t)).join('')}</div></div>` : ''}`;
  }
}

function chart() {
  const cls = v => v === 2 ? 'c2' : v === 0.5 ? 'c05' : v === 0 ? 'c0' : '';
  const lab = v => v === 2 ? '2' : v === 0.5 ? '½' : v === 0 ? '0' : '';
  return `<div class="card"><h3>Tabla completa (fila = ataque, columna = defensor)</h3>
    <div class="table-wrap chart-wrap"><table class="typechart">
      <thead><tr><th class="corner">ATQ ↓ / DEF →</th>${TYPES.map(t => `<th><span class="vt t-${t}">${TYPE_ES[t].slice(0, 3)}</span></th>`).join('')}</tr></thead>
      <tbody>${TYPES.map(a => `<tr><th>${typeBadge(a, true)}</th>${TYPES.map(d => {
        const v = effectiveness(a, [d]);
        return `<td class="${cls(v)}" data-cell="${a}|${d}" title="${TYPE_ES[a]} → ${TYPE_ES[d]}: ×${v}">${lab(v)}</td>`;
      }).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="small muted" style="margin-bottom:0">Pulsa una casilla para ver las debilidades de ese tipo defensor.</p></div>`;
}
