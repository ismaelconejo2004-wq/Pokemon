// Sección 1: buscador de Pokémon (Pokédex) con builds recomendadas.
import {
  dex, esc, allSpecies, getSpecies, typeBadge, catBadge, iconHTML, itemIconHTML, spriteImg, artworkImg, defensiveMatchups,
  getLearnset, setsFor, exportSet, copyText, STATS, STAT_ES, calcStat, statColor, TYPES, TYPE_ES, bus, goTab, toID, datalist,
  typeVars, spriteURLs, MOVES, ABILITIES, ITEMS, moveName, abilityName, itemName, evoCondition, NATURE_ES, TYPE_COLORS,
  speciesES, speciesNameES, searchSpecies, loadEncounters, GROWTH_ES, toast,
} from './data.js';
import {evoNotes} from './evo-notes.js';
import {favorites, isFavorite, toggleFavorite, history as viewHistory, pushHistory, shiny, setShiny} from './prefs.js';

let root, gridEl, detailEl, searchEl, listEl;
let current = null;
let moveTab = 'level';
let typeFilter = '';
let shown = 0;
const PAGE = 120;
const GENS = [[1, 151], [152, 251], [252, 386], [387, 493], [494, 649], [650, 721], [722, 809], [810, 905], [906, 1025]];

export function initPokedex(el) {
  root = el;
  root.innerHTML = `
    <div id="dex-list">
      <div class="dex-hero">
        <h1>Encuentra a tu <span>Pokémon</span></h1>
        <p>Tipos, habilidades, evoluciones, estadísticas, movimientos y builds competitivas en un solo sitio.</p>
      </div>
      <div class="dex-search">
        <div class="searchbox">
          <svg viewBox="0 0 24 24"><path d="M11 4a7 7 0 1 0 4.4 12.4l4.1 4.1 1.4-1.4-4.1-4.1A7 7 0 0 0 11 4zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10z"/></svg>
          <input type="search" id="dex-q" placeholder="Busca por nombre o número… (Garchomp, 445)" autocomplete="off" list="dex-names">
        </div>
        <select id="dex-gen"><option value="">Todas las generaciones</option>${GENS.map((_, i) => `<option value="${i}">Generación ${i + 1}</option>`).join('')}</select>
        <label class="toggle"><input type="checkbox" id="dex-formes" checked> Formas</label>
      </div>
      <div class="type-filter" id="dex-types">${TYPES.map(t => `<button class="type sm t-${t}" data-type="${t}" style="min-width:74px">${TYPE_ES[t]}</button>`).join('')}</div>
      <div id="dex-quick"></div>
      <div class="dex-count" id="dex-count"></div>
      <div id="dex-grid" class="dex-grid"></div>
      <button id="dex-more" class="more hidden">Mostrar más Pokémon</button>
    </div>
    <div id="dex-detail" class="hidden"></div>`;
  listEl = root.querySelector('#dex-list');
  gridEl = root.querySelector('#dex-grid');
  detailEl = root.querySelector('#dex-detail');
  searchEl = root.querySelector('#dex-q');
  datalist('dex-names', allSpecies().map(s => s.name));

  searchEl.addEventListener('input', () => {
    const exact = getSpecies(searchEl.value);
    if (exact && exact.name.toLowerCase() === searchEl.value.trim().toLowerCase() && document.activeElement === searchEl &&
        allSpecies().filter(s => toID(s.name).startsWith(exact.id)).length === 1) { openSpecies(exact.name); return; }
    renderGrid();
  });
  searchEl.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const list = filtered();
    if (list.length) openSpecies(list[0].name);
  });
  root.querySelector('#dex-gen').addEventListener('change', renderGrid);
  root.querySelector('#dex-formes').addEventListener('change', renderGrid);
  root.querySelector('#dex-types').addEventListener('click', e => {
    const b = e.target.closest('[data-type]');
    if (!b) return;
    typeFilter = typeFilter === b.dataset.type ? '' : b.dataset.type;
    root.querySelectorAll('#dex-types [data-type]').forEach(x => x.classList.toggle('on', x.dataset.type === typeFilter));
    root.querySelector('#dex-types').classList.toggle('filtering', !!typeFilter);
    renderGrid();
  });
  root.querySelector('#dex-more').addEventListener('click', () => appendGrid());
  root.querySelector('#dex-quick').addEventListener('click', e => {
    const b = e.target.closest('[data-species]');
    if (b) openSpecies(b.dataset.species);
  });
  gridEl.addEventListener('click', e => {
    const b = e.target.closest('[data-species]');
    if (b) openSpecies(b.dataset.species);
  });
  detailEl.addEventListener('click', onDetailClick);
  renderGrid();

  const hash = decodeURIComponent(location.hash).split('/');
  if (hash[0] === '#pokedex' && hash[1]) openSpecies(hash[1]);
}

