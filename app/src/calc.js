// Sección 2: calculadora de daño basada en el motor oficial de Smogon (@smogon/calc),
// el mismo que usa calc.pokemonshowdown.com.
import {calculate, Generations, Pokemon, Move, Field} from '@smogon/calc';
import {
  esc, typeBadge, catBadge, spriteImg, STATS, STAT_SHORT, getSets, importTeam, loadTeams, datalist, bus, goTab,
  toast, natureLabel, TYPES, iconHTML, TYPE_ES, toID, typeVars, TYPE_COLORS, MOVES, ABILITIES, ITEMS, moveName, abilityName, itemName,
  translateCalcDesc, getLearnset, dex,
} from './data.js';
import {REF, refSets, setSpeed, calcPokemon} from './meta.js';

// Los campos muestran nombres en castellano, pero el motor trabaja con los nombres en inglés.
const resolveIn = (table, text, exists) => {
  const en = table.resolve(text);
  return en && exists(en) ? en : '';
};

let root;
let genNum = 9;
let gen = Generations.get(9);
const panels = {};
const selectedMove = {1: 0, 2: -1}; // movimiento cuyo cálculo se muestra en grande
let ready = false;
let explicitPick = false; // el usuario ha pulsado un movimiento concreto
const pending = [];

const STATUS = [['', 'Sano'], ['brn', 'Quemado'], ['par', 'Paralizado'], ['psn', 'Envenenado'], ['tox', 'Gravemente envenenado'], ['slp', 'Dormido'], ['frz', 'Congelado']];
const WEATHER = [['', 'Ninguno'], ['Sun', 'Sol'], ['Rain', 'Lluvia'], ['Sand', 'Tormenta arena'], ['Snow', 'Nieve'], ['Hail', 'Granizo'],
  ['Harsh Sunshine', 'Sol abrasador'], ['Heavy Rain', 'Diluvio'], ['Strong Winds', 'Turbulencias']];
const TERRAIN = [['', 'Ninguno'], ['Electric', 'Eléctrico'], ['Grassy', 'Hierba'], ['Psychic', 'Psíquico'], ['Misty', 'Niebla']];
const SIDE_TOGGLES = [
  ['isSR', 'Trampa Rocas'], ['isReflect', 'Reflejo'], ['isLightScreen', 'Pantalla de Luz'], ['isAuroraVeil', 'Velo Aurora'],
  ['isProtected', 'Protección'], ['isHelpingHand', 'Refuerzo'], ['isTailwind', 'Viento Afín'], ['isFriendGuard', 'Compiescolta'],
  ['isBattery', 'Batería'], ['isPowerSpot', 'Fuente Energía'], ['isSeeded', 'Drenadoras'], ['isSwitching', 'Cambiando (Persecución)'],
];
const DEFAULTS = {1: 'Garchomp', 2: 'Gholdengo'};
const FALLBACKS = ['Garchomp', 'Gholdengo', 'Dragonite', 'Snorlax', 'Tyranitar', 'Mewtwo', 'Pikachu'];
// Especie por defecto que exista en la generación actual y no esté ya en el otro lado.
function defaultSpecies(s) {
  const other = panels[s === 1 ? 2 : 1]?.dataset.species;
  return [DEFAULTS[s], ...FALLBACKS].find(n => gen.species.get(toID(n)) && n !== other) || 'Pikachu';
}

