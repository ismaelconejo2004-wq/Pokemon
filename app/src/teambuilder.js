// Sección 3: Team Builder con exportación/importación en formato Pokémon Showdown.
import {
  dex, esc, allSpecies, getSpecies, typeBadge, iconHTML, spriteImg, STATS, STAT_ES, NATURES, natureLabel, TYPES,
  getLearnset, setsFor, exportSet, exportTeam, importTeam, fillSet, loadTeams, saveTeams, copyText, toast, calcStat,
  effectiveness, datalist, bus, goTab, toID, statColor, typeVars, catBadge, itemIconHTML, TYPE_ES,
  MOVES, ABILITIES, ITEMS, moveName, abilityName, itemName, NATURE_ES,
} from './data.js';
import {analyzeTeam, suggestTeammates, FORMAT_NAME, detectFormat} from './meta.js';
import {teamLink, decodeTeamLink, teamImage} from './share.js';

let root;
let teams = [];
let activeTeam = 0;
let activeSlot = 0;
let ready = false;
const pending = [];

const FORMATS = ['Gen 9 OU', 'Gen 9 Ubers', 'Gen 9 UU', 'Gen 9 Doubles OU', 'Gen 9 VGC', 'Gen 9 Battle Stadium Singles',
  'Gen 9 National Dex', 'Gen 9 Monotype', 'Pokémon Champions', 'Libre'];
const ABILITY_MODS = {
  levitate: {Ground: 0}, flashfire: {Fire: 0}, wellbakedbody: {Fire: 0}, waterabsorb: {Water: 0}, stormdrain: {Water: 0},
  dryskin: {Water: 0, Fire: 1.25}, voltabsorb: {Electric: 0}, lightningrod: {Electric: 0}, motordrive: {Electric: 0},
  sapsipper: {Grass: 0}, eartheater: {Ground: 0}, thickfat: {Fire: 0.5, Ice: 0.5}, heatproof: {Fire: 0.5},
  purifyingsalt: {Ghost: 0.5}, waterbubble: {Fire: 0.5},
};

const blankTeam = (n) => ({id: Date.now() + Math.random(), name: `Equipo ${n}`, format: 'Gen 9 OU', mons: [null, null, null, null, null, null]});
const isVGCLike = f => /vgc|champions|doubles|battle stadium|bss/i.test(f || '');

