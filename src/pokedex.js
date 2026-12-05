// Sección 1: buscador de Pokémon (Pokédex) con builds recomendadas.
import {
  dex, esc, allSpecies, getSpecies, typeBadge, catBadge, iconHTML, itemIconHTML, spriteImg, defensiveMatchups,
  getLearnset, setsFor, exportSet, copyText, STATS, STAT_ES, calcStat, statColor, TYPES, bus, goTab, toID, datalist,
} from './data.js';

let root, gridEl, detailEl, searchEl;
let current = null;
let moveTab = 'level';

export function initPokedex(el) {
  root = el;
  root.innerHTML = `
    <div class="dex-search">
      <input type="search" id="dex-q" placeholder="Busca un Pokémon por nombre o número (p. ej. Garchomp, 445)…" autocomplete="off" list="dex-names">
      <select id="dex-type"><option value="">Todos los tipos</option>${TYPES.map(t => `<option value="${t}">${t}</option>`).join('')}</select>
      <label class="small muted"><input type="checkbox" id="dex-formes" checked> Mostrar formas</label>
      <button id="dex-back" class="hidden">← Volver a la lista</button>
    </div>
    <div id="dex-grid" class="dex-grid"></div>
    <div id="dex-detail" class="hidden"></div>`;
  gridEl = root.querySelector('#dex-grid');
  detailEl = root.querySelector('#dex-detail');
  searchEl = root.querySelector('#dex-q');
  datalist('dex-names', allSpecies().map(s => s.name));

  const refresh = () => renderGrid();
  searchEl.addEventListener('input', () => {
    const exact = getSpecies(searchEl.value);
    if (exact && exact.name.toLowerCase() === searchEl.value.trim().toLowerCase()) { openSpecies(exact.name); return; }
    showList(); refresh();
  });
  searchEl.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const list = filtered();
    if (list.length) openSpecies(list[0].name);
  });
  root.querySelector('#dex-type').addEventListener('change', () => { showList(); refresh(); });
  root.querySelector('#dex-formes').addEventListener('change', refresh);
  root.querySelector('#dex-back').addEventListener('click', () => { showList(); history.replaceState(null, '', '#pokedex'); });
  gridEl.addEventListener('click', e => {
    const b = e.target.closest('[data-species]');
    if (b) openSpecies(b.dataset.species);
  });
  detailEl.addEventListener('click', onDetailClick);
  renderGrid();

  const hash = decodeURIComponent(location.hash).split('/');
  if (hash[0] === '#pokedex' && hash[1]) openSpecies(hash[1]);
}

function filtered() {
  const q = searchEl.value.trim().toLowerCase();
  const type = root.querySelector('#dex-type').value;
  const formes = root.querySelector('#dex-formes').checked;
  const qid = toID(q);
  return allSpecies().filter(s => {
    if (!formes && s.forme && !q) return false;
    if (type && !s.types.includes(type)) return false;
    if (!q) return true;
    if (/^\d+$/.test(q)) return s.num === +q;
    return toID(s.name).includes(qid);
  });
}

function renderGrid() {
  const list = filtered();
  gridEl.innerHTML = list.length ? list.map(s => `
    <button class="dex-item" data-species="${esc(s.name)}">
      ${iconHTML(s.name)}<span><span class="num">#${s.num}</span><br>${esc(s.name)}</span>
    </button>`).join('') : '<p class="muted">No hay resultados.</p>';
}

function showList() {
  gridEl.classList.remove('hidden');
  detailEl.classList.add('hidden');
  root.querySelector('#dex-back').classList.add('hidden');
}

export async function openSpecies(name) {
  const sp = getSpecies(name);
  if (!sp) return;
  current = sp;
  searchEl.value = sp.name;
  gridEl.classList.add('hidden');
  detailEl.classList.remove('hidden');
  root.querySelector('#dex-back').classList.remove('hidden');
  history.replaceState(null, '', '#pokedex/' + encodeURIComponent(sp.name));
  detailEl.innerHTML = renderDetail(sp);
  window.scrollTo({top: 0});
  renderLearnset(sp);
  renderBuilds(sp);
}