export function initCalc(el) {
  root = el;
  root.innerHTML = `
    <div class="calc-top">
      <label>Generación <select id="calc-gen">${[9, 8, 7, 6, 5, 4, 3, 2, 1].map(g => `<option value="${g}">Gen ${g}</option>`).join('')}</select></label>
      <div class="seg" id="calc-mode">
        <label><input type="radio" name="gametype" value="Singles" checked>Individual</label>
        <label><input type="radio" name="gametype" value="Doubles">Dobles</label>
      </div>
      <button id="calc-swap">⇄ Intercambiar Pokémon</button>
      <span class="muted small">Motor: @smogon/calc (el mismo de Pokémon Showdown)</span>
    </div>
    <div class="calc-results">
      <div class="card"><h3 id="res1-title">Movimientos de P1</h3><div class="movebtns" id="res1"></div></div>
      <div class="card"><h3 id="res2-title">Movimientos de P2</h3><div class="movebtns" id="res2"></div></div>
    </div>
    <div class="calc-main" id="calc-main"></div>
    <div class="calc-tools">
      <div class="card"><h3>¿A quién debilito?</h3>
        <p class="small muted" style="margin-top:0">Prueba el ataque seleccionado arriba contra los Pokémon más usados (con sus builds de Smogon cuando hay datos).</p>
        <div class="row"><select id="ko-ref">${Object.entries(REF).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select>
          <button class="primary small" id="ko-run">Calcular</button></div>
        <div id="ko-out"></div></div>
      <div class="card"><h3>Comparativa de velocidad</h3>
        <p class="small muted" style="margin-top:0">Tus Pokémon (con mejoras, Pañuelo, Viento Afín y parálisis) frente a los más usados con su build habitual.</p>
        <div class="row"><select id="spd-ref">${Object.entries(REF).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select></div>
        <div id="spd-out"></div></div>
    </div>
    <div class="seg mobile-only" id="calc-view">
      <label><input type="radio" name="calcview" value="p1" checked>Pokémon 1</label>
      <label><input type="radio" name="calcview" value="field">Campo</label>
      <label><input type="radio" name="calcview" value="p2">Pokémon 2</label>
    </div>
    <div class="calc-cols" data-view="p1">
      <div id="panel1"></div>
      <div class="card fieldpanel" id="fieldpanel"></div>
      <div id="panel2"></div>
    </div>`;
  root.querySelector('#fieldpanel').innerHTML = fieldHTML();
  for (const s of [1, 2]) {
    root.querySelector('#panel' + s).innerHTML = panelHTML(s);
    panels[s] = root.querySelector('#pk' + s);
    wirePanel(s);
  }
  root.querySelector('#calc-gen').addEventListener('change', e => setGen(+e.target.value));
  root.addEventListener('input', onAnyChange);
  root.addEventListener('change', onAnyChange);
  root.querySelector('#calc-swap').addEventListener('click', () => {
    const a = readPanel(1), b = readPanel(2);
    loadPanel(1, b, true); loadPanel(2, a, true);
    applyExtras(1, b); applyExtras(2, a);
    recalc();
  });
  for (const s of [1, 2]) {
    root.querySelector('#res' + s).addEventListener('click', e => {
      const b = e.target.closest('[data-move]');
      if (!b) return;
      selectedMove[s] = +b.dataset.move; selectedMove[s === 1 ? 2 : 1] = -1;
      explicitPick = true;
      recalc();
    });
  }
  window.addEventListener('teams-changed', refreshTeamSelects);
  root.querySelector('#calc-view').addEventListener('change', e => { root.querySelector('.calc-cols').dataset.view = e.target.value; });
  root.querySelector('#ko-run').addEventListener('click', runKO);
  root.querySelector('#spd-ref').addEventListener('change', () => updateSpeeds());
  setGen(9, true);
  for (const s of [1, 2]) {
    loadPanel(s, {species: DEFAULTS[s], moves: []}, false);
    selectSpecies(s, DEFAULTS[s], true);
  }
  ready = true;
  pending.splice(0).forEach(fn => fn());
}

