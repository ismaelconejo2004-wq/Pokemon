// Pestaña "Tipos": tabla de tipos interactiva (defensa, ataque y tabla completa).
import {TYPES, TYPE_ES, typeBadge, effectiveness, allSpecies, iconHTML, esc, bus, NATURES, NATURE_ES, STAT_ES, STAT_SHORT} from './data.js';

let root;
let mode = 'def';
let defSel = [];
let atkSel = '';

export function initTypes(el) {
  root = el;
  root.innerHTML = `
    <div class="page-title">
      <div><h1 id="tt-title">Tabla de tipos</h1><p id="tt-sub">Elige tipos para ver al momento qué les afecta, o qué tipo te conviene usar.</p></div>
      <div class="seg" id="tt-mode">
        <label><input type="radio" name="ttmode" value="def" checked>Defensa</label>
        <label><input type="radio" name="ttmode" value="atk">Ataque</label>
        <label><input type="radio" name="ttmode" value="chart">Tabla completa</label>
        <label><input type="radio" name="ttmode" value="natures">Naturalezas</label>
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
    const nc = e.target.closest('[data-nature]');
    if (nc) { natSel = natSel === nc.dataset.nature ? '' : nc.dataset.nature; render(); return; }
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
  const natMode = mode === 'natures';
  root.querySelector('#tt-title').textContent = natMode ? 'Tabla de naturalezas' : 'Tabla de tipos';
  root.querySelector('#tt-sub').textContent = natMode
    ? 'Qué estadística sube (+10 %) y cuál baja (−10 %) cada naturaleza, y para qué suele usarse.'
    : 'Elige tipos para ver al momento qué les afecta, o qué tipo te conviene usar.';
  if (natMode) { body.innerHTML = natures(); return; }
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

// ---------- Naturalezas ----------
let natSel = '';
const NAT_STATS = ['atk', 'def', 'spa', 'spd', 'spe'];
// Sabor que le gusta (stat que sube) / no le gusta (stat que baja)
const FLAVOR = {atk: 'Picante', def: 'Ácido', spa: 'Seco', spd: 'Amargo', spe: 'Dulce'};
const NAT_USE = {
  Adamant: 'Atacantes físicos que no necesitan velocidad extra (o con Pañuelo Elegido / Danza Dragón).',
  Jolly: 'Atacantes físicos rápidos que quieren superar en velocidad a sus rivales.',
  Modest: 'Atacantes especiales que priorizan la potencia.',
  Timid: 'Atacantes especiales rápidos.',
  Bold: 'Muros físicos que no atacan con movimientos físicos.',
  Impish: 'Muros físicos con ataques físicos.',
  Calm: 'Muros especiales que no atacan con movimientos físicos.',
  Careful: 'Muros especiales con ataques físicos.',
  Brave: 'Atacantes físicos lentos, ideales en Espacio Raro.',
  Quiet: 'Atacantes especiales lentos, ideales en Espacio Raro.',
  Relaxed: 'Muros físicos lentos o para Espacio Raro.',
  Sassy: 'Muros especiales lentos o para Espacio Raro.',
  Naive: 'Atacantes mixtos rápidos que usan ataques físicos (bajan Def. Esp.).',
  Hasty: 'Atacantes mixtos rápidos que usan ataques especiales (bajan Def.).',
  Lonely: 'Atacantes mixtos (poco habitual).',
  Mild: 'Atacantes mixtos especiales (poco habitual).',
  Rash: 'Atacantes mixtos especiales (poco habitual).',
  Naughty: 'Atacantes mixtos físicos (poco habitual).',
  Gentle: 'Poco habitual en competitivo.', Lax: 'Poco habitual en competitivo.',
};

function natures() {
  const byPair = {};
  for (const n of NATURES) if (n.plus) byPair[n.plus + '|' + n.minus] = n;
  const neutral = NATURES.filter(n => !n.plus);
  const sel = NATURES.find(n => n.name === natSel);
  const cell = n => `<button class="nat-cell${n.name === natSel ? ' on' : ''}${sel && sel.plus && (n.plus === sel.plus || n.minus === sel.minus) && n !== sel ? ' rel' : ''}" data-nature="${n.name}">
      <b>${esc(NATURE_ES[n.name] || n.name)}</b><span>${esc(n.name)}</span></button>`;
  const grid = `<div class="table-wrap nat-wrap"><table class="natgrid">
    <thead><tr><th class="corner"><span class="lg">Sube ↓ / Baja →</span><span class="sm"></span></th>${NAT_STATS.map(st => `<th class="minus"><span class="lg">−${esc(STAT_ES[st])}</span><span class="sm">−${esc(STAT_SHORT[st])}</span></th>`).join('')}</tr></thead>
    <tbody>${NAT_STATS.map(up => `<tr><th class="plus"><span class="lg">+${esc(STAT_ES[up])}</span><span class="sm">+${esc(STAT_SHORT[up])}</span></th>${NAT_STATS.map(down => {
      if (up === down) { const n = neutral.find(x => x.name === {atk: 'Hardy', def: 'Docile', spa: 'Bashful', spd: 'Quirky', spe: 'Serious'}[up]); return `<td class="diag">${n ? cell(n) : ''}</td>`; }
      return `<td>${cell(byPair[up + '|' + down])}</td>`;
    }).join('')}</tr>`).join('')}</tbody></table></div>`;
  const detail = sel ? `<div class="nat-detail">
      <h4>${esc(NATURE_ES[sel.name])} <span class="muted">(${esc(sel.name)})</span></h4>
      ${sel.plus ? `<p><span class="nat-up">▲ +10 % ${esc(STAT_ES[sel.plus])}</span> <span class="nat-down">▼ −10 % ${esc(STAT_ES[sel.minus])}</span></p>
      <p class="small">Sabor favorito: <b>${FLAVOR[sel.plus]}</b> · Sabor que no le gusta: <b>${FLAVOR[sel.minus]}</b></p>
      <p class="small">${esc(NAT_USE[sel.name] || '')}</p>` : '<p>Naturaleza neutra: no cambia ninguna estadística y no tiene sabores preferidos.</p>'}
    </div>` : '<p class="muted small" style="margin:12px 0 0">Pulsa una naturaleza para ver sus detalles. Las neutras están en la diagonal.</p>';
  const popular = ['Adamant', 'Jolly', 'Modest', 'Timid', 'Bold', 'Impish', 'Calm', 'Careful', 'Brave', 'Quiet', 'Relaxed', 'Sassy'];
  return `
    <div class="card"><h3>Tabla de naturalezas (fila = sube, columna = baja)</h3>${grid}${detail}</div>
    <div class="card"><h3>Las más usadas en competitivo</h3>
      <div class="nat-list">${popular.map(name => { const n = NATURES.find(x => x.name === name); return `
        <button class="nat-item${name === natSel ? ' on' : ''}" data-nature="${name}">
          <b>${esc(NATURE_ES[name])}</b> <span class="muted small">${esc(name)}</span>
          <span class="nat-mods"><span class="nat-up">+${esc(STAT_ES[n.plus])}</span><span class="nat-down">−${esc(STAT_ES[n.minus])}</span></span>
          <span class="small muted">${esc(NAT_USE[name])}</span></button>`; }).join('')}</div>
      <p class="small muted" style="margin:12px 0 0">Desde Espada y Escudo puedes cambiar el efecto de la naturaleza con una <b>Menta</b> (la naturaleza original se mantiene, pero las estadísticas cambian como la de la menta). La naturaleza no afecta a los PS.</p>
    </div>`;
}