let fuzzy = false;
function filtered() {
  const q = searchEl.value.trim().toLowerCase();
  const genIdx = root.querySelector('#dex-gen').value;
  const formes = root.querySelector('#dex-formes').checked;
  const pool = new Set(allSpecies().filter(s => {
    if (!formes && s.forme && !q) return false;
    if (typeFilter && !s.types.includes(typeFilter)) return false;
    if (genIdx !== '') { const [a, b] = GENS[+genIdx]; if (s.num < a || s.num > b) return false; }
    return true;
  }));
  fuzzy = false;
  if (!q) return [...pool];
  if (/^\d+$/.test(q)) return [...pool].filter(s => s.num === +q);
  const res = searchSpecies(q, pool);
  fuzzy = res.fuzzy;
  return res.list;
}

function renderQuick() {
  const el = root.querySelector('#dex-quick');
  const favs = favorites().filter(getSpecies), hist = viewHistory().filter(getSpecies);
  const show = !searchEl.value.trim() && (favs.length || hist.length);
  const row = (title, list) => list.length ? `<div class="quick-row"><span class="quick-title">${title}</span>
    <div class="chips">${list.map(n => `<span class="chip" data-species="${esc(n)}">${iconHTML(n)} ${esc(n)}</span>`).join('')}</div></div>` : '';
  el.innerHTML = show ? `<div class="quick">${row('★ Favoritos', favs)}${row('🕘 Vistos hace poco', hist.slice(0, 10))}</div>` : '';
}

let currentList = [];
function renderGrid() {
  currentList = filtered();
  shown = 0;
  gridEl.innerHTML = currentList.length ? '' : '<p class="muted" style="grid-column:1/-1;text-align:center">No hay resultados. Prueba con otro nombre.</p>';
  root.querySelector('#dex-count').innerHTML = fuzzy && currentList.length
    ? `¿Quizás buscabas…? <span class="muted">(${currentList.length} parecidos)</span>` : `${currentList.length} Pokémon`;
  renderQuick();
  appendGrid();
}
function gridSprite(name) {
  const urls = spriteURLs(name);
  // En la cuadrícula priorizamos el sprite estático (más ligero) y el animado como alternativa.
  const order = [...urls.filter(u => !u.includes('/ani/')), ...urls.filter(u => u.includes('/ani/'))];
  return `<img src="${esc(order[0])}" data-fallback="${esc(JSON.stringify(order.slice(1)))}" alt="" loading="lazy" onerror="window.__spriteFallback(this)">`;
}
function appendGrid() {
  const next = currentList.slice(shown, shown + PAGE);
  gridEl.insertAdjacentHTML('beforeend', next.map(s => `
    <button class="dex-card" data-species="${esc(s.name)}" style="${typeVars(s.types)}">
      <span class="num">#${String(s.num).padStart(4, '0')}</span>
      <div class="pic">${gridSprite(s.name)}</div>
      <div class="nm">${esc(s.name)}</div>${speciesNameES(s) !== s.name ? `<div class="nm-es">${esc(speciesNameES(s))}</div>` : ''}
      <div class="tps">${s.types.map(t => typeBadge(t, true)).join('')}</div>
    </button>`).join(''));
  shown += next.length;
  root.querySelector('#dex-more').classList.toggle('hidden', shown >= currentList.length);
}