// ---------- HTML ----------
function opts(list, sel = '') {
  return list.map(([v, l]) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(l)}</option>`).join('');
}
function fieldHTML() {
  const side = s => `<div><h4>Lado P${s}</h4>
    <label>Púas <select data-side="${s}" data-key="spikes">${opts([[0, '0'], [1, '1'], [2, '2'], [3, '3']].map(([a, b]) => ['' + a, b]))}</select></label>
    ${SIDE_TOGGLES.map(([k, l]) => `<label><input type="checkbox" data-side="${s}" data-key="${k}"> ${l}</label>`).join('')}</div>`;
  return `<h3>Campo</h3>
    <h4>Clima</h4><select id="f-weather" style="width:100%">${opts(WEATHER)}</select>
    <h4>Campo / Terreno</h4><select id="f-terrain" style="width:100%">${opts(TERRAIN)}</select>
    <h4>Efectos globales</h4>
    <div class="toggles">
      <label><input type="checkbox" id="f-gravity"> Gravedad</label>
      <label><input type="checkbox" id="f-magicroom"> Zona Mágica</label>
      <label><input type="checkbox" id="f-wonderroom"> Zona Extraña</label>
      <label><input type="checkbox" id="f-beads"> Abalorio Desastre</label>
      <label><input type="checkbox" id="f-sword"> Espada Desastre</label>
      <label><input type="checkbox" id="f-tablets"> Tablilla Desastre</label>
      <label><input type="checkbox" id="f-vessel"> Caldero Desastre</label>
      <label><input type="checkbox" id="f-fairyaura"> Aura Feérica</label>
      <label><input type="checkbox" id="f-darkaura"> Aura Oscura</label>
      <label><input type="checkbox" id="f-aurabreak"> Rompeaura</label>
    </div>
    <div class="sidecols">${side(1)}${side(2)}</div>`;
}

function panelHTML(s) {
  const boostOpts = [6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6].map(b => [String(b), b > 0 ? '+' + b : String(b)]);
  return `<div class="card pkpanel" id="pk${s}">
    <h3>Pokémon ${s}</h3>
    <div class="head"><span class="spr"></span>
      <div class="grow">
        <input class="species" list="calc-species" placeholder="Pokémon" style="width:100%;font-size:15px;font-weight:600">
        <div class="types row" style="margin-top:6px"></div>
      </div>
    </div>
    <div class="field"><label>Build Smogon</label><select class="setsel"></select></div>
    <div class="field"><label>Mis equipos</label><select class="teamsel"></select></div>
    <div class="field"><label>Importar</label><div class="row"><button class="small imp">Pegar texto Showdown</button></div></div>
    <div class="impbox hidden"><textarea class="imptext" rows="7" placeholder="Pega aquí un Pokémon en formato Showdown"></textarea>
      <div class="row" style="margin:4px 0 8px"><button class="small primary impok">Cargar</button><button class="small impcancel">Cancelar</button></div></div>
    <div class="field"><label>Nivel</label><input type="number" class="level" min="1" max="100" value="100" style="width:80px"></div>
    <div class="field g9"><label>Teratipo</label><div class="row">
      <select class="tera">${opts([['', '—'], ...[...TYPES, 'Stellar'].map(t => [t, TYPE_ES[t]])])}</select>
      <label class="small"><input type="checkbox" class="teraon"> Teracristalizado</label></div></div>
    <table class="stats"><thead><tr><th></th><th>Base</th><th>IVs</th><th>EVs</th><th>Mejora</th><th>Total</th></tr></thead><tbody>
      ${STATS.map(k => `<tr data-stat="${k}"><td>${STAT_SHORT[k]}</td><td class="base"></td>
        <td><input type="number" class="iv" min="0" max="31" value="31"></td>
        <td><input type="number" class="ev" min="0" max="252" step="4" value="0"></td>
        <td>${k === 'hp' ? '' : `<select class="boost">${opts(boostOpts, '0')}</select>`}</td>
        <td class="final"></td></tr>`).join('')}
      <tr><td></td><td></td><td></td><td class="small muted evtotal"></td><td></td><td></td></tr>
    </tbody></table>
    <div class="field g3"><label>Naturaleza</label><select class="nature"></select></div>
    <div class="field g3"><label>Habilidad</label><div class="row"><input class="ability grow" list="calc-abil-${s}">
      <label class="small" title="Activa habilidades condicionales (Paleosíntesis, Absorbe Fuego...)"><input type="checkbox" class="abilon"> Activa</label></div></div>
    <div class="desc-line g3 abil-desc"></div>
    <div class="field g2"><label>Objeto</label><input class="item" list="calc-items" placeholder="Ninguno"></div>
    <div class="desc-line g2 item-desc"></div>
    <div class="field"><label>Estado</label><select class="status">${opts(STATUS)}</select></div>
    <div class="field"><label>PS actuales</label><div><div class="row"><input type="number" class="hp" min="0" max="100" value="100" style="width:70px"> %
      <span class="small muted hptext"></span></div><div class="hpbar"><i style="width:100%"></i></div></div></div>
    <h4 class="muted" style="margin:10px 0 4px;font-size:12px">MOVIMIENTOS</h4>
    ${[0, 1, 2, 3].map(i => `<div class="movefield" data-i="${i}">
      <input class="move" list="calc-moves" placeholder="Movimiento ${i + 1}">
      <select class="hits hidden" title="Número de golpes"></select>
      <label class="small" title="Golpe crítico"><input type="checkbox" class="crit"> Crít.</label>
      <div class="info"></div></div>`).join('')}
  </div>`;
}

// ---------- Generación ----------
function setGen(n, silent = false) {
  genNum = n;
  gen = Generations.get(n);
  root.querySelector('#calc-gen').value = String(n);
  datalist('calc-species', [...gen.species].map(s => s.name).sort());
  datalist('calc-moves', [...gen.moves].filter(m => m.name !== '(No Move)').map(m => [moveName(m.name), m.name])
    .sort((a, b) => a[0].localeCompare(b[0], 'es')));
  datalist('calc-items', [...gen.items].map(i => [itemName(i.name), i.name]).sort((a, b) => a[0].localeCompare(b[0], 'es')));
  const natures = [...gen.natures].sort((a, b) => a.name.localeCompare(b.name));
  root.querySelectorAll('.g9').forEach(e => e.classList.toggle('hidden', n < 9));
  root.querySelectorAll('.g3').forEach(e => e.classList.toggle('hidden', n < 3));
  root.querySelectorAll('.g2').forEach(e => e.classList.toggle('hidden', n < 2));
  for (const s of [1, 2]) {
    const sel = panels[s].querySelector('.nature');
    const prev = sel.value || 'Hardy';
    sel.innerHTML = natures.map(nt => `<option value="${nt.name}">${esc(natureLabel(nt.name))}</option>`).join('');
    sel.value = prev;
  }
  const weather = root.querySelector('#f-weather');
  weather.querySelector('[value="Snow"]').hidden = n < 9;
  weather.querySelector('[value="Hail"]').hidden = n >= 9;
  if (!silent) {
    for (const s of [1, 2]) {
      const sp = panels[s].querySelector('.species').value;
      if (!gen.species.get(toID(sp))) {
        const name = defaultSpecies(s);
        loadPanel(s, {species: name, moves: []}, false);
        selectSpecies(s, name, true);
      } else selectSpecies(s, sp, true); // recarga la build de la nueva generación
    }
    recalc();
  }
}

// ---------- Panel ----------
function wirePanel(s) {
  const p = panels[s];
  const sp = p.querySelector('.species');
  sp.addEventListener('change', () => selectSpecies(s, sp.value, true));
  sp.addEventListener('input', () => {
    // Al elegir de la lista desplegable el valor coincide exactamente con una especie.
    if ([...gen.species].some(x => x.name === sp.value)) selectSpecies(s, sp.value, true);
  });
  p.querySelector('.setsel').addEventListener('change', async e => {
    const idx = e.target.value;
    if (idx === '') return;
    const builds = (await getSets(genNum))[p.dataset.species] || [];
    if (builds[+idx]) loadPanel(s, builds[+idx].set, false);
    recalc();
  });
  p.querySelector('.teamsel').addEventListener('change', e => {
    const [ti, mi] = e.target.value.split(':').map(Number);
    const team = loadTeams()[ti];
    if (team?.mons?.[mi]) { loadPanel(s, team.mons[mi], true); recalc(); }
    e.target.value = '';
  });
  const box = p.querySelector('.impbox');
  p.querySelector('.imp').addEventListener('click', () => box.classList.toggle('hidden'));
  p.querySelector('.impcancel').addEventListener('click', () => box.classList.add('hidden'));
  p.querySelector('.impok').addEventListener('click', () => {
    const sets = importTeam(p.querySelector('.imptext').value);
    if (!sets.length) { toast('No se ha podido leer el texto'); return; }
    loadPanel(s, sets[0], true);
    box.classList.add('hidden');
    recalc();
  });
  p.querySelectorAll('.move').forEach(m => m.addEventListener('change', () => updateMoveInfo(s)));
  p.querySelector('.ev') && p.querySelectorAll('.ev').forEach(e => e.addEventListener('change', () => {
    e.value = Math.max(0, Math.min(252, +e.value || 0));
  }));
}

async function selectSpecies(s, name, autoload) {
  const sp = gen.species.get(toID(name));
  if (!sp) return;
  const p = panels[s];
  p.dataset.species = sp.name;
  p.querySelector('.species').value = sp.name;
  const builds = await refreshSetSelect(s, sp.name);
  if (p.dataset.species !== sp.name) return;
  if (autoload && builds.length) {
    p.querySelector('.setsel').value = '0';
    loadPanel(s, builds[0].set, false);
  } else if (autoload) {
    const moves = await autoMoves(sp);
    if (p.dataset.species !== sp.name) return;
    loadPanel(s, {species: sp.name, ability: sp.abilities?.[0] || '', level: 100, moves}, false);
  }
  recalc();
}

// Sin builds: elige 4 ataques potentes (mejor STAB por tipo y después cobertura) de su lista de movimientos.
async function autoMoves(sp) {
  try {
    const ls = await getLearnset(sp.name);
    if (!ls) return [];
    const phys = sp.baseStats.atk >= sp.baseStats.spa;
    const BAD = new Set(['explosion', 'selfdestruct', 'mistyexplosion', 'finalgambit', 'memento', 'futuresight', 'doomdesire', 'skyattack', 'solarbeam', 'solarblade', 'focuspunch', 'hyperbeam', 'gigaimpact', 'meteorbeam', 'electroshot', 'dreameater', 'belch', 'lastresort', 'synchronoise', 'steelbeam', 'mindblown', 'chloroblast', 'rollout', 'iceball', 'outrage', 'thrash', 'petaldance', 'uproar', 'focusblast', 'dynamicpunch', 'zapcannon', 'inferno']);
    const cands = [...ls.all].map(id => dex.moves.get(id)).filter(m => m?.exists && !m.isNonstandard && m.basePower > 0 && m.category !== 'Status' && !BAD.has(m.id) && !m.multihit)
      .map(m => {
        const acc = m.accuracy === true || !m.accuracy ? 100 : m.accuracy;
        let score = m.basePower * acc / 100 * ((m.category === 'Physical') === phys ? 1 : 0.6) * (m.recoil ? 0.9 : 1);
        if (sp.types.includes(m.type)) score *= 1.5;
        return {m, score};
      }).sort((a, b) => b.score - a.score);
    const picked = [], types = new Set();
    for (const t of sp.types) { const c = cands.find(c => c.m.type === t); if (c) { picked.push(c.m.name); types.add(t); } }
    for (const c of cands) { if (picked.length >= 4) break; if (!types.has(c.m.type)) { picked.push(c.m.name); types.add(c.m.type); } }
    for (const c of cands) { if (picked.length >= 4) break; if (!picked.includes(c.m.name)) picked.push(c.m.name); }
    return picked.slice(0, 4);
  } catch { return []; }
}

async function refreshSetSelect(s, speciesName) {
  const p = panels[s];
  const sel = p.querySelector('.setsel');
  sel.innerHTML = '<option value="">Cargando…</option>';
  const builds = (await getSets(genNum))[speciesName] || [];
  if (p.dataset.species !== speciesName) return builds;
  sel.innerHTML = builds.length
    ? `<option value="">— Elige una build —</option>` + builds.map((b, i) => `<option value="${i}">${esc(b.formatLabel)}: ${esc(b.name)}</option>`).join('')
    : '<option value="">Sin builds de Smogon</option>';
  refreshTeamSelects();
  return builds;
}

function refreshTeamSelects() {
  const teams = loadTeams();
  const html = '<option value="">— Cargar desde mis equipos —</option>' + teams.map((t, ti) =>
    `<optgroup label="${esc(t.name)}">${t.mons.map((m, mi) => m?.species ? `<option value="${ti}:${mi}">${esc(m.name || m.species)}</option>` : '').join('')}</optgroup>`).join('');
  for (const s of [1, 2]) if (panels[s]) panels[s].querySelector('.teamsel').innerHTML = html;
}

/** Carga un set (formato Showdown/@pkmn/sets) en un panel. */
function loadPanel(s, set, refreshSets) {
  const p = panels[s];
  const sp = gen.species.get(toID(set.species));
  if (!sp) { toast(`${set.species} no existe en Gen ${genNum}`); return; }
  p.dataset.species = sp.name;
  p.querySelector('.species').value = sp.name;
  p.querySelector('.level').value = set.level || 100;
  p.querySelector('.nature').value = set.nature || 'Hardy';
  p.querySelector('.ability').value = abilityName(set.ability || sp.abilities?.[0] || '');
  p.querySelector('.item').value = itemName(set.item || '');
  p.querySelector('.tera').value = set.teraType || '';
  p.querySelector('.teraon').checked = false;
  p.querySelector('.abilon').checked = false;
  p.querySelector('.status').value = '';
  p.querySelector('.hp').value = 100;
  for (const k of STATS) {
    const row = p.querySelector(`tr[data-stat="${k}"]`);
    row.querySelector('.iv').value = set.ivs?.[k] ?? 31;
    row.querySelector('.ev').value = set.evs?.[k] ?? 0;
    const b = row.querySelector('.boost');
    if (b) b.value = '0';
  }
  p.querySelectorAll('.movefield').forEach((mf, i) => {
    mf.querySelector('.move').value = moveName(set.moves?.[i] || '');
    mf.querySelector('.crit').checked = false;
  });
  if (refreshSets) refreshSetSelect(s, sp.name).then(() => { p.querySelector('.setsel').value = ''; });
  updateMoveInfo(s);
}

/** Lee un panel y devuelve el set + datos de combate. */
function readPanel(s) {
  const p = panels[s];
  const q = c => p.querySelector(c);
  const set = {
    species: p.dataset.species, level: Math.max(1, Math.min(100, +q('.level').value || 100)),
    nature: genNum >= 3 ? q('.nature').value : undefined,
    ability: genNum >= 3 ? resolveIn(ABILITIES, q('.ability').value, n => gen.abilities.get(toID(n))) : undefined,
    item: genNum >= 2 ? resolveIn(ITEMS, q('.item').value, n => gen.items.get(toID(n))) : undefined, teraType: q('.tera').value,
    evs: {}, ivs: {}, boosts: {}, moves: [], crits: [], hits: [],
    teraOn: genNum >= 9 && q('.teraon').checked && !!q('.tera').value, abilityOn: q('.abilon').checked,
    status: q('.status').value, hpPct: Math.max(0, Math.min(100, +q('.hp').value)),
  };
  for (const k of STATS) {
    const row = p.querySelector(`tr[data-stat="${k}"]`);
    set.ivs[k] = Math.max(0, Math.min(31, +row.querySelector('.iv').value || 0));
    set.evs[k] = Math.max(0, Math.min(252, +row.querySelector('.ev').value || 0));
    const b = row.querySelector('.boost');
    if (b) set.boosts[k] = +b.value;
  }
  p.querySelectorAll('.movefield').forEach(mf => {
    set.moves.push(resolveIn(MOVES, mf.querySelector('.move').value, n => gen.moves.get(toID(n))));
    set.crits.push(mf.querySelector('.crit').checked);
    const h = mf.querySelector('.hits');
    set.hits.push(h.classList.contains('hidden') ? undefined : +h.value);
  });
  return set;
}
function applyExtras(s, set) {
  const p = panels[s];
  p.querySelector('.teraon').checked = !!set.teraOn;
  p.querySelector('.abilon').checked = !!set.abilityOn;
  p.querySelector('.status').value = set.status || '';
  p.querySelector('.hp').value = set.hpPct ?? 100;
  for (const k of STATS) {
    const b = p.querySelector(`tr[data-stat="${k}"] .boost`);
    if (b) b.value = String(set.boosts?.[k] || 0);
  }
  p.querySelectorAll('.movefield').forEach((mf, i) => { mf.querySelector('.crit').checked = !!set.crits?.[i]; });
  updateMoveInfo(s);
}

function updateMoveInfo(s) {
  panels[s].querySelectorAll('.movefield').forEach(mf => {
    const name = resolveIn(MOVES, mf.querySelector('.move').value, n => gen.moves.get(toID(n)));
    const info = mf.querySelector('.info');
    const hits = mf.querySelector('.hits');
    const m = name && gen.moves.get(toID(name));
    if (!m) { info.innerHTML = ''; hits.classList.add('hidden'); return; }
    info.innerHTML = `${typeBadge(m.type, true)} ${catBadge(m.category)} <span>Pot. ${m.basePower || '—'}</span>
      <span title="${esc(MOVES.desc(m.name))}" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%">· ${esc(MOVES.desc(m.name))}</span>`;
    const mh = m.multihit;
    if (Array.isArray(mh) || (typeof mh === 'number' && mh > 1 && toID(m.name) === 'populationbomb')) {
      const [lo, hi] = Array.isArray(mh) ? mh : [1, mh];
      const prev = +hits.value;
      hits.innerHTML = Array.from({length: hi - lo + 1}, (_, i) => lo + i).map(n => `<option value="${n}">${n} golpes</option>`).join('');
      hits.value = String(prev >= lo && prev <= hi ? prev : (hi >= 5 && lo === 2 ? 3 : hi));
      hits.classList.remove('hidden');
    } else hits.classList.add('hidden');
  });
}

