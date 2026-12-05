// Pestaña "Buscador": movimientos, habilidades y objetos, con los Pokémon que los usan.
import {
  dex, esc, toID, TYPES, TYPE_ES, typeBadge, catBadge, iconHTML, itemIconHTML, allSpecies, getLearnset, bus, CAT_ES,
  MOVES, ABILITIES, ITEMS, moveName, abilityName, itemName,
} from './data.js';

let root, kind = 'moves', open = null;
let learnersIdx = null; // id de movimiento → [especies]
const PAGE = 150;
let shown = PAGE;

const moveList = () => [...dex.moves.all()].filter(m => m.exists && (!m.isNonstandard || m.isNonstandard === 'Past') && !m.isZ && !m.isMax && m.num > 0);
const abilityList = () => [...dex.abilities.all()].filter(a => a.exists && !a.isNonstandard && a.num > 0);
const itemList = () => [...dex.items.all()].filter(i => i.exists && (!i.isNonstandard || i.isNonstandard === 'Past'));

export function initSearch(el) {
  root = el;
  root.innerHTML = `
    <div class="page-title">
      <div><h1>Buscador</h1><p>Encuentra cualquier movimiento, habilidad u objeto y descubre qué Pokémon los usan.</p></div>
      <div class="seg" id="s-kind">
        <label><input type="radio" name="skind" value="moves" checked>Movimientos</label>
        <label><input type="radio" name="skind" value="abilities">Habilidades</label>
        <label><input type="radio" name="skind" value="items">Objetos</label>
      </div>
    </div>
    <div class="card">
      <div class="row filters">
        <div class="searchbox grow"><svg viewBox="0 0 24 24"><path d="M11 4a7 7 0 1 0 4.4 12.4l4.1 4.1 1.4-1.4-4.1-4.1A7 7 0 0 0 11 4zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10z"/></svg>
          <input type="search" id="s-q" placeholder="Escribe en castellano o en inglés… (Terremoto, Earthquake)" autocomplete="off"></div>
        <select id="s-type" class="mv-only"><option value="">Todos los tipos</option>${TYPES.map(t => `<option value="${t}">${TYPE_ES[t]}</option>`).join('')}</select>
        <select id="s-cat" class="mv-only"><option value="">Todas las categorías</option>${Object.entries(CAT_ES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
        <select id="s-sort" class="mv-only"><option value="name">Ordenar por nombre</option><option value="bp">Por potencia</option><option value="acc">Por precisión</option><option value="prio">Por prioridad</option></select>
        <label class="toggle mv-only"><input type="checkbox" id="s-past"> Incluir antiguos</label>
      </div>
      <div class="dex-count" id="s-count" style="margin:12px 0 6px;text-align:left"></div>
      <div id="s-results"></div>
      <button id="s-more" class="more hidden">Mostrar más</button>
    </div>`;
  root.querySelector('#s-kind').addEventListener('change', e => { kind = e.target.value; open = null; shown = PAGE; render(); });
  ['#s-q', '#s-type', '#s-cat', '#s-sort', '#s-past'].forEach(s => root.querySelector(s).addEventListener('input', () => { shown = PAGE; render(); }));
  root.querySelector('#s-more').addEventListener('click', () => { shown += PAGE; render(); });
  root.querySelector('#s-results').addEventListener('click', e => {
    const sp = e.target.closest('[data-species]');
    if (sp) { bus.dispatchEvent(new CustomEvent('dex-open', {detail: sp.dataset.species})); return; }
    const row = e.target.closest('[data-open]');
    if (row) { open = open === row.dataset.open ? null : row.dataset.open; render(); }
  });
  render();
}

function matches(q, en, es) {
  if (!q) return true;
  return toID(en).includes(q) || toID(es).includes(q);
}