function showList() {
  listEl.classList.remove('hidden');
  detailEl.classList.add('hidden');
  current = null;
  renderQuick();
}

export async function openSpecies(name) {
  const sp = getSpecies(name);
  if (!sp) return;
  current = sp;
  listEl.classList.add('hidden');
  detailEl.classList.remove('hidden');
  history.replaceState(null, '', '#pokedex/' + encodeURIComponent(sp.name));
  pushHistory(sp.name);
  detailEl.innerHTML = renderDetail(sp);
  renderEncounters(sp);
  window.scrollTo({top: 0, behavior: 'smooth'});
  renderLearnset(sp);
  renderBuilds(sp);
}

// ---------- Ficha ----------
function renderDetail(sp) {
  const es = speciesES(sp);
  const total = STATS.reduce((a, k) => a + sp.baseStats[k], 0);
  const abilities = Object.entries(sp.abilities).map(([slot, name]) => `
    <div class="ability">
      <div class="an">${esc(abilityName(name))}<span class="en">${esc(name)}</span>${slot === 'H' ? '<span class="tag">Oculta</span>' : ''}${slot === 'S' ? '<span class="tag">Especial</span>' : ''}</div>
      <p title="${esc(dex.abilities.get(name).shortDesc || '')}">${esc(ABILITIES.desc(name))}</p>
    </div>`).join('');
  const status = sp.isNonstandard
    ? `<span class="tag warn">${sp.isNonstandard === 'Past' ? 'No disponible en Escarlata/Púrpura' : esc(sp.isNonstandard)}</span>` : '';
  const formes = [sp.baseSpecies, ...(getSpecies(sp.baseSpecies)?.otherFormes || [])]
    .filter((v, i, a) => a.indexOf(v) === i && getSpecies(v));
  const prev = allSpecies().filter(s => !s.forme && s.num === sp.num - 1)[0];
  const next = allSpecies().filter(s => !s.forme && s.num === sp.num + 1)[0];
  return `
  <div class="row backbar">
    <button data-action="back">← Volver a la Pokédex</button>
    <span class="grow"></span>
    ${prev ? `<button class="small" data-goto="${esc(prev.name)}">‹ #${prev.num} ${esc(prev.name)}</button>` : ''}
    ${next ? `<button class="small" data-goto="${esc(next.name)}">#${next.num} ${esc(next.name)} ›</button>` : ''}
  </div>
  <div class="hero" style="${typeVars(sp.types)}">
    <div class="art">${artworkImg(sp.name, '', shiny())}${shiny() ? '<span class="shiny-badge">✨ Variocolor</span>' : ''}</div>
    <div class="info">
      <div class="hero-top">
        <div class="num">#${String(sp.num).padStart(4, '0')}${es?.k ? ` · ${esc(es.k)}` : ''}${es?.l === 1 ? '<span class="tag">Legendario</span>' : es?.l === 2 ? '<span class="tag">Singular</span>' : ''}</div>
        <div class="hero-btns">
          <button class="icon-btn${shiny() ? ' on' : ''}" data-action="shiny" title="Ver variocolor (tecla S)">✨</button>
          <button class="icon-btn${isFavorite(sp.name) ? ' on' : ''}" data-action="fav" title="Añadir a favoritos (tecla F)">${isFavorite(sp.name) ? '★' : '☆'}</button>
        </div>
      </div>
      <h2>${esc(sp.name)}</h2>
      ${speciesNameES(sp) !== sp.name ? `<div class="es-name">${esc(speciesNameES(sp))}</div>` : ''}
      <div class="types">${sp.types.map(t => typeBadge(t)).join('')}${status}</div>
      ${es?.d ? `<p class="flavor">“${esc(es.d)}”</p>` : ''}
      <div class="facts">
        <div class="fact"><span>Tier Smogon</span><b>${esc(sp.tier || '—')}</b></div>
        ${sp.doublesTier ? `<div class="fact"><span>Tier dobles</span><b>${esc(sp.doublesTier)}</b></div>` : ''}
        <div class="fact"><span>Peso</span><b>${String(sp.weightkg).replace('.', ',')} kg</b></div>
        <div class="fact"><span>Género</span><b>${genderText(sp)}</b></div>
        <div class="fact"><span>Total estadísticas</span><b>${total}</b></div>
        ${es ? `<div class="fact"><span>Ratio de captura</span><b>${es.c} <small class="muted">(${(es.c / 3 / 255 * 100).toFixed(1).replace('.', ',')}% con Poké Ball)</small></b></div>
        ${es.h ? `<div class="fact"><span>Ciclos de huevo</span><b>${es.h}</b></div>` : ''}
        ${es.f !== null ? `<div class="fact"><span>Amistad base</span><b>${es.f}</b></div>` : ''}
        <div class="fact"><span>Crecimiento</span><b>${GROWTH_ES[es.g] || '—'}</b></div>
        ${es.e ? `<div class="fact"><span>EVs que da</span><b>${Object.entries(es.e).map(([k, v]) => `${v} ${STAT_ES[k]}`).join(', ')}</b></div>` : ''}` : ''}
        ${sp.requiredItem ? `<div class="fact"><span>Objeto necesario</span><b>${itemIconHTML(sp.requiredItem)} ${esc(itemName(sp.requiredItem))}</b></div>` : ''}
      </div>
      ${formes.length > 1 ? `<div class="formes">${formes.map(f => `<span class="chip${f === sp.name ? ' on' : ''}" data-goto="${esc(f)}">${esc(f)}</span>`).join('')}</div>` : ''}
      <div class="actions">
        <button data-action="calc">⚡ Abrir en calculadora</button>
        <button data-action="team">＋ Añadir al equipo</button>
      </div>
    </div>
  </div>
  <div class="dex-detail">
    <div class="col">
      <div class="card"><h3>Habilidades</h3>${abilities}</div>
      <div class="card"><h3>Debilidades y resistencias</h3>${renderMatchups(sp.types)}
        <p class="small muted" style="margin:12px 0 0">Calculado con sus tipos (sin contar habilidades como Levitación).</p></div>
      <div class="card"><h3>Dónde encontrarlo</h3><div id="encounters"><p class="muted">Cargando…</p></div></div>
    </div>
    <div class="col">
      <div class="card"><h3>Estadísticas base</h3>
        <div class="stat-row small muted"><span></span><span></span><span></span><span class="range">Nv. 100 (mín – máx)</span></div>
        ${STATS.map(k => {
          const v = sp.baseStats[k];
          const min = k === 'hp' ? calcStat(k, v, 0, 0, 100, null, sp.name) : Math.floor(calcStat(k, v, 0, 0, 100, 'Hardy') * 0.9);
          const max = k === 'hp' ? calcStat(k, v, 31, 252, 100, null, sp.name) : Math.floor(calcStat(k, v, 31, 252, 100, 'Hardy') * 1.1);
          const c = statColor(v);
          return `<div class="stat-row"><span>${STAT_ES[k]}</span><span class="val">${v}</span>
            <div class="bar"><i style="width:${Math.min(100, v / 2.2)}%;background:linear-gradient(90deg, ${c}, ${c.replace('50%)', '62%)')});color:${c}"></i></div>
            <span class="range">${min} – ${max}</span></div>`;
        }).join('')}
        <div class="stat-row stat-total"><span><b>Total</b></span><span class="val">${total}</span><span></span><span></span></div>
      </div>
      <div class="card"><h3>Línea evolutiva</h3>${renderEvolutions(sp)}</div>
    </div>
  </div>
  <div class="card" style="margin-top:18px"><h3>Movimientos <span class="muted small" id="ls-gen" style="text-transform:none;letter-spacing:0"></span></h3>
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <div class="subtabs" id="ls-tabs">
        <button data-ls="level">Por nivel</button><button data-ls="tm">MT</button>
        <button data-ls="egg">Huevo</button><button data-ls="tutor">Tutor</button><button data-ls="event">Evento</button>
      </div>
      <input type="search" id="ls-filter" class="move-filter" placeholder="Filtrar movimientos…" style="max-width:260px">
    </div>
    <div class="table-wrap" id="ls-body"><p class="muted">Cargando movimientos…</p></div>
  </div>
  <div class="card" style="margin-top:18px"><h3>Builds recomendadas (Smogon)</h3><div id="builds"><p class="muted">Cargando builds…</p></div></div>`;
}

function genderText(sp) {
  if (sp.gender === 'N') return 'Sin género';
  if (sp.gender === 'M') return '100% ♂';
  if (sp.gender === 'F') return '100% ♀';
  const r = sp.genderRatio || {M: 0.5, F: 0.5};
  return `${String(r.M * 100).replace('.', ',')}% ♂ · ${String(r.F * 100).replace('.', ',')}% ♀`;
}

function renderMatchups(types) {
  const m = defensiveMatchups(types);
  const groups = [[4, '×4', 'mult-4'], [2, '×2', 'mult-2'], [0.5, '×½', 'mult-05'], [0.25, '×¼', 'mult-025'], [0, '×0', 'mult-0']];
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
    case 'trade': parts.push(sp.evoItem ? `Intercambiarlo mientras lleva ${itemName(sp.evoItem)}` : 'Intercambiarlo'); break;
    case 'useItem': parts.push(`Usar ${itemName(sp.evoItem)}`); break;
    case 'levelFriendship': parts.push('Subir de nivel con mucha amistad'); break;
    case 'levelHold': parts.push(`Subir de nivel llevando ${itemName(sp.evoItem)}`); break;
    case 'levelMove': parts.push(`Subir de nivel conociendo ${moveName(sp.evoMove)}`); break;
    case 'levelExtra': parts.push('Subir de nivel'); break;
    case 'other': break;
    default: if (sp.evoLevel) parts.push(`Subir al nivel ${sp.evoLevel}`);
  }
  if (sp.evoType && sp.evoLevel) parts.push(`(desde el nivel ${sp.evoLevel})`);
  if (sp.evoCondition) parts.push(evoCondition(sp.evoCondition));
  return parts.join(' ') || 'Método especial';
}

// Notas generales según el tipo de método (se suman a las de evo-notes.js).
function evoGeneralNotes(sp) {
  const n = [];
  if (sp.evoType === 'trade') {
    if (['Alakazam', 'Machamp', 'Golem', 'Gengar'].includes(sp.name)) n.push('En Leyendas: Arceus se usa el Cordón Unión en lugar de intercambiarlo.');
    if (sp.evoItem) n.push('El objeto se consume al evolucionar.');
  }
  if (sp.evoType === 'levelFriendship') n.push('Amistad de 160 o más (220 antes de la 8.ª generación). Sube combatiendo, caminando, con bayas que la aumentan, masajes o una Bola Lujo.');
  if (sp.evoType === 'levelHold') n.push('El objeto se consume al evolucionar.');
  if (sp.evoType === 'levelMove') n.push('Vale con subirlo un nivel (o darle un Caramelo Raro) cuando ya conoce el movimiento.');
  if (sp.evoType === 'useItem') n.push('El objeto se usa desde la mochila y se gasta.');
  return n;
}

function evoDetails(sp) {
  const extra = evoNotes(sp);
  return {text: extra.text || evoMethod(sp), notes: [...extra.notes, ...evoGeneralNotes(sp)]};
}

function evoHTML(s) {
  const d = evoDetails(s);
  return `<div class="method">${esc(d.text)}</div>${d.notes.length ? `<ul class="evo-notes">${d.notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`;
}

function renderEvolutions(sp) {
  let base = sp;
  while (base.prevo && getSpecies(base.prevo)) base = getSpecies(base.prevo);
  const stages = [];
  let level = [base];
  while (level.length) {
    stages.push(level);
    level = level.flatMap(s => (s.evos || []).map(getSpecies).filter(Boolean));
  }
  if (stages.length === 1) {
    const extra = sp.battleOnly ? ` Es una forma de combate de ${esc(Array.isArray(sp.battleOnly) ? sp.battleOnly.join(' / ') : sp.battleOnly)}.` : '';
    return `<p class="muted" style="margin:0">Este Pokémon no evoluciona.${extra}</p>`;
  }
  return `<div class="evo">${stages.map((st, i) => `
    ${i ? '<span class="evo-arrow">➜</span>' : ''}
    <div class="evo-stage">${st.map(s => `
      <div class="evo-node${s.name === sp.name ? ' current' : ''}" data-goto="${esc(s.name)}">
        ${spriteImg(s.name)}<div><b>${esc(s.name)}</b>${i ? evoHTML(s) : '<div class="method">Forma base</div>'}</div>
      </div>`).join('')}
    </div>`).join('')}</div>`;
}

// ---------- Movimientos ----------
async function renderLearnset(sp) {
  const body = detailEl.querySelector('#ls-body');
  const ls = await getLearnset(sp);
  if (current !== sp) return;
  detailEl.querySelector('#ls-gen').textContent = ls?.gen ? `· datos de la generación ${ls.gen}` : '';
  const tabs = detailEl.querySelector('#ls-tabs');
  const filterEl = detailEl.querySelector('#ls-filter');
  const LABELS = {level: 'Por nivel', tm: 'MT', egg: 'Huevo', tutor: 'Tutor', event: 'Evento'};
  const paint = () => {
    tabs.querySelectorAll('button').forEach(b => {
      b.classList.toggle('active', b.dataset.ls === moveTab);
      const n = ls ? ls[b.dataset.ls].length : 0;
      b.disabled = !n;
      b.textContent = `${LABELS[b.dataset.ls]} (${n})`;
    });
    if (!ls || !ls[moveTab].length) { body.innerHTML = '<p class="muted">Sin movimientos en esta categoría.</p>'; return; }
    const q = toID(filterEl.value);
    let rows = moveTab === 'level' ? ls.level.map(x => [x.lvl === 0 ? 'Evo' : x.lvl, x.move]) : ls[moveTab].map(m => [null, m]);
    if (moveTab !== 'level') rows.sort((a, b) => moveName(a[1]).localeCompare(moveName(b[1]), 'es'));
    if (q) rows = rows.filter(([, id]) => toID(moveName(id)).includes(q) || id.includes(q));
    body.innerHTML = `<table class="moves"><thead><tr>${moveTab === 'level' ? '<th>Nv.</th>' : ''}
      <th>Movimiento</th><th>Tipo</th><th>Categ.</th><th>Pot.</th><th>Prec.</th><th>PP</th><th>Descripción</th></tr></thead><tbody>
      ${rows.map(([lvl, id]) => {
        const m = dex.moves.get(id);
        if (!m.exists) return '';
        const stab = current.types.includes(m.type) && m.category !== 'Status';
        return `<tr>${moveTab === 'level' ? `<td><span class="lvl">${lvl}</span></td>` : ''}
          <td class="mn">${stab ? '<span class="stab" title="STAB: mismo tipo que el Pokémon">★</span> ' : ''}${esc(moveName(m.name))}<span class="en">${esc(m.name)}</span></td>
          <td>${typeBadge(m.type, true)}</td><td>${catBadge(m.category)}</td>
          <td class="num">${m.basePower || '—'}</td><td class="num">${m.accuracy === true ? '—' : m.accuracy + '%'}</td><td class="num">${m.pp}</td>
          <td class="desc" title="${esc(m.shortDesc)}">${esc(MOVES.desc(m.name))}</td></tr>`;
      }).join('')}</tbody></table>
      ${rows.length ? '' : '<p class="muted">Ningún movimiento coincide con el filtro.</p>'}
      <p class="small muted">★ = STAB (el movimiento es del mismo tipo que el Pokémon y hace un 50% más de daño).</p>`;
  };
  if (ls && !ls[moveTab].length) moveTab = ['level', 'tm', 'egg', 'tutor', 'event'].find(k => ls[k].length) || 'level';
  tabs.onclick = e => {
    const b = e.target.closest('[data-ls]');
    if (b) { moveTab = b.dataset.ls; paint(); }
  };
  filterEl.oninput = paint;
  paint();
}

// ---------- Builds ----------
let buildsShown = [];
const EV_ES = {hp: 'PS', atk: 'Atq', def: 'Def', spa: 'AtEsp', spd: 'DefEsp', spe: 'Vel'};
async function renderBuilds(sp) {
  const el = detailEl.querySelector('#builds');
  let builds = await setsFor(9, sp.name);
  let gen = 9;
  for (let g = 8; !builds.length && g >= 7; g--) { builds = await setsFor(g, sp.name); gen = g; }
  if (current !== sp) return;
  buildsShown = builds.map(b => ({...b, gen}));
  if (!builds.length) {
    el.innerHTML = `<p class="muted" style="margin:0">No hay builds de Smogon para ${esc(sp.name)}. Es habitual en Pokémon poco usados
      en competitivo o en preevoluciones (prueba con su evolución final).</p>`;
    return;
  }
  const order = ['ou', 'vgc', 'doublesou', 'ubers', 'uu', 'bss', 'battlestadiumsingles', 'nationaldex', 'ru', 'nu', 'pu', 'zu', 'lc', 'monotype'];
  const rank = f => { const id = f.replace(/^gen\d+/, ''); const i = order.findIndex(o => id.startsWith(o)); return i < 0 ? 99 : i; };
  buildsShown.sort((a, b) => rank(a.format) - rank(b.format));
  el.innerHTML = `${gen !== 9 ? `<p class="small muted">No hay sets de la generación 9; se muestran los de la generación ${gen}.</p>` : ''}
    <div class="builds">${buildsShown.map((b, i) => buildCard(b, i)).join('')}</div>
    <p class="small muted" style="margin-bottom:0">Fuente: análisis de Smogon. Las alternativas aparecen separadas por "/"; al copiar se usa la primera opción.
      El texto copiado está en inglés porque es lo que entiende el importador de Pokémon Showdown.</p>`;
}

const altList = (v, fn) => (v || '').split(' / ').filter(Boolean).map(fn).join(' / ');
function buildCard(b, i) {
  const s = b.set, a = b.alts;
  const evs = STATS.filter(k => s.evs[k]).map(k => `${s.evs[k]} ${EV_ES[k]}`).join(' / ');
  const ivs = STATS.filter(k => s.ivs[k] !== 31).map(k => `${s.ivs[k]} ${EV_ES[k]}`).join(' / ');
  const moves = a.moves.map(alt => {
    const first = dex.moves.get(alt.split(' / ')[0]);
    const color = first.exists ? TYPE_COLORS[first.type] : '#888';
    return `<div class="bmove" style="--c1:${color}">${altList(alt, x => esc(moveName(x)))}</div>`;
  }).join('');
  return `<div class="build">
    <div><span class="fmt">${esc(b.formatLabel)}</span><h4>${esc(b.name)}</h4></div>
    <div class="kv2">
      ${a.item ? `<span>Objeto</span><span>${itemIconHTML(a.item.split(' / ')[0])} ${altList(a.item, x => esc(itemName(x)))}</span>` : ''}
      ${a.ability ? `<span>Habilidad</span><span>${altList(a.ability, x => esc(abilityName(x)))}</span>` : ''}
      ${a.nature ? `<span>Naturaleza</span><span>${altList(a.nature, x => esc(NATURE_ES[x] || x))}</span>` : ''}
      ${a.teraType ? `<span>Teratipo</span><span class="chips">${a.teraType.split(' / ').map(t => typeBadge(t, true)).join('')}</span>` : ''}
      ${evs ? `<span>EVs</span><span>${evs}</span>` : ''}
      ${ivs ? `<span>IVs</span><span>${ivs}</span>` : ''}
      ${s.level !== 100 ? `<span>Nivel</span><span>${s.level}</span>` : ''}
    </div>
    <div class="bmoves">${moves}</div>
    <pre class="hidden" data-text="${i}">${esc(exportSet(s))}</pre>
    <div class="actions">
      <button class="small primary" data-build="${i}" data-act="copy">Copiar para Showdown</button>
      <button class="small" data-build="${i}" data-act="team">＋ Equipo</button>
      <button class="small" data-build="${i}" data-act="calc">⚡ Calculadora</button>
      <button class="small ghost" data-build="${i}" data-act="text">Ver texto</button>
    </div>
  </div>`;
}

async function renderEncounters(sp) {
  const data = await loadEncounters();
  const el = detailEl.querySelector('#encounters');
  if (!el || current !== sp) return;
  const e = !sp.forme && data[sp.num];
  if (!e) {
    el.innerHTML = `<p class="muted" style="margin:0">No hay datos de captura en estado salvaje${sp.forme ? ' para esta forma' : ''}. Puede que se obtenga por evolución, evento, intercambio o en juegos recientes (PokéAPI aún no incluye Escarlata/Púrpura).</p>`;
    return;
  }
  el.innerHTML = `<p class="small muted" style="margin-top:0">Último juego con datos: <b style="color:var(--text)">${esc(e.v)}</b></p>
    <div class="encounters">${e.l.map(([loc, lv]) => `<div class="enc"><span>${esc(loc)}</span><span class="muted">Nv. ${esc(lv)}</span></div>`).join('')}</div>
    ${e.o.length ? `<p class="small muted" style="margin-bottom:0">También aparece en: ${esc(e.o.join(' · '))}</p>` : ''}
    <p class="small muted" style="margin-bottom:0">Los nombres de lugares recientes pueden aparecer en inglés.</p>`;
}

function navigate(dir) {
  if (!current) return;
  const list = allSpecies().filter(s => !s.forme);
  const i = list.findIndex(s => s.num === current.num);
  const next = list[i + dir];
  if (next) openSpecies(next.name);
}
function favToggle() {
  if (!current) return;
  const on = toggleFavorite(current.name);
  toast(on ? `★ ${current.name} añadido a favoritos` : `${current.name} quitado de favoritos`);
  const b = detailEl.querySelector('[data-action=fav]');
  if (b) { b.classList.toggle('on', on); b.textContent = on ? '★' : '☆'; }
}
function shinyToggle() {
  if (!current) return;
  setShiny(!shiny());
  const art = detailEl.querySelector('.hero .art');
  art.innerHTML = artworkImg(current.name, '', shiny()) + (shiny() ? '<span class="shiny-badge">✨ Variocolor</span>' : '');
  detailEl.querySelector('[data-action=shiny]')?.classList.toggle('on', shiny());
}
bus.addEventListener('dex-key', e => {
  if (!current || detailEl.classList.contains('hidden')) return;
  if (e.detail === 'prev') navigate(-1);
  if (e.detail === 'next') navigate(1);
  if (e.detail === 'fav') favToggle();
  if (e.detail === 'shiny') shinyToggle();
  if (e.detail === 'back') { showList(); history.replaceState(null, '', '#pokedex'); }
});

function onDetailClick(e) {
  const go = e.target.closest('[data-goto]');
  if (go) { openSpecies(go.dataset.goto); return; }
  const act = e.target.closest('[data-action]');
  if (act) {
    if (act.dataset.action === 'back') { showList(); history.replaceState(null, '', '#pokedex'); return; }
    if (act.dataset.action === 'fav') { favToggle(); return; }
    if (act.dataset.action === 'shiny') { shinyToggle(); return; }
    if (!current) return;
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
    if (bb.dataset.act === 'text') {
      const pre = detailEl.querySelector(`pre[data-text="${bb.dataset.build}"]`);
      pre.classList.toggle('hidden');
      bb.textContent = pre.classList.contains('hidden') ? 'Ver texto' : 'Ocultar texto';
    }
  }
}

bus.addEventListener('dex-open', e => { goTab('pokedex'); setTimeout(() => openSpecies(e.detail)); });