// ---------- Cálculo ----------
function makePokemon(set) {
  const base = {
    level: set.level, nature: set.nature, ability: set.ability || undefined, abilityOn: set.abilityOn,
    item: set.item || undefined, evs: set.evs, ivs: set.ivs, boosts: set.boosts, status: set.status || '',
    teraType: set.teraOn ? set.teraType : undefined,
  };
  const tmp = new Pokemon(gen, set.species, base);
  const curHP = Math.max(1, Math.floor(tmp.maxHP() * set.hpPct / 100));
  return new Pokemon(gen, set.species, {...base, curHP});
}

function readField() {
  const q = id => root.querySelector(id);
  const side = s => {
    const o = {};
    root.querySelectorAll(`#fieldpanel [data-side="${s}"]`).forEach(e => {
      o[e.dataset.key] = e.type === 'checkbox' ? e.checked : +e.value;
    });
    return o;
  };
  return {
    gameType: root.querySelector('input[name=gametype]:checked').value,
    weather: q('#f-weather').value || undefined, terrain: q('#f-terrain').value || undefined,
    isGravity: q('#f-gravity').checked, isMagicRoom: q('#f-magicroom').checked, isWonderRoom: q('#f-wonderroom').checked,
    isBeadsOfRuin: q('#f-beads').checked, isSwordOfRuin: q('#f-sword').checked, isTabletsOfRuin: q('#f-tablets').checked,
    isVesselOfRuin: q('#f-vessel').checked, isFairyAura: q('#f-fairyaura').checked, isDarkAura: q('#f-darkaura').checked,
    isAuraBreak: q('#f-aurabreak').checked, side1: side(1), side2: side(2),
  };
}