// ---------- Ficha ----------
function renderDetail(sp) {
  const total = STATS.reduce((a, k) => a + sp.baseStats[k], 0);
  const abilities = Object.entries(sp.abilities).map(([slot, name]) => {
    const a = dex.abilities.get(name);
    return `<div class="ability"><b>${esc(name)}</b>${slot === 'H' ? '<span class="tag">Oculta</span>' : ''}${slot === 'S' ? '<span class="tag">Especial</span>' : ''}
      <div class="small muted">${esc(a.shortDesc || a.desc || '')}</div></div>`;
  }).join('');
  const status = sp.isNonstandard
    ? `<span class="tag">${sp.isNonstandard === 'Past' ? 'No disponible en Gen 9 (Escarlata/Púrpura)' : esc(sp.isNonstandard)}</span>` : '';
  const formes = [sp.baseSpecies, ...(getSpecies(sp.baseSpecies)?.otherFormes || [])]
    .filter((v, i, a) => a.indexOf(v) === i && getSpecies(v));
  return `
  <div class="dex-detail">
    <div class="col">
      <div class="card dex-head">
        <div class="sprite">${spriteImg(sp.name)}</div>
        <div class="muted">#${sp.num}</div>
        <h2>${esc(sp.name)}</h2>${status}
        <div class="types">${sp.types.map(t => typeBadge(t)).join('')}</div>
        <div class="kv" style="text-align:left;margin-top:10px">
          <span>Tier (Smogon)</span><span>${esc(sp.tier || '—')}${sp.doublesTier ? ` · Dobles: ${esc(sp.doublesTier)}` : ''}</span>
          <span>Peso</span><span>${sp.weightkg} kg</span>
          <span>Grupo huevo</span><span>${esc((sp.eggGroups || []).join(', ') || '—')}</span>
          <span>Género</span><span>${genderText(sp)}</span>
          ${sp.requiredItem ? `<span>Objeto requerido</span><span>${itemIconHTML(sp.requiredItem)} ${esc(sp.requiredItem)}</span>` : ''}
          ${sp.canGigantamax ? `<span>Gigamax</span><span>${esc(sp.canGigantamax)}</span>` : ''}
        </div>
        ${formes.length > 1 ? `<h3 style="margin-top:12px">Formas</h3><div class="chips" style="justify-content:center">${formes.map(f =>
          `<span class="chip" data-goto="${esc(f)}">${esc(f)}</span>`).join('')}</div>` : ''}
        <div class="row" style="justify-content:center;margin-top:12px">
          <button data-action="calc">Abrir en calculadora</button>
          <button data-action="team">Añadir al equipo</button>
        </div>
      </div>
      <div class="card"><h3>Habilidades</h3>${abilities}</div>
      <div class="card"><h3>Debilidades y resistencias</h3>${renderMatchups(sp.types)}
        <p class="small muted" style="margin-bottom:0">Calculado sólo con los tipos (sin habilidades como Levitación).</p></div>
    </div>
    <div class="col">
      <div class="card"><h3>Estadísticas base</h3>
        <div class="stat-row small muted"><span></span><span></span><span></span><span class="range">Nv.100 (mín – máx)</span></div>
        ${STATS.map(k => {
          const v = sp.baseStats[k];
          const min = k === 'hp' ? calcStat(k, v, 0, 0, 100, null, sp.name) : calcStat(k, v, 0, 0, 100, 'Hardy') * 0.9 | 0;
          const max = k === 'hp' ? calcStat(k, v, 31, 252, 100, null, sp.name) : Math.floor(calcStat(k, v, 31, 252, 100, 'Hardy') * 1.1);
          return `<div class="stat-row"><span>${STAT_ES[k]}</span><span class="val">${v}</span>
            <div class="bar"><i style="width:${Math.min(100, v / 2.55)}%;background:${statColor(v)}"></i></div>
            <span class="range">${min} – ${max}</span></div>`;
        }).join('')}
        <div class="stat-row"><span><b>Total</b></span><span class="val">${total}</span><span></span><span></span></div>
      </div>
      <div class="card"><h3>Línea evolutiva</h3>${renderEvolutions(sp)}</div>
      <div class="card"><h3>Movimientos <span class="muted small" id="ls-gen"></span></h3>
        <div class="subtabs" id="ls-tabs">
          <button data-ls="level">Por nivel</button><button data-ls="tm">MT</button>
          <button data-ls="egg">Huevo</button><button data-ls="tutor">Tutor</button><button data-ls="event">Evento</button>
        </div>
        <div class="table-wrap" id="ls-body"><p class="muted">Cargando movimientos…</p></div>
      </div>
    </div>
  </div>
  <div class="card" style="margin-top:14px"><h3>Builds recomendadas (Smogon)</h3><div id="builds"><p class="muted">Cargando builds…</p></div></div>`;
}