export function initTeam(el) {
  root = el;
  teams = loadTeams();
  if (!teams.length) teams = [blankTeam(1)];
  root.innerHTML = `
    <div class="tb-layout">
      <div>
        <div class="card">
          <h3>Mis equipos</h3>
          <div class="teamlist" id="tb-teams"></div>
          <div class="row" style="margin-top:10px">
            <button class="primary" id="tb-new">+ Nuevo equipo</button>
            <button id="tb-import-btn">Importar</button>
          </div>
          <div id="tb-import" class="hidden" style="margin-top:10px">
            <textarea id="tb-import-text" rows="10" placeholder="Pega aquí tu equipo exportado desde Pokémon Showdown"></textarea>
            <div class="row" style="margin-top:6px"><button class="primary small" id="tb-import-ok">Importar como equipo nuevo</button></div>
          </div>
          <p class="small muted">Los equipos se guardan automáticamente en este navegador.</p>
        </div>
      </div>
      <div>
        <div class="card">
          <div class="row teamhead">
            <input id="tb-name" class="grow" placeholder="Nombre del equipo">
            <input id="tb-format" list="tb-formats" placeholder="Formato" style="width:220px">
          </div>
          <div class="row" style="margin-top:10px">
            <button class="primary" id="tb-export">📋 Copiar equipo (Showdown)</button>
            <button id="tb-share">🔗 Compartir enlace</button>
            <button id="tb-image">🖼️ Descargar imagen</button>
            <button id="tb-dup">Duplicar</button>
            <button class="danger" id="tb-del">Borrar equipo</button>
          </div>
          <div class="slots" id="tb-slots" style="margin-top:12px"></div>
        </div>
        <div id="tb-editor"></div>
        <div class="editor">
          <div class="card"><h3>Revisión del equipo <span class="muted small" id="tb-fmt" style="text-transform:none;letter-spacing:0"></span></h3><div id="tb-review"></div></div>
          <div class="card"><h3>Compañeros sugeridos</h3><div id="tb-suggest"></div></div>
        </div>
        <div class="editor">
          <div class="card"><h3>Texto para exportar</h3>
            <textarea id="tb-text" rows="16" readonly></textarea>
            <p class="small muted">En Pokémon Showdown: Teambuilder → <i>New Team</i> → <i>Import from text</i> → pegar.
              Es el formato de texto estándar de Showdown (el que usan también otras herramientas y webs de equipos).</p>
          </div>
          <div class="card analysis"><h3>Análisis del equipo</h3><div id="tb-analysis"></div></div>
        </div>
      </div>
    </div>`;
  datalist('tb-formats', FORMATS);
  datalist('tb-species', allSpecies().map(s => s.name));
  datalist('tb-items', [...dex.items.all()].filter(i => i.exists && !['CAP', 'Custom', 'LGPE'].includes(i.isNonstandard))
    .map(i => [itemName(i.name), i.name]).sort((a, b) => a[0].localeCompare(b[0], 'es')));

  root.querySelector('#tb-new').addEventListener('click', () => {
    teams.push(blankTeam(teams.length + 1)); activeTeam = teams.length - 1; activeSlot = 0; persist(); render();
  });
  root.querySelector('#tb-import-btn').addEventListener('click', () => root.querySelector('#tb-import').classList.toggle('hidden'));
  root.querySelector('#tb-import-ok').addEventListener('click', () => {
    const text = root.querySelector('#tb-import-text').value;
    const sets = importTeam(text).slice(0, 6);
    if (!sets.length) { toast('No se ha reconocido ningún Pokémon'); return; }
    const t = blankTeam(teams.length + 1);
    const header = text.match(/^===\s*\[(.*?)\]\s*(.*?)\s*===/m);
    if (header) { t.format = header[1]; t.name = header[2] || t.name; }
    sets.forEach((s, i) => { t.mons[i] = s; });
    teams.push(t); activeTeam = teams.length - 1; activeSlot = 0;
    root.querySelector('#tb-import-text').value = '';
    root.querySelector('#tb-import').classList.add('hidden');
    persist(); render(); toast(`Importados ${sets.length} Pokémon`);
  });
  root.querySelector('#tb-teams').addEventListener('click', e => {
    const b = e.target.closest('[data-team]');
    if (b) { activeTeam = +b.dataset.team; activeSlot = 0; render(); }
  });
  root.querySelector('#tb-name').addEventListener('input', e => { team().name = e.target.value; persist(); renderTeamList(); });
  root.querySelector('#tb-format').addEventListener('input', e => { team().format = e.target.value; persist(); scheduleReview(); });
  root.querySelector('#tb-export').addEventListener('click', () => {
    if (!team().mons.some(Boolean)) { toast('El equipo está vacío'); return; }
    copyText(exportTeam(team().mons));
  });
  root.querySelector('#tb-share').addEventListener('click', async () => {
    if (!team().mons.some(Boolean)) { toast('El equipo está vacío'); return; }
    const url = await teamLink(team());
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({title: team().name, text: `Mi equipo "${team().name}" en PokéTools`, url}); return; } catch { /* cancelado */ }
    }
    copyText(url);
    toast('Enlace copiado: quien lo abra podrá importar tu equipo');
  });
  root.querySelector('#tb-image').addEventListener('click', async () => {
    if (!team().mons.some(Boolean)) { toast('El equipo está vacío'); return; }
    toast('Generando imagen…');
    const blob = await teamImage(team());
    if (!blob) { toast('No se ha podido generar la imagen'); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (team().name || 'equipo').replace(/[^\w\-áéíóúñÁÉÍÓÚÑ ]+/g, '') + '.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
  root.querySelector('#tb-suggest').addEventListener('click', e => {
    const b = e.target.closest('[data-suggest]');
    if (!b) return;
    const sug = lastSuggestions[+b.dataset.suggest];
    if (sug) bus.dispatchEvent(new CustomEvent('team-add', {detail: sug.set}));
  });
  root.querySelector('#tb-dup').addEventListener('click', () => {
    const t = JSON.parse(JSON.stringify(team()));
    t.id = Date.now(); t.name += ' (copia)';
    teams.splice(activeTeam + 1, 0, t); activeTeam++; persist(); render();
  });
  root.querySelector('#tb-del').addEventListener('click', () => {
    if (!confirm(`¿Borrar el equipo "${team().name}"?`)) return;
    teams.splice(activeTeam, 1);
    if (!teams.length) teams.push(blankTeam(1));
    activeTeam = Math.max(0, activeTeam - 1); activeSlot = 0; persist(); render();
  });
  root.querySelector('#tb-slots').addEventListener('click', e => {
    const b = e.target.closest('[data-slot]');
    if (b) { activeSlot = +b.dataset.slot; renderSlots(); renderEditor(); }
  });
  render();
  ready = true;
  pending.splice(0).forEach(fn => fn());
  importFromHash();
}

// Equipo recibido por enlace (#team/…).
async function importFromHash() {
  const m = location.hash.match(/^#team\/(.+)$/);
  if (!m) return;
  history.replaceState(null, '', '#team');
  const t = await decodeTeamLink(m[1]);
  if (!t) { toast('El enlace del equipo no es válido'); return; }
  teams.push({id: Date.now(), name: t.name, format: t.format, mons: t.mons.map(x => (x ? fillSet(x) : null))});
  activeTeam = teams.length - 1; activeSlot = 0;
  persist(); render();
  toast(`Equipo "${t.name}" importado desde el enlace`);
}
bus.addEventListener('team-hash', () => { if (ready) importFromHash(); });

// ---------- Revisión (avisos + legalidad) y sugerencias ----------
let reviewTimer, lastSuggestions = [];
function scheduleReview() {
  clearTimeout(reviewTimer);
  reviewTimer = setTimeout(renderReview, 250);
}
async function renderReview() {
  const t = team();
  const fmt = detectFormat(t.format);
  root.querySelector('#tb-fmt').textContent = `· reglas de ${FORMAT_NAME[fmt]}`;
  const notes = await analyzeTeam(t);
  if (t !== team()) return;
  const ICON = {error: '⛔', warn: '⚠️', info: 'ℹ️', ok: '✅'};
  root.querySelector('#tb-review').innerHTML = `<div class="notes">${notes.map(n =>
    `<div class="note ${n.level}"><span>${ICON[n.level]}</span><span>${esc(n.text)}</span></div>`).join('')}</div>
    <p class="small muted" style="margin-bottom:0">La legalidad se comprueba de forma aproximada según el formato escrito arriba (OU, Ubers, UU, VGC, Monotype, National Dex…). Showdown hace la comprobación oficial al importar.</p>`;
  const {problem, list} = await suggestTeammates(t);
  if (t !== team()) return;
  lastSuggestions = list;
  const sug = root.querySelector('#tb-suggest');
  if (!t.mons.some(Boolean)) { sug.innerHTML = '<p class="muted">Añade algún Pokémon y te sugeriré compañeros que cubran sus debilidades.</p>'; return; }
  if (t.mons.every(Boolean)) { sug.innerHTML = '<p class="muted">El equipo está completo. Si quieres cambiar a alguien, quítalo y aquí verás alternativas.</p>'; return; }
  sug.innerHTML = `${problem.length ? `<p class="small muted" style="margin-top:0">Tu equipo flojea contra: ${problem.map(x => typeBadge(x, true)).join(' ')}</p>` : ''}
    ${list.length ? `<div class="suggestions">${list.map((c, i) => `<div class="suggestion">
      ${spriteImg(c.species)}<div class="grow"><b>${esc(c.species)}</b><div class="small muted">${esc(c.reasons.join(' · '))}</div></div>
      <button class="small" data-suggest="${i}">＋ Añadir</button></div>`).join('')}</div>`
      : '<p class="muted">No hay sugerencias claras: el equipo está bastante equilibrado.</p>'}
    <p class="small muted" style="margin-bottom:0">Elegidos entre los Pokémon más usados de ${detectFormat(t.format) === 'vgc' ? 'VGC' : 'OU'}.</p>`;
}

const team = () => teams[activeTeam];
function persist() { saveTeams(teams); }

function render() {
  root.querySelector('#tb-name').value = team().name;
  root.querySelector('#tb-format').value = team().format || '';
  renderTeamList(); renderSlots(); renderEditor(); renderOutput();
}

function renderTeamList() {
  root.querySelector('#tb-teams').innerHTML = teams.map((t, i) => `
    <button class="team${i === activeTeam ? ' active' : ''}" data-team="${i}">
      <span><b>${esc(t.name || 'Sin nombre')}</b> <span class="small muted">${esc(t.format || '')}</span></span>
      <span class="icons">${t.mons.filter(Boolean).map(m => iconHTML(m.species)).join('') || '<span class="small muted">Vacío</span>'}</span>
    </button>`).join('');
}

function renderSlots() {
  root.querySelector('#tb-slots').innerHTML = team().mons.map((m, i) => m ? `
    <div class="slot${i === activeSlot ? ' active' : ''}" data-slot="${i}" style="${typeVars(getSpecies(m.species)?.types || ['Normal'])}">
      ${spriteImg(m.species)}
      <div class="name">${esc(m.name || m.species)}</div>
      <div class="sub">${m.item ? `${itemIconHTML(m.item)} ${esc(itemName(m.item))}` : '&nbsp;'}</div>
    </div>` : `<div class="slot empty${i === activeSlot ? ' active' : ''}" data-slot="${i}" title="Añadir Pokémon">+<small>Añadir</small></div>`).join('');
}

function renderOutput() {
  root.querySelector('#tb-text').value = exportTeam(team().mons);
  renderAnalysis();
  scheduleReview();
}

// ---------- Editor de un Pokémon ----------
function renderEditor() {
  const ed = root.querySelector('#tb-editor');
  const m = team().mons[activeSlot];
  if (!m) {
    ed.innerHTML = `<div class="card" style="margin-top:14px"><h3>Hueco ${activeSlot + 1}</h3>
      <div class="row"><input id="ed-new" list="tb-species" placeholder="Escribe un Pokémon para añadirlo…" style="flex:1;font-size:15px"></div></div>`;
    const inp = ed.querySelector('#ed-new');
    let done = false;
    const add = () => {
      const sp = getSpecies(inp.value);
      if (!sp || done) return;
      done = true;
      setTimeout(() => setSpecies(sp.name));
    };
    inp.addEventListener('change', add);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
    inp.focus();
    return;
  }
  const sp = getSpecies(m.species);
  const abilities = [...new Set([...Object.values(sp?.abilities || {}), m.ability].filter(Boolean))];
  ed.innerHTML = `
  <div class="editor">
    <div class="card">
      <h3>Hueco ${activeSlot + 1}: ${esc(m.species)}</h3>
      <div class="field"><label>Pokémon</label><input id="ed-species" list="tb-species" value="${esc(m.species)}"></div>
      <div class="field"><label>Build Smogon</label><select id="ed-build"><option>Cargando…</option></select></div>
      <div class="field"><label>Mote</label><input id="ed-nick" value="${esc(m.name)}" placeholder="(opcional)"></div>
      <div class="field"><label>Objeto</label><input id="ed-item" list="tb-items" value="${esc(itemName(m.item))}" placeholder="Ninguno"></div>
      <div class="hint" id="ed-item-desc">${esc(m.item ? ITEMS.desc(m.item) : '')}</div>
      <div class="field"><label>Habilidad</label><select id="ed-ability">${abilities.map(a =>
        `<option value="${esc(a)}"${a === m.ability ? ' selected' : ''}>${esc(abilityName(a))}${sp?.abilities?.H === a ? ' (oculta)' : ''}</option>`).join('')}</select></div>
      <div class="hint" id="ed-abil-desc">${esc(m.ability ? ABILITIES.desc(m.ability) : '')}</div>
      <div class="field"><label>Teratipo</label><select id="ed-tera"><option value="">— (por defecto)</option>${[...TYPES, 'Stellar'].map(t =>
        `<option value="${t}"${t === m.teraType ? ' selected' : ''}>${TYPE_ES[t]}</option>`).join('')}</select></div>
      <div class="field"><label>Naturaleza</label><select id="ed-nature"><option value="">— (Seria)</option>${NATURES.map(n =>
        `<option value="${n.name}"${n.name === m.nature ? ' selected' : ''}>${esc(natureLabel(n.name))}</option>`).join('')}</select></div>
      <div class="field"><label>Nivel</label><input id="ed-level" type="number" min="1" max="100" value="${m.level || 100}" style="width:80px"></div>
      <div class="field"><label>Género / Shiny</label><div class="row">
        <select id="ed-gender"><option value="">Aleatorio</option><option value="M"${m.gender === 'M' ? ' selected' : ''}>♂</option><option value="F"${m.gender === 'F' ? ' selected' : ''}>♀</option></select>
        <label class="small"><input type="checkbox" id="ed-shiny"${m.shiny ? ' checked' : ''}> Shiny</label></div></div>
      <h3 style="margin-top:18px">Movimientos</h3>
      ${[0, 1, 2, 3].map(i => `<div class="field"><label>Movimiento ${i + 1}</label><div class="mymove">
        <input class="ed-move" data-i="${i}" list="tb-moves" value="${esc(moveName(m.moves[i] || ''))}" placeholder="Escribe en castellano o en inglés">
        <div class="info" data-mi="${i}"></div></div></div>`).join('')}
      <div class="small" id="ed-moveinfo"></div>
      <div class="row" style="margin-top:12px">
        <button id="ed-copy">Copiar este Pokémon</button>
        <button id="ed-calc">Probar en calculadora</button>
        <button id="ed-dex">Ver en Pokédex</button>
        <button class="danger" id="ed-remove">Quitar del equipo</button>
      </div>
    </div>
    <div class="card">
      <h3>EVs / IVs y estadísticas</h3>
      <div class="evrow small muted"><span></span><span>Base</span><span>EVs</span><span></span><span>IVs</span><span style="text-align:right">Total</span></div>
      ${STATS.map(k => `<div class="evrow" data-stat="${k}"><span>${STAT_ES[k]}</span><span class="muted">${sp?.baseStats[k] ?? ''}</span>
        <input type="range" class="ev-range" min="0" max="252" step="4" value="${m.evs[k]}">
        <input type="number" class="ev-num" min="0" max="252" step="4" value="${m.evs[k]}">
        <input type="number" class="iv-num" min="0" max="31" value="${m.ivs[k]}">
        <span class="final"></span></div>`).join('')}
      <div class="row" style="margin-top:8px"><span id="ed-evleft" class="small"></span>
        <button class="small" id="ed-evreset">Resetear EVs</button></div>
      <p class="small muted">Máximo 252 EVs por estadística y 510 en total. Las estadísticas mostradas tienen en cuenta nivel y naturaleza.</p>
    </div>
  </div>`;
  wireEditor(m);
  paintStats(m);
  fillBuilds(m);
  fillMoves(m);
}

function wireEditor(m) {
  const ed = root.querySelector('#tb-editor');
  const q = s => ed.querySelector(s);
  const changed = (rerenderSlots = false) => { persist(); renderOutput(); if (rerenderSlots) { renderSlots(); renderTeamList(); } };
  q('#ed-species').addEventListener('change', e => {
    const sp = getSpecies(e.target.value);
    if (sp && sp.name !== m.species) setTimeout(() => setSpecies(sp.name));
  });
  q('#ed-nick').addEventListener('input', e => { m.name = e.target.value.trim(); changed(true); });
  q('#ed-item').addEventListener('input', e => {
    m.item = ITEMS.resolve(e.target.value);
    q('#ed-item-desc').textContent = m.item ? ITEMS.desc(m.item) : (e.target.value.trim() ? 'Objeto no reconocido.' : '');
    changed(true);
  });
  q('#ed-ability').addEventListener('change', e => { m.ability = e.target.value; q('#ed-abil-desc').textContent = ABILITIES.desc(m.ability); changed(); });
  q('#ed-tera').addEventListener('change', e => { m.teraType = e.target.value; changed(); });
  q('#ed-nature').addEventListener('change', e => { m.nature = e.target.value; paintStats(m); changed(); });
  q('#ed-level').addEventListener('input', e => { m.level = Math.max(1, Math.min(100, +e.target.value || 100)); paintStats(m); changed(); });
  q('#ed-gender').addEventListener('change', e => { m.gender = e.target.value; changed(); });
  q('#ed-shiny').addEventListener('change', e => { m.shiny = e.target.checked; changed(); });
  ed.querySelectorAll('.ed-move').forEach(inp => inp.addEventListener('input', () => {
    m.moves = [...ed.querySelectorAll('.ed-move')].map(x => MOVES.resolve(x.value)).filter(Boolean);
    moveInfo(m); changed();
  }));
  ed.querySelectorAll('.evrow[data-stat]').forEach(row => {
    const k = row.dataset.stat;
    const setEV = v => {
      const others = STATS.reduce((a, s) => a + (s === k ? 0 : m.evs[s]), 0);
      v = Math.max(0, Math.min(252, 510 - others, Math.round(+v || 0)));
      m.evs[k] = v;
      row.querySelector('.ev-range').value = v; row.querySelector('.ev-num').value = v;
      paintStats(m); changed();
    };
    row.querySelector('.ev-range').addEventListener('input', e => setEV(e.target.value));
    row.querySelector('.ev-num').addEventListener('change', e => setEV(e.target.value));
    row.querySelector('.iv-num').addEventListener('change', e => {
      m.ivs[k] = Math.max(0, Math.min(31, +e.target.value || 0)); e.target.value = m.ivs[k]; paintStats(m); changed();
    });
  });
  q('#ed-evreset').addEventListener('click', () => { STATS.forEach(k => { m.evs[k] = 0; }); renderEditor(); changed(); });
  q('#ed-copy').addEventListener('click', () => copyText(exportSet(m)));
  q('#ed-calc').addEventListener('click', () => bus.dispatchEvent(new CustomEvent('calc-load', {detail: {set: m, side: 1, gen: 9}})));
  q('#ed-dex').addEventListener('click', () => bus.dispatchEvent(new CustomEvent('dex-open', {detail: m.species})));
  q('#ed-remove').addEventListener('click', () => { team().mons[activeSlot] = null; persist(); render(); });
}

function paintStats(m) {
  const sp = getSpecies(m.species);
  if (!sp) return;
  const ed = root.querySelector('#tb-editor');
  const nat = m.nature ? dex.natures.get(m.nature) : null;
  let total = 0;
  for (const k of STATS) {
    const v = calcStat(k, sp.baseStats[k], m.ivs[k], m.evs[k], m.level || 100, m.nature, sp.name);
    const el = ed.querySelector(`.evrow[data-stat="${k}"] .final`);
    el.textContent = v;
    el.className = 'final' + (nat?.plus === k ? ' plus' : nat?.minus === k ? ' minus' : '');
    total += m.evs[k];
  }
  const left = ed.querySelector('#ed-evleft');
  left.textContent = `EVs restantes: ${510 - total}`;
  left.style.color = 510 - total < 0 ? 'var(--bad)' : 510 - total === 0 ? 'var(--good)' : '';
}

async function fillBuilds(m) {
  const sel = root.querySelector('#ed-build');
  const builds = await setsFor(9, m.species);
  if (!sel.isConnected) return;
  sel.innerHTML = builds.length
    ? '<option value="">— Cargar una build recomendada —</option>' + builds.map((b, i) => `<option value="${i}">${esc(b.formatLabel)}: ${esc(b.name)}</option>`).join('')
    : '<option value="">Sin builds de Smogon para este Pokémon</option>';
  sel.onchange = () => {
    const b = builds[+sel.value];
    if (!b || sel.value === '') return;
    const keep = {name: m.name, gender: m.gender, shiny: m.shiny};
    const lvl = isVGCLike(team().format) ? 50 : b.set.level;
    team().mons[activeSlot] = {...fillSet(b.set), ...keep, level: lvl};
    persist(); renderSlots(); renderTeamList(); renderEditor(); renderOutput();
    toast(`Build "${b.name}" cargada`);
  };
}

async function fillMoves(m) {
  const ls = await getLearnset(m.species);
  const names = ls && ls.all.size ? [...ls.all].map(id => dex.moves.get(id).name) : [...dex.moves.all()].filter(x => !x.isNonstandard).map(x => x.name);
  datalist('tb-moves', names.map(n => [moveName(n), n]).sort((a, b) => a[0].localeCompare(b[0], 'es')));
  moveInfo(m, ls);
}
async function moveInfo(m, ls) {
  ls = ls || await getLearnset(m.species);
  const ed = root.querySelector('#tb-editor');
  if (!ed || !root.querySelector('#ed-moveinfo')) return;
  ed.querySelectorAll('.ed-move').forEach(inp => {
    const info = ed.querySelector(`.info[data-mi="${inp.dataset.i}"]`);
    const text = inp.value.trim();
    const en = MOVES.resolve(text);
    if (!text) { info.innerHTML = ''; return; }
    if (!en) { info.innerHTML = '<span style="color:var(--bad)">Movimiento no reconocido</span>'; return; }
    const mv = dex.moves.get(en);
    const legal = !ls || !ls.all.size || ls.all.has(mv.id);
    info.innerHTML = `${typeBadge(mv.type, true)} ${catBadge(mv.category)} <span>Pot. ${mv.basePower || '—'} · Prec. ${mv.accuracy === true ? '—' : mv.accuracy + '%'}</span>
      ${legal ? '' : `<span style="color:var(--yellow)">⚠ puede que no lo aprenda (gen. ${ls.gen})</span>`}
      <span style="flex-basis:100%">${esc(MOVES.desc(en))}</span>`;
  });
}

function setSpecies(name) {
  const sp = getSpecies(name);
  const old = team().mons[activeSlot];
  const lvl = isVGCLike(team().format) ? 50 : 100;
  team().mons[activeSlot] = fillSet({species: sp.name, ability: sp.abilities[0], level: old?.level || lvl, moves: []});
  persist(); renderSlots(); renderTeamList(); renderEditor(); renderOutput();
  // Cargamos automáticamente la primera build recomendada si existe.
  setsFor(9, sp.name).then(builds => {
    const cur = team().mons[activeSlot];
    if (!builds.length || !cur || cur.species !== sp.name || cur.moves.length) return;
    team().mons[activeSlot] = {...fillSet(builds[0].set), level: isVGCLike(team().format) ? 50 : builds[0].set.level};
    persist(); renderSlots(); renderEditor(); renderOutput();
    toast(`Cargada la build "${builds[0].name}" (${builds[0].formatLabel}). Puedes cambiarla.`);
  });
}

// ---------- Análisis ----------
function renderAnalysis() {
  const mons = team().mons.filter(m => m && getSpecies(m.species));
  const el = root.querySelector('#tb-analysis');
  if (!mons.length) { el.innerHTML = '<p class="muted">Añade Pokémon para ver las debilidades y la cobertura del equipo.</p>'; return; }
  const rows = TYPES.map(t => {
    let weak = 0, resist = 0;
    const cells = mons.map(m => {
      const sp = getSpecies(m.species);
      let e = effectiveness(t, sp.types);
      const mod = ABILITY_MODS[toID(m.ability)]?.[t];
      if (mod !== undefined) e *= mod;
      if (e > 1) weak++;
      if (e < 1) resist++;
      const label = e === 0 ? '0' : e === 0.25 ? '¼' : e === 0.5 ? '½' : e === 1 ? '' : e === 2 ? '2' : e === 4 ? '4' : e;
      return `<td class="${e > 1 ? 'w' : e === 0 ? 'i' : e < 1 ? 'r' : ''}">${label}</td>`;
    }).join('');
    // Cobertura ofensiva: algún movimiento de ataque del equipo es supereficaz contra este tipo.
    const cover = mons.some(m => m.moves.some(x => {
      const mv = dex.moves.get(x);
      return mv.exists && mv.category !== 'Status' && effectiveness(mv.type, [t]) > 1;
    }));
    return `<tr><td style="text-align:left">${typeBadge(t, true)}</td>${cells}
      <td class="${weak >= 3 && weak > resist ? 'warn' : ''}">${weak}</td><td>${resist}</td><td>${cover ? '✔' : '<span class="muted">—</span>'}</td></tr>`;
  }).join('');
  const speeds = mons.map(m => {
    const sp = getSpecies(m.species);
    return {m, v: calcStat('spe', sp.baseStats.spe, m.ivs.spe, m.evs.spe, m.level || 100, m.nature)};
  }).sort((a, b) => b.v - a.v);
  el.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>Ataque</th>${mons.map(m => `<th title="${esc(m.species)}">${iconHTML(m.species)}</th>`).join('')}
      <th title="Pokémon débiles">Déb.</th><th title="Pokémon que resisten o son inmunes">Res.</th><th title="El equipo tiene algún ataque supereficaz contra este tipo">Cob.</th></tr></thead>
    <tbody>${rows}</tbody></table></div>
    <p class="small muted">Rojo: debilidad · Verde: resistencia · Gris: inmunidad (incluye habilidades como Levitación o Absorbe Agua).
      Se marcan las filas con 3 o más Pokémon débiles. "Cob." indica si algún movimiento del equipo es supereficaz contra ese tipo.</p>
    <h3 style="margin-top:12px">Velocidades</h3>
    ${speeds.map(({m, v}) => `<div class="stat-row"><span>${esc(m.species)}</span><span class="val">${v}</span>
      <div class="bar"><i style="width:${Math.min(100, v / 5)}%;background:${statColor(v / 2.2)}"></i></div><span class="range">${esc(NATURE_ES[m.nature] || m.nature || 'Seria')}</span></div>`).join('')}`;
}

// ---------- API para otras secciones ----------
bus.addEventListener('team-add', e => {
  goTab('team');
  const run = () => {
    let t = team();
    let idx = t.mons.findIndex(x => !x);
    if (idx < 0) {
      teams.push(blankTeam(teams.length + 1));
      activeTeam = teams.length - 1; t = team(); idx = 0;
    }
    const set = fillSet(e.detail);
    if (isVGCLike(t.format)) set.level = 50;
    t.mons[idx] = set;
    activeSlot = idx;
    persist(); render();
    toast(`${set.species} añadido a "${t.name}"`);
  };
  if (ready) run(); else pending.push(run);
});