let recalcQueued = false;
function onAnyChange(e) {
  if (e.target.classList?.contains('species') || e.target.closest?.('.impbox')) return;
  if (!recalcQueued) { recalcQueued = true; requestAnimationFrame(() => { recalcQueued = false; recalc(); }); }
}

function boosted(stat, b) {
  return b >= 0 ? Math.floor(stat * (2 + b) / 2) : Math.floor(stat * 2 / (2 - b));
}

function recalc() {
  if (![1, 2].every(s => panels[s]?.dataset.species && gen.species.get(toID(panels[s].dataset.species)))) return;
  const sets = {1: readPanel(1), 2: readPanel(2)};
  const mons = {};
  for (const s of [1, 2]) {
    try { mons[s] = makePokemon(sets[s]); } catch (err) { console.error(err); return; }
    paintPanel(s, mons[s], sets[s]);
  }
  const f = readField();
  const mkField = (atk, def) => new Field({
    gameType: f.gameType, weather: f.weather, terrain: f.terrain, isGravity: f.isGravity, isMagicRoom: f.isMagicRoom,
    isWonderRoom: f.isWonderRoom, isBeadsOfRuin: f.isBeadsOfRuin, isSwordOfRuin: f.isSwordOfRuin,
    isTabletsOfRuin: f.isTabletsOfRuin, isVesselOfRuin: f.isVesselOfRuin, isFairyAura: f.isFairyAura,
    isDarkAura: f.isDarkAura, isAuraBreak: f.isAuraBreak, attackerSide: f['side' + atk], defenderSide: f['side' + def],
  });
  const results = {1: [], 2: []};
  for (const [a, d] of [[1, 2], [2, 1]]) {
    sets[a].moves.forEach((name, i) => {
      if (!name || !gen.moves.get(toID(name))) { results[a].push(null); return; }
      try {
        const move = new Move(gen, name, {isCrit: sets[a].crits[i], hits: sets[a].hits[i], ability: sets[a].ability, item: sets[a].item, species: sets[a].species});
        const r = calculate(gen, mons[a].clone(), mons[d].clone(), move, mkField(a, d));
        results[a].push(r);
      } catch (err) { console.error(err); results[a].push(null); }
    });
  }
  for (const s of [1, 2]) {
    root.querySelector(`#res${s}-title`).textContent = `Movimientos de ${sets[s].species} (P${s})`;
    root.querySelector('#res' + s).innerHTML = results[s].map((r, i) => {
      if (!r) return `<button class="movebtn" disabled><span class="mtop"><span class="muted">—</span></span></button>`;
      const [lo, hi] = safeRange(r);
      const hp = r.defender.maxHP();
      const pc = x => (Math.floor(x * 1000 / hp) / 10).toFixed(1);
      const pct = hp ? `${pc(lo)} – ${pc(hi)}%` : '';
      const w = hp ? Math.min(100, hi / hp * 100) : 0;
      const col = hi >= hp ? 'var(--bad)' : hi * 2 >= hp ? '#fb923c' : 'var(--good)';
      return `<button class="movebtn${selectedMove[s] === i ? ' selected' : ''}" data-move="${i}">
        <span class="mtop"><span>${esc(moveName(r.move.name))}</span><span class="pct">${pct}</span></span>
        <span class="dmgbar"><i style="width:${w}%;background:${col}"></i></span></button>`;
    }).join('');
  }
  // Resultado principal
  const hasDamage = x => x && safeRange(x)[1] > 0;
  let side = selectedMove[1] >= 0 ? 1 : 2;
  let r = results[side][selectedMove[side]];
  if (!hasDamage(r) && !explicitPick) {
    r = results[1].find(hasDamage) || results[2].find(hasDamage) || r || results[1].find(Boolean) || results[2].find(Boolean);
    for (const s of [1, 2]) { const i = results[s].indexOf(r); selectedMove[s] = i; }
    const s1 = root.querySelectorAll('#res1 .movebtn'), s2 = root.querySelectorAll('#res2 .movebtn');
    s1.forEach((b, i) => b.classList.toggle('selected', i === selectedMove[1]));
    s2.forEach((b, i) => b.classList.toggle('selected', i === selectedMove[2]));
  }
  explicitPick = false;
  const rSide = results[1].includes(r) ? 1 : 2;
  lastMain = r ? {side: rSide, idx: results[rSide].indexOf(r), sets, field: f} : null;
  updateSpeeds(sets, mons, f);
  const main = root.querySelector('#calc-main');
  const spe1 = finalSpeed(mons[1], sets[1], f.side1), spe2 = finalSpeed(mons[2], sets[2], f.side2);
  const speedTxt = spe1 === spe2 ? `Empate de velocidad (${spe1})`
    : `${spe1 > spe2 ? sets[1].species : sets[2].species} es más rápido (${Math.max(spe1, spe2)} contra ${Math.min(spe1, spe2)})`;
  if (!r) { main.innerHTML = `<div class="muted">Añade movimientos para ver el cálculo.</div><div class="rolls">${esc(speedTxt)}</div>`; return; }
  let desc;
  try {
    const names = [r.move.name, r.attacker.item, r.defender.item, r.attacker.ability, r.defender.ability].filter(Boolean)
      .map(n => [n, moveName(n) !== n ? moveName(n) : itemName(n) !== n ? itemName(n) : abilityName(n)]);
    desc = translateCalcDesc(r.fullDesc(), names).replace(/Tera (\w+)/g, (_, t) => `Tera ${TYPE_ES[t] || t}`);
  } catch { desc = `${moveName(r.move.name)}: no hace daño.`; }
  main.innerHTML = `<div class="desc">${esc(desc)}</div>
    <div class="rolls">Tiradas de daño: (${esc(flatDamage(r).join(', '))})</div>
    <div class="speed">⚡ ${esc(speedTxt)} <span class="muted small">(incluye mejoras, Pañuelo Elegido, Viento Afín y parálisis)</span></div>`;
}