function genderText(sp) {
  if (sp.gender === 'N') return 'Sin género';
  if (sp.gender === 'M') return '100% ♂';
  if (sp.gender === 'F') return '100% ♀';
  const r = sp.genderRatio || {M: 0.5, F: 0.5};
  return `${r.M * 100}% ♂ · ${r.F * 100}% ♀`;
}

function renderMatchups(types) {
  const m = defensiveMatchups(types);
  const groups = [[4, 'x4', 'mult-4'], [2, 'x2', 'mult-2'], [0.5, 'x½', 'mult-05'], [0.25, 'x¼', 'mult-025'], [0, 'x0', 'mult-0']];
  return `<div class="matchups">${groups.map(([v, label, cls]) => {
    const list = TYPES.filter(t => m[t] === v);
    if (!list.length) return '';
    return `<span class="mult ${cls}">${label}</span><div class="chips">${list.map(t => typeBadge(t, true)).join('')}</div>`;
  }).join('')}</div>`;
}

// ---------- Evoluciones ----------
function evoMethod(sp) {
  if (!sp.prevo) return '';
  const parts = [];
  switch (sp.evoType) {
    case 'trade': parts.push(sp.evoItem ? `Intercambio llevando ${sp.evoItem}` : 'Intercambio'); break;
    case 'useItem': parts.push(`Usar ${sp.evoItem}`); break;
    case 'levelFriendship': parts.push('Subir nivel con amistad alta'); break;
    case 'levelHold': parts.push(`Subir nivel llevando ${sp.evoItem}`); break;
    case 'levelMove': parts.push(`Subir nivel conociendo ${sp.evoMove}`); break;
    case 'levelExtra': parts.push('Subir nivel'); break;
    case 'other': break;
    default: if (sp.evoLevel) parts.push(`Nivel ${sp.evoLevel}`);
  }
  if (sp.evoType && sp.evoLevel) parts.push(`(desde nivel ${sp.evoLevel})`);
  if (sp.evoCondition) parts.push(`— ${sp.evoCondition}`);
  if (sp.evoRegion) parts.push(`[${sp.evoRegion}]`);
  return parts.join(' ') || 'Método especial';
}

function renderEvolutions(sp) {
  // Subimos hasta la forma base y dibujamos el árbol por etapas.
  let base = sp;
  while (base.prevo && getSpecies(base.prevo)) base = getSpecies(base.prevo);
  const stages = [];
  let level = [base];
  while (level.length) {
    stages.push(level);
    level = level.flatMap(s => (s.evos || []).map(getSpecies).filter(Boolean));
  }
  if (stages.length === 1) {
    const extra = sp.forme && sp.battleOnly ? `Forma de combate de ${esc(Array.isArray(sp.battleOnly) ? sp.battleOnly.join(' / ') : sp.battleOnly)}.` : '';
    return `<p class="muted">Este Pokémon no evoluciona. ${extra}</p>`;
  }
  return `<div class="evo">${stages.map((st, i) => `
    ${i ? '<span class="evo-arrow">→</span>' : ''}
    <div class="evo-stage">${st.map(s => `
      <div class="evo-node${s.name === sp.name ? ' current' : ''}" data-goto="${esc(s.name)}">
        ${iconHTML(s.name)}<div><b>${esc(s.name)}</b>${i ? `<div class="method">${esc(evoMethod(s))}</div>` : ''}</div>
      </div>`).join('')}
    </div>`).join('')}</div>`;
}