function render() {
  root.querySelectorAll('.mv-only').forEach(e => e.classList.toggle('hidden', kind !== 'moves'));
  const q = toID(root.querySelector('#s-q').value);
  const out = root.querySelector('#s-results');
  let rows = [];
  if (kind === 'moves') {
    const type = root.querySelector('#s-type').value, cat = root.querySelector('#s-cat').value;
    const past = root.querySelector('#s-past').checked, sort = root.querySelector('#s-sort').value;
    rows = moveList().filter(m => (past || !m.isNonstandard) && (!type || m.type === type) && (!cat || m.category === cat) && matches(q, m.name, moveName(m.name)));
    const acc = m => (m.accuracy === true ? 101 : m.accuracy);
    rows.sort(sort === 'bp' ? (a, b) => b.basePower - a.basePower : sort === 'acc' ? (a, b) => acc(b) - acc(a)
      : sort === 'prio' ? (a, b) => b.priority - a.priority : (a, b) => moveName(a.name).localeCompare(moveName(b.name), 'es'));
    out.innerHTML = `<div class="table-wrap" style="max-height:none"><table class="moves"><thead><tr>
      <th>Movimiento</th><th>Tipo</th><th>Categ.</th><th>Pot.</th><th>Prec.</th><th>PP</th><th>Prio.</th><th>Descripción</th></tr></thead><tbody>
      ${rows.slice(0, shown).map(m => `<tr class="clickable${open === m.id ? ' open' : ''}" data-open="${m.id}">
        <td class="mn">${esc(moveName(m.name))}<span class="en">${esc(m.name)}</span>${m.isNonstandard ? '<span class="tag warn">Antiguo</span>' : ''}</td>
        <td>${typeBadge(m.type, true)}</td><td>${catBadge(m.category)}</td><td class="num">${m.basePower || '—'}</td>
        <td class="num">${m.accuracy === true ? '—' : m.accuracy + '%'}</td><td class="num">${m.pp}</td>
        <td class="num">${m.priority > 0 ? '+' + m.priority : m.priority || ''}</td>
        <td class="desc" title="${esc(m.shortDesc)}">${esc(MOVES.desc(m.name))}</td></tr>
        ${open === m.id ? `<tr class="detail"><td colspan="8"><div id="s-learners"><p class="muted">Buscando qué Pokémon lo aprenden…</p></div></td></tr>` : ''}`).join('')}
      </tbody></table></div>`;
    if (open) fillLearners(open);
  } else if (kind === 'abilities') {
    rows = abilityList().filter(a => matches(q, a.name, abilityName(a.name))).sort((a, b) => abilityName(a.name).localeCompare(abilityName(b.name), 'es'));
    out.innerHTML = `<div class="list">${rows.slice(0, shown).map(a => `
      <div class="list-item${open === a.id ? ' open' : ''}">
        <div class="clickable li-head" data-open="${a.id}"><b>${esc(abilityName(a.name))}</b><span class="en">${esc(a.name)}</span>
          <p>${esc(ABILITIES.desc(a.name))}</p></div>
        ${open === a.id ? `<div class="li-body">${withAbility(a.name)}</div>` : ''}
      </div>`).join('')}</div>`;
  } else {
    rows = itemList().filter(i => matches(q, i.name, itemName(i.name))).sort((a, b) => itemName(a.name).localeCompare(itemName(b.name), 'es'));
    out.innerHTML = `<div class="list">${rows.slice(0, shown).map(i => `
      <div class="list-item"><div class="li-head">${itemIconHTML(i.name)} <b>${esc(itemName(i.name))}</b><span class="en">${esc(i.name)}</span>
        ${i.isNonstandard ? '<span class="tag warn">No está en Gen 9</span>' : ''}
        <p>${esc(ITEMS.desc(i.name))}</p></div></div>`).join('')}</div>`;
  }
  root.querySelector('#s-count').textContent = `${rows.length} resultado${rows.length === 1 ? '' : 's'}${open ? ' · pulsa de nuevo para cerrar' : ' · pulsa una fila para ver qué Pokémon lo tienen'}`;
  root.querySelector('#s-more').classList.toggle('hidden', rows.length <= shown);
  if (!rows.length) out.innerHTML = '<p class="muted">No hay resultados.</p>';
}

function chipList(species) {
  if (!species.length) return '<p class="muted">Ningún Pokémon.</p>';
  return `<div class="chips">${species.map(s => `<span class="chip" data-species="${esc(s.name)}">${iconHTML(s.name)} ${esc(s.name)}</span>`).join('')}</div>`;
}
function withAbility(name) {
  const list = allSpecies().filter(s => Object.values(s.abilities).includes(name));
  return `<p class="small muted">${list.length} Pokémon pueden tener esta habilidad (pulsa para ver su ficha):</p>${chipList(list)}`;
}

async function fillLearners(moveId) {
  if (!learnersIdx) {
    learnersIdx = new Map();
    const species = allSpecies().filter(s => !s.isNonstandard || s.isNonstandard === 'Past');
    for (const s of species) {
      const ls = await getLearnset(s);
      for (const m of ls?.all || []) {
        if (!learnersIdx.has(m)) learnersIdx.set(m, []);
        learnersIdx.get(m).push(s);
      }
    }
  }
  const el = root.querySelector('#s-learners');
  if (!el || open !== moveId) return;
  const list = learnersIdx.get(moveId) || [];
  el.innerHTML = `<p class="small muted">${list.length} Pokémon lo aprenden (datos de su generación más reciente):</p>${chipList(list)}`;
}