function safeRange(r) {
  try { return r.range(); } catch { return [0, 0]; }
}
function flatDamage(r) {
  const d = r.damage;
  if (typeof d === 'number') return [d];
  if (Array.isArray(d) && Array.isArray(d[0])) return d.map(x => x.join(', ')).map(x => `[${x}]`);
  return d;
}
// ---------- Herramientas: KO contra los más usados y velocidades ----------
let lastMain = null;
const refCache = {};
const getRef = kind => (refCache[kind] ||= refSets(kind));
let lastSpeedArgs = null;

async function updateSpeeds(sets, mons, f) {
  if (sets) lastSpeedArgs = {sets, mons, f};
  if (!lastSpeedArgs) return;
  const out = root.querySelector('#spd-out');
  if (genNum !== 9) { out.innerHTML = '<p class="muted small">Disponible en la generación 9.</p>'; return; }
  const kind = root.querySelector('#spd-ref').value;
  const refs = await getRef(kind);
  const {sets: st, mons: ms, f: fld} = lastSpeedArgs;
  const mine = [1, 2].map(s => ({mine: s, species: st[s].species, v: finalSpeed(ms[s], st[s], fld['side' + s]), note: `P${s}`}));
  const rows = [...refs.map(r => ({species: r.species, v: setSpeed(r.set), note: toID(r.set.item) === 'choicescarf' ? 'Pañuelo' : (r.smogon ? '' : 'aprox.')})), ...mine]
    .sort((a, b) => b.v - a.v);
  const lvlNote = st[1].level !== REF[kind].level ? `<p class="small" style="color:var(--yellow)">Ojo: tus Pokémon están a nivel ${st[1].level} y la lista a nivel ${REF[kind].level}.</p>` : '';
  out.innerHTML = `${lvlNote}<div class="speedlist">${rows.map(r => `<div class="spd${r.mine ? ' mine' : ''}">
    <span class="v">${r.v}</span>${iconHTML(r.species)}<span class="n">${esc(r.species)}</span><span class="muted small">${esc(r.note)}</span></div>`).join('')}</div>
    <p class="small muted" style="margin-bottom:0">${rows.filter(r => !r.mine && r.v < mine[0].v).length} de ${refs.length} son más lentos que ${esc(st[1].species)}.</p>`;
}