// ---------- Movimientos ----------
async function renderLearnset(sp) {
  const body = detailEl.querySelector('#ls-body');
  const ls = await getLearnset(sp);
  if (current !== sp) return;
  const genEl = detailEl.querySelector('#ls-gen');
  genEl.textContent = ls?.gen ? `(datos de Gen ${ls.gen})` : '';
  const tabs = detailEl.querySelector('#ls-tabs');
  const paint = () => {
    tabs.querySelectorAll('button').forEach(b => {
      b.classList.toggle('active', b.dataset.ls === moveTab);
      const n = ls ? ls[b.dataset.ls].length : 0;
      b.disabled = !n;
      b.textContent = b.textContent.replace(/ \(\d+\)$/, '') + ` (${n})`;
    });
    if (!ls || !ls[moveTab].length) { body.innerHTML = '<p class="muted">Sin movimientos en esta categoría.</p>'; return; }
    const rows = moveTab === 'level' ? ls.level.map(x => [x.lvl === 0 ? 'Evo' : x.lvl, x.move]) : ls[moveTab].map(m => [null, m]);
    const sorted = moveTab === 'level' ? rows : rows.sort((a, b) => dex.moves.get(a[1]).name.localeCompare(dex.moves.get(b[1]).name));
    body.innerHTML = `<table class="moves"><thead><tr>${moveTab === 'level' ? '<th>Nv.</th>' : ''}
      <th>Movimiento</th><th>Tipo</th><th>Cat.</th><th>Pot.</th><th>Prec.</th><th>PP</th><th>Efecto</th></tr></thead><tbody>
      ${sorted.map(([lvl, id]) => {
        const m = dex.moves.get(id);
        if (!m.exists) return '';
        const stab = current.types.includes(m.type) && m.category !== 'Status';
        return `<tr>${moveTab === 'level' ? `<td>${lvl}</td>` : ''}
          <td>${stab ? '<b>' : ''}${esc(m.name)}${stab ? '</b>' : ''}</td><td>${typeBadge(m.type, true)}</td><td>${catBadge(m.category)}</td>
          <td>${m.basePower || '—'}</td><td>${m.accuracy === true ? '—' : m.accuracy + '%'}</td><td>${m.pp}</td>
          <td class="desc">${esc(m.shortDesc)}</td></tr>`;
      }).join('')}</tbody></table>
      <p class="small muted">En negrita: movimientos con STAB (mismo tipo que el Pokémon).</p>`;
  };
  if (ls && !ls[moveTab].length) moveTab = ['level', 'tm', 'egg', 'tutor', 'event'].find(k => ls[k].length) || 'level';
  tabs.onclick = e => {
    const b = e.target.closest('[data-ls]');
    if (b) { moveTab = b.dataset.ls; paint(); }
  };
  paint();
}