async function runKO() {
  const out = root.querySelector('#ko-out');
  if (genNum !== 9) { out.innerHTML = '<p class="muted small">Disponible en la generación 9.</p>'; return; }
  if (!lastMain || lastMain.idx < 0) { out.innerHTML = '<p class="muted small">Elige primero un ataque con daño.</p>'; return; }
  const {side, idx, sets, field: f} = lastMain;
  const set = sets[side];
  const moveNameEN = set.moves[idx];
  const kind = root.querySelector('#ko-ref').value;
  out.innerHTML = '<p class="muted small">Calculando…</p>';
  const refs = await getRef(kind);
  const attacker = makePokemon(set);
  const fieldOpts = {gameType: f.gameType, weather: f.weather, terrain: f.terrain, attackerSide: f['side' + side], defenderSide: {}};
  const rows = [];
  for (const r of refs) {
    try {
      const def = calcPokemon(r.set);
      const move = new Move(gen, moveNameEN, {isCrit: set.crits[idx], hits: set.hits[idx], ability: set.ability, item: set.item, species: set.species});
      const res = calculate(gen, attacker.clone(), def, move, new Field(fieldOpts));
      const [lo, hi] = safeRange(res);
      const hp = def.maxHP();
      let ko = {n: 0, chance: 0, text: ''};
      try { ko = res.kochance(); } catch {}
      rows.push({species: r.species, lo: lo / hp * 100, hi: hi / hp * 100, n: ko.n || 99, chance: ko.chance ?? 0, text: ko.text, smogon: r.smogon});
    } catch { /* especie sin datos en el motor */ }
  }
  rows.sort((a, b) => b.hi - a.hi);
  const ohko = rows.filter(r => r.n === 1 && r.chance >= 1).length;
  const ohkoMaybe = rows.filter(r => r.n === 1 && r.chance < 1).length;
  const twohko = rows.filter(r => r.n === 2).length;
  const col = r => r.hi >= 100 ? 'var(--bad)' : r.hi >= 50 ? '#fb923c' : 'var(--good)';
  out.innerHTML = `<div class="ko-summary">
      <div><b>${ohko}</b><span>KO seguro de un golpe</span></div><div><b>${ohkoMaybe}</b><span>KO posible de un golpe</span></div>
      <div><b>${twohko}</b><span>KO en 2 golpes</span></div><div><b>${rows.length - ohko - ohkoMaybe - twohko}</b><span>Aguantan más</span></div></div>
    <p class="small muted">${esc(set.species)} usando <b>${esc(moveName(moveNameEN))}</b>:</p>
    <div class="table-wrap" style="max-height:420px"><table class="moves ko-table"><tbody>${rows.map(r => `<tr>
      <td class="mn">${iconHTML(r.species)} ${esc(r.species)}${r.smogon ? '' : ' <span class="muted small">(aprox.)</span>'}</td>
      <td style="width:40%"><div class="bar"><i style="width:${Math.min(100, r.hi)}%;background:${col(r)};color:${col(r)}"></i></div></td>
      <td class="num">${r.lo.toFixed(1)}–${r.hi.toFixed(1)}%</td>
      <td class="small">${esc(translateCalcDesc(r.text || ''))}</td></tr>`).join('')}</tbody></table></div>
    <p class="small muted" style="margin-bottom:0">Sin trampas ni pantallas en el lado rival. "(aprox.)": sin build de Smogon, se usa un reparto genérico.</p>`;
}