// ---------- Builds ----------
let buildsShown = [];
async function renderBuilds(sp) {
  const el = detailEl.querySelector('#builds');
  let builds = await setsFor(9, sp.name);
  let gen = 9;
  // Si no hay sets de Gen 9 (p. ej. Pokémon no presentes en SV), buscamos en generaciones anteriores.
  for (let g = 8; !builds.length && g >= 7; g--) { builds = await setsFor(g, sp.name); gen = g; }
  if (current !== sp) return;
  buildsShown = builds.map(b => ({...b, gen}));
  if (!builds.length) {
    el.innerHTML = `<p class="muted">No hay builds de Smogon para ${esc(sp.name)}. Es habitual en Pokémon poco competitivos o
      preevoluciones (prueba con su evolución final).</p>`;
    return;
  }
  // Ordenamos para que los formatos más populares salgan primero.
  const order = ['ou', 'vgc', 'doublesou', 'ubers', 'uu', 'bss', 'battlestadiumsingles', 'nationaldex', 'ru', 'nu', 'pu', 'zu', 'lc', 'monotype'];
  const rank = f => { const id = f.replace(/^gen\d+/, ''); const i = order.findIndex(o => id.startsWith(o)); return i < 0 ? 99 : i; };
  buildsShown.sort((a, b) => rank(a.format) - rank(b.format));
  el.innerHTML = `${gen !== 9 ? `<p class="small muted">Sin sets de Gen 9; se muestran los de Gen ${gen}.</p>` : ''}
    <div class="builds">${buildsShown.map((b, i) => `
    <div class="build">
      <div><div class="fmt">${esc(b.formatLabel)}</div><h4>${esc(b.name)}</h4></div>
      <pre>${esc(buildText(b))}</pre>
      <div class="actions">
        <button class="small" data-build="${i}" data-act="copy">Copiar (Showdown)</button>
        <button class="small" data-build="${i}" data-act="team">Añadir al equipo</button>
        <button class="small" data-build="${i}" data-act="calc">Probar en calculadora</button>
      </div>
    </div>`).join('')}</div>
    <p class="small muted">Fuente: análisis de Smogon. Las alternativas aparecen separadas por "/"; al copiar se usa la primera opción.</p>`;
}

function buildText(b) {
  const s = b.set, a = b.alts;
  const lines = [`${s.species}${a.item ? ` @ ${a.item}` : ''}`];
  if (a.ability) lines.push(`Ability: ${a.ability}`);
  if (s.level !== 100) lines.push(`Level: ${s.level}`);
  if (a.teraType) lines.push(`Tera Type: ${a.teraType}`);
  const evs = STATS.filter(k => s.evs[k]).map(k => `${s.evs[k]} ${{hp: 'HP', atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe'}[k]}`);
  if (evs.length) lines.push(`EVs: ${evs.join(' / ')}`);
  if (a.nature) lines.push(`${a.nature} Nature`);
  const ivs = STATS.filter(k => s.ivs[k] !== 31).map(k => `${s.ivs[k]} ${{hp: 'HP', atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe'}[k]}`);
  if (ivs.length) lines.push(`IVs: ${ivs.join(' / ')}`);
  for (const m of a.moves) lines.push(`- ${m}`);
  return lines.join('\n');
}

function onDetailClick(e) {
  const go = e.target.closest('[data-goto]');
  if (go) { openSpecies(go.dataset.goto); return; }
  const act = e.target.closest('[data-action]');
  if (act && current) {
    const sp = current;
    const set = buildsShown[0]?.set || {species: sp.name, ability: sp.abilities[0], moves: []};
    if (act.dataset.action === 'calc') bus.dispatchEvent(new CustomEvent('calc-load', {detail: {set: {...set, species: sp.name}, side: 1}}));
    if (act.dataset.action === 'team') bus.dispatchEvent(new CustomEvent('team-add', {detail: {...set, species: sp.name}}));
    return;
  }
  const bb = e.target.closest('[data-build]');
  if (bb) {
    const b = buildsShown[+bb.dataset.build];
    if (bb.dataset.act === 'copy') copyText(exportSet(b.set));
    if (bb.dataset.act === 'team') bus.dispatchEvent(new CustomEvent('team-add', {detail: b.set}));
    if (bb.dataset.act === 'calc') bus.dispatchEvent(new CustomEvent('calc-load', {detail: {set: b.set, side: 1, gen: b.gen}}));
  }
}

bus.addEventListener('dex-open', e => { goTab('pokedex'); setTimeout(() => openSpecies(e.detail)); });