function finalSpeed(mon, set, side) {
  let v = boosted(mon.rawStats.spe, set.boosts.spe || 0);
  if (toID(set.item) === 'choicescarf') v = Math.floor(v * 1.5);
  if (side.isTailwind) v *= 2;
  if (set.status === 'par') v = Math.floor(v * (genNum >= 7 ? 0.5 : 0.25));
  return v;
}

function paintPanel(s, mon, set) {
  const p = panels[s];
  const sp = gen.species.get(toID(set.species));
  const spr = p.querySelector('.spr');
  if (spr.dataset.species !== sp.name) { spr.dataset.species = sp.name; spr.innerHTML = spriteImg(sp.name); }
  p.querySelector('.types').innerHTML = set.teraOn
    ? `${typeBadge(set.teraType, true)} <span class="small muted">Teracristalizado (antes: ${sp.types.map(t => TYPE_ES[t] || t).join(' / ')})</span>`
    : mon.types.map(t => typeBadge(t, true)).join('');
  const nat = genNum >= 3 ? gen.natures.get(toID(set.nature)) : null;
  let evTotal = 0;
  for (const k of STATS) {
    const row = p.querySelector(`tr[data-stat="${k}"]`);
    row.querySelector('.base').textContent = sp.baseStats[k];
    const raw = mon.rawStats[k];
    const b = set.boosts[k] || 0;
    const fin = row.querySelector('.final');
    fin.textContent = b ? `${raw} → ${boosted(raw, b)}` : raw;
    fin.className = 'final' + (nat?.plus === k && nat.plus !== nat.minus ? ' plus' : nat?.minus === k && nat.plus !== nat.minus ? ' minus' : '');
    evTotal += set.evs[k];
  }
  const et = p.querySelector('.evtotal');
  et.textContent = genNum >= 3 ? `${evTotal}/510` : '';
  et.style.color = evTotal > 510 ? 'var(--bad)' : '';
  const max = mon.maxHP();
  const cur = mon.curHP();
  p.querySelector('.hptext').textContent = `${cur} / ${max} PS`;
  p.querySelector('.hpbar i').style.width = (cur / max * 100) + '%';
  p.querySelector('.hpbar i').style.background = cur / max > .5 ? 'var(--good)' : cur / max > .2 ? 'var(--yellow)' : 'var(--bad)';
  const abil = [...new Set(Object.values(sp.abilities || {}))];
  datalist('calc-abil-' + s, abil.map(a => [abilityName(a), a]));
  p.style.cssText = typeVars(set.teraOn ? [set.teraType] : mon.types);
  p.querySelector('.abil-desc').textContent = set.ability ? ABILITIES.desc(set.ability) : '';
  p.querySelector('.item-desc').textContent = set.item ? ITEMS.desc(set.item) : '';
}

// ---------- API para otras secciones ----------
bus.addEventListener('calc-load', e => {
  const {set, side = 1, gen: g} = e.detail;
  goTab('calc');
  const run = () => {
    if (g && g !== genNum) setGen(g);
    loadPanel(side, set, true);
    recalc();
    window.scrollTo({top: 0});
  };
  if (ready) run(); else pending.push(run);
});
